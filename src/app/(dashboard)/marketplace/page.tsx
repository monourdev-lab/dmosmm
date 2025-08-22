'use client'

import { useState, useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

interface Category {
  id: string
  name: string
  nameAr: string
  description: string
  icon: string
  _count: {
    products: number
  }
}

interface Product {
  id: string
  name: string
  nameAr: string
  price: number
  originalPrice?: number
  currency: string
  image: string
  isFeatured: boolean
  category: {
    id: string
    name: string
    nameAr: string
  }
}

// Component that uses useSearchParams
function MarketplaceContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    filterProducts()
  }, [selectedCategory, products])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      const [categoriesRes, productsRes] = await Promise.all([
        fetch('/api/marketplace/categories'),
        fetch('/api/marketplace/products') // Get all products
      ])

      if (!categoriesRes.ok || !productsRes.ok) {
        throw new Error('Failed to fetch marketplace data')
      }

      const categoriesData = await categoriesRes.json()
      const productsData = await productsRes.json()

      setCategories(categoriesData.categories)
      setProducts(productsData.products)
      
      // Initialize with URL parameter if exists
      const categoryFromUrl = searchParams.get('category')
      if (categoryFromUrl) {
        setSelectedCategory(categoryFromUrl)
      }
    } catch (error) {
      console.error('Error fetching marketplace data:', error)
      setError('فشل في تحميل بيانات السوق')
    } finally {
      setLoading(false)
    }
  }

  const filterProducts = () => {
    if (selectedCategory === 'all') {
      setFilteredProducts(products)
    } else {
      const filtered = products.filter(product => product.category.id === selectedCategory)
      setFilteredProducts(filtered)
    }
  }

  const handleCategoryFilter = (categoryId: string) => {
    setSelectedCategory(categoryId)
    // Update URL without page refresh
    const newUrl = categoryId === 'all' ? '/marketplace' : `/marketplace?category=${categoryId}`
    window.history.pushState({}, '', newUrl)
  }

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(price)
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 text-lg mb-4">{error}</div>
        <button 
          onClick={fetchData}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          إعادة المحاولة
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center py-8 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg">
        <h1 className="text-3xl font-bold mb-2">سوق المصمم</h1>
        <p className="text-lg opacity-90">اشترك في أفضل الأدوات والبرامج بأسعار مميزة</p>
      </div>

      {/* Category Filters */}
      <section>
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-800">تصفح المنتجات</h2>
          <div className="text-sm text-gray-600">
            {filteredProducts.length} منتج
          </div>
        </div>
        
        {/* Category Filter Buttons */}
        <div className="flex flex-wrap gap-3 mb-8">
          <button
            onClick={() => handleCategoryFilter('all')}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
              selectedCategory === 'all'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            جميع المنتجات ({products.length})
          </button>
          
          {categories.map((category) => {
            const productCount = products.filter(p => p.category.id === category.id).length
            return (
              <button
                key={category.id}
                onClick={() => handleCategoryFilter(category.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2 ${
                  selectedCategory === category.id
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <span>{category.icon}</span>
                <span>{category.nameAr} ({productCount})</span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Products Grid */}
      <section>
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📦</div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">لا توجد منتجات</h3>
            <p className="text-gray-500">لا توجد منتجات في هذا التصنيف حالياً</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer border border-gray-100 overflow-hidden group"
              onClick={() => router.push(`/marketplace/product/${product.id}`)}
            >
              {/* Product Thumbnail */}
              <div className="relative h-48 bg-gradient-to-br from-gray-50 to-gray-100 overflow-hidden">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.nameAr}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      // Hide the broken image and show fallback
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      if (target.parentElement) {
                        const fallback = target.parentElement.querySelector('.image-fallback');
                        if (fallback) {
                          (fallback as HTMLElement).style.display = 'flex';
                        }
                      }
                    }}
                  />
                ) : null}
                {/* Fallback content - always rendered but hidden unless image fails */}
                <div className={`image-fallback w-full h-full flex items-center justify-center ${product.image ? 'hidden' : 'flex'}`}>
                  <div className="text-center">
                    <div className="text-6xl text-gray-300 mb-2">
                      {categories.find(c => c.nameAr === product.category.nameAr)?.icon || '📦'}
                    </div>
                    <div className="text-sm text-gray-500 font-medium">
                      {product.category.nameAr}
                    </div>
                  </div>
                </div>
                
                {/* Featured Badge */}
                {product.isFeatured && (
                  <div className="absolute top-3 right-3 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs px-2 py-1 rounded-full font-medium shadow-lg">
                    ⭐ مميز
                  </div>
                )}
                
                {/* Discount Badge */}
                {product.originalPrice && product.originalPrice > product.price && (
                  <div className="absolute top-3 left-3 bg-red-500 text-white text-xs px-2 py-1 rounded-full font-medium shadow-lg">
                    -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                  </div>
                )}
              </div>
              
              {/* Product Info Card */}
              <div className="p-5">
                {/* Category */}
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-xs bg-blue-50 text-blue-600 px-2 py-1 rounded-full font-medium">
                    {product.category.nameAr}
                  </span>
                </div>
                
                {/* Product Title */}
                <h3 className="font-bold text-lg mb-3 text-gray-800 line-clamp-2 min-h-[3.5rem]">
                  {product.nameAr}
                </h3>
                
                {/* Price Section */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex flex-col">
                    <span className="text-2xl font-bold text-blue-600">
                      {formatPrice(product.price, product.currency)}
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <span className="text-sm text-gray-400 line-through">
                        {formatPrice(product.originalPrice, product.currency)}
                      </span>
                    )}
                  </div>
                </div>
                
                {/* Action Button */}
                <button className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-2.5 px-4 rounded-lg transition-all duration-200 transform group-hover:scale-[1.02]">
                  عرض التفاصيل
                </button>
              </div>
            </div>
            ))}
          </div>
        )}
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg p-8 text-center">
        <h2 className="text-2xl font-bold mb-4">هل تحتاج مساعدة في الاختيار؟</h2>
        <p className="text-lg opacity-90 mb-6">
          تواصل معنا وسنساعدك في اختيار أفضل الأدوات التي تناسب احتياجاتك
        </p>
        <button className="bg-white text-purple-600 px-6 py-3 rounded-lg font-medium hover:bg-gray-100 transition-colors">
          تواصل معنا
        </button>
      </section>
    </div>
  )
}

// Main page component with Suspense boundary
export default function MarketplacePage() {
  return (
    <Suspense fallback={
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    }>
      <MarketplaceContent />
    </Suspense>
  )
}
