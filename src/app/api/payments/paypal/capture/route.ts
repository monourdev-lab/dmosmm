import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createErrorResponse, ErrorType, businessErrors } from '@/lib/errorHandler';
import { z } from 'zod';
import { checkRateLimit, sanitizePlainText, securityHeaders } from '@/lib/security';

const capturePayPalOrderSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
});

// PayPal API configuration
const PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID;
const PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET;
const PAYPAL_BASE_URL = process.env.NODE_ENV === 'production' 
  ? 'https://api-m.paypal.com' 
  : 'https://api-m.sandbox.paypal.com';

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

async function capturePayPalOrder(orderId: string, accessToken: string) {
  const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${accessToken}`,
    }
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('PayPal Capture Error:', error);
    throw new Error('Failed to capture PayPal order');
  }

  return response.json();
}

export async function POST(request: NextRequest) {
  // Rate limiting
  const rateLimitResult = checkRateLimit(request, {
    windowMs: 60 * 1000,
    maxRequests: 5,
  });
  
  if (!rateLimitResult.allowed) {
    const response = createErrorResponse(
      ErrorType.RATE_LIMIT_ERROR, 
      429, 
      'تم تجاوز عدد محاولات التأكيد. حاول مرة أخرى لاحقاً'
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
      return createErrorResponse(ErrorType.AUTHENTICATION_ERROR, 401, 'المصادقة مطلوبة');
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

    if (!user || user.status !== 'ACTIVE') {
      return businessErrors.userNotFound();
    }

    // Parse and validate request body
    const body = await request.json();
    const { orderId } = capturePayPalOrderSchema.parse({
      orderId: sanitizePlainText(body.orderId)
    });

    // Find the order in database
    const order = await prisma.marketplaceOrder.findFirst({
      where: {
        paymentId: orderId,
        userId: user.id,
        status: 'PENDING'
      },
      include: {
        product: true,
        user: true
      }
    });

    if (!order) {
      return createErrorResponse(
        ErrorType.VALIDATION_ERROR,
        404,
        'الطلب غير موجود أو تم معالجته مسبقاً'
      );
    }

    // Get PayPal access token and capture the order
    const accessToken = await getPayPalAccessToken();
    const captureResult = await capturePayPalOrder(orderId, accessToken);

    // Check if payment was successful
    const purchaseUnit = captureResult.purchase_units?.[0];
    const capture = purchaseUnit?.payments?.captures?.[0];
    
    if (captureResult.status === 'COMPLETED' && capture?.status === 'COMPLETED') {
      // Update order status to completed
      const updatedOrder = await prisma.marketplaceOrder.update({
        where: { id: order.id },
        data: {
          status: 'DELIVERED',
          paymentId: orderId,
          completedAt: new Date(),
        }
      });

      // Update product stock if applicable
      if (order.product.stockCount !== null) {
        await prisma.marketplaceProduct.update({
          where: { id: order.productId },
          data: {
            stockCount: {
              decrement: order.quantity
            }
          }
        });
      }

      // Add credits to user if it's a credit-based product
      if (order.product.credits && order.product.credits > 0) {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            credits: {
              increment: order.product.credits * order.quantity
            }
          }
        });

        // Create credit transaction record
        await prisma.creditTransaction.create({
          data: {
            userId: user.id,
            amount: order.product.credits * order.quantity,
            type: 'EARNED',
            description: `شراء ${order.product.nameAr} - PayPal`,
            orderId: order.id
          }
        });
      }

      // Log the successful payment
      await prisma.adminLog.create({
        data: {
          adminId: user.id,
          action: 'PAYMENT_COMPLETED',
          details: JSON.stringify({
            orderId: order.id,
            paymentMethod: 'paypal',
            amount: order.totalAmount,
            currency: order.currency,
            productId: order.productId,
            paypalOrderId: orderId
          }),
          ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
        }
      });

      const response = NextResponse.json({
        success: true,
        data: {
          order: updatedOrder,
          paymentDetails: {
            id: capture.id,
            status: capture.status,
            amount: capture.amount.value,
            currency: capture.amount.currency_code,
          }
        },
        message: 'تم الدفع بنجاح'
      });
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    } else {
      // Payment failed, update order status
      await prisma.marketplaceOrder.update({
        where: { id: order.id },
        data: {
          status: 'CANCELLED',
        }
      });

      return createErrorResponse(
        ErrorType.EXTERNAL_API_ERROR,
        400,
        'فشل في عملية الدفع'
      );
    }

  } catch (error) {
    console.error('PayPal capture error:', error);

    if (error instanceof z.ZodError) {
      return createErrorResponse(
        ErrorType.VALIDATION_ERROR,
        400,
        error.issues.map(issue => issue.message).join(', ')
      );
    }

    return createErrorResponse(
      ErrorType.INTERNAL_SERVER_ERROR,
      500,
      'خطأ في تأكيد عملية الدفع'
    );
  }
}
