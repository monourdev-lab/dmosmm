import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createPaymentIntent, createOrGetCustomer, handleStripeError } from '@/lib/stripe';
import { createErrorResponse, ErrorType, businessErrors } from '@/lib/errorHandler';
import { z } from 'zod';
import { checkRateLimit, sanitizePlainText, securityHeaders } from '@/lib/security';

const createPaymentIntentSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').default(1),
  currency: z.string()
    .transform((val) => val.toLowerCase())
    .refine((val) => ['usd', 'eur', 'sar'].includes(val), {
      message: 'Currency must be USD, EUR, or SAR'
    })
    .default('usd'),
});

export async function POST(request: NextRequest) {
  // 🚨 CRITICAL: Aggressive rate limiting for payment endpoints (3 attempts per minute)
  const rateLimitResult = checkRateLimit(request, {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 3,
  });
  
  if (!rateLimitResult.allowed) {
    // Log suspicious payment activity
    console.warn('🚨 Payment intent rate limit exceeded:', {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent'),
      timestamp: new Date().toISOString()
    });
    
    const response = createErrorResponse(
      ErrorType.RATE_LIMIT_ERROR, 
      429, 
      'تم تجاوز عدد محاولات الدفع. حاول مرة أخرى لاحقاً'
    );
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }

  try {
    // Check user authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      const response = createErrorResponse(ErrorType.AUTHENTICATION_ERROR, 401, 'المصادقة مطلوبة');
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        name: true,
        email: true,
        status: true,
      }
    });

    if (!user) {
      const response = businessErrors.userNotFound();
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    if (user.status !== 'ACTIVE') {
      const response = createErrorResponse(ErrorType.AUTHENTICATION_ERROR, 403, 'الحساب غير نشط');
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Parse and validate request body
    const body = await request.json();
    
    // Sanitize inputs to prevent injection attacks
    const rawProductId = body.productId;
    const rawCurrency = body.currency;
    const rawQuantity = body.quantity;
    
    const sanitizedProductId = sanitizePlainText(rawProductId);
    const sanitizedCurrency = sanitizePlainText(rawCurrency);
    
    // Additional validation after sanitization
    if (!sanitizedProductId) {
      const response = createErrorResponse(
        ErrorType.VALIDATION_ERROR, 
        400, 
        'معرف المنتج غير صحيح'
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    const { productId, quantity, currency } = createPaymentIntentSchema.parse({
      productId: sanitizedProductId,
      quantity: rawQuantity,
      currency: sanitizedCurrency
    });

    // Get product details
    const product = await prisma.marketplaceProduct.findUnique({
      where: { id: productId },
      include: {
        category: {
          select: { name: true, nameAr: true }
        }
      }
    });

    if (!product || !product.isActive) {
      return businessErrors.productNotFound();
    }

    // Check stock availability
    if (product.stockCount !== null && product.stockCount < quantity) {
      return businessErrors.productOutOfStock();
    }

    // Calculate total amount
    const unitPrice = product.price;
    const totalAmount = unitPrice * quantity;

    // Create pending order in database
    const order = await prisma.marketplaceOrder.create({
      data: {
        userId: user.id,
        productId: product.id,
        quantity,
        price: unitPrice,
        totalAmount,
        currency: currency.toUpperCase(),
        status: 'PENDING',
        paymentMethod: 'stripe',
      },
      include: {
        product: {
          select: {
            name: true,
            nameAr: true,
            image: true,
          }
        }
      }
    });

    // Create or get Stripe customer
    const stripeCustomer = await createOrGetCustomer({
      email: user.email,
      name: user.name,
      userId: user.id,
    });

    // Create payment intent
    const paymentIntent = await createPaymentIntent({
      amount: totalAmount,
      currency,
      orderId: order.id,
      customerId: stripeCustomer.id,
      description: `${product.name} - Quantity: ${quantity}`,
      metadata: {
        userId: user.id,
        productId: product.id,
        orderQuantity: quantity.toString(),
        productName: product.name,
      },
    });

    // Update order with payment intent ID
    await prisma.marketplaceOrder.update({
      where: { id: order.id },
      data: { paymentId: paymentIntent.id }
    });

    // Return payment intent details to client
    const response = NextResponse.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: totalAmount,
        currency: currency.toUpperCase(),
        order: {
          id: order.id,
          product: order.product,
          quantity,
          totalAmount,
        },
        customerId: stripeCustomer.id,
      },
      message: 'Payment intent created successfully'
    });
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    console.error('Create payment intent error:', error);

    // Handle Stripe-specific errors
    if (error && typeof error === 'object' && 'type' in error) {
      const stripeError = handleStripeError(error);
      return createErrorResponse(
        ErrorType.EXTERNAL_API_ERROR, 
        400, 
        stripeError.message
      );
    }

    // Handle Zod validation errors
    if (error instanceof z.ZodError) {
      return createErrorResponse(
        ErrorType.VALIDATION_ERROR,
        400,
        error.issues.map(issue => issue.message).join(', '),
        'البيانات المدخلة غير صحيحة'
      );
    }

    return createErrorResponse(
      ErrorType.INTERNAL_SERVER_ERROR,
      500,
      'خطأ في إنشاء نية الدفع'
    );
  }
}
