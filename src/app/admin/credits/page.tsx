'use client';

import { useState, useEffect } from 'react';
import { 
  CreditCard, DollarSign, TrendingUp, TrendingDown, 
  RefreshCw, AlertTriangle, Users, Activity, 
  Calendar, Search, Eye
} from 'lucide-react';

interface CreditData {
  apiCredits: {
    current: number;
    totalUsed: number;
    lastUpdated: string;
  };
  userCredits: {
    totalAssigned: number;
    totalUsed: number;
    available: number;
  };
  recentTransactions: Array<{
    id: string;
    amount: number;
    description: string;
    userName: string;
    userEmail: string;
    createdAt: string;
  }>;
}

export default function AdminCreditsPage() {
  const [creditData, setCreditData] = useState<CreditData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // Transaction filters
  const [filters, setFilters] = useState({
    search: '',
    startDate: '',
    endDate: '',
    limit: 50
  });

  useEffect(() => {
    fetchCreditData();
  }, []);

  const fetchCreditData = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('لم يتم العثور على رمز المصادقة. يرجى تسجيل الدخول مرة أخرى.');
        return;
      }

      const response = await fetch('/api/admin/credits', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setCreditData(data.data);
        } else {
          setError(data.error || 'فشل في تحميل بيانات الاعتمادات');
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        setError(errorData.error || `خطأ في الخادم: ${response.status}`);
      }
    } catch (error) {
      console.error('Credits fetch error:', error);
      setError('خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
    } finally {
      setIsLoading(false);
    }
  };

  const getUsagePercentage = () => {
    if (!creditData || !creditData.apiCredits.current) return '0.0';
    return ((creditData.userCredits.totalAssigned / creditData.apiCredits.current) * 100).toFixed(1);
  };

  const getAvailableCredits = () => {
    if (!creditData) return 0;
    return creditData.apiCredits.current - creditData.userCredits.totalAssigned;
  };

  const filteredTransactions = creditData?.recentTransactions.filter(transaction => {
    const matchesSearch = !filters.search || 
      transaction.userName.toLowerCase().includes(filters.search.toLowerCase()) ||
      transaction.userEmail.toLowerCase().includes(filters.search.toLowerCase()) ||
      transaction.description.toLowerCase().includes(filters.search.toLowerCase());

    const transactionDate = new Date(transaction.createdAt);
    const matchesStartDate = !filters.startDate || 
      transactionDate >= new Date(filters.startDate);
    const matchesEndDate = !filters.endDate || 
      transactionDate <= new Date(filters.endDate + 'T23:59:59');

    return matchesSearch && matchesStartDate && matchesEndDate;
  }).slice(0, filters.limit) || [];

  const clearFilters = () => {
    setFilters({
      search: '',
      startDate: '',
      endDate: '',
      limit: 50
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600 dark:text-gray-300">جاري تحميل بيانات الاعتمادات...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-center gap-3 transition-colors">
        <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400" />
        <span className="text-red-700 dark:text-red-300">{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-green-600 to-green-700 rounded-lg p-6 text-white">
        <div className="flex items-center gap-3">
          <CreditCard className="w-8 h-8" />
          <div>
            <h2 className="text-2xl font-bold mb-2">إدارة الاعتمادات</h2>
            <p className="text-green-100">مراقبة وإدارة رصيد النظام واعتمادات المستخدمين</p>
          </div>
        </div>
      </div>

      {/* Credit Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* API Balance */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full transition-colors">
              <DollarSign className="w-6 h-6 text-blue-600 dark:text-blue-400 transition-colors" />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">رصيد API الرئيسي</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">
                {creditData?.apiCredits?.current?.toFixed(2) || '0.00'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingUp className="w-4 h-4 text-green-500 dark:text-green-400 transition-colors" />
            <span className="text-green-600 dark:text-green-400 transition-colors">رصيد متاح</span>
          </div>
        </div>

        {/* Total User Credits */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-full transition-colors">
              <Users className="w-6 h-6 text-green-600 dark:text-green-400 transition-colors" />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">إجمالي اعتمادات المستخدمين</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">
                {creditData?.userCredits?.totalAssigned || 0}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Activity className="w-4 h-4 text-blue-500 dark:text-blue-400 transition-colors" />
            <span className="text-blue-600 dark:text-blue-400 transition-colors">موزعة للمستخدمين</span>
          </div>
        </div>

        {/* Available Credits */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full transition-colors">
              <CreditCard className="w-6 h-6 text-orange-600 dark:text-orange-400 transition-colors" />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">الاعتمادات المتاحة</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">
                {getAvailableCredits().toFixed(2)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <TrendingDown className="w-4 h-4 text-orange-500 dark:text-orange-400 transition-colors" />
            <span className="text-orange-600 dark:text-orange-400 transition-colors">قابلة للتوزيع</span>
          </div>
        </div>

        {/* Usage Percentage */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-full transition-colors">
              <Activity className="w-6 h-6 text-purple-600 dark:text-purple-400 transition-colors" />
            </div>
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">نسبة الاستخدام</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">
                {getUsagePercentage()}%
              </p>
            </div>
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 transition-colors">
            <div 
              className="bg-purple-600 dark:bg-purple-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${Math.min(Number(getUsagePercentage()), 100)}%` }}
            ></div>
          </div>
        </div>
      </div>

      {/* Credit Balance Breakdown */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6 transition-colors">تفصيل رصيد الاعتمادات</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg transition-colors">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2 transition-colors">
              {creditData?.apiCredits?.current?.toFixed(2) || '0.00'}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 transition-colors">رصيد API الإجمالي</p>
            <div className="text-xs text-gray-500 dark:text-gray-500 transition-colors">
              الرصيد الأساسي المتاح للنظام
            </div>
          </div>

          <div className="text-center p-6 bg-green-50 dark:bg-green-900/20 rounded-lg transition-colors">
            <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2 transition-colors">
              {creditData?.userCredits?.totalAssigned || 0}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 transition-colors">اعتمادات موزعة</p>
            <div className="text-xs text-gray-500 dark:text-gray-500 transition-colors">
              إجمالي الاعتمادات المخصصة للمستخدمين
            </div>
          </div>

          <div className="text-center p-6 bg-orange-50 dark:bg-orange-900/20 rounded-lg transition-colors">
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-400 mb-2 transition-colors">
              {getAvailableCredits().toFixed(2)}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 transition-colors">اعتمادات متاحة</p>
            <div className="text-xs text-gray-500 dark:text-gray-500 transition-colors">
              متاحة للتوزيع على المستخدمين
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Filters */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 transition-colors">فلترة المعاملات</h3>
          <button
            onClick={clearFilters}
            className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
          >
            مسح الفلاتر
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 dark:text-gray-500 absolute right-3 top-1/2 transform -translate-y-1/2 transition-colors" />
            <input
              type="text"
              placeholder="البحث في المستخدمين أو الوصف..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              className="w-full pr-10 pl-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 transition-colors"
            />
          </div>

          <div className="relative">
            <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500 absolute right-3 top-1/2 transform -translate-y-1/2 transition-colors" />
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-full pr-10 pl-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
            />
          </div>

          <div className="relative">
            <Calendar className="w-4 h-4 text-gray-400 dark:text-gray-500 absolute right-3 top-1/2 transform -translate-y-1/2 transition-colors" />
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-full pr-10 pl-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
            />
          </div>

          <select
            value={filters.limit}
            onChange={(e) => setFilters({ ...filters, limit: Number(e.target.value) })}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
          >
            <option value={25}>25 معاملة</option>
            <option value={50}>50 معاملة</option>
            <option value={100}>100 معاملة</option>
            <option value={200}>200 معاملة</option>
          </select>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between transition-colors">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 transition-colors">المعاملات الحديثة</h3>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-400 transition-colors">
              عرض {filteredTransactions.length} من {creditData?.recentTransactions.length || 0}
            </span>
            <button
              onClick={fetchCreditData}
              disabled={isLoading}
              className="flex items-center gap-2 px-3 py-1 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
              تحديث
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600 transition-colors">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  المستخدم
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  المبلغ
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  الوصف
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  المرجع
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  التاريخ
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700 transition-colors">
              {filteredTransactions.map((transaction) => (
                <tr key={transaction.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center ml-3 transition-colors">
                        <span className="text-blue-600 dark:text-blue-400 font-semibold text-sm transition-colors">
                          {transaction.userName.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">
                          {transaction.userName}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 transition-colors">
                          {transaction.userEmail}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold text-green-600 dark:text-green-400 transition-colors">
                        +{transaction.amount}
                      </span>
                      <CreditCard className="w-4 h-4 text-green-500 dark:text-green-400 transition-colors" />
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900 dark:text-gray-100 max-w-xs truncate transition-colors">
                      {transaction.description}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-xs text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded transition-colors">
                      {transaction.id}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 transition-colors">
                    {new Date(transaction.createdAt).toLocaleString('ar-SA')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredTransactions.length === 0 && (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400 transition-colors">
              <CreditCard className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500 transition-colors" />
              <p className="text-lg font-medium">لا توجد معاملات</p>
              <p className="text-sm">لم يتم العثور على معاملات تطابق المعايير المحددة</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
