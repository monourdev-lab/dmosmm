'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, CreditCard, Shield, Clock } from 'lucide-react';
import CheckoutForm from '@/components/payments/CheckoutForm';

interface Product {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  price: number;
  currency: string;
  deliveryTime: string;
  deliveryTimeAr: string;
  image?: string;
  category: {
    nameAr: string;
  };
}

export default function CheckoutPage() {
  const router = useRouter();
  const params = useParams();
  const { data: session } = useSession();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (params.productId) {
      fetchProduct();
    }
  }, [params.productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/marketplace/products/${params.productId}`);
      
      if (!response.ok) {
        throw new Error('Product not found');
      }

      const data = await response.json();
      setProduct(data.product);
    } catch (error) {
      console.error('Error fetching product:', error);
      setError('فشل في تحميل بيانات المنتج');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(price);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 text-lg mb-4">{error || 'المنتج غير موجود'}</div>
        <button 
          onClick={() => router.push('/marketplace')}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          العودة للسوق
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => router.push(`/marketplace/product/${product.id}`)}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          العودة للمنتج
        </button>
        <h1 className="text-2xl font-bold text-gray-900">إتمام الشراء</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Order Summary */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">ملخص الطلب</h2>
            
            <div className="flex gap-4 pb-4 border-b border-gray-200">
              <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.nameAr}
                    className="w-full h-full object-cover rounded-lg"
                  />
                ) : (
                  <div className="text-2xl text-gray-400">📦</div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-gray-900">{product.nameAr}</h3>
                <p className="text-sm text-gray-600">{product.category.nameAr}</p>
                <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                  <Clock className="w-4 h-4" />
                  <span>{product.deliveryTimeAr}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">السعر</span>
                <span className="font-medium">{formatPrice(product.price, product.currency)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">الكمية</span>
                <span className="font-medium">1</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">الرسوم</span>
                <span className="font-medium text-green-600">مجاني</span>
              </div>
              <div className="border-t border-gray-200 pt-3 flex justify-between">
                <span className="font-bold text-gray-900">الإجمالي</span>
                <span className="font-bold text-xl text-blue-600">
                  {formatPrice(product.price, product.currency)}
                </span>
              </div>
            </div>
          </div>

          {/* Security Notice */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-green-800 mb-1">دفع آمن ومحمي</h4>
                <p className="text-sm text-green-700">
                  جميع المعاملات محمية بتشفير SSL ومعايير الأمان العالمية
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Payment Form */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-4">
              <CreditCard className="w-5 h-5 text-blue-600" />
              <h2 className="text-xl font-bold text-gray-900">معلومات الدفع</h2>
            </div>

            {session ? (
              <CheckoutForm
                product={{
                  id: product.id,
                  name: product.name,
                  nameAr: product.nameAr,
                  price: product.price,
                  currency: product.currency,
                  image: product.image
                }}
                quantity={1}
                onClose={() => router.push('/marketplace')}
              />
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">يجب تسجيل الدخول لإتمام الشراء</p>
                <button
                  onClick={() => router.push('/auth/signin')}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
                >
                  تسجيل الدخول
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-red-800 text-sm">{error}</p>
              <button 
                onClick={() => setError(null)}
                className="text-red-600 hover:text-red-800 text-xs mt-2 underline"
              >
                إغلاق
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
