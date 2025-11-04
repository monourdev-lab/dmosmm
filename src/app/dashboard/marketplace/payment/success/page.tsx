'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, Package, ArrowRight, Home, Receipt } from 'lucide-react';
import LoadingSpinner from '@/components/LoadingSpinner';

interface OrderDetails {
  id: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  product: {
    name: string;
    nameAr: string;
    image?: string;
  };
  quantity: number;
  paymentIntentId: string;
}

// Component that uses useSearchParams
function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(true);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  const paymentIntentId = searchParams?.get('payment_intent');
  const paymentIntentClientSecret = searchParams?.get('payment_intent_client_secret');

  useEffect(() => {
    async function fetchOrderDetails() {
      if (!paymentIntentId) {
        setError('لم يتم العثور على معرف الدفع');
        setIsLoading(false);
        return;
      }

      try {
        const response = await fetch(`/api/orders/by-payment-intent/${paymentIntentId}`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();

        if (!data.success) {
          throw new Error(data.error || 'فشل في جلب تفاصيل الطلب');
        }

        setOrderDetails(data.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'خطأ في جلب تفاصيل الطلب');
      } finally {
        setIsLoading(false);
      }
    }

    fetchOrderDetails();
  }, [paymentIntentId]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner message="جاري تأكيد الدفع..." />
      </div>
    );
  }

  if (error || !orderDetails) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="text-red-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          
          <h1 className="text-xl font-bold text-gray-900 mb-4">خطأ في تأكيد الدفع</h1>
          <p className="text-gray-600 mb-8">
            {error || 'لم يتم العثور على تفاصيل الطلب. يرجى المحاولة مرة أخرى أو التواصل مع الدعم الفني.'}
          </p>
          
          <div className="space-y-3">
            <Link 
              href="/dashboard/marketplace"
              className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
            >
              <Home className="w-4 h-4" />
              العودة إلى السوق
            </Link>
            
            <Link 
              href="/contact"
              className="w-full border border-gray-300 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
            >
              تواصل مع الدعم
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-2xl mx-auto px-4">
        {/* Success Header */}
        <div className="bg-white rounded-lg shadow-lg p-8 text-center mb-8">
          <div className="text-green-500 mb-6">
            <CheckCircle className="w-20 h-20 mx-auto" />
          </div>
          
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            تم الدفع بنجاح! 🎉
          </h1>
          
          <p className="text-gray-600 text-lg mb-6">
            شكراً لك على ثقتك بنا. تم تأكيد طلبك وستتم معالجته قريباً.
          </p>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-green-800 font-medium">
              رقم الطلب: {orderDetails.id}
            </p>
            <p className="text-green-700 text-sm mt-1">
              تاريخ الطلب: {new Date(orderDetails.createdAt).toLocaleDateString('ar-EG')}
            </p>
          </div>
        </div>

        {/* Order Details */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
            <Package className="w-5 h-5" />
            تفاصيل الطلب
          </h2>

          <div className="border rounded-lg p-6 bg-gray-50">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="font-semibold text-gray-900 mb-1">
                  {orderDetails.product.nameAr}
                </h3>
                <p className="text-gray-600">
                  الكمية: {orderDetails.quantity}
                </p>
              </div>
              
              <div className="text-left">
                <p className="text-lg font-bold text-gray-900">
                  ${orderDetails.totalAmount.toFixed(2)}
                </p>
                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                  orderDetails.status === 'COMPLETED' 
                    ? 'bg-green-100 text-green-800'
                    : orderDetails.status === 'PENDING'
                    ? 'bg-yellow-100 text-yellow-800'
                    : orderDetails.status === 'PROCESSING'
                    ? 'bg-blue-100 text-blue-800'
                    : orderDetails.status === 'REFUNDED'
                    ? 'bg-gray-100 text-gray-800'
                    : orderDetails.status === 'CANCELLED'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-blue-100 text-blue-800'
                }`}>
                  {orderDetails.status === 'COMPLETED' ? 'مكتمل' :
                   orderDetails.status === 'PENDING' ? 'في الانتظار' :
                   orderDetails.status === 'PROCESSING' ? 'قيد المعالجة' :
                   orderDetails.status === 'REFUNDED' ? 'مسترد' :
                   orderDetails.status === 'CANCELLED' ? 'ملغى' :
                   orderDetails.status}
                </span>
              </div>
            </div>

            {orderDetails.product.image && (
              <div className="mt-4">
                <img 
                  src={orderDetails.product.image} 
                  alt={orderDetails.product.nameAr}
                  className="w-20 h-20 object-cover rounded-lg"
                />
              </div>
            )}
          </div>
        </div>

        {/* Next Steps */}
        <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">الخطوات التالية</h2>
          
          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                1
              </div>
              <div>
                <h3 className="font-medium text-gray-900">تأكيد الطلب</h3>
                <p className="text-gray-600 text-sm">
                  سيتم مراجعة طلبك من قبل فريقنا والتأكد من توفر المنتج.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                2
              </div>
              <div>
                <h3 className="font-medium text-gray-900">التواصل معك</h3>
                <p className="text-gray-600 text-sm">
                  سيتواصل معك فريق المبيعات لتنسيق عملية التسليم أو الاستلام.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                3
              </div>
              <div>
                <h3 className="font-medium text-gray-900">استلام المنتج</h3>
                <p className="text-gray-600 text-sm">
                  ستحصل على منتجك وفقاً للاتفاق المبرم مع فريق المبيعات.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-4">
          <Link 
            href="/dashboard/marketplace"
            className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
          >
            <ArrowRight className="w-4 h-4" />
            متابعة التسوق
          </Link>
          
          <Link 
            href="/profile/orders"
            className="flex-1 border border-gray-300 text-gray-700 py-3 px-6 rounded-lg hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
          >
            <Receipt className="w-4 h-4" />
            عرض طلباتي
          </Link>
        </div>

        {/* Contact Info */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6 text-center">
          <h3 className="font-semibold text-blue-900 mb-2">هل تحتاج مساعدة؟</h3>
          <p className="text-blue-800 text-sm mb-4">
            إذا كان لديك أي استفسارات حول طلبك، لا تتردد في التواصل معنا.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-2 justify-center text-sm">
            <span className="text-blue-700">📧 support@dmosmm.com</span>
            <span className="text-blue-700">📱 +966 XX XXX XXXX</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main page component with Suspense boundary
export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner message="جاري تحميل الصفحة..." />
      </div>
    }>
      <PaymentSuccessContent />
    </Suspense>
  );
}