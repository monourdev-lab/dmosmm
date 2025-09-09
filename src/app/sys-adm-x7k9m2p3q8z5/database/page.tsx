'use client';

import { useState, useEffect } from 'react';
import { 
  Database, Server, HardDrive, Activity, 
  Clock, Zap, AlertTriangle, CheckCircle,
  BarChart3, PieChart, TrendingUp, TrendingDown,
  Settings, RefreshCw, Download, Upload,
  Table, Search, Filter, MoreVertical,
  Play, Pause, Square, Trash2, Copy,
  Eye, Edit, Shield, Globe, Users,
  Calendar, FileText, Cpu, MemoryStick,
  Wifi, Power, ArrowRight, ArrowLeft,
  Monitor, Terminal, Code, Wrench
} from 'lucide-react';

interface DatabaseOverview {
  size: number;
  tableCount: number;
  totalRows: number;
  activeConnections: number;
}

interface TableInfo {
  table_name: string;
  table_rows: number;
  size_mb: number;
  data_size_mb: number;
  index_size_mb: number;
  engine: string;
  table_collation: string;
  create_time: string;
  update_time: string;
}

interface SlowQuery {
  query: string;
  duration: number;
  rows_examined: number;
  rows_sent: number;
  execution_time: string;
}

interface DatabaseStatus {
  uptime: number;
  queries: number;
  slow_queries: number;
  threads_connected: number;
  threads_running: number;
  innodb_buffer_pool_size: string;
  max_connections: string;
  version: string;
}

interface DatabaseData {
  overview: DatabaseOverview;
  tables: TableInfo[];
  slowQueries: SlowQuery[];
  status: DatabaseStatus;
}

export default function DatabaseManagementPage() {
  const [data, setData] = useState<DatabaseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedTab, setSelectedTab] = useState('overview');
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [isPerformingAction, setIsPerformingAction] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<keyof TableInfo>('size_mb');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  const fetchDatabaseData = async (refresh = false) => {
    try {
      if (refresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError('');

      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('لم يتم العثور على رمز المصادقة. يرجى تسجيل الدخول مرة أخرى.');
        // Redirect to login if no token
        setTimeout(() => {
          window.location.href = '/sys-adm-x7k9m2p3q8z5/login';
        }, 2000);
        return;
      }

      console.log('Database page: Fetching with token:', token.substring(0, 20) + '...');

      const response = await fetch('/api/admin/database?action=overview', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        credentials: 'include'
      });

      console.log('Database page: Response status:', response.status);
      console.log('Database page: Response headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Database page: Error response:', errorText);
        
        if (response.status === 401) {
          setError('انتهت صلاحية جلسة العمل. يرجى تسجيل الدخول مرة أخرى.');
          localStorage.removeItem('adminToken');
          setTimeout(() => {
            window.location.href = '/sys-adm-x7k9m2p3q8z5/login';
          }, 2000);
          return;
        }
        
        throw new Error(`خطأ HTTP ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      console.log('Database page: API response:', result);
      
      if (!result.success) {
        throw new Error(result.error || 'فشل في تحميل البيانات');
      }

      setData(result.data);
    } catch (error) {
      console.error('Error fetching database data:', error);
      const errorMessage = error instanceof Error ? error.message : 'خطأ في تحميل بيانات قاعدة البيانات';
      setError(errorMessage);
      
      // If it's an authentication error, redirect to login
      if (errorMessage.includes('غير مصرح') || errorMessage.includes('401')) {
        localStorage.removeItem('adminToken');
        setTimeout(() => {
          window.location.href = '/sys-adm-x7k9m2p3q8z5/login';
        }, 2000);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const performTableAction = async (action: string, tableName: string) => {
    setIsPerformingAction(`${action}_${tableName}`);
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        alert('لم يتم العثور على رمز المصادقة');
        return;
      }

      const response = await fetch('/api/admin/database', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action,
          data: { tableName }
        })
      });

      const result = await response.json();
      if (result.success) {
        alert(result.message);
        // تحديث البيانات بعد العملية
        fetchDatabaseData(true);
      } else {
        alert(`خطأ: ${result.error}`);
      }
    } catch (error) {
      console.error('Error performing table action:', error);
      alert('فشل في تنفيذ العملية');
    } finally {
      setIsPerformingAction(null);
    }
  };

  const handleSort = (field: keyof TableInfo) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const filteredAndSortedTables = data?.tables
    .filter(table => table.table_name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
      }
      
      const aStr = String(aValue).toLowerCase();
      const bStr = String(bValue).toLowerCase();
      
      if (sortDirection === 'asc') {
        return aStr < bStr ? -1 : aStr > bStr ? 1 : 0;
      } else {
        return aStr > bStr ? -1 : aStr < bStr ? 1 : 0;
      }
    }) || [];

  useEffect(() => {
    fetchDatabaseData();
    // تحديث تلقائي كل دقيقة
    const interval = setInterval(() => fetchDatabaseData(true), 60000);
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600 dark:text-gray-300">جاري تحميل بيانات قاعدة البيانات...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-lg p-6">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-6 h-6 text-red-500" />
          <div>
            <h3 className="font-semibold text-red-700 dark:text-red-300">خطأ في تحميل البيانات</h3>
            <p className="text-red-600 dark:text-red-400 mt-1">{error}</p>
            <button
              onClick={() => fetchDatabaseData()}
              className="mt-3 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}د ${hours}س ${minutes}دق`;
  };

  const formatBytes = (mb: number) => {
    if (mb >= 1024) {
      return `${(mb / 1024).toFixed(2)} GB`;
    }
    return `${mb.toFixed(2)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2 flex items-center gap-3">
              <Database className="w-8 h-8" />
              إدارة قاعدة البيانات
            </h1>
            <p className="text-blue-100">
              مراقبة شاملة وإدارة متقدمة لقاعدة البيانات مع تحليلات مفصلة
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-sm text-blue-100">حجم قاعدة البيانات</div>
              <div className="text-2xl font-bold">{formatBytes(data.overview.size)}</div>
            </div>
            <button
              onClick={() => fetchDatabaseData(true)}
              disabled={isRefreshing}
              className="bg-blue-500 hover:bg-blue-400 disabled:bg-blue-400 text-white p-3 rounded-lg transition-colors"
              title="تحديث البيانات"
            >
              <RefreshCw className={`w-5 h-5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">عدد الجداول</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data.overview.tableCount}</p>
            </div>
            <div className="bg-blue-100 dark:bg-blue-900/20 p-3 rounded-full">
              <Table className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">إجمالي السجلات</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data.overview.totalRows.toLocaleString()}</p>
            </div>
            <div className="bg-green-100 dark:bg-green-900/20 p-3 rounded-full">
              <BarChart3 className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">الاتصالات النشطة</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{data.overview.activeConnections}</p>
            </div>
            <div className="bg-orange-100 dark:bg-orange-900/20 p-3 rounded-full">
              <Activity className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">مدة التشغيل</p>
              <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{formatUptime(data.status?.uptime || 0)}</p>
            </div>
            <div className="bg-purple-100 dark:bg-purple-900/20 p-3 rounded-full">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600">
        <div className="border-b border-gray-200 dark:border-gray-600">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {[
              { id: 'overview', name: 'نظرة عامة', icon: Database },
              { id: 'tables', name: 'الجداول', icon: Table },
              { id: 'performance', name: 'الأداء', icon: Zap },
              { id: 'backup', name: 'النسخ الاحتياطي', icon: Download },
              { id: 'status', name: 'حالة الخادم', icon: Server }
            ].map(tab => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setSelectedTab(tab.id)}
                  className={`group inline-flex items-center py-4 px-1 border-b-2 font-medium text-sm ${
                    selectedTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-200'
                  }`}
                >
                  <Icon className={`-ml-0.5 mr-2 h-5 w-5 ${
                    selectedTab === tab.id 
                      ? 'text-blue-500 dark:text-blue-400' 
                      : 'text-gray-400 group-hover:text-gray-500 dark:text-gray-500'
                  }`} />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {selectedTab === 'overview' && (
            <div className="space-y-6">
              {/* Database Version & Config */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                    <Server className="w-5 h-5" />
                    معلومات الخادم
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">إصدار MySQL:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{data.status?.version || 'غير متوفر'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">إجمالي الاستعلامات:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{(data.status?.queries || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">الاستعلامات البطيئة:</span>
                      <span className="font-medium text-red-600">{(data.status?.slow_queries || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">الحد الأقصى للاتصالات:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{data.status?.max_connections || 'غير متوفر'}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                    <Activity className="w-5 h-5" />
                    نشاط الخادم
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">Threads متصلة:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{data.status?.threads_connected || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">Threads قيد التشغيل:</span>
                      <span className="font-medium text-green-600">{data.status?.threads_running || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-300">Buffer Pool Size:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {data.status?.innodb_buffer_pool_size ? formatBytes(parseInt(data.status.innodb_buffer_pool_size) / 1024 / 1024) : 'غير متوفر'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Top Tables by Size */}
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                  <PieChart className="w-5 h-5" />
                  أكبر الجداول حجماً
                </h3>
                <div className="space-y-3">
                  {data.tables.slice(0, 5).map((table, index) => (
                    <div key={table.table_name} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="bg-blue-100 dark:bg-blue-900/20 text-blue-600 px-2 py-1 rounded text-sm font-medium">
                          #{index + 1}
                        </div>
                        <span className="font-medium text-gray-900 dark:text-gray-100">{table.table_name}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-gray-900 dark:text-gray-100">{formatBytes(table.size_mb)}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">{table.table_rows.toLocaleString()} سجل</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selectedTab === 'tables' && (
            <div className="space-y-6">
              {/* Search and Filter */}
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="البحث في الجداول..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 dark:text-gray-300">ترتيب حسب:</span>
                  <select
                    value={sortField}
                    onChange={(e) => setSortField(e.target.value as keyof TableInfo)}
                    className="border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  >
                    <option value="size_mb">الحجم</option>
                    <option value="table_rows">عدد السجلات</option>
                    <option value="table_name">الاسم</option>
                    <option value="engine">المحرك</option>
                  </select>
                  <button
                    onClick={() => setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')}
                    className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600"
                  >
                    {sortDirection === 'asc' ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Tables Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredAndSortedTables.map(table => (
                  <div key={table.table_name} className="bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600 p-6 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h4 className="font-semibold text-gray-900 dark:text-gray-100 text-lg">{table.table_name}</h4>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{table.engine} • {table.table_collation}</p>
                      </div>
                      <div className="relative">
                        <button
                          onClick={() => setSelectedTable(selectedTable === table.table_name ? null : table.table_name)}
                          className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                        
                        {selectedTable === table.table_name && (
                          <div className="absolute left-0 top-10 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-10 min-w-48">
                            <button
                              onClick={() => performTableAction('optimize_table', table.table_name)}
                              disabled={isPerformingAction === `optimize_table_${table.table_name}`}
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
                            >
                              <Zap className="w-4 h-4" />
                              تحسين الجدول
                              {isPerformingAction === `optimize_table_${table.table_name}` && (
                                <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin ml-auto"></div>
                              )}
                            </button>
                            <button
                              onClick={() => performTableAction('analyze_table', table.table_name)}
                              disabled={isPerformingAction === `analyze_table_${table.table_name}`}
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
                            >
                              <BarChart3 className="w-4 h-4" />
                              تحليل الجدول
                              {isPerformingAction === `analyze_table_${table.table_name}` && (
                                <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin ml-auto"></div>
                              )}
                            </button>
                            <button
                              onClick={() => performTableAction('repair_table', table.table_name)}
                              disabled={isPerformingAction === `repair_table_${table.table_name}`}
                              className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 disabled:opacity-50"
                            >
                              <Wrench className="w-4 h-4" />
                              إصلاح الجدول
                              {isPerformingAction === `repair_table_${table.table_name}` && (
                                <div className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin ml-auto"></div>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-300">السجلات:</span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">{table.table_rows.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-300">الحجم الكلي:</span>
                        <span className="font-medium text-gray-900 dark:text-gray-100">{formatBytes(table.size_mb)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-300">البيانات:</span>
                        <span className="font-medium text-blue-600">{formatBytes(table.data_size_mb)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600 dark:text-gray-300">الفهارس:</span>
                        <span className="font-medium text-green-600">{formatBytes(table.index_size_mb)}</span>
                      </div>
                    </div>
                    
                    <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-600">
                      <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                        <div>إنشئ: {table.create_time ? new Date(table.create_time).toLocaleDateString('ar-SA') : 'غير معروف'}</div>
                        <div>آخر تحديث: {table.update_time ? new Date(table.update_time).toLocaleDateString('ar-SA') : 'غير معروف'}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {filteredAndSortedTables.length === 0 && (
                <div className="text-center py-12">
                  <Table className="w-12 h-12 text-gray-300 dark:text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400">لا توجد جداول تطابق البحث</p>
                </div>
              )}
            </div>
          )}

          {selectedTab === 'performance' && (
            <div className="space-y-6">
              {/* Performance Overview */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg p-6 border border-green-200 dark:border-green-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-600 dark:text-green-400 text-sm font-medium">معدل الأداء</p>
                      <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                        {data.status ? Math.round(((data.status.queries - data.status.slow_queries) / data.status.queries) * 100) : 0}%
                      </p>
                    </div>
                    <CheckCircle className="w-8 h-8 text-green-500" />
                  </div>
                </div>

                <div className="bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 rounded-lg p-6 border border-yellow-200 dark:border-yellow-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-yellow-600 dark:text-yellow-400 text-sm font-medium">الاستعلامات البطيئة</p>
                      <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">{data.status?.slow_queries || 0}</p>
                    </div>
                    <AlertTriangle className="w-8 h-8 text-yellow-500" />
                  </div>
                </div>

                <div className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg p-6 border border-blue-200 dark:border-blue-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-600 dark:text-blue-400 text-sm font-medium">متوسط وقت الاستجابة</p>
                      <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                        {data.slowQueries.length > 0 ? (data.slowQueries.reduce((sum, q) => sum + q.duration, 0) / data.slowQueries.length).toFixed(2) : 0}s
                      </p>
                    </div>
                    <Clock className="w-8 h-8 text-blue-500" />
                  </div>
                </div>
              </div>

              {/* Slow Queries */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600">
                <div className="border-b border-gray-200 dark:border-gray-600 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-yellow-500" />
                    الاستعلامات البطيئة
                  </h3>
                </div>
                <div className="p-6">
                  {data.slowQueries.length > 0 ? (
                    <div className="space-y-4">
                      {data.slowQueries.map((query, index) => (
                        <div key={index} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <code className="text-sm bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded font-mono text-gray-800 dark:text-gray-200 block">
                                {query.query}
                              </code>
                            </div>
                            <div className="text-right ml-4">
                              <div className="text-lg font-bold text-red-600">{query.duration}s</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">وقت التنفيذ</div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            <div>
                              <span className="text-gray-600 dark:text-gray-300">السجلات المفحوصة:</span>
                              <span className="font-medium text-gray-900 dark:text-gray-100 ml-2">{query.rows_examined.toLocaleString()}</span>
                            </div>
                            <div>
                              <span className="text-gray-600 dark:text-gray-300">السجلات المرسلة:</span>
                              <span className="font-medium text-gray-900 dark:text-gray-100 ml-2">{query.rows_sent.toLocaleString()}</span>
                            </div>
                            <div>
                              <span className="text-gray-600 dark:text-gray-300">وقت التنفيذ:</span>
                              <span className="font-medium text-gray-900 dark:text-gray-100 ml-2">
                                {new Date(query.execution_time).toLocaleString('ar-SA')}
                              </span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
                      <p className="text-gray-600 dark:text-gray-300">لا توجد استعلامات بطيئة حالياً</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">الأداء ممتاز!</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {selectedTab === 'backup' && (
            <div className="space-y-6">
              {/* Quick Backup Actions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <a
                  href="/sys-adm-x7k9m2p3q8z5/database/backup"
                  className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-blue-300 dark:border-blue-600 rounded-lg hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
                >
                  <Download className="w-12 h-12 text-blue-500 mb-4" />
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">نسخ احتياطي متقدم</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 text-center">إعداد وجدولة النسخ الاحتياطي</p>
                </a>

                <a
                  href="/sys-adm-x7k9m2p3q8z5/database/restore"
                  className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-green-300 dark:border-green-600 rounded-lg hover:border-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
                >
                  <Upload className="w-12 h-12 text-green-500 mb-4" />
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">استعادة البيانات</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 text-center">استعادة من النسخ الاحتياطية</p>
                </a>

                <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                  <Calendar className="w-12 h-12 text-gray-400 mb-4" />
                  <h3 className="font-semibold text-gray-900 dark:text-gray-100 mb-2">النسخ المجدولة</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 text-center">قريباً...</p>
                </div>
              </div>

              {/* Recent Backups */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600">
                <div className="border-b border-gray-200 dark:border-gray-600 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">آخر النسخ الاحتياطية</h3>
                </div>
                <div className="p-6">
                  <div className="text-center py-8">
                    <FileText className="w-12 h-12 text-gray-300 dark:text-gray-500 mx-auto mb-4" />
                    <p className="text-gray-600 dark:text-gray-300">لا توجد نسخ احتياطية حديثة</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">قم بإنشاء نسخة احتياطية الآن</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {selectedTab === 'status' && (
            <div className="space-y-6">
              {/* Server Health */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">وقت التشغيل</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{formatUptime(data.status?.uptime || 0)}</p>
                    </div>
                    <Clock className="w-8 h-8 text-green-500" />
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">الاستعلامات/الثانية</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {data.status ? Math.round(data.status.queries / data.status.uptime) : 0}
                      </p>
                    </div>
                    <Activity className="w-8 h-8 text-blue-500" />
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">الاتصالات المتاحة</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                        {data.status ? parseInt(data.status.max_connections) - data.status.threads_connected : 0}
                      </p>
                    </div>
                    <Wifi className="w-8 h-8 text-orange-500" />
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 dark:text-gray-300 text-sm font-medium">حالة الخادم</p>
                      <p className="text-lg font-bold text-green-600">متصل</p>
                    </div>
                    <CheckCircle className="w-8 h-8 text-green-500" />
                  </div>
                </div>
              </div>

              {/* System Information */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-6">معلومات النظام</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-3 border-b border-gray-200 dark:border-gray-600">
                      <span className="text-gray-600 dark:text-gray-300">إصدار MySQL:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{data.status?.version || 'غير متوفر'}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-gray-200 dark:border-gray-600">
                      <span className="text-gray-600 dark:text-gray-300">حجم Buffer Pool:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">
                        {data.status?.innodb_buffer_pool_size ? formatBytes(parseInt(data.status.innodb_buffer_pool_size) / 1024 / 1024) : 'غير متوفر'}
                      </span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-gray-200 dark:border-gray-600">
                      <span className="text-gray-600 dark:text-gray-300">الحد الأقصى للاتصالات:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{data.status?.max_connections || 'غير متوفر'}</span>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center py-3 border-b border-gray-200 dark:border-gray-600">
                      <span className="text-gray-600 dark:text-gray-300">إجمالي الاستعلامات:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{(data.status?.queries || 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-gray-200 dark:border-gray-600">
                      <span className="text-gray-600 dark:text-gray-300">Threads متصلة:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{data.status?.threads_connected || 0}</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-b border-gray-200 dark:border-gray-600">
                      <span className="text-gray-600 dark:text-gray-300">Threads قيد التشغيل:</span>
                      <span className="font-medium text-gray-900 dark:text-gray-100">{data.status?.threads_running || 0}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions Panel */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-600 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">إجراءات سريعة</h3>
          <Zap className="w-5 h-5 text-yellow-500" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <a
            href="/sys-adm-x7k9m2p3q8z5/database/tables"
            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-500 rounded-lg hover:border-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
          >
            <Table className="w-8 h-8 text-blue-500 mb-2" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">إدارة الجداول</span>
          </a>
          
          <a
            href="/sys-adm-x7k9m2p3q8z5/database/performance"
            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-500 rounded-lg hover:border-yellow-300 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 transition-colors"
          >
            <Zap className="w-8 h-8 text-yellow-500 mb-2" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">مراقبة الأداء</span>
          </a>
          
          <a
            href="/sys-adm-x7k9m2p3q8z5/database/backup"
            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-500 rounded-lg hover:border-green-300 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"
          >
            <Download className="w-8 h-8 text-green-500 mb-2" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">نسخ احتياطي</span>
          </a>
          
          <a
            href="/sys-adm-x7k9m2p3q8z5/database/logs"
            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 dark:border-gray-500 rounded-lg hover:border-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors"
          >
            <FileText className="w-8 h-8 text-purple-500 mb-2" />
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">سجل العمليات</span>
          </a>
        </div>
      </div>
    </div>
  );
}
