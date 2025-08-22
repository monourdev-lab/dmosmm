'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowRight,
  Star,
  Shield,
  Clock,
  CheckCircle,
  Heart,
  Share2,
  Eye,
  Users,
  Award,
  Zap,
  Truck,
  RefreshCw,
} from 'lucide-react';
import { useUserCredits } from '@/contexts/UserCreditsContext';

interface Product {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  price: number;
  originalPrice?: number;
  currency: string;
  duration: string;
  durationAr: string;
  features: string;
  featuresAr: string;
  image?: string;
  deliveryTime: string;
  deliveryTimeAr: string;
  instructions?: string;
  instructionsAr?: string;
  category: {
    id: string;
    name: string;
    nameAr: string;
  };
}

interface RelatedProduct {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  originalPrice?: number;
  currency: string;
  image?: string;
  isFeatured: boolean;
}

export default function ProductDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { data: session } = useSession();
  const { credits, refreshCredits } = useUserCredits();
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<RelatedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageZoomed, setImageZoomed] = useState(false);
  const [wishlisted, setWishlisted] = useState(false);

  useEffect(() => {
    if (params.productId) {
      fetchProduct();
    }
  }, [params.productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/marketplace/products/${params.productId}`
      );

      if (!response.ok) {
        throw new Error('Product not found');
      }

      const data = await response.json();
      setProduct(data.product);
      setRelatedProducts(data.relatedProducts || []);
    } catch (error) {
      console.error('Error fetching product:', error);
      setError('فشل في تحميل بيانات المنتج');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!session) {
      router.push('/login');
      return;
    }

    try {
      setPurchasing(true);
      const response = await fetch('/api/marketplace/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: product?.id,
          quantity: 1,
          paymentMethod: 'credits',
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'فشل في إتمام الشراء');
      }

      if (result.success) {
        // Refresh credits after successful purchase
        await refreshCredits();
        router.push('/my-orders');
      }
    } catch (error: any) {
      console.error('Purchase error:', error);
      setError(error.message || 'فشل في إتمام الشراء');
    } finally {
      setPurchasing(false);
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(price);
  };

  const parseFeatures = (featuresString: string): string[] => {
    try {
      return JSON.parse(featuresString);
    } catch {
      return [];
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="py-12 text-center">
        <div className="mb-4 text-lg text-red-600">
          {error || 'المنتج غير موجود'}
        </div>
        <button
          onClick={() => router.push('/marketplace')}
          className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          العودة للسوق
        </button>
      </div>
    );
  }

  const features = parseFeatures(product.featuresAr);
  const discount = product.originalPrice
    ? Math.round(
        ((product.originalPrice - product.price) / product.originalPrice) * 100
      )
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-blue-50">
      {/* Enhanced Breadcrumb */}
      <div className="sticky top-0 z-10 border-b border-gray-100 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-3 text-sm">
            <button
              onClick={() => router.push('/marketplace')}
              className="flex items-center gap-2 font-medium text-gray-600 transition-colors hover:text-blue-600"
            >
              <span>السوق</span>
            </button>
            <ArrowRight size={14} className="rotate-180 text-gray-400" />
            <button
              onClick={() =>
                router.push(`/marketplace/category/${product.category.id}`)
              }
              className="font-medium text-gray-600 transition-colors hover:text-blue-600"
            >
              {product.category.nameAr}
            </button>
            <ArrowRight size={14} className="rotate-180 text-gray-400" />
            <span className="font-semibold text-gray-900">
              {product.nameAr}
            </span>
          </nav>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-16 lg:grid-cols-2">
          {/* Left Column - Enhanced Product Image Gallery */}
          <div className="space-y-6">
            <div className="group relative">
              <div className="relative aspect-square overflow-hidden rounded-3xl border border-gray-200/50 bg-gradient-to-br from-gray-50 to-gray-100 shadow-2xl">
                {product.image ? (
                  <div
                    className="relative h-full w-full cursor-zoom-in overflow-hidden"
                    onMouseEnter={() => setImageZoomed(true)}
                    onMouseLeave={() => setImageZoomed(false)}
                  >
                    <img
                      src={product.image}
                      alt={product.nameAr}
                      className={`h-full w-full object-cover transition-transform duration-500 ${
                        imageZoomed ? 'scale-125' : 'scale-100'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/10 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  </div>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
                    <div className="text-9xl text-gray-300">📦</div>
                  </div>
                )}

                {/* Discount Badge */}
                {discount > 0 && (
                  <div className="absolute left-6 top-6 rotate-3 transform rounded-full bg-gradient-to-r from-red-500 to-red-600 px-4 py-2 text-sm font-bold text-white shadow-lg transition-transform duration-300 hover:rotate-0">
                    <span className="flex items-center gap-1">
                      <Zap size={14} />-{discount}%
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="absolute right-6 top-6 flex flex-col gap-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <button
                    onClick={() => setWishlisted(!wishlisted)}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border border-white/20 backdrop-blur-md transition-all duration-300 hover:scale-110 ${
                      wishlisted
                        ? 'bg-red-500 text-white'
                        : 'bg-white/90 text-gray-700 hover:bg-white'
                    }`}
                  >
                    <Heart
                      size={18}
                      className={wishlisted ? 'fill-current' : ''}
                    />
                  </button>

                  <button className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/90 text-gray-700 backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-white">
                    <Share2 size={18} />
                  </button>

                  <button className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/90 text-gray-700 backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-white">
                    <Eye size={18} />
                  </button>
                </div>
              </div>

              {/* Image Overlay Info */}
              <div className="absolute bottom-6 left-6 right-6 translate-y-4 transform rounded-2xl bg-white/95 p-4 opacity-0 backdrop-blur-md transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      اضغط للتكبير
                    </p>
                    <p className="text-xs text-gray-500">حرك الماوس للتنقل</p>
                  </div>
                  <div className="text-2xl">🔍</div>
                </div>
              </div>
            </div>

            {/* Trust Indicators */}
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-gray-200/50 bg-white/80 p-4 text-center backdrop-blur-sm transition-transform duration-300 hover:scale-105">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                  <Shield size={20} className="text-green-600" />
                </div>
                <p className="text-sm font-medium text-gray-900">ضمان الجودة</p>
                <p className="text-xs text-gray-500">100% موثوق</p>
              </div>

              <div className="rounded-2xl border border-gray-200/50 bg-white/80 p-4 text-center backdrop-blur-sm transition-transform duration-300 hover:scale-105">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
                  <Truck size={20} className="text-blue-600" />
                </div>
                <p className="text-sm font-medium text-gray-900">توصيل سريع</p>
                <p className="text-xs text-gray-500">خلال 24 ساعة</p>
              </div>
            </div>

            {/* Enhanced Features Section - Moved to Left Column */}
            {features.length > 0 && (
              <div className="rounded-2xl border border-green-100 bg-gradient-to-r from-green-50 to-emerald-50 p-6">
                <div className="mb-6 flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500">
                    <Award size={16} className="text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-green-900">
                    ميزات المنتج
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {features.map((feature, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-3 rounded-xl bg-white/60 p-3 transition-all duration-300 hover:scale-105 hover:bg-white/80 hover:shadow-md"
                      style={{
                        animationDelay: `${index * 100}ms`,
                      }}
                    >
                      <div className="mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-green-100">
                        <CheckCircle size={14} className="text-green-600" />
                      </div>
                      <span className="font-medium leading-relaxed text-gray-800">
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Product Info & Purchase */}
          <div className="space-y-6">
            {/* Category */}
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-600">
                {product.category.nameAr}
              </span>
            </div>

            {/* Title */}
            <div>
              <h1 className="mb-2 text-4xl font-bold text-gray-900">
                {product.nameAr}
              </h1>
              <p className="text-lg text-gray-600">{product.name}</p>
            </div>

            {/* Rating & Reviews (placeholder) */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={18}
                    className="fill-yellow-400 text-yellow-400"
                  />
                ))}
                <span className="mr-2 text-sm text-gray-600">(4.9)</span>
              </div>
              <span className="text-sm text-gray-500">124 تقييم</span>
            </div>

            {/* Price */}
            <div className="rounded-2xl border border-gray-200/50 bg-white/60 p-6 backdrop-blur-sm">
              <div className="mb-4 flex items-center gap-4">
                <span className="text-4xl font-bold text-blue-600">
                  {formatPrice(product.price, product.currency)}
                </span>
                {product.originalPrice &&
                  product.originalPrice > product.price && (
                    <span className="text-xl text-gray-400 line-through">
                      {formatPrice(product.originalPrice, product.currency)}
                    </span>
                  )}
              </div>

              {/* Key Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-gray-50 p-4">
                  <div className="mb-1 flex items-center gap-2">
                    <Clock size={16} className="text-blue-600" />
                    <span className="font-medium text-gray-900">المدة</span>
                  </div>
                  <span className="text-gray-600">{product.durationAr}</span>
                </div>
                <div className="rounded-lg bg-gray-50 p-4">
                  <div className="mb-1 flex items-center gap-2">
                    <Truck size={16} className="text-green-600" />
                    <span className="font-medium text-gray-900">التوصيل</span>
                  </div>
                  <span className="text-gray-600">
                    {product.deliveryTimeAr}
                  </span>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="rounded-2xl border border-gray-200/50 bg-white/60 p-6 backdrop-blur-sm">
              <h3 className="mb-3 flex items-center gap-2 text-lg font-bold">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100">
                  <Eye size={14} className="text-blue-600" />
                </div>
                وصف المنتج
              </h3>
              <p className="leading-relaxed text-gray-700">
                {product.descriptionAr}
              </p>
            </div>

            {/* Statistics and Social Proof - Moved up and simplified */}
            <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 p-6">
              <h3 className="mb-4 text-lg font-bold text-gray-900">
                إحصائيات المنتج
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl bg-white/60 p-3 text-center transition-all duration-300 hover:bg-white/80">
                  <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                    <Users size={16} className="text-blue-600" />
                  </div>
                  <div className="text-lg font-bold text-gray-900">1,247+</div>
                  <div className="text-xs text-gray-600">عميل راضٍ</div>
                </div>

                <div className="rounded-xl bg-white/60 p-3 text-center transition-all duration-300 hover:bg-white/80">
                  <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-yellow-100">
                    <Star size={16} className="text-yellow-600" />
                  </div>
                  <div className="text-lg font-bold text-gray-900">4.9/5</div>
                  <div className="text-xs text-gray-600">تقييم عام</div>
                </div>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                <p className="text-sm text-red-800">{error}</p>
                <button
                  onClick={() => setError(null)}
                  className="mt-2 text-xs text-red-600 underline hover:text-red-800"
                >
                  إغلاق
                </button>
              </div>
            )}

            {/* Points Balance Display */}
            <div className="rounded-lg border border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50 p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-800">
                    رصيدك الحالي
                  </p>
                  <p className="text-2xl font-bold text-purple-900">
                    {credits !== null
                      ? `${credits.toLocaleString()} نقطة`
                      : 'تحميل...'}
                  </p>
                </div>
                <div className="text-3xl">💰</div>
              </div>
            </div>

            {/* Purchase Options */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold">خيارات الدفع</h3>

              {/* Points Payment */}
              <div className="rounded-xl border-2 border-purple-200 bg-purple-50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-500">
                      <span className="text-sm font-bold text-white">💰</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-purple-800">
                        الدفع بالنقاط
                      </h4>
                      <p className="text-sm text-purple-600">
                        استخدم نقاطك المتوفرة
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-purple-800">
                    {Math.ceil(product.price)} نقطة
                  </span>
                </div>

                {credits !== null && credits < Math.ceil(product.price) ? (
                  <div className="mb-3 rounded-lg border border-red-300 bg-red-100 p-3">
                    <p className="text-sm text-red-800">
                      ⚠️ رصيدك غير كافٍ. تحتاج إلى{' '}
                      {Math.ceil(product.price) - (credits || 0)} نقطة إضافية
                    </p>
                  </div>
                ) : null}

                <button
                  onClick={handlePurchase}
                  disabled={
                    purchasing ||
                    (credits !== null && credits < Math.ceil(product.price))
                  }
                  className="w-full rounded-lg bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-3 font-bold text-white transition-all duration-200 hover:from-purple-700 hover:to-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {purchasing ? 'جاري الشراء...' : 'شراء بالنقاط'}
                </button>
              </div>

              {/* Card Payment */}
              <div className="rounded-xl border-2 border-blue-200 bg-blue-50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500">
                      <span className="text-sm font-bold text-white">💳</span>
                    </div>
                    <div>
                      <h4 className="font-bold text-blue-800">
                        الدفع بالبطاقة
                      </h4>
                      <p className="text-sm text-blue-600">
                        بطاقة ائتمان أو مدين
                      </p>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-blue-800">
                    {formatPrice(product.price, product.currency)}
                  </span>
                </div>

                <button
                  onClick={() =>
                    router.push(`/marketplace/checkout/${product.id}`)
                  }
                  disabled={purchasing}
                  className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-3 font-bold text-white transition-all duration-200 hover:from-blue-700 hover:to-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  شراء بالبطاقة
                </button>
              </div>
            </div>

            {/* Instructions */}
            {product.instructionsAr && (
              <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4">
                <h4 className="mb-2 font-medium text-yellow-800">
                  تعليمات التوصيل
                </h4>
                <p className="text-sm text-yellow-700">
                  {product.instructionsAr}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Product Reviews Section */}
        <section className="rounded-3xl border border-gray-200/50 bg-white/60 p-8 backdrop-blur-sm">
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">
              تقييمات العملاء
            </h2>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={20}
                    className="fill-yellow-400 text-yellow-400"
                  />
                ))}
              </div>
              <span className="text-2xl font-bold text-gray-900">4.9</span>
              <span className="text-sm text-gray-500">(من 124 تقييم)</span>
            </div>
          </div>

          {/* Rating Distribution */}
          <div className="mb-8 grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="md:col-span-2">
              <div className="space-y-3">
                {[5, 4, 3, 2, 1].map((rating) => (
                  <div key={rating} className="flex items-center gap-3">
                    <span className="w-8 text-sm font-medium text-gray-600">
                      {rating} ★
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200">
                      <div
                        className="h-full rounded-full bg-yellow-400 transition-all duration-1000"
                        style={{
                          width:
                            rating === 5
                              ? '85%'
                              : rating === 4
                                ? '12%'
                                : rating === 3
                                  ? '2%'
                                  : rating === 2
                                    ? '1%'
                                    : '0%',
                        }}
                      />
                    </div>
                    <span className="w-8 text-sm text-gray-500">
                      {rating === 5
                        ? '105'
                        : rating === 4
                          ? '15'
                          : rating === 3
                            ? '3'
                            : rating === 2
                              ? '1'
                              : '0'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-yellow-100 bg-gradient-to-br from-yellow-50 to-orange-50 p-6">
              <div className="text-center">
                <div className="mb-2 text-4xl">🏆</div>
                <div className="mb-1 text-2xl font-bold text-yellow-600">
                  98%
                </div>
                <div className="text-sm font-medium text-yellow-700">
                  نسبة رضا العملاء
                </div>
              </div>
            </div>
          </div>

          {/* Sample Reviews */}
          <div className="space-y-6">
            {[
              {
                name: 'أحمد محمد',
                rating: 5,
                date: 'منذ 3 أيام',
                comment:
                  'منتج ممتاز وجودة عالية جدا، ينصح به بشدة. الخدمة رائعة والتوصيل سريع.',
                verified: true,
              },
              {
                name: 'فاطمة الزهراء',
                rating: 5,
                date: 'منذ أسبوع',
                comment:
                  'استخدمت هذا المنتج في عدة مشاريع وكانت النتائج مبهرة.',
                verified: true,
              },
              {
                name: 'عبدالله خالد',
                rating: 4,
                date: 'منذ أسبوعين',
                comment:
                  'منتج جيد وسعره مناسب. فقط أتمنى لو كان هنالك مزيد من الخيارات.',
                verified: false,
              },
            ].map((review, index) => (
              <div
                key={index}
                className="rounded-2xl border border-gray-100 bg-white/80 p-6 transition-shadow duration-300 hover:shadow-md"
              >
                <div className="mb-4 flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-purple-500 font-bold text-white">
                      {review.name.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-gray-900">
                          {review.name}
                        </h4>
                        {review.verified && (
                          <div className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs text-green-800">
                            <CheckCircle size={12} />
                            متحقق
                          </div>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-2">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={14}
                              className={
                                star <= review.rating
                                  ? 'fill-yellow-400 text-yellow-400'
                                  : 'text-gray-300'
                              }
                            />
                          ))}
                        </div>
                        <span className="text-sm text-gray-500">
                          {review.date}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                <p className="leading-relaxed text-gray-700">
                  {review.comment}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 text-center">
            <button className="rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-3 font-bold text-white transition-all duration-200 hover:scale-105 hover:from-blue-700 hover:to-blue-800 hover:shadow-lg">
              عرض جميع التقييمات
            </button>
          </div>
        </section>

        {/* Enhanced Related Products */}
        {relatedProducts.length > 0 && (
          <section>
            <div className="mb-8 flex items-center justify-between">
              <h2 className="text-3xl font-bold text-gray-900">
                منتجات مشابهة
              </h2>
              <button className="font-medium text-blue-600 transition-colors hover:text-blue-700">
                عرض المزيد ←
              </button>
            </div>
            <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
              {relatedProducts.map((related, index) => (
                <div
                  key={related.id}
                  className="group cursor-pointer overflow-hidden rounded-2xl border border-gray-100 bg-white/80 shadow-lg backdrop-blur-sm transition-all duration-500 hover:scale-105 hover:shadow-2xl"
                  onClick={() =>
                    router.push(`/marketplace/product/${related.id}`)
                  }
                  style={{
                    animationDelay: `${index * 150}ms`,
                  }}
                >
                  <div className="relative h-48 overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100">
                    {related.image ? (
                      <img
                        src={related.image}
                        alt={related.nameAr}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <div className="text-5xl text-gray-300">📦</div>
                      </div>
                    )}

                    {/* Quick Action Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <div className="flex gap-3">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setWishlisted(!wishlisted);
                          }}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 transition-colors hover:bg-white"
                        >
                          <Heart
                            size={16}
                            className={
                              wishlisted
                                ? 'fill-red-500 text-red-500'
                                : 'text-gray-600'
                            }
                          />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(`/marketplace/product/${related.id}`);
                          }}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 transition-colors hover:bg-white"
                        >
                          <Eye size={16} className="text-gray-600" />
                        </button>
                      </div>
                    </div>

                    {/* Discount Badge */}
                    {related.originalPrice &&
                      related.originalPrice > related.price && (
                        <div className="absolute left-3 top-3 rounded-full bg-red-500 px-2 py-1 text-xs font-bold text-white">
                          -
                          {Math.round(
                            ((related.originalPrice - related.price) /
                              related.originalPrice) *
                              100
                          )}
                          %
                        </div>
                      )}

                    {/* Featured Badge */}
                    {related.isFeatured && (
                      <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-yellow-500 px-2 py-1 text-xs font-bold text-white">
                        <Star size={12} className="fill-current" />
                        مميز
                      </div>
                    )}
                  </div>

                  <div className="p-5">
                    <h3 className="mb-2 line-clamp-2 text-base font-bold text-gray-900 transition-colors group-hover:text-blue-600">
                      {related.nameAr}
                    </h3>

                    <div className="mb-3 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          size={12}
                          className="fill-yellow-400 text-yellow-400"
                        />
                      ))}
                      <span className="mr-1 text-xs text-gray-500">(4.8)</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xl font-bold text-blue-600">
                          {formatPrice(related.price, related.currency)}
                        </span>
                        {related.originalPrice &&
                          related.originalPrice > related.price && (
                            <div className="text-sm text-gray-400 line-through">
                              {formatPrice(
                                related.originalPrice,
                                related.currency
                              )}
                            </div>
                          )}
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/marketplace/checkout/${related.id}`);
                        }}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-blue-700"
                      >
                        شراء الآن
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
