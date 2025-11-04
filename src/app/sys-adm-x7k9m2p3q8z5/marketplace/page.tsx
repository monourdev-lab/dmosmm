'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  ShoppingBag, Package, Users, DollarSign, 
  TrendingUp, ShoppingCart, Eye, Plus,
  Edit, Trash2, ToggleLeft, ToggleRight,
  AlertTriangle, Archive, CheckCircle
} from 'lucide-react'

interface Category {
  id: string
  name: string
  nameAr: string
  description: string
  icon: string
  isActive: boolean
  sortOrder: number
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
  isActive: boolean
  isFeatured: boolean
  image?: string
  stock?: number
  stockCount?: number
  category: {
    name: string
    nameAr: string
  }
  _count: {
    orders: number
  }
}

interface Order {
  id: string
  status: string
  totalAmount: number
  currency: string
  createdAt: string
  user: {
    name: string
    email: string
  }
  product: {
    nameAr: string
  }
}

interface MarketplaceStats {
  totalProducts: number
  totalCategories: number
  totalOrders: number
  totalRevenue: number
  activeProducts: number
  pendingOrders: number
}

export default function AdminMarketplacePage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'categories' | 'products'>('categories')
  const [categories, setCategories] = useState<Category[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actionLoading, setActionLoading] = useState<string | null>(null) // Track which action is loading

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      
      const token = localStorage.getItem('adminToken')
      if (!token) {
        router.push('/sys-adm-x7k9m2p3q8z5/login')
        return
      }

      const [categoriesRes, productsRes] = await Promise.all([
        fetch('/api/sys-adm-x7k9m2p3q8z5/marketplace/categories', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/sys-adm-x7k9m2p3q8z5/marketplace/products', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ])

      if (!categoriesRes.ok || !productsRes.ok) {
        throw new Error('Failed to fetch marketplace data')
      }

      const categoriesData = await categoriesRes.json()
      const productsData = await productsRes.json()
      
      // Debug: Log the product data to see what fields are available
      console.log('Products data:', productsData.products?.[0])

      setCategories(categoriesData.categories)
      setProducts(productsData.products)
    } catch (error) {
      console.error('Error fetching marketplace data:', error)
      setError('فشل في تحميل بيانات السوق')
    } finally {
      setLoading(false)
    }
  }

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(price)
  }

  const handleToggleStatus = async (type: 'category' | 'product', id: string, currentStatus: boolean) => {
    const actionKey = `toggle-${type}-${id}`
    setActionLoading(actionKey)
    
    try {
      const token = localStorage.getItem('adminToken')
      if (!token) {
        alert('لم يتم العثور على رمز المصادقة. يرجى تسجيل الدخول مرة أخرى.')
        return
      }
      
      const url = type === 'category' 
        ? `/api/sys-adm-x7k9m2p3q8z5/marketplace/categories/${id}`
        : `/api/sys-adm-x7k9m2p3q8z5/marketplace/products/${id}`

      let requestBody: any = { isActive: !currentStatus }
      
      // For products, we need to fetch existing data first to provide required fields
      if (type === 'product') {
        const getResponse = await fetch(url, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        
        if (!getResponse.ok) {
          throw new Error('Failed to fetch product data')
        }
        
        const productData = await getResponse.json()
        const product = productData.product
        
        // Include all required fields with existing data
        requestBody = {
          name: product.name,
          nameAr: product.nameAr,
          description: product.description,
          descriptionAr: product.descriptionAr,
          categoryId: product.categoryId,
          price: product.price,
          originalPrice: product.originalPrice,
          currency: product.currency,
          duration: product.duration,
          durationAr: product.durationAr,
          features: product.features,
          featuresAr: product.featuresAr,
          image: product.image,
          isActive: !currentStatus, // This is the field we want to toggle
          isFeatured: product.isFeatured,
          stockCount: product.stockCount,
          deliveryTime: product.deliveryTime,
          deliveryTimeAr: product.deliveryTimeAr,
          instructions: product.instructions,
          instructionsAr: product.instructionsAr,
          sortOrder: product.sortOrder
        }
      }

      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to update status')
      }

      const newStatus = !currentStatus ? 'تم تفعيل' : 'تم إلغاء تفعيل'
      const itemType = type === 'category' ? 'الفئة' : 'المنتج'
      alert(`${newStatus} ${itemType} بنجاح`)
      
      // Refresh data
      await fetchData()
    } catch (error) {
      console.error('Error updating status:', error)
      alert(`فشل في تحديث الحالة: ${(error as Error).message}`)
    } finally {
      setActionLoading(null)
    }
  }

  const handleDelete = async (type: 'category' | 'product', id: string, name: string) => {
    const itemType = type === 'category' ? 'الفئة' : 'المنتج'
    const confirmMessage = `هل أنت متأكد من حذف ${itemType} "${name}"؟\n\nتنبيه: هذا الإجراء لا يمكن التراجع عنه.`
    
    if (!confirm(confirmMessage)) {
      return
    }

    const actionKey = `delete-${type}-${id}`
    setActionLoading(actionKey)

    try {
      const token = localStorage.getItem('adminToken')
      if (!token) {
        alert('لم يتم العثور على رمز المصادقة. يرجى تسجيل الدخول مرة أخرى.')
        return
      }
      
      const url = type === 'category' 
        ? `/api/sys-adm-x7k9m2p3q8z5/marketplace/categories/${id}`
        : `/api/sys-adm-x7k9m2p3q8z5/marketplace/products/${id}`

      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to delete item')
      }

      alert(`تم حذف ${itemType} بنجاح`)
      // Refresh data
      await fetchData()
    } catch (error) {
      console.error('Error deleting item:', error)
      alert(`فشل في حذف ${itemType}: ${(error as Error).message}`)
    } finally {
      setActionLoading(null)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 dark:text-red-400 text-lg mb-4">{error}</div>
        <button 
          onClick={fetchData}
          className="bg-blue-600 dark:bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700 dark:hover:bg-blue-600"
        >
          إعادة المحاولة
        </button>
      </div>
    )
  }

  // Calculate stock statistics
  const outOfStockCount = products.filter(p => (p.stockCount || p.stock || 0) === 0).length;
  const lowStockCount = products.filter(p => {
    const stock = p.stockCount || p.stock || 0;
    return stock > 0 && stock <= 5;
  }).length;
  const inStockCount = products.filter(p => (p.stockCount || p.stock || 0) > 5).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">إدارة السوق</h1>
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400" />
              <span className="text-gray-600 dark:text-gray-400">متوفر: {inStockCount}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="w-4 h-4 text-yellow-500 dark:text-yellow-400" />
              <span className="text-gray-600 dark:text-gray-400">مخزون منخفض: {lowStockCount}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="w-4 h-4 text-red-500 dark:text-red-400" />
              <span className="text-gray-600 dark:text-gray-400">نفد المخزون: {outOfStockCount}</span>
            </div>
            {outOfStockCount > 0 && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 animate-pulse">
                <Archive className="w-3 h-3 mr-1" />
                {outOfStockCount} منتج غير متاح
              </span>
            )}
          </div>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/sys-adm-x7k9m2p3q8z5/marketplace/categories/new')}
            className="bg-green-600 dark:bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-700 dark:hover:bg-green-600"
          >
            إضافة فئة جديدة
          </button>
          <button
            onClick={() => router.push('/sys-adm-x7k9m2p3q8z5/marketplace/products/new')}
            className="bg-blue-600 dark:bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600"
          >
            إضافة منتج جديد
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8 space-x-reverse">
          <button
            onClick={() => setActiveTab('categories')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'categories'
                ? 'border-blue-500 dark:border-blue-400 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            الفئات ({categories.length})
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`py-2 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'products'
                ? 'border-blue-500 dark:border-blue-400 text-blue-600 dark:text-blue-400'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
            }`}
          >
            المنتجات ({products.length})
          </button>
        </nav>
      </div>

      {/* Categories Tab */}
      {activeTab === 'categories' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  الفئة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  المنتجات
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  الترتيب
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  الحالة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {categories.map((category) => (
                <tr key={category.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="text-2xl ml-3">{category.icon}</div>
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{category.nameAr}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{category.name}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {category._count.products} منتج
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {category.sortOrder}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleToggleStatus('category', category.id, category.isActive)}
                      disabled={actionLoading === `toggle-category-${category.id}`}
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        category.isActive
                          ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                          : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                      } ${
                        actionLoading === `toggle-category-${category.id}` ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      {actionLoading === `toggle-category-${category.id}` ? 'جاري التحديث...' : (category.isActive ? 'نشط' : 'غير نشط')}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => router.push(`/admin/marketplace/categories/${category.id}`)}
                      disabled={actionLoading !== null}
                      className={`text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 ml-4 ${
                        actionLoading !== null ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      تحرير
                    </button>
                    <button
                      onClick={() => handleDelete('category', category.id, category.nameAr)}
                      disabled={actionLoading === `delete-category-${category.id}` || actionLoading !== null}
                      className={`text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 ${
                        actionLoading !== null ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      {actionLoading === `delete-category-${category.id}` ? 'جاري الحذف...' : 'حذف'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Products Tab */}
      {activeTab === 'products' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  المنتج
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  الفئة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  السعر
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  الطلبات
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  المخزون
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  الحالة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{product.nameAr}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{product.name}</div>
                      {product.isFeatured && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 mt-1">
                          مميز
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {product.category.nameAr}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    <div>{formatPrice(product.price, product.currency)}</div>
                    {product.originalPrice && product.originalPrice > product.price && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 line-through">
                        {formatPrice(product.originalPrice, product.currency)}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                    {product._count.orders} طلب
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {(() => {
                      const stockCount = product.stockCount || product.stock || 0;
                      const isOutOfStock = stockCount === 0;
                      const isLowStock = stockCount > 0 && stockCount <= 5;
                      
                      return (
                        <div className="flex items-center gap-2">
                          {isOutOfStock ? (
                            <>
                              <AlertTriangle className="w-4 h-4 text-red-500 dark:text-red-400" />
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
                                نفد المخزون
                              </span>
                            </>
                          ) : isLowStock ? (
                            <>
                              <AlertTriangle className="w-4 h-4 text-yellow-500 dark:text-yellow-400" />
                              <div className="flex flex-col">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300">
                                  مخزون منخفض
                                </span>
                                <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">{stockCount} متبقي</span>
                              </div>
                            </>
                          ) : (
                            <>
                              <CheckCircle className="w-4 h-4 text-green-500 dark:text-green-400" />
                              <div className="flex flex-col">
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
                                  متوفر
                                </span>
                                <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">{stockCount} قطعة</span>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleStatus('product', product.id, product.isActive)}
                        disabled={actionLoading === `toggle-product-${product.id}`}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          product.isActive
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300'
                            : 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300'
                        } ${
                          actionLoading === `toggle-product-${product.id}` ? 'opacity-50 cursor-not-allowed' : ''
                        }`}
                      >
                        {actionLoading === `toggle-product-${product.id}` ? 'جاري التحديث...' : (product.isActive ? 'نشط' : 'غير نشط')}
                      </button>
                      
                      {/* Out of Stock Badge */}
                      {(product.stockCount || product.stock || 0) === 0 && (
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
                          <Archive className="w-3 h-3 mr-1" />
                          غير متاح
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => router.push(`/admin/marketplace/products/${product.id}`)}
                      disabled={actionLoading !== null}
                      className={`text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 ml-4 ${
                        actionLoading !== null ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      تحرير
                    </button>
                    <button
                      onClick={() => handleDelete('product', product.id, product.nameAr)}
                      disabled={actionLoading === `delete-product-${product.id}` || actionLoading !== null}
                      className={`text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300 ${
                        actionLoading !== null ? 'opacity-50 cursor-not-allowed' : ''
                      }`}
                    >
                      {actionLoading === `delete-product-${product.id}` ? 'جاري الحذف...' : 'حذف'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
