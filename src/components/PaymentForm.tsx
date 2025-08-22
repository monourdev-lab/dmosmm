'use client';

import { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  Elements,
  CardElement,
  useStripe,
  useElements,
  PaymentElement
} from '@stripe/react-stripe-js';
import { CreditCard, Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import LoadingSpinner from './LoadingSpinner';
import MockPaymentForm from './MockPaymentForm';

// Initialize Stripe (only if keys are available)
const stripePromise = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY 
  ? loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)
  : null;

// Check if Stripe is configured
const isStripeConfigured = () => {
  return !!(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
};

interface PaymentFormProps {
  productId: string;
  quantity?: number;
  currency?: string;
  amount?: number; // Allow amount to be passed directly
  onSuccess?: (paymentIntentId: string, orderId: string) => void;
  onError?: (error: string) => void;
}

interface PaymentFormContentProps extends PaymentFormProps {
  clientSecret: string;
  amount: number;
  orderDetails: {
    id: string;
    product: {
      name: string;
      nameAr: string;
      image?: string;
    };
    quantity: number;
    totalAmount: number;
  };
}

// Main Payment Form Component
export default function PaymentForm({ 
  productId, 
  quantity = 1, 
  currency = 'usd',
  amount: propAmount,
  onSuccess,
  onError 
}: PaymentFormProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [amount, setAmount] = useState(0);
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  // Create payment intent on component mount
  useEffect(() => {
    async function createPaymentIntent() {
      try {
        setIsLoading(true);
        
        const response = await fetch('/api/payments/create-payment-intent', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            productId,
            quantity,
            currency
          }),
        });

        const data = await response.json();

        if (!data.success) {
          throw new Error(data.error || data.message || 'Failed to create payment intent');
        }

        setClientSecret(data.data.clientSecret);
        setAmount(propAmount || data.data.amount); // Use prop amount if provided
        setOrderDetails(data.data.order);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'خطأ في إنشاء الدفع';
        setError(errorMessage);
        onError?.(errorMessage);
      } finally {
        setIsLoading(false);
      }
    }

    createPaymentIntent();
  }, [productId, quantity, currency, onError]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <LoadingSpinner message="جاري تحضير الدفع..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center gap-3 mb-2">
          <XCircle className="w-5 h-5 text-red-500" />
          <h3 className="text-red-800 font-medium">خطأ في الدفع</h3>
        </div>
        <p className="text-red-700 text-sm">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          المحاولة مرة أخرى
        </button>
      </div>
    );
  }

  // Use mock payment form if Stripe is not configured
  if (!isStripeConfigured()) {
    return (
      <MockPaymentForm
        productId={productId}
        quantity={quantity}
        currency={currency}
        onSuccess={onSuccess}
        onError={onError}
        orderDetails={orderDetails}
        amount={amount}
      />
    );
  }

  if (!clientSecret) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-yellow-500" />
          <p className="text-yellow-800">لم يتم إنشاء الدفع بعد. يرجى المحاولة مرة أخرى.</p>
        </div>
      </div>
    );
  }

  const stripeOptions = {
    clientSecret,
    appearance: {
      theme: 'stripe' as const,
      variables: {
        colorPrimary: '#3b82f6',
        colorBackground: '#ffffff',
        colorText: '#374151',
        colorDanger: '#ef4444',
        borderRadius: '8px',
      },
    },
    locale: 'ar' as const,
  };

  return (
    <Elements stripe={stripePromise} options={stripeOptions}>
      <PaymentFormContent
        productId={productId}
        quantity={quantity}
        currency={currency}
        clientSecret={clientSecret}
        amount={amount}
        orderDetails={orderDetails}
        onSuccess={onSuccess}
        onError={onError}
      />
    </Elements>
  );
}

// Payment Form Content (inside Elements provider)
function PaymentFormContent({
  clientSecret,
  amount,
  orderDetails,
  onSuccess,
  onError
}: PaymentFormContentProps) {
  const stripe = useStripe();
  const elements = useElements();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'succeeded' | 'failed'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');
    setErrorMessage(null);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/marketplace/payment/success`,
        },
        redirect: 'if_required',
      });

      if (error) {
        throw new Error(error.message);
      }

      if (paymentIntent?.status === 'succeeded') {
        setPaymentStatus('succeeded');
        onSuccess?.(paymentIntent.id, orderDetails.id);
      } else if (paymentIntent?.status === 'requires_action') {
        // Handle 3D Secure or other authentication
        setPaymentStatus('processing');
      } else {
        throw new Error('Payment was not completed');
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'خطأ في معالجة الدفع';
      setErrorMessage(errorMsg);
      setPaymentStatus('failed');
      onError?.(errorMsg);
    } finally {
      setIsProcessing(false);
    }
  };

  if (paymentStatus === 'succeeded') {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
        <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-green-800 mb-2">
          تم الدفع بنجاح! 🎉
        </h3>
        <p className="text-green-700">
          تم تأكيد طلبك وسيتم التواصل معك قريباً لتسليم المنتج.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Order Summary */}
      <div className="mb-6 p-4 bg-gray-50 rounded-lg">
        <h3 className="font-medium text-gray-900 mb-3">ملخص الطلب</h3>
        <div className="flex justify-between items-center mb-2">
          <span className="text-gray-600">{orderDetails.product.nameAr}</span>
          <span className="font-medium">${amount.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center text-sm text-gray-500">
          <span>الكمية: {orderDetails.quantity}</span>
          <span>المجموع: ${orderDetails.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      {/* Payment Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CreditCard className="inline w-4 h-4 ml-1" />
            معلومات الدفع
          </label>
          
          <div className="border border-gray-300 rounded-lg p-4 bg-white">
            <PaymentElement 
              options={{
                layout: 'tabs',
              }}
            />
          </div>
        </div>

        {errorMessage && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center gap-2">
              <XCircle className="w-4 h-4 text-red-500" />
              <span className="text-red-700 text-sm">{errorMessage}</span>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={!stripe || isProcessing || paymentStatus === 'processing'}
          className={`w-full py-3 px-6 rounded-lg font-medium transition-colors ${
            isProcessing || paymentStatus === 'processing'
              ? 'bg-gray-400 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700'
          } text-white flex items-center justify-center gap-2`}
        >
          {(isProcessing || paymentStatus === 'processing') && (
            <Loader2 className="w-4 h-4 animate-spin" />
          )}
          {isProcessing || paymentStatus === 'processing' 
            ? 'جاري المعالجة...' 
            : `دفع ${amount.toFixed(2)} $`
          }
        </button>
      </form>

      {/* Security Notice */}
      <div className="mt-6 text-center">
        <p className="text-xs text-gray-500">
          🔒 معاملتك آمنة ومحمية بواسطة Stripe
        </p>
      </div>
    </div>
  );
}
