'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Package, Clock, CheckCircle, XCircle, RefreshCw, Eye, Calendar, CreditCard } from 'lucide-react';
import Link from 'next/link';
import DashboardLayout from '@/components/dashboard/DashboardLayout';

interface Order {
  id: string;
  quantity: number;
  price: number;
  totalAmount: number;
  currency: string;
  status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
  paymentMethod?: string;
  paymentId?: string;
  deliveryDetails?: string;
  notes?: string;
  createdAt: string;
  deliveredAt?: string;
  product: {
    id: string;
    name: string;
    nameAr: string;
    image?: string;
    deliveryTime: string;
    deliveryTimeAr: string;
    instructions?: string;
    instructionsAr?: string;
    category: {
      name: string;
      nameAr: string;
    };
  };
}

const statusConfig = {
  PENDING: {
    label: 'في انتظار التأكيد',
    color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400',
    icon: Clock
  },
  CONFIRMED: {
    label: 'مؤكد',
    color: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400',
    icon: CheckCircle
  },
  PROCESSING: {
    label: 'قيد المعالجة',
    color: 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-400',
    icon: RefreshCw
  },
  DELIVERED: {
    label: 'تم التوصيل',
    color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-400',
    icon: CheckCircle
  },
  CANCELLED: {
    label: 'ملغي',
    color: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-400',
    icon: XCircle
  },
  REFUNDED: {
    label: 'مسترد',
    color: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300',
    icon: RefreshCw
  }
};

export default function MyOrdersPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin?callbackUrl=' + encodeURIComponent('/my-orders'));
      return;
    }
    
    if (session) {
      fetchOrders();
    }
  }, [session, status, selectedStatus]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedStatus) params.append('status', selectedStatus);
      
      const response = await fetch(`/api/marketplace/my-orders?${params.toString()}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch orders');
      }

      const data = await response.json();
      setOrders(data.orders || []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      setError('فشل في تحميل الطلبات');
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

  const formatDate = (dateString: string) => {
    return new Intl.DateTimeFormat('ar-SA', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(dateString));
  };

  const parseDeliveryDetails = (detailsString?: string) => {
    if (!detailsString) return null;
    try {
      return JSON.parse(detailsString);
    } catch {
      return { info: detailsString };
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="flex items-center justify-center min-h-96 bg-gray-50 dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
      </div>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 bg-gray-50 dark:bg-gray-900 min-h-screen p-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">طلباتي</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">تتبع وإدارة طلبات الشراء الخاصة بك</p>
        </div>

        {/* Status Filter */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">تصفية حسب الحالة</h2>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setSelectedStatus('')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedStatus === ''
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-400 ring-2 ring-blue-500 dark:ring-blue-400'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              الكل ({orders.length})
            </button>
            {Object.entries(statusConfig).map(([status, config]) => {
              const count = orders.filter(order => order.status === status).length;
              return (
                <button
                  key={status}
                  onClick={() => setSelectedStatus(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    selectedStatus === status
                      ? config.color + ' ring-2 ring-blue-500 dark:ring-blue-400'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                >
                  {config.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Orders List */}
        {error ? (
          <div className="text-center py-12 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <XCircle className="mx-auto text-red-500 dark:text-red-400 mb-4" size={64} />
            <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">خطأ في تحميل الطلبات</h3>
            <p className="text-red-600 dark:text-red-400 mb-6">{error}</p>
            <button 
              onClick={fetchOrders}
              className="bg-blue-600 dark:bg-blue-700 text-white px-6 py-3 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition-colors"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <Package className="mx-auto text-gray-400 dark:text-gray-500 mb-6" size={80} />
            <h3 className="text-2xl font-medium text-gray-900 dark:text-white mb-3">لا توجد طلبات</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-8 text-lg">لم تقم بأي عمليات شراء بعد</p>
            <Link
              href="/marketplace"
              className="bg-blue-600 dark:bg-blue-700 text-white px-8 py-3 rounded-lg hover:bg-blue-700 dark:hover:bg-blue-800 transition-colors inline-flex items-center gap-2"
            >
              <Package className="w-5 h-5" />
              تصفح المنتجات
            </Link>
          </div>
      ) : (
          <div className="space-y-6">
            {orders.map((order) => {
              const StatusIcon = statusConfig[order.status].icon;
              const deliveryDetails = parseDeliveryDetails(order.deliveryDetails);
              
              return (
                <div key={order.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md dark:hover:shadow-gray-900/20 transition-colors duration-200">
                  {/* Order Info */}
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    {/* Product Image */}
                    <div className="flex flex-col sm:flex-row gap-6 flex-1">
                      <div className="w-20 h-20 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                        {order.product.image ? (
                          <img
                            src={order.product.image}
                            alt={order.product.nameAr}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <Package className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                        )}
                      </div>
                    
                      {/* Order Details */}
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
                          <h3 className="font-semibold text-gray-900 dark:text-white text-lg">
                            {order.product.nameAr}
                          </h3>
                          <div className="flex items-center gap-2">
                            <StatusIcon className="w-4 h-4" />
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${statusConfig[order.status].color}`}>
                              {statusConfig[order.status].label}
                            </span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-gray-600 dark:text-gray-400">
                          <div className="flex items-center gap-2">
                            <CreditCard className="w-4 h-4" />
                            <span>{formatPrice(order.totalAmount, order.currency)}</span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Package className="w-4 h-4" />
                            <span>الكمية: {order.quantity}</span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span>{formatDate(order.createdAt)}</span>
                          </div>
                          
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            <span>{order.product.deliveryTimeAr}</span>
                          </div>
                        </div>

                        {/* Additional Info */}
                        {order.notes && (
                          <div className="mt-3 p-3 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                            <p className="text-sm text-yellow-800 dark:text-yellow-400">{order.notes}</p>
                          </div>
                        )}
                        
                        {deliveryDetails && (
                          <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg">
                            <h4 className="text-sm font-medium text-green-800 dark:text-green-400 mb-2">تفاصيل التسليم:</h4>
                            <pre className="text-sm text-green-700 dark:text-green-300 whitespace-pre-wrap">
                              {typeof deliveryDetails === 'object' 
                                ? JSON.stringify(deliveryDetails, null, 2)
                                : deliveryDetails
                              }
                            </pre>
                          </div>
                        )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-3">
                    <Link
                      href={`/marketplace/product/${order.product.id}`}
                      className="px-4 py-2 text-blue-600 dark:text-blue-400 border border-blue-600 dark:border-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/30 transition-colors text-center flex items-center justify-center gap-2"
                    >
                      <Eye className="w-4 h-4" />
                      عرض المنتج
                    </Link>
                    
                    {order.paymentId && (
                      <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                        معرف الدفع: {order.paymentId.substring(0, 20)}...
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

        {/* Summary Stats */}
        {orders.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">ملخص الطلبات</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {Object.entries(statusConfig).map(([status, config]) => {
                const count = orders.filter(order => order.status === status).length;
                const StatusIcon = config.icon;
                
                return (
                  <div key={status} className="text-center">
                    <div className="flex items-center justify-center mb-2">
                      <StatusIcon className="w-6 h-6 text-gray-600 dark:text-gray-400" />
                    </div>
                    <div className="text-2xl font-bold text-gray-900 dark:text-white">{count}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">{config.label}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
