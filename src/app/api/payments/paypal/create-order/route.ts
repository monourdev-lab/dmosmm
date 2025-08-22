import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createErrorResponse, ErrorType, businessErrors } from '@/lib/errorHandler';
import { z } from 'zod';
import { checkRateLimit, sanitizePlainText, securityHeaders } from '@/lib/security';

const createPayPalOrderSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().int().min(1, 'Quantity must be at least 1').default(1),
  currency: z.enum(['USD', 'EUR', 'SAR']).default('USD'),
});

// PayPal API configuration
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://api-m.paypal.com' 
  : 'https://api-m.sandbox.paypal.com';

// Check if PayPal is configured
const isPayPalConfigured = () => {
  return !!(PAYPAL_CLIENT_ID && PAYPAL_CLIENT_SECRET);
};

// Mock PayPal service for development
const createMockPayPalOrder = async (orderData: any) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const mockOrderId = `PAYPAL_MOCK_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  console.log('🔄 Mock PayPal Order Created:', {
    id: mockOrderId,
    amount: orderData.purchase_units[0].amount.value,
    currency: orderData.purchase_units[0].amount.currency_code,
    description: orderData.purchase_units[0].description
  });
  
  return {
    id: mockOrderId,
    status: 'CREATED',
    links: [
      {
        href: `${process.env.NEXTAUTH_URL}/api/payments/paypal/mock-approve?token=${mockOrderId}`,
        rel: 'approve',
        method: 'GET'
      },
      {
        href: `${process.env.NEXTAUTH_URL}/api/payments/paypal/capture`,
        rel: 'capture',
        method: 'POST'
      }
    ]
  };
};

async function getPayPalAccessToken() {
  const auth = Buffer.from(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`).toString('base64');
  
  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials'
  });

  if (!response.ok) {
    throw new Error('Failed to get PayPal access token');
  }

  const data = await response.json();
  return data.access_token;
}

async function createPayPalOrder(orderData: any, accessToken: string) {
  const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
      'PayPal-Request-Id': `order-${Date.now()}-${Math.random()}`,
    },
    body: JSON.stringify(orderData)
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('PayPal API Error:', error);
    throw new Error('Failed to create PayPal order');
  }

  return response.json();
}

export async function POST(request: NextRequest) {
  // Rate limiting for payment endpoints
  const rateLimitResult = checkRateLimit(request, {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 3,
  });
  
  if (!rateLimitResult.allowed) {
    console.warn('🚨 PayPal payment rate limit exceeded:', {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent'),
      timestamp: new Date().toISOString()
    });
    
    const response = createErrorResponse(
      ErrorType.RATE_LIMIT_ERROR, 
      429, 
      'تم تجاوز عدد محاولات الدفع. حاول مرة أخرى لاحقاً'
    );
    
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
      return businessErrors.userNotFound();
    }

    if (user.status !== 'ACTIVE') {
      return createErrorResponse(ErrorType.AUTHENTICATION_ERROR, 403, 'الحساب غير نشط');
    }

    // Parse and validate request body
    const body = await request.json();
    const sanitizedProductId = sanitizePlainText(body.productId);
    
    if (!sanitizedProductId) {
      return createErrorResponse(
        ErrorType.VALIDATION_ERROR, 
        400, 
        'معرف المنتج غير صحيح'
      );
    }
    
    const { productId, quantity, currency } = createPayPalOrderSchema.parse({
      productId: sanitizedProductId,
      quantity: body.quantity,
      currency: body.currency?.toUpperCase()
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
        currency: currency,
        status: 'PENDING',
        paymentMethod: 'paypal',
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

    // Create PayPal order data
    const paypalOrderData = {
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: order.id,
        amount: {
          currency_code: currency,
          value: totalAmount.toFixed(2)
        },
        description: `${product.nameAr} - الكمية: ${quantity}`,
        custom_id: order.id,
        items: [{
          name: product.nameAr,
          description: product.descriptionAr?.substring(0, 127) || product.nameAr,
          unit_amount: {
            currency_code: currency,
            value: unitPrice.toFixed(2)
          },
          quantity: quantity.toString(),
          category: 'DIGITAL_GOODS'
        }]
      }],
      application_context: {
        brand_name: process.env.NEXT_PUBLIC_APP_NAME || 'DMO Store',
        landing_page: 'NO_PREFERENCE',
        user_action: 'PAY_NOW',
        return_url: `${process.env.NEXTAUTH_URL}/dashboard/billing?success=true&order=${order.id}`,
        cancel_url: `${process.env.NEXTAUTH_URL}/marketplace?cancelled=true`
      }
    };

    let paypalOrder;
    
    // Use mock PayPal service if not configured
    if (!isPayPalConfigured()) {
      console.log('🔍 PayPal Environment Check:');
      console.log('- PayPal Configured:', false);
      console.log('- Environment:', process.env.NODE_ENV);
      console.log('- Using Mock PayPal:', true);
      console.log('💡 To use real PayPal:');
      console.log('  1. Create PayPal Developer account at https://developer.paypal.com');
      console.log('  2. Get Client ID & Secret from dashboard');
      console.log('  3. Add to .env.local:');
      console.log('     PAYPAL_CLIENT_ID=your_client_id');
      console.log('     PAYPAL_CLIENT_SECRET=your_client_secret');
      
      paypalOrder = await createMockPayPalOrder(paypalOrderData);
    } else {
      // Get PayPal access token and create real order
      const accessToken = await getPayPalAccessToken();
      paypalOrder = await createPayPalOrder(paypalOrderData, accessToken);
    }

    // Update order with PayPal order ID
    await prisma.marketplaceOrder.update({
      where: { id: order.id },
      data: { paymentId: paypalOrder.id }
    });

    const response = NextResponse.json({
      success: true,
      data: {
        orderId: paypalOrder.id,
        approveUrl: paypalOrder.links.find((link: any) => link.rel === 'approve')?.href,
        amount: totalAmount,
        currency: currency,
        order: {
          id: order.id,
          product: order.product,
          quantity,
          totalAmount,
        },
      },
      message: 'PayPal order created successfully'
    });
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    console.error('Create PayPal order error:', error);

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
      'خطأ في إنشاء طلب PayPal'
    );
  }
}
