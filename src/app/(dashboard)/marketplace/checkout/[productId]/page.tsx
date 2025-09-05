'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { 
  ArrowLeft, 
  CreditCard, 
  Shield, 
  Clock, 
  Tag, 
  CheckCircle,
  Star,
  Package,
  Lock,
  Timer,
  AlertCircle,
  Gift,
  Sparkles,
  BadgeCheck,
  Users,
  TrendingUp,
  Zap
} from 'lucide-react';
import CheckoutForm from '@/components/payments/CheckoutForm';
import CouponInput from '@/components/CouponInput';
import { CouponApplication } from '@/lib/coupon-service';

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
  const [appliedCoupon, setAppliedCoupon] = useState<CouponApplication | null>(null);
  const [finalAmount, setFinalAmount] = useState<number>(0);
  const [quantity, setQuantity] = useState(1);
  const [currentStep, setCurrentStep] = useState(1);
  const [paymentStep, setPaymentStep] = useState<'payment' | 'processing' | 'success'>('payment');

  useEffect(() => {
    if (params?.productId) {
      fetchProduct();
    }
  }, [params?.productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/marketplace/products/${params?.productId}`);
      
      if (!response.ok) {
        throw new Error('Product not found');
      }

      const data = await response.json();
      setProduct(data.product);
      setFinalAmount(data.product.price);
    } catch (error) {
      console.error('Error fetching product:', error);
      setError('فشل في تحميل بيانات المنتج');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(price);
  };

  const handleCouponApplied = (application: CouponApplication) => {
    setAppliedCoupon(application);
    setFinalAmount(application.finalAmount);
  };

  const handleCouponRemoved = () => {
    setAppliedCoupon(null);
    setFinalAmount(product ? product.price * quantity : 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600"></div>
          <p className="text-gray-600 font-medium">جاري تحميل صفحة الدفع...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-6xl mb-4">😔</div>
          <h2 className="text-2xl font-bold text-gray-900">{error || 'المنتج غير موجود'}</h2>
          <button
            onClick={() => router.push('/marketplace')}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors"
          >
            العودة للسوق
          </button>
        </div>
      </div>
    );
  }

  const steps = [
    { id: 1, name: 'مراجعة المنتج', icon: Package },
    { id: 2, name: 'معلومات الدفع', icon: CreditCard },
    { id: 3, name: 'تأكيد الطلب', icon: CheckCircle }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push(`/marketplace/product/${product.id}`)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-blue-600 transition-colors"
              >
                <ArrowLeft className="w-4 h-4 rotate-180" />
                العودة للمنتج
              </button>
              <div className="h-6 w-px bg-gray-300" />
              <h1 className="text-2xl font-bold text-gray-900">إتمام الشراء</h1>
            </div>
            
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Lock className="w-4 h-4" />
              <span>دفع آمن ومشفر</span>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="flex items-center gap-8 mt-6">
            {steps.map((step, index) => (
              <div key={step.id} className="flex items-center gap-3">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all ${
                  currentStep >= step.id
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'border-gray-300 text-gray-400'
                }`}>
                  {currentStep > step.id ? (
                    <CheckCircle className="w-5 h-5" />
                  ) : (
                    <step.icon className="w-5 h-5" />
                  )}
                </div>
                <span className={`font-medium ${
                  currentStep >= step.id ? 'text-blue-600' : 'text-gray-400'
                }`}>
                  {step.name}
                </span>
                {index < steps.length - 1 && (
                  <div className={`w-12 h-0.5 mx-4 ${
                    currentStep > step.id ? 'bg-blue-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Order Summary */}
          <div className="lg:col-span-1 space-y-6">
            {/* Product Card */}
            <div className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-3xl p-6 shadow-lg">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <Package className="w-4 h-4 text-blue-600" />
                </div>
                <h2 className="text-lg font-bold text-gray-900">ملخص الطلب</h2>
              </div>
              
              <div className="space-y-4">
                {/* Product Image & Info */}
                <div className="flex gap-4 pb-4 border-b border-gray-100">
                  <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-50 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-hidden">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.nameAr}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="text-3xl text-gray-300">📦</div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-gray-900 truncate">{product.nameAr}</h3>
                    <p className="text-sm text-gray-500 mb-2">{product.category.nameAr}</p>
                    <div className="flex items-center gap-2 text-sm">
                      <Timer className="w-4 h-4 text-green-600" />
                      <span className="text-green-600 font-medium">{product.deliveryTimeAr}</span>
                    </div>
                  </div>
                </div>

                {/* Price Breakdown */}
                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">السعر الأساسي</span>
                    <span className="font-medium">{formatPrice(product.price, product.currency)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">الكمية</span>
                    <span className="font-medium">{quantity}</span>
                  </div>
                  {appliedCoupon && appliedCoupon.isValid && (
                    <div className="flex justify-between text-sm bg-green-50 p-2 rounded-lg">
                      <span className="text-green-700 flex items-center gap-1">
                        <Gift className="w-3 h-3" />
                        خصم الكوبون
                      </span>
                      <span className="font-medium text-green-700">
                        -{formatPrice(appliedCoupon.discount, product.currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">رسوم المعالجة</span>
                    <span className="font-medium text-green-600">مجانية</span>
                  </div>
                  
                  <div className="border-t border-gray-200 pt-3">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-gray-900">الإجمالي النهائي</span>
                      <div className="text-right">
                        <div className={`font-bold text-2xl ${
                          appliedCoupon?.isValid ? 'text-green-600' : 'text-blue-600'
                        }`}>
                          {formatPrice(finalAmount * quantity, product.currency)}
                        </div>
                        {appliedCoupon?.isValid && (
                          <div className="text-xs text-gray-500 line-through">
                            {formatPrice(product.price * quantity, product.currency)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {appliedCoupon?.isValid && (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 p-3 rounded-xl text-center">
                      <div className="flex items-center justify-center gap-2 text-green-700 font-medium">
                        <Sparkles className="w-4 h-4" />
                        <span>وفرت {formatPrice(appliedCoupon.discount * quantity, product.currency)}!</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-1 gap-3">
              <div className="bg-white/80 backdrop-blur-sm border border-green-100 rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Shield className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-green-800">دفع آمن 100%</h4>
                    <p className="text-sm text-green-600">محمي بتشفير SSL</p>
                  </div>
                </div>
              </div>

              <div className="bg-white/80 backdrop-blur-sm border border-blue-100 rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <BadgeCheck className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-medium text-blue-800">ضمان الجودة</h4>
                    <p className="text-sm text-blue-600">استرداد المال خلال 30 يوم</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Customer Reviews */}
            <div className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-2xl p-4">
              <h4 className="font-medium text-gray-900 mb-3">ماذا يقول العملاء؟</h4>
              <div className="flex items-center gap-4 mb-3">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={16} className="fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                <span className="text-sm font-medium text-gray-700">4.9/5</span>
                <span className="text-sm text-gray-500">(124 تقييم)</span>
              </div>
              <p className="text-sm text-gray-600 italic">
                "منتج ممتاز وخدمة رائعة. أنصح به بشدة!"
              </p>
              <p className="text-xs text-gray-500 mt-1">- أحمد محمد</p>
            </div>
          </div>

          {/* Right Column - Payment & Coupon */}
          <div className="lg:col-span-2 space-y-6">
            {/* Coupon Section */}
            <div className="bg-gradient-to-br from-purple-50 to-blue-50 border border-purple-100 rounded-3xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                  <Gift className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-lg font-bold text-purple-900">هل لديك كود خصم؟</h3>
                <div className="bg-purple-200 text-purple-800 px-2 py-1 rounded-full text-xs font-bold">
                  وفر أكثر!
                </div>
              </div>
              
              <CouponInput
                orderAmount={product.price}
                productIds={[product.id]}
                categoryIds={[]}
                onCouponApplied={handleCouponApplied}
                onCouponRemoved={handleCouponRemoved}
                disabled={loading}
              />

              {/* Popular Coupons */}
              <div className="mt-4">
                <p className="text-sm text-purple-700 mb-2">أكواد شائعة:</p>
                <div className="flex gap-2 flex-wrap">
                  {['WELCOME10', 'SAVE5USD', 'MEGA25'].map((code) => (
                    <button
                      key={code}
                      className="bg-white/80 border border-purple-200 text-purple-700 px-3 py-1 rounded-lg text-xs font-medium hover:bg-white hover:border-purple-300 transition-colors"
                      onClick={() => {
                        // Auto-apply coupon logic could go here
                      }}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Payment Form */}
            <div className="bg-white/80 backdrop-blur-sm border border-gray-100 rounded-3xl p-6 shadow-lg">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <CreditCard className="w-4 h-4 text-blue-600" />
                </div>
                <h2 className="text-lg font-bold text-gray-900">معلومات الدفع</h2>
                <div className="bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-bold">
                  آمن ومحمي
                </div>
              </div>

              {session ? (
                <div>
                  <CheckoutForm
                    product={{
                      id: product.id,
                      name: product.name,
                      nameAr: product.nameAr,
                      price: product.price,
                      currency: product.currency,
                      image: product.image
                    }}
                    quantity={quantity}
                    finalAmount={finalAmount}
                    discount={appliedCoupon?.discount || 0}
                    couponId={appliedCoupon?.couponId}
                    onClose={() => router.push('/marketplace')}
                  />
                </div>
              ) : (
                <div className="text-center py-12">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="w-8 h-8 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">مطلوب تسجيل الدخول</h3>
                  <p className="text-gray-600 mb-6">يجب تسجيل الدخول لإتمام عملية الشراء</p>
                  <button
                    onClick={() => router.push('/login')}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-3 rounded-xl font-bold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 hover:shadow-lg transform hover:-translate-y-0.5"
                  >
                    تسجيل الدخول
                  </button>
                </div>
              )}
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                  <div>
                    <p className="text-red-800 font-medium">{error}</p>
                    <button
                      onClick={() => setError(null)}
                      className="text-red-600 hover:text-red-800 text-sm underline mt-1"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Why Choose Us */}
            <div className="bg-gradient-to-r from-gray-50 to-blue-50 border border-gray-100 rounded-3xl p-6">
              <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                لماذا تختارنا؟
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Zap className="w-6 h-6 text-green-600" />
                  </div>
                  <h4 className="font-medium text-gray-900 text-sm">تسليم فوري</h4>
                  <p className="text-xs text-gray-600">خلال دقائق من الدفع</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Shield className="w-6 h-6 text-blue-600" />
                  </div>
                  <h4 className="font-medium text-gray-900 text-sm">دفع آمن</h4>
                  <p className="text-xs text-gray-600">حماية كاملة للبيانات</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <BadgeCheck className="w-6 h-6 text-purple-600" />
                  </div>
                  <h4 className="font-medium text-gray-900 text-sm">ضمان الجودة</h4>
                  <p className="text-xs text-gray-600">رضا العملاء أولوية</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
