import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createErrorResponse, ErrorType } from '@/lib/errorHandler';
import { mockPaymentService } from '@/lib/mockPayment';
import { emailService } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    // Only allow in development mode
    if (process.env.NODE_ENV === 'production') {
      return createErrorResponse(
        ErrorType.AUTHENTICATION_ERROR,
        403,
        'Mock webhooks not allowed in production'
      );
    }

    const body = await request.json();
    const { paymentIntentId, orderId, eventType } = body;

    console.log('📧 Mock Webhook Received:', {
      paymentIntentId,
      orderId,
      eventType,
      timestamp: new Date().toISOString(),
    });

    // Validate required fields
    if (!paymentIntentId || !orderId || !eventType) {
      return createErrorResponse(
        ErrorType.VALIDATION_ERROR,
        400,
        'Missing required fields: paymentIntentId, orderId, eventType'
      );
    }

    // Process the mock webhook event
    switch (eventType) {
      case 'payment_intent.succeeded':
        await handleMockPaymentSucceeded(paymentIntentId, orderId);
        break;
      
      case 'payment_intent.payment_failed':
        await handleMockPaymentFailed(paymentIntentId, orderId);
        break;
      
      default:
        console.log(`Unhandled mock event type: ${eventType}`);
    }

    return NextResponse.json({
      success: true,
      message: 'Mock webhook processed successfully',
      eventType,
      paymentIntentId,
      orderId,
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Mock webhook processing error:', error);
    
    return createErrorResponse(
      ErrorType.INTERNAL_SERVER_ERROR,
      500,
      'Mock webhook processing failed'
    );
  }
}

// Handle successful mock payment
async function handleMockPaymentSucceeded(paymentIntentId: string, orderId: string) {
  try {
    // Get order with all related data for email
    const order = await prisma.marketplaceOrder.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        product: {
          select: {
            name: true,
            nameAr: true,
            deliveryTime: true,
            deliveryTimeAr: true,
            instructions: true,
            instructionsAr: true
          }
        }
      }
    });

    if (!order) {
      throw new Error(`Order ${orderId} not found`);
    }

    // Update order status in database
    await prisma.marketplaceOrder.update({
      where: { id: orderId },
      data: {
        status: 'CONFIRMED',
        paymentId: paymentIntentId,
        updatedAt: new Date(),
      },
    });

    console.log(`✅ Mock Payment Success: Order ${orderId} confirmed with payment ${paymentIntentId}`);
    
    // Send email notifications
    if (order.user) {
      try {
        // Prepare email data
        const emailData = {
          customerName: order.user.name || 'عزيزي العميل',
          customerEmail: order.user.email,
          orderNumber: orderId,
          orderDate: new Date().toLocaleDateString('ar-SA'),
          status: 'CONFIRMED',
          statusAr: 'مؤكد',
          totalAmount: new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: order.currency || 'USD'
          }).format(order.totalAmount),
          productName: order.product.nameAr || order.product.name,
          productNameEn: order.product.name,
          quantity: order.quantity,
          price: new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: order.currency || 'USD'
          }).format(order.price),
          deliveryTime: order.product.deliveryTimeAr || order.product.deliveryTime,
          deliveryTimeEn: order.product.deliveryTime,
          instructions: order.product.instructionsAr,
          instructionsEn: order.product.instructions,
          orderUrl: `${process.env.NEXTAUTH_URL}/my-orders`,
          adminUrl: `${process.env.NEXTAUTH_URL}/admin/orders/${orderId}`
        };

        // Send customer confirmation email
        const customerEmailResult = await emailService.sendOrderConfirmation(emailData);
        console.log('📧 Customer email result:', customerEmailResult);

        // Send admin notification
        const adminEmailResult = await emailService.sendAdminNotification(emailData);
        console.log('📧 Admin email result:', adminEmailResult);
        
      } catch (emailError) {
        console.error('❌ Error sending email notifications:', emailError);
        // Don't fail the webhook for email errors
      }
    }
    
  } catch (error) {
    console.error('Error handling mock payment success:', error);
    throw error;
  }
}

// Handle failed mock payment
async function handleMockPaymentFailed(paymentIntentId: string, orderId: string) {
  try {
    // Update order status
    await prisma.marketplaceOrder.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        paymentId: paymentIntentId,
        notes: 'Mock payment failed - order cancelled',
        updatedAt: new Date(),
      },
    });

    console.log(`❌ Mock Payment Failed: Order ${orderId} cancelled`);
    
    // Here you could trigger additional actions like:
    // - Send failure notification email
    // - Restore product stock
    // - Log failure for admin review
    
  } catch (error) {
    console.error('Error handling mock payment failure:', error);
    throw error;
  }
}

// GET method for webhook testing/debugging
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 });
  }

  return NextResponse.json({
    message: 'Mock webhook endpoint is active',
    environment: 'development',
    availableEvents: [
      'payment_intent.succeeded',
      'payment_intent.payment_failed',
    ],
    usage: {
      method: 'POST',
      body: {
        paymentIntentId: 'string',
        orderId: 'string', 
        eventType: 'payment_intent.succeeded | payment_intent.payment_failed'
      }
    },
    timestamp: new Date().toISOString(),
  });
}
