'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Star, 
  Heart, 
  Eye, 
  ShoppingCart, 
  Zap,
  TrendingUp,
  Users,
  ArrowRight,
  RefreshCw,
  Sparkles
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  originalPrice?: number;
  currency: string;
  image?: string;
  isFeatured: boolean;
  category: {
    id: string;
    name: string;
    nameAr: string;
  };
}

interface RecommendationMetadata {
  reason: string;
  confidence: number;
  type: string;
  count: number;
  generatedAt: string;
}

interface RecommendationSectionProps {
  type: 'personalized' | 'similar' | 'trending' | 'session';
  title?: string;
  productId?: string;
  sessionId?: string;
  viewedProducts?: string[];
  limit?: number;
  className?: string;
  showMetadata?: boolean;
}

export default function RecommendationSection({
  type,
  title,
  productId,
  sessionId,
  viewedProducts = [],
  limit = 8,
  className = '',
  showMetadata = true
}: RecommendationSectionProps) {
  const router = useRouter();
  const [recommendations, setRecommendations] = useState<Product[]>([]);
  const [metadata, setMetadata] = useState<RecommendationMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Stabilize viewedProducts array to prevent unnecessary re-renders
  const stableViewedProducts = useMemo(() => {
    return viewedProducts.join(',');
  }, [viewedProducts]);

  const fetchRecommendations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        type,
        limit: limit.toString()
      });

      if (productId) params.append('productId', productId);
      if (sessionId) params.append('sessionId', sessionId);
      if (stableViewedProducts) params.append('viewedProducts', stableViewedProducts);

      const response = await fetch(`/api/marketplace/recommendations?${params}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch recommendations');
      }

      const data = await response.json();
      setRecommendations(data.recommendations || []);
      setMetadata(data.metadata);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      setError('فشل في تحميل التوصيات');
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  }, [type, productId, sessionId, stableViewedProducts, limit]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  const trackUserBehavior = async (action: string, productId: string) => {
    try {
      await fetch('/api/marketplace/recommendations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action,
          productId,
          sessionId: sessionId || 'anonymous'
        }),
      });
    } catch (error) {
      console.error('Error tracking behavior:', error);
    }
  };

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
    trackUserBehavior('wishlist', productId);
  };

  const handleProductClick = (productId: string) => {
    trackUserBehavior('view', productId);
    router.push(`/marketplace/product/${productId}`);
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(price);
  };

  const getRecommendationIcon = () => {
    switch (type) {
      case 'personalized':
        return <Sparkles className="h-5 w-5" />;
      case 'similar':
        return <Users className="h-5 w-5" />;
      case 'trending':
        return <TrendingUp className="h-5 w-5" />;
      case 'session':
        return <Eye className="h-5 w-5" />;
      default:
        return <Star className="h-5 w-5" />;
    }
  };

  const getDefaultTitle = () => {
    switch (type) {
      case 'personalized':
        return 'منتجات مقترحة لك';
      case 'similar':
        return 'المشترون اشتروا أيضاً';
      case 'trending':
        return 'المنتجات الرائجة';
      case 'session':
        return 'بناءً على تصفحك';
      default:
        return 'منتجات مقترحة';
    }
  };

  if (loading) {
    return (
      <div className={`${className}`}>
        <div className="mb-6 flex items-center justify-between">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700"></div>
          <div className="h-6 w-24 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-700"></div>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse rounded-2xl bg-white dark:bg-gray-800 p-4 shadow-lg dark:shadow-gray-900/50">
              <div className="mb-4 h-48 rounded-xl bg-gray-200 dark:bg-gray-700"></div>
              <div className="mb-2 h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-700"></div>
              <div className="mb-2 h-6 w-1/2 rounded bg-gray-200 dark:bg-gray-700"></div>
              <div className="h-10 w-full rounded-lg bg-gray-200 dark:bg-gray-700"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || recommendations.length === 0) {
    return (
      <div className={`${className}`}>
        <div className="rounded-2xl bg-gray-50 dark:bg-gray-800 p-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700">
            <RefreshCw className="h-8 w-8 text-gray-400 dark:text-gray-500" />
          </div>
          <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
            {error || 'لا توجد توصيات متاحة'}
          </h3>
          <p className="mb-4 text-gray-600 dark:text-gray-400">
            جرب التصفح أكثر للحصول على توصيات مخصصة
          </p>
          <button
            onClick={fetchRecommendations}
            className="rounded-lg bg-primary-600 px-4 py-2 text-white transition-colors hover:bg-secondary-900 dark:bg-primary-700 dark:hover:bg-primary-800"
          >
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  return (
    <section className={`${className}`}>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-900/30">
            {getRecommendationIcon()}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {title || getDefaultTitle()}
            </h2>
            {showMetadata && metadata && (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {metadata.reason} • ثقة {Math.round(metadata.confidence * 100)}%
              </p>
            )}
          </div>
        </div>
        
        <button
          onClick={() => router.push('/marketplace')}
          className="flex items-center gap-2 text-primary-600 dark:text-primary-400 transition-colors hover:text-primary-700 dark:hover:text-primary-300"
        >
          <span className="text-sm font-medium">عرض المزيد</span>
          <ArrowRight className="h-4 w-4 rotate-180" />
        </button>
      </div>

      {/* Recommendations Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {recommendations.map((product, index) => (
          <div
            key={product.id}
            className="group relative overflow-hidden rounded-2xl bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            {/* Product Image */}
            <div 
              className="relative h-48 cursor-pointer overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800"
              onClick={() => handleProductClick(product.id)}
            >
              {product.image ? (
                <img
                  src={product.image}
                  alt={product.nameAr}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <div className="text-6xl text-gray-300 dark:text-gray-600">📦</div>
                </div>
              )}

              {/* Overlay Actions */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <div className="flex gap-3">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(product.id);
                    }}
                    className={`flex h-10 w-10 items-center justify-center rounded-full backdrop-blur-sm ${
                      wishlist.includes(product.id)
                        ? 'bg-red-500 text-white'
                        : 'bg-white/90 text-gray-700 dark:bg-gray-800/90 dark:text-gray-300'
                    }`}
                  >
                    <Heart size={16} className={wishlist.includes(product.id) ? 'fill-current' : ''} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleProductClick(product.id);
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-gray-700 dark:bg-gray-800/90 dark:text-gray-300 backdrop-blur-sm"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      trackUserBehavior('cart_add', product.id);
                      router.push(`/marketplace/checkout/${product.id}`);
                    }}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 dark:bg-primary-700 text-white backdrop-blur-sm"
                  >
                    <ShoppingCart size={16} />
                  </button>
                </div>
              </div>

              {/* Badges */}
              {product.isFeatured && (
                <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 px-2 py-1 text-xs font-bold text-white">
                  <Star size={10} className="fill-current" />
                  مميز
                </div>
              )}

              {product.originalPrice && product.originalPrice > product.price && (
                <div className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-red-500 px-2 py-1 text-xs font-bold text-white">
                  <Zap size={10} />
                  -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                </div>
              )}
            </div>

            {/* Product Info */}
            <div className="p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center rounded-full bg-primary-50 dark:bg-primary-900/30 px-2 py-1 text-xs font-medium text-primary-700 dark:text-primary-400">
                  {product.category.nameAr}
                </span>
                <div className="flex items-center gap-1">
                  {[1,2,3,4,5].map(star => (
                    <Star key={star} size={10} className="fill-yellow-400 text-yellow-400" />
                  ))}
                  <span className="text-xs text-gray-500 dark:text-gray-400">(4.8)</span>
                </div>
              </div>

              <h3 
                className="mb-2 cursor-pointer text-base font-bold text-gray-900 dark:text-white transition-colors hover:text-primary-600 dark:hover:text-primary-400"
                onClick={() => handleProductClick(product.id)}
              >
                {product.nameAr}
              </h3>

              <div className="mb-3 flex items-center gap-2">
                <span className="text-lg font-bold text-primary-600 dark:text-primary-400">
                  {formatPrice(product.price, product.currency)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-gray-400 dark:text-gray-500 line-through">
                    {formatPrice(product.originalPrice, product.currency)}
                  </span>
                )}
              </div>

              <button
                onClick={() => handleProductClick(product.id)}
                className="w-full rounded-lg bg-gradient-to-r from-primary-600 to-primary-700 dark:from-primary-700 dark:to-primary-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:from-secondary-900 hover:to-secondary-900 dark:hover:from-primary-800 dark:hover:to-primary-900"
              >
                عرض التفاصيل
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Confidence Indicator */}
      {showMetadata && metadata && (
        <div className="mt-6 rounded-lg bg-primary-50 dark:bg-primary-900/20 p-4">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-primary-600 dark:bg-primary-400"></div>
              <span className="text-primary-800 dark:text-primary-300">
                دقة التوصيات: {Math.round(metadata.confidence * 100)}%
              </span>
            </div>
            <span className="text-primary-600 dark:text-primary-400">
              تم إنشاؤها في {new Date(metadata.generatedAt).toLocaleTimeString('ar-SA')}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
