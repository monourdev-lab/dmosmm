'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  ShoppingBag, Package, Users, DollarSign, 
  TrendingUp, ShoppingCart, Eye, Plus,
  ArrowUpRight, Activity, Clock, CheckCircle,
  AlertTriangle
} from 'lucide-react'

interface MarketplaceStats {
  totalProducts: number
  totalCategories: number
  totalOrders: number
  totalRevenue: number
  activeProducts: number
  pendingOrders: number
  recentOrders: Order[]
  topProducts: Product[]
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
    name: string
  }
}

interface Product {
  id: string
  nameAr: string
  name: string
  price: number
  currency: string
  image?: string
  _count: {
    orders: number
  }
}

export default function MarketplaceOverviewPage() {
  const router = useRouter()
  const [stats, setStats] = useState<MarketplaceStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const token = localStorage.getItem('adminToken')
      if (!token) {
        router.push('/admin/login')
        return
      }

      const response = await fetch('/api/admin/marketplace/stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      const data = await response.json().catch(() => ({}))
      
      if (!response.ok) {
        throw new Error(data.error || `خطأ في الخادم: ${response.status}`)
      }

      if (data.success !== false) {
        setStats(data)
      } else {
        throw new Error(data.error || 'فشل في تحميل إحصائيات السوق')
      }
    } catch (error) {
      console.error('Error fetching marketplace stats:', error)
      setError((error as Error).message || 'فشل في تحميل إحصائيات السوق. يرجى المحاولة مرة أخرى.')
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800'
      case 'PENDING': return 'bg-yellow-100 text-yellow-800'
      case 'PROCESSING': return 'bg-blue-100 text-blue-800'
      case 'CANCELLED': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'مكتمل'
      case 'PENDING': return 'في الانتظار'
      case 'PROCESSING': return 'قيد المعالجة'
      case 'CANCELLED': return 'ملغى'
      default: return status
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error || !stats) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 text-lg mb-4">{error || 'خطأ في تحميل البيانات'}</div>
        <button 
          onClick={fetchStats}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
        >
          إعادة المحاولة
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">نظرة عامة على السوق</h1>
          <p className="text-gray-600 mt-1">إدارة المنتجات والطلبات والمبيعات</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => router.push('/admin/marketplace/categories/new')}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Plus size={16} />
            إضافة فئة
          </button>
          <button
            onClick={() => router.push('/admin/marketplace/products/new')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus size={16} />
            إضافة منتج
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">إجمالي المنتجات</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalProducts}</p>
              <p className="text-sm text-green-600">
                {stats.activeProducts} نشط
              </p>
            </div>
            <div className="bg-blue-50 p-3 rounded-lg">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">الفئات</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalCategories}</p>
              <p className="text-sm text-gray-500">فئات المنتجات</p>
            </div>
            <div className="bg-green-50 p-3 rounded-lg">
              <ShoppingBag className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">إجمالي الطلبات</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalOrders}</p>
              <p className="text-sm text-yellow-600">
                {stats.pendingOrders} في الانتظار
              </p>
            </div>
            <div className="bg-yellow-50 p-3 rounded-lg">
              <ShoppingCart className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">إجمالي الإيرادات</p>
              <p className="text-3xl font-bold text-gray-900">{formatPrice(stats.totalRevenue, 'USD')}</p>
              <p className="text-sm text-green-600 flex items-center gap-1">
                <TrendingUp size={12} />
                نمو مستمر
              </p>
            </div>
            <div className="bg-emerald-50 p-3 rounded-lg">
              <DollarSign className="w-6 h-6 text-emerald-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <button
          onClick={() => router.push('/admin/marketplace')}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 flex items-center gap-3 text-right"
        >
          <div className="bg-blue-50 p-2 rounded-lg">
            <Package className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">إدارة المنتجات</p>
            <p className="text-sm text-gray-500">عرض وتعديل المنتجات</p>
          </div>
        </button>

        <button
          onClick={() => router.push('/admin/marketplace/orders')}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 flex items-center gap-3 text-right"
        >
          <div className="bg-green-50 p-2 rounded-lg">
            <ShoppingCart className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">إدارة الطلبات</p>
            <p className="text-sm text-gray-500">متابعة الطلبات والحالات</p>
          </div>
        </button>

        <button
          onClick={() => router.push('/admin/marketplace/analytics')}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 flex items-center gap-3 text-right"
        >
          <div className="bg-purple-50 p-2 rounded-lg">
            <Activity className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">التحليلات</p>
            <p className="text-sm text-gray-500">تقارير المبيعات والأداء</p>
          </div>
        </button>

        <button
          onClick={() => router.push('/admin/credits')}
          className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 flex items-center gap-3 text-right"
        >
          <div className="bg-orange-50 p-2 rounded-lg">
            <Users className="w-5 h-5 text-orange-600" />
          </div>
          <div>
            <p className="font-medium text-gray-900">إدارة النقاط</p>
            <p className="text-sm text-gray-500">نقاط المستخدمين</p>
          </div>
        </button>
      </div>

      {/* Recent Orders and Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">أحدث الطلبات</h2>
            <button
              onClick={() => router.push('/admin/marketplace/orders')}
              className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-sm"
            >
              عرض الكل
              <ArrowUpRight size={14} />
            </button>
          </div>
          
          <div className="space-y-3">
            {stats.recentOrders.slice(0, 5).map((order) => (
              <div key={order.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="bg-white p-2 rounded-lg">
                    <ShoppingCart size={16} className="text-gray-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{order.product.nameAr}</p>
                    <p className="text-xs text-gray-500">{order.user.name}</p>
                  </div>
                </div>
                <div className="text-left">
                  <p className="font-medium text-gray-900 text-sm">
                    {formatPrice(order.totalAmount, order.currency)}
                  </p>
                  <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                    {getStatusText(order.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Products */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">المنتجات الأكثر مبيعاً</h2>
            <button
              onClick={() => router.push('/admin/marketplace')}
              className="text-blue-600 hover:text-blue-800 flex items-center gap-1 text-sm"
            >
              عرض الكل
              <ArrowUpRight size={14} />
            </button>
          </div>
          
          <div className="space-y-3">
            {stats.topProducts.slice(0, 5).map((product, index) => (
              <div key={product.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-50 text-blue-600 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold">
                    {index + 1}
                  </div>
                  <div className="flex items-center gap-3">
                    {product.image ? (
                      <img 
                        src={product.image} 
                        alt={product.nameAr}
                        className="w-8 h-8 rounded object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center">
                        <Package size={14} className="text-gray-400" />
                      </div>
                    )}
                    <div>
                      <p className="font-medium text-gray-900 text-sm">{product.nameAr}</p>
                      <p className="text-xs text-gray-500">{formatPrice(product.price, product.currency)}</p>
                    </div>
                  </div>
                </div>
                <div className="text-left">
                  <p className="font-medium text-gray-900 text-sm">{product._count.orders} طلب</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
