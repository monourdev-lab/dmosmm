'use client';

import { useState, useEffect } from 'react';
import { 
  Search, Filter, Download, Eye, Edit, MoreVertical,
  Calendar, DollarSign, CreditCard, Building2, Bitcoin,
  CheckCircle, Clock, XCircle, AlertTriangle, TrendingUp,
  Users, Package, RefreshCw
} from 'lucide-react';

interface Payment {
  id: string;
  orderId: string;
  userId: string;
  paymentMethod: 'stripe' | 'paypal' | 'bank_transfer' | 'crypto';
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  amount: number;
  currency: string;
  paymentId?: string;
  createdAt: string;
  completedAt?: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  product?: {
    id: string;
    name: string;
    nameAr: string;
  };
  quantity: number;
}

interface PaymentStats {
  totalPayments: number;
  totalRevenue: number;
  pendingPayments: number;
  completedPayments: number;
  failedPayments: number;
  todayRevenue: number;
  methodBreakdown: Record<string, { count: number; revenue: number }>;
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    paymentMethod: '',
    startDate: '',
    endDate: '',
    page: 1,
    limit: 20
  });

  useEffect(() => {
    fetchPayments();
  }, [filters]);

  const fetchPayments = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const queryParams = new URLSearchParams({
        page: filters.page.toString(),
        limit: filters.limit.toString(),
        ...(filters.search && { search: filters.search }),
        ...(filters.status && { status: filters.status }),
        ...(filters.paymentMethod && { paymentMethod: filters.paymentMethod }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
      });

      const response = await fetch(`/api/admin/payments?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setPayments(data.data.payments);
        setStats(data.data.stats);
      } else {
        setError('خطأ في تحميل بيانات المدفوعات');
      }
    } catch (error) {
      setError('خطأ في الاتصال بالخادم');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaymentAction = async (paymentId: string, action: 'approve' | 'reject', notes?: string) => {
    setActionLoading(paymentId);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/payments/${paymentId}/${action}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ notes })
      });

      if (response.ok) {
        fetchPayments();
        setSelectedPayment(null);
      } else {
        const data = await response.json();
        alert(data.error || `خطأ في ${action === 'approve' ? 'الموافقة على' : 'رفض'} الدفع`);
      }
    } catch (error) {
      alert('خطأ في الاتصال');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING: { 
        color: 'bg-yellow-100 text-yellow-800', 
        icon: Clock, 
        text: 'في الانتظار' 
      },
      PROCESSING: { 
        color: 'bg-blue-100 text-blue-800', 
        icon: RefreshCw, 
        text: 'قيد المعالجة' 
      },
      COMPLETED: { 
        color: 'bg-green-100 text-green-800', 
        icon: CheckCircle, 
        text: 'مكتمل' 
      },
      FAILED: { 
        color: 'bg-red-100 text-red-800', 
        icon: XCircle, 
        text: 'فاشل' 
      },
      CANCELLED: { 
        color: 'bg-gray-100 text-gray-800', 
        icon: XCircle, 
        text: 'ملغى' 
      }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
    const Icon = config.icon;

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full flex items-center gap-1 ${config.color}`}>
        <Icon className="w-3 h-3" />
        {config.text}
      </span>
    );
  };

  const getPaymentMethodBadge = (method: string) => {
    const methodConfig = {
      stripe: { color: 'bg-purple-100 text-purple-800', icon: CreditCard, text: 'بطاقة ائتمان' },
      paypal: { color: 'bg-blue-100 text-blue-800', icon: () => <span className="text-xs font-bold">PP</span>, text: 'باي بال' },
      bank_transfer: { color: 'bg-green-100 text-green-800', icon: Building2, text: 'تحويل بنكي' },
      crypto: { color: 'bg-orange-100 text-orange-800', icon: Bitcoin, text: 'عملة مشفرة' }
    };

    const config = methodConfig[method as keyof typeof methodConfig] || methodConfig.stripe;
    const Icon = config.icon;

    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full flex items-center gap-1 ${config.color}`}>
        <Icon className="w-3 h-3" />
        {config.text}
      </span>
    );
  };

  const formatPrice = (amount: number, currency: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      status: '',
      paymentMethod: '',
      startDate: '',
      endDate: '',
      page: 1,
      limit: 20
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600">جاري تحميل بيانات المدفوعات...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-red-500" />
        <span className="text-red-700">{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-blue-600 to-blue-700 rounded-lg p-6 text-white">
        <div className="flex items-center gap-3">
          <CreditCard className="w-8 h-8" />
          <div>
            <h2 className="text-2xl font-bold mb-2">إدارة المدفوعات</h2>
            <p className="text-blue-100">مراقبة وإدارة جميع المدفوعات والمعاملات المالية</p>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-blue-100 rounded-full">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">إجمالي الإيرادات</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatPrice(stats.totalRevenue, 'USD')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="w-4 h-4 text-green-500" />
              <span className="text-green-600">اليوم: {formatPrice(stats.todayRevenue, 'USD')}</span>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-green-100 rounded-full">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">المدفوعات المكتملة</p>
                <p className="text-2xl font-bold text-gray-900">{stats.completedPayments}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Package className="w-4 h-4 text-blue-500" />
              <span className="text-blue-600">من أصل {stats.totalPayments}</span>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-yellow-100 rounded-full">
                <Clock className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">في الانتظار</p>
                <p className="text-2xl font-bold text-gray-900">{stats.pendingPayments}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <AlertTriangle className="w-4 h-4 text-yellow-500" />
              <span className="text-yellow-600">تحتاج مراجعة</span>
            </div>
          </div>

          <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-red-100 rounded-full">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">المدفوعات الفاشلة</p>
                <p className="text-2xl font-bold text-gray-900">{stats.failedPayments}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <TrendingUp className="w-4 h-4 text-gray-500" />
              <span className="text-gray-600">معدل النجاح: {((stats.completedPayments / stats.totalPayments) * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">فلترة المدفوعات</h3>
          <button
            onClick={clearFilters}
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            مسح الفلاتر
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="البحث في المدفوعات..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>

          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          >
            <option value="">كل الحالات</option>
            <option value="PENDING">في الانتظار</option>
            <option value="PROCESSING">قيد المعالجة</option>
            <option value="COMPLETED">مكتمل</option>
            <option value="FAILED">فاشل</option>
            <option value="CANCELLED">ملغى</option>
          </select>

          <select
            value={filters.paymentMethod}
            onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value, page: 1 })}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          >
            <option value="">كل الطرق</option>
            <option value="stripe">بطاقة ائتمان</option>
            <option value="paypal">باي بال</option>
            <option value="bank_transfer">تحويل بنكي</option>
            <option value="crypto">عملة مشفرة</option>
          </select>

          <div className="relative">
            <Calendar className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
              className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>

          <div className="relative">
            <Calendar className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
              className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>

          <select
            value={filters.limit}
            onChange={(e) => setFilters({ ...filters, limit: Number(e.target.value), page: 1 })}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
          >
            <option value={10}>10 نتائج</option>
            <option value={20}>20 نتيجة</option>
            <option value={50}>50 نتيجة</option>
            <option value={100}>100 نتيجة</option>
          </select>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">جدول المدفوعات</h3>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              عرض {payments.length} مدفوعة
            </span>
            <button
              onClick={fetchPayments}
              className="flex items-center gap-2 px-3 py-1 text-sm text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
            >
              <RefreshCw className="w-4 h-4" />
              تحديث
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  المستخدم
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  المنتج
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  طريقة الدفع
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  المبلغ
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  الحالة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  التاريخ
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  إجراءات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {payments.map((payment) => (
                <tr key={payment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center ml-3">
                        <span className="text-blue-600 font-semibold text-xs">
                          {payment.user.name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {payment.user.name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {payment.user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {payment.product?.nameAr || 'منتج محذوف'}
                      </div>
                      <div className="text-sm text-gray-500">
                        الكمية: {payment.quantity}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getPaymentMethodBadge(payment.paymentMethod)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {formatPrice(payment.amount, payment.currency)}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(payment.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {formatDate(payment.createdAt)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setSelectedPayment(payment)}
                        className="text-blue-600 hover:text-blue-900"
                        title="عرض التفاصيل"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {payment.status === 'PENDING' && payment.paymentMethod === 'bank_transfer' && (
                        <button
                          onClick={() => handlePaymentAction(payment.id, 'approve')}
                          disabled={actionLoading === payment.id}
                          className="text-green-600 hover:text-green-900 disabled:opacity-50"
                          title="موافقة"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {payments.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <CreditCard className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="text-lg font-medium">لا توجد مدفوعات</p>
              <p className="text-sm">لم يتم العثور على مدفوعات تطابق المعايير المحددة</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
