'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import PaymentMethodSelector from './PaymentMethodSelector';
import { 
  CreditCard, 
  Building2, 
  Bitcoin, 
  Loader2,
  AlertCircle,
  CheckCircle,
  Copy,
  ExternalLink,
  Clock
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  currency: string;
  image?: string;
}

interface CheckoutFormProps {
  product: Product;
  quantity: number;
  finalAmount?: number;
  discount?: number;
  couponId?: string;
  onClose?: () => void;
}

interface PaymentMethod {
  id: string;
  name: string;
  nameAr: string;
}

export default function CheckoutForm({ product, quantity, finalAmount, discount, couponId, onClose }: CheckoutFormProps) {
  const router = useRouter();
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [step, setStep] = useState<'select' | 'processing' | 'instructions' | 'success'>('select');

  const totalAmount = finalAmount ?? (product.price * quantity);

  const handleMethodSelect = (method: PaymentMethod) => {
    setSelectedMethod(method.id);
    setError(null);
  };

  const handlePayment = async () => {
    if (!selectedMethod) {
      setError('يرجى اختيار طريقة الدفع');
      return;
    }

    setIsProcessing(true);
    setError(null);
    setStep('processing');

    try {
      let endpoint = '';
      
      switch (selectedMethod) {
        case 'stripe':
          endpoint = '/api/payments/create-payment-intent';
          break;
        case 'paypal':
          endpoint = '/api/payments/paypal/create-order';
          break;
        case 'bank_transfer':
          endpoint = '/api/payments/bank-transfer/create';
          break;
        case 'crypto':
          endpoint = '/api/payments/crypto/create';
          break;
        default:
          throw new Error('طريقة دفع غير مدعومة');
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: product.id,
          quantity,
          currency: product.currency,
          finalAmount: totalAmount,
          discount,
          couponId,
          ...(selectedMethod === 'crypto' && { cryptocurrency: 'BTC' }) // Default to BTC
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || data.message || 'حدث خطأ أثناء المعالجة');
      }

      setPaymentData(data.data);

      // Handle different payment methods
      switch (selectedMethod) {
        case 'stripe':
          // Redirect to Stripe checkout or handle client-side
          if (data.data.clientSecret) {
            // You would typically integrate Stripe Elements here
            setStep('instructions');
          }
          break;
        
        case 'paypal':
          if (data.data.approveUrl) {
            // Redirect to PayPal for approval
            window.location.href = data.data.approveUrl;
            return;
          }
          break;
        
        case 'bank_transfer':
        case 'crypto':
          setStep('instructions');
          break;
        
        default:
          throw new Error('طريقة دفع غير مدعومة');
      }

    } catch (error: any) {
      setError(error.message || 'حدث خطأ أثناء المعالجة');
      setStep('select');
    } finally {
      setIsProcessing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    // You could show a toast notification here
  };

  const renderPaymentInstructions = () => {
    if (!paymentData) return null;

    switch (selectedMethod) {
      case 'bank_transfer':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <Building2 className="w-16 h-16 text-blue-600 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">تعليمات التحويل البنكي</h3>
              <p className="text-gray-600">قم بإجراء التحويل البنكي باستخدام المعلومات أدناه</p>
            </div>

            <div className="bg-gray-50 rounded-lg p-6">
              <h4 className="font-semibold text-gray-900 mb-4">معلومات البنك:</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">اسم البنك:</span>
                  <span className="font-medium">{paymentData.bankDetails.bankName}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">اسم الحساب:</span>
                  <span className="font-medium">{paymentData.bankDetails.accountName}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">رقم الحساب:</span>
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <span className="font-mono">{paymentData.bankDetails.accountNumber}</span>
                    <button 
                      onClick={() => copyToClipboard(paymentData.bankDetails.accountNumber)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {paymentData.bankDetails.iban && (
                  <div className="flex justify-between items-center py-2 border-b border-gray-200">
                    <span className="text-gray-600">IBAN:</span>
                    <div className="flex items-center space-x-2 space-x-reverse">
                      <span className="font-mono">{paymentData.bankDetails.iban}</span>
                      <button 
                        onClick={() => copyToClipboard(paymentData.bankDetails.iban)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
                <div className="flex justify-between items-center py-2 border-b border-gray-200">
                  <span className="text-gray-600">المبلغ:</span>
                  <span className="font-semibold text-lg text-green-600">
                    ${totalAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-gray-600">رقم المرجع:</span>
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <span className="font-mono text-sm bg-yellow-100 px-2 py-1 rounded">
                      {paymentData.order.referenceNumber}
                    </span>
                    <button 
                      onClick={() => copyToClipboard(paymentData.order.referenceNumber)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-semibold text-blue-900 mb-2">خطوات التحويل:</h4>
              <ol className="list-decimal list-inside space-y-1 text-sm text-blue-800">
                {paymentData.instructions.steps.map((step: string, index: number) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="text-center">
              <p className="text-sm text-gray-600 mb-4">
                بعد إتمام التحويل، يرجى إرسال صورة من الإيصال إلى الدعم الفني
              </p>
              <div className="flex justify-center space-x-4 space-x-reverse">
                <a 
                  href={`mailto:${paymentData.supportInfo.email}`}
                  className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <ExternalLink className="w-4 h-4 ml-2" />
                  إرسال إيميل
                </a>
                <a 
                  href={`https://wa.me/${paymentData.supportInfo.whatsapp.replace('+', '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  واتساب
                </a>
              </div>
            </div>
          </div>
        );

      case 'crypto':
        return (
          <div className="space-y-6">
            <div className="text-center">
              <Bitcoin className="w-16 h-16 text-orange-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">دفع بالعملة المشفرة</h3>
              <p className="text-gray-600">أرسل المبلغ المطلوب بالضبط إلى العنوان أدناه</p>
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
              <div className="text-center mb-4">
                <div className="inline-flex items-center px-3 py-1 bg-orange-100 rounded-full">
                  <Bitcoin className="w-4 h-4 text-orange-600 ml-1" />
                  <span className="font-medium text-orange-900">
                    {paymentData.payment.cryptocurrency.name}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    المبلغ المطلوب:
                  </label>
                  <div className="flex items-center justify-between bg-white border border-gray-300 rounded-lg px-3 py-2">
                    <span className="font-mono text-lg">
                      {paymentData.payment.cryptoAmount} {paymentData.payment.cryptocurrency.symbol}
                    </span>
                    <button 
                      onClick={() => copyToClipboard(paymentData.payment.cryptoAmount)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    عنوان المحفظة:
                  </label>
                  <div className="flex items-center justify-between bg-white border border-gray-300 rounded-lg px-3 py-2">
                    <span className="font-mono text-sm break-all">
                      {paymentData.payment.walletAddress}
                    </span>
                    <button 
                      onClick={() => copyToClipboard(paymentData.payment.walletAddress)}
                      className="text-blue-600 hover:text-blue-800 flex-shrink-0 mr-2"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    الشبكة:
                  </label>
                  <div className="bg-white border border-gray-300 rounded-lg px-3 py-2">
                    <span className="font-medium">{paymentData.payment.network}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <h4 className="font-semibold text-red-900 mb-2 flex items-center">
                <AlertCircle className="w-4 h-4 ml-1" />
                تحذيرات مهمة:
              </h4>
              <ul className="list-disc list-inside space-y-1 text-sm text-red-800">
                {paymentData.instructions.warnings.map((warning: any, index: number) => (
                  <li key={index}>{warning.ar}</li>
                ))}
              </ul>
            </div>

            <div className="text-center">
              <div className="flex items-center justify-center text-sm text-gray-600 mb-4">
                <Clock className="w-4 h-4 ml-1" />
                سيتم تأكيد الدفع خلال 10-60 دقيقة
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {step === 'select' && (
        <div className="space-y-6">
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">تأكيد الطلب</h2>
            
            <div className="flex items-center space-x-4 space-x-reverse mb-6">
              {product.image && (
                <img 
                  src={product.image} 
                  alt={product.nameAr}
                  className="w-16 h-16 object-cover rounded-lg"
                />
              )}
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">{product.nameAr}</h3>
                <p className="text-sm text-gray-600">الكمية: {quantity}</p>
                <p className="text-lg font-semibold text-green-600">
                  ${totalAmount.toFixed(2)} {product.currency}
                </p>
              </div>
            </div>

            <PaymentMethodSelector
              selectedMethod={selectedMethod}
              onMethodSelect={handleMethodSelect}
              amount={totalAmount}
              currency={product.currency}
            />

            {error && (
              <div className="mt-4 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 ml-2" />
                <span className="text-red-700">{error}</span>
              </div>
            )}

            <div className="flex justify-between items-center mt-6">
              <button
                onClick={onClose}
                className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              >
                إلغاء
              </button>
              <button
                onClick={handlePayment}
                disabled={!selectedMethod || isProcessing}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
              >
                {isProcessing && <Loader2 className="w-4 h-4 animate-spin ml-2" />}
                {isProcessing ? 'جاري المعالجة...' : 'المتابعة للدفع'}
              </button>
            </div>
          </div>
        </div>
      )}

      {step === 'processing' && (
        <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">جاري معالجة طلبك</h3>
          <p className="text-gray-600">يرجى الانتظار، لا تقم بإغلاق هذه الصفحة</p>
        </div>
      )}

      {step === 'instructions' && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          {renderPaymentInstructions()}
          
          <div className="flex justify-center mt-8">
            <button
              onClick={() => router.push('/dashboard/billing')}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              الذهاب إلى لوحة التحكم
            </button>
          </div>
        </div>
      )}

      {step === 'success' && (
        <div className="bg-white border border-gray-200 rounded-lg p-8 text-center">
          <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">تم الدفع بنجاح!</h3>
          <p className="text-gray-600 mb-6">شكراً لك، تم تأكيد دفعتك وسيتم معالجة طلبك قريباً</p>
          <button
            onClick={() => router.push('/dashboard/billing')}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            عرض تاريخ الطلبات
          </button>
        </div>
      )}
    </div>
  );
}
