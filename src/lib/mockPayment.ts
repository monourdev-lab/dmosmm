// Mock payment service for development when Stripe account is not available
export interface MockPaymentIntent {
  id: string;
  client_secret: string;
  amount: number;
  currency: string;
  status: 'requires_payment_method' | 'requires_confirmation' | 'succeeded' | 'canceled';
  metadata?: Record<string, string>;
}

export interface MockCustomer {
  id: string;
  email: string;
  name: string;
  metadata?: Record<string, string>;
}

// Mock Stripe-like responses for development
class MockPaymentService {
  private paymentIntents: Map<string, MockPaymentIntent> = new Map();
  private customers: Map<string, MockCustomer> = new Map();

  // Create mock payment intent
  async createPaymentIntent(params: {
    amount: number;
    currency: string;
    orderId: string;
    customerId?: string;
    description?: string;
    metadata?: Record<string, string>;
  }): Promise<MockPaymentIntent> {
    const id = `pi_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const client_secret = `${id}_secret_mock`;

    const paymentIntent: MockPaymentIntent = {
      id,
      client_secret,
      amount: Math.round(params.amount * 100), // Convert to cents
      currency: params.currency.toLowerCase(),
      status: 'requires_payment_method',
      metadata: {
        orderId: params.orderId,
        ...params.metadata,
      },
    };

    this.paymentIntents.set(id, paymentIntent);

    console.log('🔄 Mock Payment Intent Created:', {
      id,
      amount: params.amount,
      currency: params.currency,
      orderId: params.orderId,
    });

    return paymentIntent;
  }

  // Create or get mock customer
  async createOrGetCustomer(params: {
    email: string;
    name: string;
    userId: string;
  }): Promise<MockCustomer> {
    // Check if customer exists
    const customersArray = Array.from(this.customers.entries());
    for (const [customerId, customer] of customersArray) {
      if (customer.email === params.email) {
        return customer;
      }
    }

    // Create new customer
    const id = `cus_mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const customer: MockCustomer = {
      id,
      email: params.email,
      name: params.name,
      metadata: {
        userId: params.userId,
      },
    };

    this.customers.set(id, customer);

    console.log('👤 Mock Customer Created:', {
      id,
      email: params.email,
      name: params.name,
    });

    return customer;
  }

  // Simulate payment confirmation
  async confirmPayment(paymentIntentId: string): Promise<MockPaymentIntent> {
    const paymentIntent = this.paymentIntents.get(paymentIntentId);
    
    if (!paymentIntent) {
      throw new Error('Payment intent not found');
    }

    // Simulate payment processing
    paymentIntent.status = 'succeeded';
    this.paymentIntents.set(paymentIntentId, paymentIntent);

    console.log('✅ Mock Payment Confirmed:', {
      id: paymentIntentId,
      status: 'succeeded',
      amount: paymentIntent.amount / 100,
    });

    return paymentIntent;
  }

  // Get payment intent
  getPaymentIntent(id: string): MockPaymentIntent | undefined {
    return this.paymentIntents.get(id);
  }

  // Simulate webhook event
  async simulateWebhookEvent(paymentIntentId: string, eventType: 'payment_intent.succeeded' | 'payment_intent.payment_failed' = 'payment_intent.succeeded') {
    const paymentIntent = this.paymentIntents.get(paymentIntentId);
    
    if (!paymentIntent) {
      throw new Error('Payment intent not found');
    }

    if (eventType === 'payment_intent.succeeded') {
      paymentIntent.status = 'succeeded';
    } else {
      paymentIntent.status = 'canceled';
    }

    console.log('🔔 Mock Webhook Event:', {
      event: eventType,
      paymentIntentId,
      status: paymentIntent.status,
    });

    return {
      type: eventType,
      data: {
        object: paymentIntent,
      },
    };
  }
}

// Export singleton instance
export const mockPaymentService = new MockPaymentService();

// Environment check helper
export const isStripeConfigured = (): boolean => {
  return !!(
    process.env.STRIPE_SECRET_KEY && 
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY &&
    process.env.STRIPE_WEBHOOK_SECRET
  );
};

// Mock error responses
export const mockStripeErrors = {
  cardDeclined: {
    type: 'card_error',
    code: 'card_declined',
    message: 'Your card was declined.',
  },
  insufficientFunds: {
    type: 'card_error',
    code: 'insufficient_funds',
    message: 'Your card has insufficient funds.',
  },
  expiredCard: {
    type: 'card_error',
    code: 'expired_card',
    message: 'Your card has expired.',
  },
};

// Development utilities
export const developmentUtils = {
  // Log current environment status
  checkEnvironment: () => {
    console.log('🔍 Payment Environment Check:');
    console.log('- Stripe Configured:', isStripeConfigured());
    console.log('- Environment:', process.env.NODE_ENV);
    console.log('- Using Mock Payments:', !isStripeConfigured());
    
    if (!isStripeConfigured()) {
      console.log('💡 To use real Stripe:');
      console.log('  1. Create Stripe account at https://stripe.com');
      console.log('  2. Get API keys from dashboard');
      console.log('  3. Add to .env.local:');
      console.log('     STRIPE_SECRET_KEY=sk_test_...');
      console.log('     NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...');
      console.log('     STRIPE_WEBHOOK_SECRET=whsec_...');
    }
  },

  // Simulate different payment outcomes
  simulatePaymentScenarios: {
    success: () => ({ success: true, mock: true }),
    cardDeclined: () => ({ success: false, error: mockStripeErrors.cardDeclined, mock: true }),
    insufficientFunds: () => ({ success: false, error: mockStripeErrors.insufficientFunds, mock: true }),
    expiredCard: () => ({ success: false, error: mockStripeErrors.expiredCard, mock: true }),
  },
};
