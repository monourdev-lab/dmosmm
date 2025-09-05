'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  Filter,
  SlidersHorizontal,
  Grid,
  List,
  Star,
  Heart,
  ShoppingCart,
  Eye,
  TrendingUp,
  Award,
  Zap,
  Clock,
  DollarSign,
  Tag,
  ArrowUpDown,
  Brain,
  Sparkles,
} from 'lucide-react';
import RecommendationSection from '@/components/marketplace/RecommendationSection';
import { QuickSearch } from '@/components/search/QuickSearch';
import Link from 'next/link';

interface Category {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  icon: string;
  _count: {
    products: number;
  };
}

interface Product {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  originalPrice?: number;
  currency: string;
  image: string;
  isFeatured: boolean;
  category: {
    id: string;
    name: string;
    nameAr: string;
  };
}

// Component that uses useSearchParams
function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [priceRange, setPriceRange] = useState({ min: 0, max: 1000 });
  const [showFilters, setShowFilters] = useState(false);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>('');

  useEffect(() => {
    fetchData();
    // Initialize sessionId once
    if (typeof window !== 'undefined') {
      const storedSessionId = sessionStorage.getItem('sessionId');
      if (storedSessionId) {
        setSessionId(storedSessionId);
      } else {
        // Create a new sessionId if none exists
        const newSessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2)}`;
        sessionStorage.setItem('sessionId', newSessionId);
        setSessionId(newSessionId);
      }
    }
  }, []);

  useEffect(() => {
    filterProducts();
  }, [selectedCategory, products]);

  const fetchData = async () => {
    try {
      setLoading(true);

      const [categoriesRes, productsRes] = await Promise.all([
        fetch('/api/marketplace/categories'),
        fetch('/api/marketplace/products'), // Get all products
      ]);

      if (!categoriesRes.ok || !productsRes.ok) {
        throw new Error('Failed to fetch marketplace data');
      }

      const categoriesData = await categoriesRes.json();
      const productsData = await productsRes.json();

      setCategories(categoriesData.categories);
      setProducts(productsData.products);

      // Initialize with URL parameter if exists
      const categoryFromUrl = searchParams?.get('category');
      if (categoryFromUrl) {
        setSelectedCategory(categoryFromUrl);
      }
    } catch (error) {
      console.error('Error fetching marketplace data:', error);
      setError('فشل في تحميل بيانات السوق');
    } finally {
      setLoading(false);
    }
  };

  const filterProducts = () => {
    if (selectedCategory === 'all') {
      setFilteredProducts(products);
    } else {
      const filtered = products.filter(
        (product) => product.category.id === selectedCategory
      );
      setFilteredProducts(filtered);
    }
  };

  const handleCategoryFilter = (categoryId: string) => {
    setSelectedCategory(categoryId);
    // Update URL without page refresh
    const newUrl =
      categoryId === 'all'
        ? '/marketplace'
        : `/marketplace?category=${categoryId}`;
    window.history.pushState({}, '', newUrl);
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
    }).format(price);
  };

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-secondary-900 dark:border-primary-400"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center bg-gray-50 dark:bg-gray-900">
        <div className="mb-4 text-lg text-red-600 dark:text-red-400">{error}</div>
        <button
          onClick={fetchData}
          className="rounded bg-secondary-900 dark:bg-primary-700 px-4 py-2 text-white hover:bg-primary-700 dark:hover:bg-primary-800"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const toggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleSearch = (products: Product[]) => {
    if (!searchTerm) return products;
    return products.filter(
      (product) =>
        product.nameAr.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const handleSort = (products: Product[]) => {
    const sorted = [...products].sort((a, b) => {
      if (sortBy === 'price') {
        return sortOrder === 'asc' ? a.price - b.price : b.price - a.price;
      }
      if (sortBy === 'name') {
        return sortOrder === 'asc'
          ? a.nameAr.localeCompare(b.nameAr)
          : b.nameAr.localeCompare(a.nameAr);
      }
      return 0;
    });
    return sorted;
  };

  const processedProducts = handleSort(handleSearch(filteredProducts));

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-primary-50 transition-colors duration-200 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      {/* Enhanced Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary-500 via-primary-500 to-primary-600 px-8 py-16 text-center text-white shadow-2xl dark:from-indigo-700 dark:via-purple-700 dark:to-primary-700 dark:shadow-gray-900/50">
        <div className="absolute inset-0 bg-black/20 dark:bg-black/40"></div>
        <div className="relative z-10">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
            <Award size={36} className="text-white" />
          </div>
          <h1 className="mb-4 text-5xl font-bold">سوق المصمم المميز</h1>
          <p className="mx-auto max-w-2xl text-xl opacity-90">
            اكتشف مجموعة حصرية من أفضل الأدوات والبرامج التصميمية بأسعار
            استثنائية
          </p>

          {/* AI Search Highlight */}
          <div className="mx-auto mt-6 max-w-md">
            <div className="flex items-center justify-center gap-2 rounded-full bg-white/20 px-4 py-2 text-sm backdrop-blur-sm">
              <Sparkles className="h-4 w-4" />
              <span>مدعوم بتقنية الذكاء الاصطناعي للبحث الذكي</span>
            </div>
          </div>
          <div className="mt-8 flex items-center justify-center gap-8">
            <div className="text-center">
              <div className="text-3xl font-bold">{products.length}+</div>
              <div className="text-sm opacity-80">منتج متنوع</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">50%</div>
              <div className="text-sm opacity-80">خصومات تصل إلى</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold">24h</div>
              <div className="text-sm opacity-80">توصيل سريع</div>
            </div>
          </div>
        </div>
        <div className="absolute -bottom-16 -right-16 h-32 w-32 rounded-full bg-white/10"></div>
        <div className="absolute -left-8 -top-8 h-24 w-24 rounded-full bg-white/10"></div>
      </div>

      {/* Search and Filter Bar */}
      <div className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur-md dark:border-gray-700 dark:bg-gray-900/95">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:py-6">
          <div className="flex flex-col gap-4">
            {/* Enhanced Search Row with AI Search */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 items-center gap-2 sm:gap-4">
                <div className="relative flex-1">
                  {/* AI-Powered Quick Search */}
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <QuickSearch
                        placeholder="ابحث عن منتج بالذكاء الاصطناعي..."
                        className="w-full"
                      />
                    </div>
                    <Link
                      href="/search"
                      className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary-600 to-primary-600 px-3 py-2.5 text-sm font-medium text-white transition-all hover:from-secondary-900 hover:to-secondary-900 sm:px-4 sm:py-3"
                    >
                      <Brain size={16} className="sm:size-18" />
                      <span className="hidden sm:inline">بحث متقدم</span>
                    </Link>
                  </div>

                  {/* Traditional Local Search - Fallback */}
                  <div className="mt-2">
                    <div className="relative">
                      <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 transform text-gray-400 dark:text-gray-500"
                      />
                      <input
                        type="text"
                        placeholder="بحث محلي في الصفحة..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-10 pr-4 text-sm text-gray-700 transition-all focus:border-primary-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:focus:border-primary-400 dark:focus:bg-gray-700 dark:focus:ring-primary-800"
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-all sm:px-4 sm:py-3 ${
                    showFilters
                      ? 'bg-primary-600 text-white dark:bg-primary-700'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  <SlidersHorizontal size={16} className="sm:size-18" />
                  <span className="hidden sm:inline">فلاتر</span>
                </button>
              </div>

              {/* View Controls */}
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                {/* Sort */}
                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => {
                    const [newSortBy, newSortOrder] = e.target.value.split('-');
                    setSortBy(newSortBy);
                    setSortOrder(newSortOrder as 'asc' | 'desc');
                  }}
                  className="rounded-lg border border-gray-200 bg-white px-2 py-2 text-sm text-gray-900 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:focus:border-primary-400 dark:focus:ring-primary-800 sm:px-3"
                >
                  <option value="name-asc">الاسم (أ-ي)</option>
                  <option value="name-desc">الاسم (ي-أ)</option>
                  <option value="price-asc">السعر (منخفض-عالي)</option>
                  <option value="price-desc">السعر (عالي-منخفض)</option>
                </select>

                {/* View Mode - Hidden on mobile */}
                <div className="hidden rounded-lg border border-gray-200 bg-white p-1 dark:border-gray-600 dark:bg-gray-800 sm:flex">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`rounded p-2 transition-all ${
                      viewMode === 'grid'
                        ? 'bg-primary-600 text-white dark:bg-primary-700'
                        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                    }`}
                  >
                    <Grid size={18} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`rounded p-2 transition-all ${
                      viewMode === 'list'
                        ? 'bg-primary-600 text-white dark:bg-primary-700'
                        : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700'
                    }`}
                  >
                    <List size={18} />
                  </button>
                </div>

                <div className="text-xs text-gray-600 dark:text-gray-400 sm:text-sm">
                  <span className="sm:hidden">{processedProducts.length}</span>
                  <span className="hidden sm:inline">
                    {processedProducts.length} من {products.length} منتج
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Category Filters */}
          <div className="mt-6 flex flex-wrap gap-2">
            <button
              onClick={() => handleCategoryFilter('all')}
              className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                selectedCategory === 'all'
                  ? 'scale-105 bg-primary-600 text-white shadow-lg dark:bg-primary-700'
                  : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
              }`}
            >
              <Tag size={16} />
              جميع المنتجات ({products.length})
            </button>

            {categories.map((category) => {
              const productCount = products.filter(
                (p) => p.category.id === category.id
              ).length;
              return (
                <button
                  key={category.id}
                  onClick={() => handleCategoryFilter(category.id)}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                    selectedCategory === category.id
                      ? 'scale-105 bg-primary-600 text-white shadow-lg dark:bg-primary-700'
                      : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                  }`}
                >
                  <span className="text-lg">{category.icon}</span>
                  <span>
                    {category.nameAr} ({productCount})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* AI Recommendations Section */}
      <div className="mx-auto max-w-7xl px-4 py-12">
        {/* Personalized Recommendations */}
        <RecommendationSection
          type="personalized"
          title="منتجات مقترحة خصيصاً لك"
          limit={8}
          className="mb-16"
          showMetadata={true}
          sessionId={sessionId}
        />

        {/* Trending Products */}
        <RecommendationSection
          type="trending"
          title="المنتجات الأكثر رواجاً هذا الأسبوع"
          limit={6}
          className="mb-16"
          showMetadata={false}
        />
      </div>

      {/* Products Section */}
      <div className="mx-auto max-w-7xl px-4 py-12">
        {processedProducts.length === 0 ? (
          <div className="py-24 text-center">
            <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
              <Search size={32} className="text-gray-400 dark:text-gray-500" />
            </div>
            <h3 className="mb-2 text-2xl font-bold text-gray-900 dark:text-white">
              لا توجد منتجات
            </h3>
            <p className="mx-auto max-w-md text-gray-600 dark:text-gray-400">
              {searchTerm
                ? `لم نجد منتجات تتطابق مع "${searchTerm}"`
                : 'لا توجد منتجات في هذا التصنيف حالياً'}
            </p>
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="mt-4 rounded-lg bg-primary-600 px-6 py-2 text-white transition-colors hover:bg-primary-700 dark:bg-primary-700 dark:hover:bg-primary-800"
              >
                مسح البحث
              </button>
            )}
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                : 'space-y-6'
            }
          >
            {processedProducts.map((product, index) => (
              <div
                key={product.id}
                className={`group relative overflow-hidden rounded-2xl border border-gray-100 bg-white transition-colors duration-200 dark:border-gray-700 dark:bg-gray-800 ${
                  viewMode === 'grid'
                    ? 'flex h-[420px] flex-col '
                    : 'flex min-h-[160px] items-center gap-6 p-6'
                }`}
              >
                {viewMode === 'grid' ? (
                  <>
                    {/* Product Image */}
                    <div
                      className="relative h-56 cursor-pointer overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800"
                      onClick={() =>
                        router.push(`/marketplace/product/${product.id}`)
                      }
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.nameAr}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const fallback =
                              target.parentElement?.querySelector(
                                '.image-fallback'
                              );
                            if (fallback)
                              (fallback as HTMLElement).style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className={`image-fallback flex h-full w-full items-center justify-center ${product.image ? 'hidden' : 'flex'}`}
                      >
                        <div className="text-center">
                          <div className="mb-2 text-6xl text-gray-300 dark:text-gray-600">
                            {categories.find(
                              (c) => c.nameAr === product.category.nameAr
                            )?.icon || '📦'}
                          </div>
                          <div className="text-sm font-medium text-gray-500 dark:text-gray-400">
                            {product.category.nameAr}
                          </div>
                        </div>
                      </div>

                      {/* Overlay Actions */}
                      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                        <div className="flex gap-3">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleWishlist(product.id);
                            }}
                            className={`flex h-12 w-12 items-center justify-center rounded-full backdrop-blur-sm transition-colors ${
                              wishlist.includes(product.id)
                                ? 'bg-red-500 text-white'
                                : 'bg-white/90 text-gray-700 hover:bg-white dark:bg-gray-800/90 dark:text-gray-300 dark:hover:bg-gray-800'
                            }`}
                          >
                            <Heart
                              size={20}
                              className={
                                wishlist.includes(product.id)
                                  ? 'fill-current'
                                  : ''
                              }
                            />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/marketplace/product/${product.id}`);
                            }}
                            className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-gray-700 backdrop-blur-sm transition-colors hover:bg-white dark:bg-gray-800/90 dark:text-gray-300 dark:hover:bg-gray-800"
                          >
                            <Eye size={20} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(
                                `/marketplace/checkout/${product.id}`
                              );
                            }}
                            className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-600 text-white backdrop-blur-sm transition-colors hover:bg-primary-700 dark:bg-primary-700 dark:hover:bg-primary-800"
                          >
                            <ShoppingCart size={20} />
                          </button>
                        </div>
                      </div>

                      {/* Badges */}
                      {product.isFeatured && (
                        <div className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 px-3 py-1 text-xs font-bold text-white">
                          <Star size={12} className="fill-current" />
                          مميز
                        </div>
                      )}

                      {product.originalPrice &&
                        product.originalPrice > product.price && (
                          <div className="absolute left-4 top-4 flex items-center gap-1 rounded-full bg-red-500 px-3 py-1 text-xs font-bold text-white">
                            <Zap size={12} />-
                            {Math.round(
                              ((product.originalPrice - product.price) /
                                product.originalPrice) *
                                100
                            )}
                            %
                          </div>
                        )}
                    </div>

                    {/* Product Info */}
                    <div className="flex flex-1 flex-col p-6">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="inline-flex items-center rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700 dark:bg-primary-900/30 dark:text-primary-400">
                          {product.category.nameAr}
                        </span>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={12}
                              className="fill-yellow-400 text-yellow-400"
                            />
                          ))}
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            (4.8)
                          </span>
                        </div>
                      </div>

                      <h3
                        className="mb-3 line-clamp-2 min-h-[3.5rem] cursor-pointer text-lg font-bold text-gray-900 transition-colors hover:text-primary-600 dark:text-white dark:hover:text-primary-400"
                        onClick={() =>
                          router.push(`/marketplace/product/${product.id}`)
                        }
                        title={product.nameAr}
                      >
                        {product.nameAr}
                      </h3>

                      <div className="mb-4 flex items-center gap-3">
                        <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                          {formatPrice(product.price, product.currency)}
                        </span>
                        {product.originalPrice &&
                          product.originalPrice > product.price && (
                            <span className="text-sm text-gray-400 line-through dark:text-gray-500">
                              {formatPrice(
                                product.originalPrice,
                                product.currency
                              )}
                            </span>
                          )}
                      </div>

                      <div className="mt-auto flex gap-2">
                        <button
                          onClick={() =>
                            router.push(`/marketplace/product/${product.id}`)
                          }
                          className="flex-1 rounded-xl bg-gradient-to-r from-primary-600 to-primary-700 px-4 py-3 font-medium text-white transition-colors hover:from-secondary-900 hover:to-secondary-900 dark:from-primary-700 dark:to-primary-800 dark:hover:from-primary-800 dark:hover:to-primary-900"
                        >
                          عرض التفاصيل
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* List View */}
                    <div className="h-32 w-48 flex-shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-700 dark:to-gray-800">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.nameAr}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <div className="text-4xl text-gray-300 dark:text-gray-600">
                            📦
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="rounded-full bg-primary-50 px-2 py-1 text-xs font-medium text-primary-700 dark:bg-primary-900/30 dark:text-primary-400">
                          {product.category.nameAr}
                        </span>
                        {product.isFeatured && (
                          <span className="flex items-center gap-1 rounded-full bg-yellow-50 px-2 py-1 text-xs font-medium text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400">
                            <Star size={10} className="fill-current" />
                            مميز
                          </span>
                        )}
                      </div>
                      <h3 className="mb-2 text-xl font-bold text-gray-900 dark:text-white">
                        {product.nameAr}
                      </h3>
                      <div className="mb-3 flex items-center gap-3">
                        <span className="text-2xl font-bold text-primary-600 dark:text-primary-400">
                          {formatPrice(product.price, product.currency)}
                        </span>
                        {product.originalPrice &&
                          product.originalPrice > product.price && (
                            <span className="text-lg text-gray-400 line-through dark:text-gray-500">
                              {formatPrice(
                                product.originalPrice,
                                product.currency
                              )}
                            </span>
                          )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() =>
                            router.push(`/marketplace/product/${product.id}`)
                          }
                          className="rounded-lg bg-primary-600 px-6 py-2 font-medium text-white transition-colors hover:bg-primary-700 dark:bg-primary-700 dark:hover:bg-primary-800"
                        >
                          عرض التفاصيل
                        </button>
                        <button
                          onClick={() => toggleWishlist(product.id)}
                          className={`rounded-lg px-3 py-2 transition-colors ${
                            wishlist.includes(product.id)
                              ? 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                              : 'bg-gray-50 text-gray-600 hover:bg-gray-100 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
                          }`}
                        >
                          <Heart
                            size={18}
                            className={
                              wishlist.includes(product.id)
                                ? 'fill-current'
                                : ''
                            }
                          />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Enhanced CTA Section */}
      <div className="border-t border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
        <div className="mx-auto max-w-7xl px-4 py-16">
          <div className="rounded-3xl bg-gradient-to-r from-purple-600 via-primary-600 to-indigo-600 px-8 py-12 text-center text-white shadow-2xl dark:from-purple-700 dark:via-primary-700 dark:to-indigo-700 dark:shadow-gray-900/50">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
              <TrendingUp size={28} className="text-white" />
            </div>
            <h2 className="mb-4 text-3xl font-bold">
              هل تريد عرض منتجك في السوق؟
            </h2>
            <p className="mx-auto mb-8 max-w-2xl text-lg opacity-90">
              انضم إلى مجتمع البائعين المميزين وابدأ في عرض منتجاتك لآلاف
              العملاء المحتملين
            </p>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <button className="rounded-xl bg-white px-8 py-4 font-bold text-purple-600 transition-all hover:scale-105 hover:bg-gray-100">
                ابدأ البيع الآن
              </button>
              <button className="rounded-xl border-2 border-white/30 px-8 py-4 font-bold text-white transition-all hover:bg-white/10">
                تعرف على المزيد
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Main page component with Suspense boundary
export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-96 items-center justify-center bg-gray-50 dark:bg-gray-900">
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-secondary-900 dark:border-primary-400"></div>
        </div>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
}
