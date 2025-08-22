'use client';

import { useState } from 'react';
import { CreditCard, Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface MockPaymentFormProps {
  productId: string;
  quantity?: number;
  currency?: string;
  onSuccess?: (paymentIntentId: string, orderId: string) => void;
  onError?: (error: string) => void;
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
  amount: number;
}

export default function MockPaymentForm({
  productId,
  quantity = 1,
  currency = 'usd',
  onSuccess,
  onError,
  orderDetails,
  amount
}: MockPaymentFormProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'succeeded' | 'failed'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<'success' | 'card_declined' | 'insufficient_funds'>('success');

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    setIsProcessing(true);
    setPaymentStatus('processing');
    setErrorMessage(null);

    // Simulate payment processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    try {
      // Simulate different payment scenarios
      if (selectedScenario === 'success') {
        // Simulate successful payment
        const mockPaymentIntentId = `pi_mock_${Date.now()}_success`;
        
        // Call the webhook simulation endpoint
        await fetch('/api/payments/mock-webhook', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paymentIntentId: mockPaymentIntentId,
            orderId: orderDetails.id,
            eventType: 'payment_intent.succeeded'
          })
        });

        setPaymentStatus('succeeded');
        onSuccess?.(mockPaymentIntentId, orderDetails.id);
      } else {
        // Simulate payment failure
        const errorMessages = {
          card_declined: 'تم رفض البطاقة. يرجى استخدام بطاقة أخرى.',
          insufficient_funds: 'رصيد غير كافي في البطاقة.',
        };
        
        throw new Error(errorMessages[selectedScenario]);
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
        <p className="text-sm text-green-600 mt-3">
          💡 هذا مدفوع تجريبي - لم يتم خصم أي مبلغ حقيقي
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      {/* Development Notice */}
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-5 h-5 text-blue-500" />
          <h3 className="font-medium text-blue-800">وضع التطوير - دفع تجريبي</h3>
        </div>
        <p className="text-blue-700 text-sm">
          نظام الدفع يعمل في وضع المحاكاة. لن يتم خصم أي مبالغ حقيقية.
        </p>
      </div>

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

      {/* Mock Payment Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Payment Scenario Selector (Development Only) */}
        <div className="border-2 border-dashed border-orange-300 rounded-lg p-4 bg-orange-50">
          <label className="block text-sm font-medium text-orange-800 mb-2">
            💻 سيناريو الاختبار (للتطوير فقط)
          </label>
          <select
            value={selectedScenario}
            onChange={(e) => setSelectedScenario(e.target.value as any)}
            className="w-full p-2 border border-orange-300 rounded-lg bg-white text-sm"
            disabled={isProcessing}
          >
            <option value="success">✅ دفع ناجح</option>
            <option value="card_declined">❌ رفض البطاقة</option>
            <option value="insufficient_funds">💳 رصيد غير كافي</option>
          </select>
        </div>

        {/* Mock Card Form */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <CreditCard className="inline w-4 h-4 ml-1" />
            معلومات البطاقة (تجريبية)
          </label>
          
          <div className="space-y-3">
            <input
              type="text"
              placeholder="1234 5678 9012 3456"
              className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50"
              disabled
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="MM/YY"
                className="p-3 border border-gray-300 rounded-lg bg-gray-50"
                disabled
              />
              <input
                type="text"
                placeholder="CVC"
                className="p-3 border border-gray-300 rounded-lg bg-gray-50"
                disabled
              />
            </div>
          </div>
          
          <p className="text-xs text-gray-500 mt-2">
            البيانات أعلاه للعرض فقط ولن يتم استخدامها
          </p>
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
          disabled={isProcessing || paymentStatus === 'processing'}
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
            : `دفع تجريبي ${amount.toFixed(2)} $`
          }
        </button>
      </form>

      {/* Development Info */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium text-gray-900 mb-2">معلومات التطوير:</h4>
        <ul className="text-sm text-gray-700 space-y-1">
          <li>• هذا نموذج دفع تجريبي للاختبار والتطوير</li>
          <li>• لن يتم خصم أي مبالغ حقيقية</li>
          <li>• يمكنك تجربة سيناريوهات مختلفة من القائمة أعلاه</li>
          <li>• لتفعيل الدفع الحقيقي، أضف مفاتيح Stripe إلى ملف البيئة</li>
        </ul>
      </div>

      {/* Security Notice */}
      <div className="mt-4 text-center">
        <p className="text-xs text-gray-500">
          🔒 نظام آمن ومحمي • وضع التطوير نشط
        </p>
      </div>
    </div>
  );
}
