import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { createErrorResponse, ErrorType } from '@/lib/errorHandler';
import crypto from 'crypto';

// PayPal webhook event types we care about
const RELEVANT_EVENTS = [
  'CHECKOUT.ORDER.APPROVED',
  'PAYMENT.CAPTURE.COMPLETED',
  'PAYMENT.CAPTURE.DENIED',
  'CHECKOUT.ORDER.COMPLETED'
];

// Verify PayPal webhook signature
function verifyPayPalWebhook(
  body: string,
  paypalSignature: string,
  webhookSecret: string
): boolean {
  try {
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(paypalSignature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  } catch (error) {
    return false;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const signature = request.headers.get('paypal-transmission-sig');
    const webhookId = request.headers.get('paypal-transmission-id');
    
    if (!signature || !webhookId) {
      console.warn('PayPal webhook missing required headers');
      return NextResponse.json({ error: 'Invalid webhook headers' }, { status: 400 });
    }

    // Verify webhook signature (in production, use actual webhook secret)
    const webhookSecret = process.env.PAYPAL_WEBHOOK_SECRET;
    if (webhookSecret && !verifyPayPalWebhook(body, signature, webhookSecret)) {
      console.warn('PayPal webhook signature verification failed');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    const event = JSON.parse(body);
    
    // Only process relevant events
    if (!RELEVANT_EVENTS.includes(event.event_type)) {
      console.log(`Ignoring PayPal webhook event: ${event.event_type}`);
      return NextResponse.json({ received: true });
    }

    console.log(`Processing PayPal webhook: ${event.event_type}`);

    const resource = event.resource;
    
    switch (event.event_type) {
      case 'CHECKOUT.ORDER.APPROVED':
        await handleOrderApproved(resource);
        break;
        
      case 'PAYMENT.CAPTURE.COMPLETED':
        await handlePaymentCompleted(resource);
        break;
        
      case 'PAYMENT.CAPTURE.DENIED':
        await handlePaymentDenied(resource);
        break;
        
      case 'CHECKOUT.ORDER.COMPLETED':
        await handleOrderCompleted(resource);
        break;
        
      default:
        console.log(`Unhandled PayPal event type: ${event.event_type}`);
    }

    return NextResponse.json({ received: true });

  } catch (error) {
    console.error('PayPal webhook error:', error);
    return createErrorResponse(
      ErrorType.INTERNAL_SERVER_ERROR,
      500,
      'Webhook processing failed'
    );
  }
}

async function handleOrderApproved(resource: any) {
  try {
    const orderId = resource.id;
    
    // Update order status to processing
    await prisma.marketplaceOrder.updateMany({
      where: { 
        paymentId: orderId,
        status: 'PENDING'
      },
      data: { 
        status: 'PROCESSING',
        updatedAt: new Date()
      }
    });

    console.log(`PayPal order approved: ${orderId}`);
  } catch (error) {
    console.error('Error handling PayPal order approval:', error);
  }
}

async function handlePaymentCompleted(resource: any) {
  try {
    const captureId = resource.id;
    const orderId = resource.supplementary_data?.related_ids?.order_id;
    
    if (!orderId) {
      console.error('No order ID found in PayPal capture event');
      return;
    }

    // Find the order in our database
    const order = await prisma.marketplaceOrder.findFirst({
      where: { 
        paymentId: orderId 
      },
      include: {
        product: true,
        user: true
      }
    });

    if (!order) {
      console.error(`Order not found for PayPal payment: ${orderId}`);
      return;
    }

    // Update order status to completed
    const updatedOrder = await prisma.marketplaceOrder.update({
      where: { id: order.id },
      data: {
        status: 'DELIVERED',
        completedAt: new Date(),
        paymentId: orderId, // Keep PayPal order ID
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
      const creditsToAdd = order.product.credits * order.quantity;
      
      await prisma.user.update({
        where: { id: order.userId },
        data: {
          credits: {
            increment: creditsToAdd
          }
        }
      });

      // Create credit transaction record
      await prisma.creditTransaction.create({
        data: {
          userId: order.userId,
          amount: creditsToAdd,
          type: 'EARNED',
          description: `شراء ${order.product.nameAr} - PayPal`,
          orderId: order.id
        }
      });
    }

    // Log the successful payment
    await prisma.adminLog.create({
      data: {
        adminId: order.userId,
        action: 'PAYMENT_COMPLETED',
        details: JSON.stringify({
          orderId: order.id,
          paymentMethod: 'paypal',
          amount: order.totalAmount,
          currency: order.currency,
          productId: order.productId,
          paypalCaptureId: captureId,
          paypalOrderId: orderId
        }),
        ipAddress: 'webhook'
      }
    });

    console.log(`PayPal payment completed for order: ${order.id}`);

  } catch (error) {
    console.error('Error handling PayPal payment completion:', error);
  }
}

async function handlePaymentDenied(resource: any) {
  try {
    const captureId = resource.id;
    const orderId = resource.supplementary_data?.related_ids?.order_id;
    
    if (!orderId) {
      console.error('No order ID found in PayPal denied event');
      return;
    }

    // Update order status to failed
    await prisma.marketplaceOrder.updateMany({
      where: { 
        paymentId: orderId 
      },
      data: { 
        status: 'CANCELLED',
        updatedAt: new Date()
      }
    });

    console.log(`PayPal payment denied for order: ${orderId}`);

  } catch (error) {
    console.error('Error handling PayPal payment denial:', error);
  }
}

async function handleOrderCompleted(resource: any) {
  try {
    const orderId = resource.id;
    
    console.log(`PayPal order completed: ${orderId}`);
    
    // Additional processing if needed
    
  } catch (error) {
    console.error('Error handling PayPal order completion:', error);
  }
}
