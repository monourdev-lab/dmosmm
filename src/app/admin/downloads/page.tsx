'use client';

import { useState, useEffect } from 'react';
import { 
  Download, Search, Calendar, CheckCircle, 
  XCircle, Clock, AlertTriangle, TrendingUp,
  User, Filter, BarChart3, Eye, ExternalLink 
} from 'lucide-react';

interface DownloadRecord {
  id: string;
  stockSymbol: string;
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  creditCost: number;
  error: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    status: string;
  };
}

interface DownloadsData {
  downloads: DownloadRecord[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  statistics: {
    total: number;
    successful: number;
    failed: number;
    pending: number;
    todayDownloads: number;
  };
  topUsers: Array<{
    userId: string;
    _count: { id: number };
    user: {
      id: string;
      name: string;
      email: string;
    };
  }>;
}

export default function AdminDownloadsPage() {
  const [downloadsData, setDownloadsData] = useState<DownloadsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  // Filters
  const [filters, setFilters] = useState({
    stockSymbol: '',
    userId: '',
    status: '',
    startDate: '',
    endDate: '',
    page: 1,
    limit: 20
  });

  useEffect(() => {
    fetchDownloads();
  }, [filters]);

  const fetchDownloads = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const queryParams = new URLSearchParams({
        page: filters.page.toString(),
        limit: filters.limit.toString(),
        ...(filters.stockSymbol && { stockSymbol: filters.stockSymbol }),
        ...(filters.userId && { userId: filters.userId }),
        ...(filters.status && { status: filters.status }),
        ...(filters.startDate && { startDate: filters.startDate }),
        ...(filters.endDate && { endDate: filters.endDate }),
      });

      const response = await fetch(`/api/admin/downloads?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setDownloadsData(data.data);
      } else {
        setError('خطأ في تحميل بيانات التحميلات');
      }
    } catch (error) {
      setError('خطأ في الاتصال بالخادم');
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'SUCCESS':
        return (
          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full flex items-center gap-1">
            <CheckCircle className="w-3 h-3" />
            ناجح
          </span>
        );
      case 'FAILED':
        return (
          <span className="px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full flex items-center gap-1">
            <XCircle className="w-3 h-3" />
            فاشل
          </span>
        );
      case 'PENDING':
        return (
          <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full flex items-center gap-1">
            <Clock className="w-3 h-3" />
            في الانتظار
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">
            غير معروف
          </span>
        );
    }
  };

  const getSuccessRate = () => {
    if (!downloadsData) return 0;
    const { successful, total } = downloadsData.statistics;
    return total > 0 ? ((successful / total) * 100).toFixed(1) : 0;
  };

  const clearFilters = () => {
    setFilters({
      stockSymbol: '',
      userId: '',
      status: '',
      startDate: '',
      endDate: '',
      page: 1,
      limit: 20
    });
  };

  const handleUserClick = (user: any) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleFilterByUser = (userId: string) => {
    setFilters({ ...filters, userId, page: 1 });
    setShowUserModal(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600">جاري تحميل بيانات التحميلات...</span>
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
    <div className="space-y-6 w-full max-w-full overflow-hidden">
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">إجمالي التحميلات</p>
              <p className="text-2xl font-bold text-gray-900">{downloadsData?.statistics.total || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">التحميلات الناجحة</p>
              <p className="text-2xl font-bold text-gray-900">{downloadsData?.statistics.successful || 0}</p>
              <p className="text-xs text-green-600">نسبة النجاح: {getSuccessRate()}%</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">التحميلات الفاشلة</p>
              <p className="text-2xl font-bold text-gray-900">{downloadsData?.statistics.failed || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">تحميلات اليوم</p>
              <p className="text-2xl font-bold text-gray-900">{downloadsData?.statistics.todayDownloads || 0}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Filters */}
        <div className="xl:col-span-2 bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">فلترة التحميلات</h3>
            <button
              onClick={clearFilters}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              مسح الفلاتر
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="رمز السهم..."
                value={filters.stockSymbol}
                onChange={(e) => setFilters({ ...filters, stockSymbol: e.target.value, page: 1 })}
                className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>

            <div className="relative">
              <User className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                placeholder="معرف المستخدم..."
                value={filters.userId}
                onChange={(e) => setFilters({ ...filters, userId: e.target.value, page: 1 })}
                className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              />
            </div>

            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="">كل الحالات</option>
              <option value="SUCCESS">ناجح</option>
              <option value="FAILED">فاشل</option>
              <option value="PENDING">في الانتظار</option>
            </select>

            <div className="relative">
              <Calendar className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
                className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                placeholder="من تاريخ"
              />
            </div>

            <div className="relative">
              <Calendar className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
                className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                placeholder="إلى تاريخ"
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

        {/* Top Users */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">أكثر المستخدمين تحميلاً</h3>
          <div className="space-y-3">
            {downloadsData?.topUsers.slice(0, 5).map((userStat, index) => (
              <div key={userStat.userId} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-semibold text-xs">
                      {userStat.user.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{userStat.user.name}</p>
                    <p className="text-xs text-gray-500">{userStat.user.email}</p>
                  </div>
                </div>
                <span className="text-sm font-semibold text-gray-900">
                  {userStat._count.id}
                </span>
              </div>
            ))}
            {(!downloadsData?.topUsers || downloadsData.topUsers.length === 0) && (
              <div className="text-center py-8 text-gray-500">
                <User className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                <p>لا توجد بيانات</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Downloads Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  رمز السهم
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  المستخدم
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  الحالة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  تكلفة الاعتمادات
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  تاريخ التحميل
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  خطأ
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {downloadsData?.downloads.map((download) => (
                <tr key={download.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Download className="w-4 h-4 text-blue-500 ml-2" />
                      <span className="text-sm font-medium text-gray-900">
                        {download.stockSymbol}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center ml-3">
                          <span className="text-blue-600 font-semibold text-xs">
                            {download.user.name.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {download.user.name}
                          </div>
                          <div className="text-sm text-gray-500">
                            {download.user.email}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUserClick(download.user)}
                          className="text-blue-600 hover:text-blue-800 p-1"
                          title="عرض تفاصيل المستخدم"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleFilterByUser(download.user.id)}
                          className="text-green-600 hover:text-green-800 p-1"
                          title="عرض تحميلات هذا المستخدم"
                        >
                          <Filter className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(download.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {download.creditCost}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(download.createdAt).toLocaleString('ar-SA')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {download.error ? (
                      <div className="max-w-xs truncate text-sm text-red-600" title={download.error}>
                        {download.error}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {downloadsData && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                disabled={!downloadsData.pagination.hasPrev}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                السابق
              </button>
              <button
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                disabled={!downloadsData.pagination.hasNext}
                className="mr-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                التالي
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  عرض{' '}
                  <span className="font-medium">
                    {((downloadsData.pagination.currentPage - 1) * filters.limit) + 1}
                  </span>{' '}
                  إلى{' '}
                  <span className="font-medium">
                    {Math.min(downloadsData.pagination.currentPage * filters.limit, downloadsData.pagination.totalCount)}
                  </span>{' '}
                  من{' '}
                  <span className="font-medium">{downloadsData.pagination.totalCount}</span>{' '}
                  نتيجة
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                    disabled={!downloadsData.pagination.hasPrev}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    السابق
                  </button>
                  <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                    {downloadsData.pagination.currentPage} من {downloadsData.pagination.totalPages}
                  </span>
                  <button
                    onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                    disabled={!downloadsData.pagination.hasNext}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    التالي
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* User Details Modal */}
      {showUserModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="bg-blue-600 text-white p-6 rounded-t-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 font-bold text-lg">
                      {selectedUser.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">تفاصيل المستخدم</h3>
                    <p className="text-blue-100 text-sm">{selectedUser.name}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowUserModal(false)}
                  className="text-white hover:text-blue-200 p-2 rounded-lg hover:bg-blue-500 transition-colors"
                >
                  <XCircle className="w-6 h-6" />
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-6">
              {/* User Basic Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">معلومات أساسية</h4>
                  <div className="space-y-2 text-sm">
                    <div><span className="font-medium">الاسم:</span> {selectedUser.name}</div>
                    <div><span className="font-medium">البريد الإلكتروني:</span> {selectedUser.email}</div>
                    <div><span className="font-medium">الحالة:</span> 
                      <span className={`ml-2 px-2 py-1 rounded-full text-xs ${
                        selectedUser.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {selectedUser.status === 'ACTIVE' ? 'نشط' : 'غير نشط'}
                      </span>
                    </div>
                    <div><span className="font-medium">معرف المستخدم:</span> {selectedUser.id}</div>
                  </div>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-2">إحصائيات سريعة</h4>
                  <div className="space-y-2 text-sm">
                    <div><span className="font-medium">إجمالي التحميلات:</span> 
                      <span className="text-blue-600 font-semibold">
                        {downloadsData?.downloads.filter(d => d.user.id === selectedUser.id).length || 0}
                      </span>
                    </div>
                    <div><span className="font-medium">التحميلات الناجحة:</span> 
                      <span className="text-green-600 font-semibold">
                        {downloadsData?.downloads.filter(d => d.user.id === selectedUser.id && d.status === 'SUCCESS').length || 0}
                      </span>
                    </div>
                    <div><span className="font-medium">التحميلات الفاشلة:</span> 
                      <span className="text-red-600 font-semibold">
                        {downloadsData?.downloads.filter(d => d.user.id === selectedUser.id && d.status === 'FAILED').length || 0}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={() => handleFilterByUser(selectedUser.id)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Filter className="w-4 h-4" />
                  عرض جميع تحميلات هذا المستخدم
                </button>
                <button
                  onClick={() => {
                    // Navigate to users page with this user selected
                    window.open(`/admin/users?userId=${selectedUser.id}`, '_blank');
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  إدارة المستخدم
                </button>
                <button
                  onClick={() => setShowUserModal(false)}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
