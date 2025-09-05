'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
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
  Download,
  Package,
  Globe,
  HeadphonesIcon,
  BadgeCheck,
  Timer,
  Sparkles,
  CreditCard,
  ShoppingCart,
  Plus,
  Minus,
  ThumbsUp,
  MessageCircle,
  TrendingUp
} from 'lucide-react';
import { useUserCredits } from '@/contexts/UserCreditsContext';
import RecommendationSection from '@/components/marketplace/RecommendationSection';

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

export default function ModernProductPage() {
  const router = useRouter();
  const params = useParams();
  const { data: session } = useSession();
  const { credits, refreshCredits } = useUserCredits();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedTab, setSelectedTab] = useState<'overview' | 'features' | 'reviews' | 'faq'>('overview');

  useEffect(() => {
    if (params?.productId) {
      fetchProduct();
    }
  }, [params?.productId]);

  const fetchProduct = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/marketplace/products/${params?.productId}`);
      if (!response.ok) throw new Error('Product not found');
      const data = await response.json();
      setProduct(data.product);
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product?.id,
          quantity,
          paymentMethod: 'credits',
        }),
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'فشل في إتمام الشراء');
      }

      if (result.success) {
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
    return new Intl.NumberFormat('ar-SA', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(price);
  };

  const parseFeatures = (featuresString: string): string[] => {
    try {
      return JSON.parse(featuresString);
    } catch {
      return featuresString.split(',').map(f => f.trim()).filter(Boolean);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600 dark:border-gray-600 dark:border-t-blue-400"></div>
          <p className="text-gray-600 dark:text-gray-300 font-medium">جاري تحميل المنتج...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-6xl mb-4">😕</div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{error || 'المنتج غير موجود'}</h2>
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

  const features = parseFeatures(product.featuresAr);
  const discount = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      {/* Sticky Header with Breadcrumb */}
      <div className="sticky top-0 z-50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-md border-b border-gray-100 dark:border-gray-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <nav className="flex items-center gap-2 text-sm">
            <button
              onClick={() => router.push('/marketplace')}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
            >
              <ArrowLeft size={16} className="rotate-180" />
              <span>السوق</span>
            </button>
            <span className="text-gray-400 dark:text-gray-500">/</span>
            <span className="text-gray-500 dark:text-gray-400">{product.category.nameAr}</span>
            <span className="text-gray-400 dark:text-gray-500">/</span>
            <span className="font-medium text-gray-900 dark:text-white truncate max-w-xs">{product.nameAr}</span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Main Product Section */}
        <div className="grid lg:grid-cols-2 gap-12 mb-16">
          {/* Left Column - Image */}
          <div className="space-y-4">
            <div className="relative group">
              <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-700 rounded-3xl overflow-hidden shadow-2xl border border-gray-100 dark:border-gray-600">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.nameAr}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-8xl text-gray-300 dark:text-gray-500">📦</div>
                  </div>
                )}

                {/* Discount Badge */}
                {discount > 0 && (
                  <div className="absolute top-6 left-6 bg-gradient-to-r from-red-500 to-orange-500 text-white px-3 py-1.5 rounded-full text-sm font-bold shadow-lg">
                    <span className="flex items-center gap-1">
                      <Zap size={14} />
                      -{discount}%
                    </span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="absolute top-6 right-6 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <button
                    onClick={() => setWishlisted(!wishlisted)}
                    className={`w-10 h-10 rounded-full backdrop-blur-md border border-white/20 dark:border-gray-600/50 flex items-center justify-center transition-all hover:scale-110 ${
                      wishlisted ? 'bg-red-500 text-white' : 'bg-white/90 dark:bg-gray-800/90 text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    <Heart size={16} className={wishlisted ? 'fill-current' : ''} />
                  </button>
                  <button className="w-10 h-10 rounded-full backdrop-blur-md border border-white/20 dark:border-gray-600/50 bg-white/90 dark:bg-gray-800/90 text-gray-700 dark:text-gray-300 flex items-center justify-center transition-all hover:scale-110">
                    <Share2 size={16} />
                  </button>
                </div>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="grid grid-cols-3 gap-3">
              <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-100 dark:border-gray-600 rounded-2xl p-4 text-center hover:scale-105 transition-transform">
                <Shield className="w-6 h-6 text-green-500 mx-auto mb-2" />
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300">ضمان الجودة</p>
              </div>
              <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-100 dark:border-gray-600 rounded-2xl p-4 text-center hover:scale-105 transition-transform">
                <Download className="w-6 h-6 text-blue-500 mx-auto mb-2" />
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300">تحميل فوري</p>
              </div>
              <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-100 dark:border-gray-600 rounded-2xl p-4 text-center hover:scale-105 transition-transform">
                <HeadphonesIcon className="w-6 h-6 text-purple-500 mx-auto mb-2" />
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300">دعم 24/7</p>
              </div>
            </div>
          </div>

          {/* Right Column - Product Info */}
          <div className="space-y-6">
            {/* Category & Title */}
            <div>
              <span className="inline-block bg-blue-50 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-3 py-1 rounded-full text-sm font-medium mb-3">
                {product.category.nameAr}
              </span>
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2 leading-tight">
                {product.nameAr}
              </h1>
              <p className="text-lg text-gray-600 dark:text-gray-300">{product.name}</p>
            </div>

            {/* Rating */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} size={20} className="fill-yellow-400 text-yellow-400" />
                ))}
                <span className="text-sm text-gray-600 dark:text-gray-300 mr-2">(4.9)</span>
              </div>
              <span className="text-sm text-gray-500 dark:text-gray-400">124 تقييم</span>
              <span className="text-sm text-green-600 dark:text-green-400 font-medium">✓ موصى به</span>
            </div>

            {/* Price */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-100 dark:border-blue-700/50 rounded-2xl p-6">
              <div className="flex items-center gap-4 mb-4">
                <span className="text-4xl font-bold text-blue-600 dark:text-blue-400">
                  {formatPrice(product.price, product.currency)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-xl text-gray-400 dark:text-gray-500 line-through">
                    {formatPrice(product.originalPrice, product.currency)}
                  </span>
                )}
                {discount > 0 && (
                  <span className="bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-300 px-2 py-1 rounded-lg text-sm font-bold">
                    وفر {discount}%
                  </span>
                )}
              </div>

              {/* Key Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{product.durationAr}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-green-600 dark:text-green-400" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{product.deliveryTimeAr}</span>
                </div>
              </div>
            </div>

            {/* Credits Display */}
            <div className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border border-purple-100 dark:border-purple-700/50 rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-300">رصيدك الحالي</p>
                  <p className="text-2xl font-bold text-purple-900 dark:text-purple-200">
                    {credits !== null ? `${credits.toLocaleString()} نقطة` : 'تحميل...'}
                  </p>
                </div>
                <div className="text-3xl">💰</div>
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center gap-4">
              <span className="font-medium text-gray-900 dark:text-white">الكمية:</span>
              <div className="flex items-center border border-gray-200 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-10 h-10 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <Minus size={16} />
                </button>
                <span className="w-12 text-center font-medium text-gray-900 dark:text-white">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="w-10 h-10 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="text-red-800 dark:text-red-300 text-sm">{error}</p>
                <button
                  onClick={() => setError(null)}
                  className="text-red-600 dark:text-red-400 text-xs underline hover:text-red-800 dark:hover:text-red-200 mt-1"
                >
                  إغلاق
                </button>
              </div>
            )}

            {/* Purchase Buttons */}
            <div className="space-y-3">
              {/* Credits Purchase */}
              <button
                onClick={handlePurchase}
                disabled={purchasing || (credits !== null && credits < Math.ceil(product.price * quantity))}
                className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white py-4 px-6 rounded-xl font-bold text-lg hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 hover:shadow-lg transform hover:-translate-y-0.5"
              >
                {purchasing ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    جاري الشراء...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <ShoppingCart size={20} />
                    شراء بـ {Math.ceil(product.price * quantity)} نقطة
                  </span>
                )}
              </button>

              {/* Card Purchase */}
              <button
                onClick={() => router.push(`/marketplace/checkout/${product.id}`)}
                className="w-full bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-600 text-gray-700 dark:text-gray-300 py-4 px-6 rounded-xl font-bold text-lg hover:border-blue-300 dark:hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-400 transition-all duration-200 hover:shadow-md"
              >
                <span className="flex items-center justify-center gap-2">
                  <CreditCard size={20} />
                  شراء بالبطاقة - {formatPrice(product.price * quantity, product.currency)}
                </span>
              </button>

              {/* Quick Actions */}
              <div className="flex gap-3">
                <button className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-3 px-4 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                  <Heart size={18} className="inline mr-2" />
                  إضافة للمفضلة
                </button>
                <button className="flex-1 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 py-3 px-4 rounded-xl font-medium hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors">
                  <Share2 size={18} className="inline mr-2" />
                  مشاركة
                </button>
              </div>
            </div>

            {/* Insufficient Credits Warning */}
            {credits !== null && credits < Math.ceil(product.price * quantity) && (
              <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-amber-600 dark:text-amber-400">⚠️</span>
                  <span className="font-medium text-amber-800 dark:text-amber-300">رصيدك غير كافٍ</span>
                </div>
                <p className="text-amber-700 dark:text-amber-300 text-sm">
                  تحتاج إلى {Math.ceil(product.price * quantity) - (credits || 0)} نقطة إضافية لإتمام الشراء.
                </p>
                <button className="text-amber-600 dark:text-amber-400 text-sm underline hover:text-amber-800 dark:hover:text-amber-200 mt-1">
                  شحن النقاط
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Product Details Tabs */}
        <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-gray-100 dark:border-gray-600 rounded-3xl p-8 mb-12">
          {/* Tab Navigation */}
          <div className="flex gap-1 mb-8 bg-gray-100 dark:bg-gray-700 p-1 rounded-xl">
            {[
              { id: 'overview', label: 'نظرة عامة', icon: Eye },
              { id: 'features', label: 'المميزات', icon: Award },
              { id: 'reviews', label: 'التقييمات', icon: Star },
              { id: 'faq', label: 'الأسئلة الشائعة', icon: MessageCircle }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id as typeof selectedTab)}
                className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg font-medium transition-all ${
                  selectedTab === tab.id
                    ? 'bg-white dark:bg-gray-800 text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <tab.icon size={18} />
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="min-h-[200px]">
            {selectedTab === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Eye size={20} className="text-blue-600 dark:text-blue-400" />
                    وصف المنتج
                  </h3>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed text-lg">
                    {product.descriptionAr}
                  </p>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/30 dark:to-indigo-900/30 p-6 rounded-2xl border border-blue-100/50 dark:border-blue-800/50">
                    <h4 className="font-bold text-blue-900 dark:text-blue-200 mb-3">معلومات المنتج</h4>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">الفئة:</span>
                        <span className="font-medium text-gray-900 dark:text-gray-200">{product.category.nameAr}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">المدة:</span>
                        <span className="font-medium text-gray-900 dark:text-gray-200">{product.durationAr}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">التوصيل:</span>
                        <span className="font-medium text-gray-900 dark:text-gray-200">{product.deliveryTimeAr}</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-900/30 dark:to-emerald-900/30 p-6 rounded-2xl border border-green-100/50 dark:border-green-800/50">
                    <h4 className="font-bold text-green-900 dark:text-green-200 mb-3">الضمانات</h4>
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle size={16} className="text-green-600 dark:text-green-400" />
                        <span className="text-gray-900 dark:text-gray-200">ضمان استرداد المال</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle size={16} className="text-green-600 dark:text-green-400" />
                        <span className="text-gray-900 dark:text-gray-200">دعم فني مدى الحياة</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle size={16} className="text-green-600 dark:text-green-400" />
                        <span className="text-gray-900 dark:text-gray-200">تحديثات مجانية</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {selectedTab === 'features' && (
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <Award size={20} className="text-green-600 dark:text-green-400" />
                  مميزات المنتج
                </h3>
                {features.length > 0 ? (
                  <div className="grid md:grid-cols-2 gap-4">
                    {features.map((feature, index) => (
                      <div
                        key={index}
                        className="flex items-start gap-3 bg-green-50/50 dark:bg-green-900/20 p-4 rounded-xl border border-green-100 dark:border-green-800/50"
                      >
                        <CheckCircle size={20} className="text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                        <span className="text-gray-700 dark:text-gray-300 leading-relaxed">{feature}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 dark:text-gray-400 text-center py-8">لا توجد مميزات محددة لهذا المنتج</p>
                )}
              </div>
            )}

            {selectedTab === 'reviews' && (
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <Star size={20} className="text-yellow-600" />
                  تقييمات العملاء
                </h3>
                
                {/* Reviews Summary */}
                <div className="grid md:grid-cols-3 gap-6 mb-8">
                  <div className="text-center">
                    <div className="text-5xl font-bold text-gray-900 dark:text-white mb-2">4.9</div>
                    <div className="flex items-center justify-center gap-1 mb-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star key={star} size={20} className="fill-yellow-400 text-yellow-400" />
                      ))}
                    </div>
                    <p className="text-gray-600 dark:text-gray-400">124 تقييم</p>
                  </div>
                  
                  <div className="md:col-span-2">
                    <div className="space-y-2">
                      {[5, 4, 3, 2, 1].map((rating) => (
                        <div key={rating} className="flex items-center gap-3">
                          <span className="w-8 text-sm text-gray-900 dark:text-gray-200">{rating} ★</span>
                          <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                            <div
                              className="bg-yellow-400 h-2 rounded-full transition-all duration-1000"
                              style={{
                                width: rating === 5 ? '85%' : rating === 4 ? '12%' : '1%'
                              }}
                            />
                          </div>
                          <span className="w-8 text-sm text-gray-500 dark:text-gray-400">
                            {rating === 5 ? '105' : rating === 4 ? '15' : '1'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sample Reviews */}
                <div className="space-y-4">
                  {[
                    {
                      name: 'أحمد محمد',
                      rating: 5,
                      date: 'منذ 3 أيام',
                      comment: 'منتج ممتاز وجودة عالية جدا، ينصح به بشدة. الخدمة رائعة والتوصيل سريع.',
                    },
                    {
                      name: 'فاطمة الزهراء',
                      rating: 5,
                      date: 'منذ أسبوع',
                      comment: 'استخدمت هذا المنتج في عدة مشاريع وكانت النتائج مبهرة.',
                    }
                  ].map((review, index) => (
                    <div key={index} className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-xl border border-gray-100 dark:border-gray-600">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                            {review.name.charAt(0)}
                          </div>
                          <div>
                            <h4 className="font-bold text-gray-900 dark:text-white">{review.name}</h4>
                            <div className="flex items-center gap-2">
                              <div className="flex gap-1">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star
                                    key={star}
                                    size={14}
                                    className={star <= review.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 dark:text-gray-500'}
                                  />
                                ))}
                              </div>
                              <span className="text-sm text-gray-500 dark:text-gray-400">{review.date}</span>
                            </div>
                          </div>
                        </div>
                        <button className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300">
                          <ThumbsUp size={16} />
                        </button>
                      </div>
                      <p className="text-gray-700 dark:text-gray-300">{review.comment}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedTab === 'faq' && (
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
                  <MessageCircle size={20} className="text-blue-600 dark:text-blue-400" />
                  الأسئلة الشائعة
                </h3>
                <div className="space-y-4">
                  {[
                    {
                      question: 'كيف أحصل على المنتج بعد الشراء؟',
                      answer: 'سيتم إرسال رابط التحميل إلى بريدك الإلكتروني فور إتمام الدفع.'
                    },
                    {
                      question: 'هل يمكنني استرداد أموالي؟',
                      answer: 'نعم، نوفر ضمان استرداد الأموال خلال 30 يوماً من تاريخ الشراء.'
                    },
                    {
                      question: 'هل المنتج يدعم اللغة العربية؟',
                      answer: 'نعم، جميع منتجاتنا تدعم اللغة العربية بالكامل.'
                    }
                  ].map((faq, index) => (
                    <div key={index} className="bg-gray-50 dark:bg-gray-700/50 p-6 rounded-xl border border-gray-100 dark:border-gray-600">
                      <h4 className="font-bold text-gray-900 dark:text-white mb-2">{faq.question}</h4>
                      <p className="text-gray-700 dark:text-gray-300">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Related Products */}
        <div className="space-y-8">
          <RecommendationSection
            type="trending"
            title="منتجات مشابهة"
            limit={4}
            showMetadata={true}
          />
          
          <RecommendationSection
            type="personalized"
            title="موصى لك"
            limit={6}
            showMetadata={false}
          />
        </div>
      </div>
    </div>
  );
}
