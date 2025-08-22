'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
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
      const categoryFromUrl = searchParams.get('category');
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
      <div className="flex min-h-96 items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-secondary-900"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-12 text-center">
        <div className="mb-4 text-lg text-red-600">{error}</div>
        <button
          onClick={fetchData}
          className="rounded bg-secondary-900 px-4 py-2 text-white hover:bg-blue-700"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 py-8 text-center text-white">
        <h1 className="mb-2 text-3xl font-bold">سوق المصمم</h1>
        <p className="text-lg opacity-90">
          اشترك في أفضل الأدوات والبرامج بأسعار مميزة
        </p>
      </div>

      {/* Category Filters */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-800">تصفح المنتجات</h2>
          <div className="text-sm text-gray-600">
            {filteredProducts.length} منتج
          </div>
        </div>

        {/* Category Filter Buttons */}
        <div className="mb-8 flex flex-wrap gap-3">
          <button
            onClick={() => handleCategoryFilter('all')}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
              selectedCategory === 'all'
                ? 'bg-secondary-900 text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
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
                    ? 'bg-secondary-900 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <span>{category.icon}</span>
                <span>
                  {category.nameAr} ({productCount})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Products Grid */}
      <section>
        {filteredProducts.length === 0 ? (
          <div className="py-12 text-center">
            <div className="mb-4 text-6xl">📦</div>
            <h3 className="mb-2 text-xl font-semibold text-gray-700">
              لا توجد منتجات
            </h3>
            <p className="text-gray-500">
              لا توجد منتجات في هذا التصنيف حالياً
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="group cursor-pointer overflow-hidden rounded-xl border border-gray-100 bg-white shadow-lg transition-all duration-300 hover:shadow-xl"
                onClick={() =>
                  router.push(`/marketplace/product/${product.id}`)
                }
              >
                {/* Product Thumbnail */}
                <div className="relative h-48 overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100">
                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.nameAr}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onError={(e) => {
                        // Hide the broken image and show fallback
                        const target = e.target as HTMLImageElement;
                        target.style.display = 'none';
                        if (target.parentElement) {
                          const fallback =
                            target.parentElement.querySelector(
                              '.image-fallback'
                            );
                          if (fallback) {
                            (fallback as HTMLElement).style.display = 'flex';
                          }
                        }
                      }}
                    />
                  ) : null}
                  {/* Fallback content - always rendered but hidden unless image fails */}
                  <div
                    className={`image-fallback flex h-full w-full items-center justify-center ${product.image ? 'hidden' : 'flex'}`}
                  >
                    <div className="text-center">
                      <div className="mb-2 text-6xl text-gray-300">
                        {categories.find(
                          (c) => c.nameAr === product.category.nameAr
                        )?.icon || '📦'}
                      </div>
                      <div className="text-sm font-medium text-gray-500">
                        {product.category.nameAr}
                      </div>
                    </div>
                  </div>

                  {/* Featured Badge */}
                  {product.isFeatured && (
                    <div className="absolute right-3 top-3 rounded-full bg-gradient-to-r from-yellow-400 to-orange-500 px-2 py-1 text-xs font-medium text-white shadow-lg">
                      ⭐ مميز
                    </div>
                  )}

                  {/* Discount Badge */}
                  {product.originalPrice &&
                    product.originalPrice > product.price && (
                      <div className="absolute left-3 top-3 rounded-full bg-red-500 px-2 py-1 text-xs font-medium text-white shadow-lg">
                        -
                        {Math.round(
                          ((product.originalPrice - product.price) /
                            product.originalPrice) *
                            100
                        )}
                        %
                      </div>
                    )}
                </div>

                {/* Product Info Card */}
                <div className="p-5">
                  {/* Category */}
                  <div className="mb-3 flex items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-secondary-900">
                      {product.category.nameAr}
                    </span>
                  </div>

                  {/* Product Title */}
                  <h3 className="mb-3 line-clamp-2 min-h-[3.5rem] text-lg font-bold text-gray-800">
                    {product.nameAr}
                  </h3>

                  {/* Price Section */}
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-2xl font-bold text-secondary-900">
                        {formatPrice(product.price, product.currency)}
                      </span>
                      {product.originalPrice &&
                        product.originalPrice > product.price && (
                          <span className="text-sm text-gray-400 line-through">
                            {formatPrice(
                              product.originalPrice,
                              product.currency
                            )}
                          </span>
                        )}
                    </div>
                  </div>

                  {/* Action Button */}
                  <button className="w-full transform rounded-lg bg-gradient-to-r from-primary-500 to-primary-600 px-4 py-2.5 font-medium text-white transition-all duration-200 hover:from-secondary-900 hover:to-secondary-900 group-hover:scale-[1.02]">
                    عرض التفاصيل
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CTA Section */}
      <section className="rounded-lg bg-gradient-to-r from-secondary-900 to-secondary-900 p-8 text-center text-white">
        <h2 className="mb-4 text-2xl font-bold">هل تود عرض منتجك للبيع؟</h2>
        <p className="mb-6 text-lg opacity-90">تواصل معنا وسنتولى عرضه لك.</p>
        <button className="rounded-lg bg-white px-6 py-3 font-medium text-primary-900 transition-colors hover:bg-gray-100">
          تواصل معنا
        </button>
      </section>
    </div>
  );
}

// Main page component with Suspense boundary
export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-96 items-center justify-center">
          <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-secondary-900"></div>
        </div>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
}
