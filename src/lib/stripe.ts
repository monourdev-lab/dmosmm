import Stripe from 'stripe';
import { mockPaymentService, isStripeConfigured, developmentUtils, type MockPaymentIntent, type MockCustomer } from './mockPayment';

// Server-side Stripe instance (only if configured)
export const stripe = isStripeConfigured() 
  ? new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2025-07-30.basil',
      typescript: true,
    })
  : null;

// Log environment status on import
if (typeof window === 'undefined') { // Only on server side
  developmentUtils.checkEnvironment();
}

// Stripe configuration
export const stripeConfig = {
  // Public key for client-side operations
  publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!,
  
  // Currency settings
  defaultCurrency: 'usd',
  supportedCurrencies: ['usd', 'eur', 'sar'], // Saudi Riyal for local market
  
  // Payment method types
  paymentMethods: [
    'card',
    'alipay',
    'ideal',
    // Add more as needed
  ],
  
  // Webhook configuration
  webhookSecret: process.env.STRIPE_WEBHOOK_SECRET!,
};

// Currency conversion rates (you might want to use a real-time API for this)
const currencyRates: Record<string, number> = {
  'usd': 1,
  'eur': 0.85,
  'sar': 3.75, // 1 USD = 3.75 SAR (approximate)
};

// Convert amount between currencies
export function convertCurrency(amount: number, from: string, to: string): number {
  if (from === to) return amount;
  
  const usdAmount = amount / currencyRates[from.toLowerCase()];
  return Math.round(usdAmount * currencyRates[to.toLowerCase()]);
}

// Format currency for display
export function formatCurrency(amount: number, currency: string = 'usd'): string {
  const formatters: Record<string, Intl.NumberFormat> = {
    'usd': new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }),
    'eur': new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }),
    'sar': new Intl.NumberFormat('ar-SA', { style: 'currency', currency: 'SAR' }),
  };
  
  return formatters[currency.toLowerCase()]?.format(amount / 100) || `${amount / 100} ${currency.toUpperCase()}`;
}

// Create payment intent for marketplace orders
export async function createPaymentIntent(params: {
  amount: number;
  currency: string;
  orderId: string;
  customerId?: string;
  description?: string;
  metadata?: Record<string, string>;
}): Promise<Stripe.PaymentIntent | MockPaymentIntent> {
  try {
    // Use mock payment service if Stripe is not configured
    if (!isStripeConfigured() || !stripe) {
      console.log('🔄 Using mock payment service (Stripe not configured)');
      return await mockPaymentService.createPaymentIntent(params);
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(params.amount * 100), // Convert to cents
      currency: params.currency.toLowerCase(),
      customer: params.customerId,
      description: params.description || `Order payment for order ${params.orderId}`,
      metadata: {
        orderId: params.orderId,
        ...params.metadata,
      },
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return paymentIntent;
  } catch (error) {
    console.error('Error creating payment intent:', error);
    throw new Error('Failed to create payment intent');
  }
}

// Create or get Stripe customer
export async function createOrGetCustomer(params: {
  email: string;
  name: string;
  userId: string;
}): Promise<Stripe.Customer | MockCustomer> {
  try {
    // Use mock payment service if Stripe is not configured
    if (!isStripeConfigured() || !stripe) {
      console.log('👤 Using mock customer service (Stripe not configured)');
      return await mockPaymentService.createOrGetCustomer(params);
    }

    // First, try to find existing customer by email
    const existingCustomers = await stripe.customers.list({
      email: params.email,
      limit: 1,
    });

    if (existingCustomers.data.length > 0) {
      return existingCustomers.data[0];
    }

    // Create new customer if not found
    const customer = await stripe.customers.create({
      email: params.email,
      name: params.name,
      metadata: {
        userId: params.userId,
      },
    });

    return customer;
  } catch (error) {
    console.error('Error creating/getting customer:', error);
    throw new Error('Failed to process customer');
  }
}

// Confirm payment intent
export async function confirmPaymentIntent(
  paymentIntentId: string,
  paymentMethodId?: string
): Promise<Stripe.PaymentIntent> {
  try {
    if (!stripe) {
      throw new Error('Stripe not configured');
    }

    const confirmParams: Stripe.PaymentIntentConfirmParams = {
      return_url: `${process.env.NEXT_PUBLIC_APP_URL}/marketplace/payment/success`,
    };

    if (paymentMethodId) {
      confirmParams.payment_method = paymentMethodId;
    }

    const paymentIntent = await stripe.paymentIntents.confirm(
      paymentIntentId,
      confirmParams
    );

    return paymentIntent;
  } catch (error) {
    console.error('Error confirming payment intent:', error);
    throw new Error('Failed to confirm payment');
  }
}

// Retrieve payment intent
export async function retrievePaymentIntent(
  paymentIntentId: string
): Promise<Stripe.PaymentIntent> {
  try {
    if (!stripe) {
      throw new Error('Stripe not configured');
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    return paymentIntent;
  } catch (error) {
    console.error('Error retrieving payment intent:', error);
    throw new Error('Payment not found');
  }
}

// Create refund
export async function createRefund(params: {
  paymentIntentId: string;
  amount?: number; // Optional partial refund amount in cents
  reason?: string;
  metadata?: Record<string, string>;
}): Promise<Stripe.Refund> {
  try {
    if (!stripe) {
      throw new Error('Stripe not configured');
    }

    const refund = await stripe.refunds.create({
      payment_intent: params.paymentIntentId,
      amount: params.amount,
      reason: params.reason as Stripe.RefundCreateParams.Reason,
      metadata: params.metadata,
    });

    return refund;
  } catch (error) {
    console.error('Error creating refund:', error);
    throw new Error('Failed to create refund');
  }
}

// Validate webhook signature
export function validateWebhookSignature(
  payload: string | Buffer,
  signature: string
): Stripe.Event {
  try {
    if (!stripe) {
      throw new Error('Stripe not configured');
    }

    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      stripeConfig.webhookSecret
    );
    return event;
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    throw new Error('Invalid webhook signature');
  }
}

// Handle different webhook events
export async function handleWebhookEvent(event: Stripe.Event): Promise<void> {
  console.log(`Processing webhook event: ${event.type}`);

  switch (event.type) {
    case 'payment_intent.succeeded':
      await handlePaymentSucceeded(event.data.object as Stripe.PaymentIntent);
      break;
    case 'payment_intent.payment_failed':
      await handlePaymentFailed(event.data.object as Stripe.PaymentIntent);
      break;
    case 'customer.created':
      await handleCustomerCreated(event.data.object as Stripe.Customer);
      break;
    case 'invoice.payment_succeeded':
      // Handle subscription payments if needed
      break;
    default:
      console.log(`Unhandled event type: ${event.type}`);
  }
}

// Handle successful payment
async function handlePaymentSucceeded(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  const orderId = paymentIntent.metadata?.orderId;
  if (!orderId) {
    console.error('No order ID in payment intent metadata');
    return;
  }

  // Update order status in database
  try {
    const { prisma } = await import('@/lib/prisma');
    
    await prisma.marketplaceOrder.update({
      where: { id: orderId },
      data: {
        status: 'CONFIRMED',
        paymentId: paymentIntent.id,
        updatedAt: new Date(),
      },
    });

    console.log(`Order ${orderId} marked as confirmed after successful payment`);
  } catch (error) {
    console.error('Error updating order after successful payment:', error);
  }
}

// Handle failed payment
async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent): Promise<void> {
  const orderId = paymentIntent.metadata?.orderId;
  if (!orderId) {
    console.error('No order ID in payment intent metadata');
    return;
  }

  // Update order status and handle failure
  try {
    const { prisma } = await import('@/lib/prisma');
    
    await prisma.marketplaceOrder.update({
      where: { id: orderId },
      data: {
        status: 'CANCELLED',
        notes: 'Payment failed - order cancelled',
        updatedAt: new Date(),
      },
    });

    console.log(`Order ${orderId} cancelled due to payment failure`);
  } catch (error) {
    console.error('Error updating order after payment failure:', error);
  }
}

// Handle new customer creation
async function handleCustomerCreated(customer: Stripe.Customer): Promise<void> {
  console.log(`New Stripe customer created: ${customer.id} (${customer.email})`);
  // You can add additional logic here, like updating user records
}

// Calculate platform fee (if you're taking a commission)
export function calculatePlatformFee(amount: number, feePercentage: number = 2.5): {
  platformFee: number;
  vendorAmount: number;
  stripeProcessingFee: number;
} {
  const stripeProcessingFee = Math.round(amount * 0.029 + 30); // Stripe's standard fee
  const platformFee = Math.round(amount * (feePercentage / 100));
  const vendorAmount = amount - stripeProcessingFee - platformFee;

  return {
    platformFee,
    vendorAmount: Math.max(0, vendorAmount),
    stripeProcessingFee,
  };
}

// Error handling for Stripe operations
export function handleStripeError(error: any): {
  message: string;
  type: string;
  code?: string;
} {
  if (error.type === 'StripeCardError') {
    return {
      message: 'Your card was declined. Please try another payment method.',
      type: 'card_error',
      code: error.code,
    };
  } else if (error.type === 'StripeInvalidRequestError') {
    return {
      message: 'Invalid payment request. Please try again.',
      type: 'invalid_request',
    };
  } else if (error.type === 'StripeAPIError') {
    return {
      message: 'Payment service temporarily unavailable. Please try again later.',
      type: 'api_error',
    };
  } else if (error.type === 'StripeConnectionError') {
    return {
      message: 'Network error. Please check your connection and try again.',
      type: 'connection_error',
    };
  } else if (error.type === 'StripeAuthenticationError') {
    return {
      message: 'Payment configuration error. Please contact support.',
      type: 'authentication_error',
    };
  } else {
    return {
      message: 'An unexpected error occurred. Please try again.',
      type: 'unknown_error',
    };
  }
}
