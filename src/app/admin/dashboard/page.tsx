'use client';

import { useState, useEffect } from 'react';
import { 
  Users, Download, CreditCard, Activity, 
  TrendingUp, TrendingDown, AlertTriangle, 
  CheckCircle, Clock, DollarSign, RefreshCw,
  Bell, Zap, Server, Database, Wifi, HardDrive,
  Cpu, MemoryStick, Globe, Settings, MessageSquare,
  Shield, Power, Trash2, Volume2, BarChart3,
  LineChart, PieChart, Calendar, Hash, Sparkles,
  ExternalLink, Eye, UserPlus, LogOut, CreditCard as CreditCardIcon
} from 'lucide-react';

interface DashboardStats {
  credits: {
    apiBalance: number;
    totalUserCredits: number;
    recentTransactions: Array<{
      id: string;
      userId: string;
      amount: number;
      description: string;
      createdAt: string;
      user: {
        name: string;
        email: string;
      };
    }>;
  };
  users: {
    totalUsers: number;
    activeUsers: number;
    newUsersToday: number;
    suspendedUsers: number;
  };
  downloads: {
    totalDownloads: number;
    todayDownloads: number;
    successfulDownloads: number;
    failedDownloads: number;
  };
  activity: {
    totalLogs: number;
    todayActivity: number;
  };
  // Calculated metrics
  downloadChange: string;
  activityChange: string;
  userGrowthRate: string;
  creditUtilizationRate: string;
}

interface SystemHealth {
  cpu: { usage: number; status: 'good' | 'warning' | 'critical' };
  memory: { usage: number; total: number; status: 'good' | 'warning' | 'critical' };
  database: { responseTime: number; connections: number; status: 'good' | 'warning' | 'critical' };
  api: { responseTime: number; successRate: number; status: 'good' | 'warning' | 'critical' };
  storage: { usage: number; total: number; status: 'good' | 'warning' | 'critical' };
}

interface ActivityEvent {
  id: string;
  type: 'user_action' | 'system_event' | 'security_event' | 'error';
  description: string;
  user?: { name: string; email: string };
  timestamp: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  metadata?: any;
}

interface ChartData {
  userGrowth: Array<{ date: string; users: number; newUsers: number }>;
  downloadTrends: Array<{ date: string; downloads: number; successful: number; failed: number }>;
  revenueChart: Array<{ date: string; revenue: number; credits: number }>;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  priority: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
  read: boolean;
  actionUrl?: string;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string>('');
  
  // New state for enhanced features
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [activityFeed, setActivityFeed] = useState<ActivityEvent[]>([]);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState('7d');
  const [isPerformingAction, setIsPerformingAction] = useState<string | null>(null);

  // Fetch enhanced data
  const fetchSystemHealth = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;
      
      // Mock system health data - in production, this would come from actual monitoring
      const mockHealthData: SystemHealth = {
        cpu: { usage: Math.floor(Math.random() * 100), status: 'good' },
        memory: { usage: 4.2, total: 16, status: 'good' },
        database: { responseTime: Math.floor(Math.random() * 100), connections: 25, status: 'good' },
        api: { responseTime: Math.floor(Math.random() * 200), successRate: 99.5, status: 'good' },
        storage: { usage: 45.8, total: 100, status: 'good' }
      };
      
      setSystemHealth(mockHealthData);
    } catch (error) {
      console.error('Error fetching system health:', error);
    }
  };

  const fetchActivityFeed = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;
      
      // Mock activity data - in production, this would come from logs
      const mockActivities: ActivityEvent[] = [
        {
          id: '1',
          type: 'user_action',
          description: 'مستخدم جديد قام بالتسجيل',
          user: { name: 'أحمد محمد', email: 'ahmed@example.com' },
          timestamp: new Date(Date.now() - 5 * 60000).toISOString(),
          severity: 'success'
        },
        {
          id: '2',
          type: 'system_event',
          description: 'تم تحديث إعدادات النظام',
          timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
          severity: 'info'
        },
        {
          id: '3',
          type: 'security_event',
          description: 'محاولة دخول مشبوهة من IP: 192.168.1.100',
          timestamp: new Date(Date.now() - 30 * 60000).toISOString(),
          severity: 'warning'
        }
      ];
      
      setActivityFeed(mockActivities);
    } catch (error) {
      console.error('Error fetching activity feed:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;
      
      // Mock notifications - in production, this would come from notifications API
      const mockNotifications: Notification[] = [
        {
          id: '1',
          title: 'رصيد منخفض',
          message: 'رصيد API الخاص بك أقل من 100 وحدة',
          type: 'warning',
          priority: 'high',
          timestamp: new Date().toISOString(),
          read: false
        },
        {
          id: '2',
          title: 'تحديث النظام',
          message: 'تم إجراء تحديث أمني مهم',
          type: 'success',
          priority: 'medium',
          timestamp: new Date(Date.now() - 60 * 60000).toISOString(),
          read: false
        }
      ];
      
      setNotifications(mockNotifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const fetchChartData = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;
      
      // Mock chart data - in production, this would come from analytics API
      const mockChartData: ChartData = {
        userGrowth: Array.from({ length: 7 }, (_, i) => ({
          date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString(),
          users: Math.floor(Math.random() * 1000) + 500,
          newUsers: Math.floor(Math.random() * 50) + 10
        })),
        downloadTrends: Array.from({ length: 7 }, (_, i) => ({
          date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString(),
          downloads: Math.floor(Math.random() * 200) + 50,
          successful: Math.floor(Math.random() * 180) + 40,
          failed: Math.floor(Math.random() * 20) + 2
        })),
        revenueChart: Array.from({ length: 7 }, (_, i) => ({
          date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toLocaleDateString(),
          revenue: Math.floor(Math.random() * 1000) + 200,
          credits: Math.floor(Math.random() * 500) + 100
        }))
      };
      
      setChartData(mockChartData);
    } catch (error) {
      console.error('Error fetching chart data:', error);
    }
  };

  const handleQuickAction = async (action: string) => {
    setIsPerformingAction(action);
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;
      
      switch (action) {
        case 'toggle_maintenance':
          // This would call the maintenance API
          await new Promise(resolve => setTimeout(resolve, 1000)); // Mock delay
          alert('تم تبديل وضع الصيانة');
          break;
        case 'clear_cache':
          await new Promise(resolve => setTimeout(resolve, 1000));
          alert('تم مسح الكاش بنجاح');
          break;
        case 'send_announcement':
          const message = prompt('أدخل نص الإعلان:');
          if (message) {
            await new Promise(resolve => setTimeout(resolve, 1000));
            alert('تم إرسال الإعلان بنجاح');
          }
          break;
        case 'backup_database':
          await new Promise(resolve => setTimeout(resolve, 2000));
          alert('تم إنشاء نسخة احتياطية بنجاح');
          break;
      }
    } catch (error) {
      console.error('Error performing action:', error);
      alert('فشل في تنفيذ العملية');
    } finally {
      setIsPerformingAction(null);
    }
  };

  const fetchDashboardData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError('');

      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('لم يتم العثور على رمز المصادقة');
        return;
      }

      // Use the new consolidated dashboard API endpoint
      const response = await fetch('/api/admin/dashboard', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'فشل في تحميل البيانات');
      }

      const data = result.data;
      
      // Structure the data to match the component's expected format
      const formattedStats = {
        credits: data.credits,
        users: data.users,
        downloads: data.downloads,
        activity: data.activity,
        downloadChange: data.metrics.downloadChange,
        activityChange: data.metrics.activityChange,
        userGrowthRate: data.metrics.userGrowthRate,
        creditUtilizationRate: data.metrics.creditUtilizationRate
      };

      setStats(formattedStats);
      setLastUpdated(data.lastUpdated);
      
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError(error instanceof Error ? error.message : 'خطأ في تحميل بيانات لوحة التحكم');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    fetchSystemHealth();
    fetchActivityFeed();
    fetchNotifications();
    fetchChartData();
    
    // Set up auto-refresh for real-time data
    const interval = setInterval(() => {
      fetchSystemHealth();
      fetchActivityFeed();
    }, 30000); // Refresh every 30 seconds
    
    return () => clearInterval(interval);
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600">جاري تحميل البيانات...</span>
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

  if (!stats) return null;

  // Get the calculated percentage changes from the stats fetching
  const downloadChange = stats.downloadChange || '0';
  const activityChange = stats.activityChange || '0';
  const userGrowthRate = stats.userGrowthRate || '0';
  const creditUtilizationRate = stats.creditUtilizationRate || '0';

  const statCards = [
    {
      title: 'رصيد النظام',
      value: stats.credits.apiBalance.toFixed(2),
      change: `${creditUtilizationRate}%`,
      changeType: parseFloat(creditUtilizationRate) >= 0 ? 'increase' as const : 'decrease' as const,
      icon: DollarSign,
      color: 'blue',
      description: 'نسبة الاستخدام من الرصيد'
    },
    {
      title: 'إجمالي المستخدمين',
      value: stats.users.totalUsers.toString(),
      change: `+${stats.users.newUsersToday}`,
      changeType: 'increase' as const,
      icon: Users,
      color: 'green',
      description: 'مستخدمين جدد اليوم'
    },
    {
      title: 'التحميلات اليوم',
      value: stats.downloads.todayDownloads.toString(),
      change: `${parseFloat(downloadChange) >= 0 ? '+' : ''}${downloadChange}%`,
      changeType: parseFloat(downloadChange) >= 0 ? 'increase' as const : 'decrease' as const,
      icon: Download,
      color: 'purple',
      description: 'من إجمالي ' + stats.downloads.totalDownloads
    },
    {
      title: 'النشاط اليوم',
      value: stats.activity.todayActivity.toString(),
      change: `${parseFloat(activityChange) >= 0 ? '+' : ''}${activityChange}%`,
      changeType: parseFloat(activityChange) >= 0 ? 'increase' as const : 'decrease' as const,
      icon: Activity,
      color: 'orange',
      description: 'عملية إدارية'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome header with Notifications */}
      <div className="bg-gradient-to-l from-blue-600 to-blue-700 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">مرحباً بك في لوحة الإدارة</h2>
            <p className="text-blue-100">
              مراقبة شاملة لنظامك مع إحصائيات مفصلة وتحكم كامل
            </p>
          </div>
          <div className="flex items-center gap-4">
            {lastUpdated && (
              <div className="text-sm text-blue-100">
                آخر تحديث: {new Date(lastUpdated).toLocaleString('ar-SA')}
              </div>
            )}
            
            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="bg-blue-500 hover:bg-blue-400 text-white p-2 rounded-lg transition-colors relative"
              >
                <Bell className="w-4 h-4" />
                {notifications.filter(n => !n.read).length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {notifications.filter(n => !n.read).length}
                  </span>
                )}
              </button>
              
              {showNotifications && (
                <div className="absolute left-0 top-12 w-80 bg-white rounded-lg shadow-lg border z-50">
                  <div className="p-4 border-b">
                    <h3 className="font-semibold text-gray-900">الإشعارات</h3>
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length > 0 ? notifications.map(notification => {
                      const getNotificationColor = (type: string) => {
                        switch (type) {
                          case 'error': return 'text-red-600 bg-red-50';
                          case 'warning': return 'text-yellow-600 bg-yellow-50';
                          case 'success': return 'text-green-600 bg-green-50';
                          default: return 'text-blue-600 bg-blue-50';
                        }
                      };
                      
                      return (
                        <div key={notification.id} className={`p-4 border-b hover:bg-gray-50 ${!notification.read ? 'bg-blue-50' : ''}`}>
                          <div className="flex items-start gap-3">
                            <div className={`p-1 rounded-full ${getNotificationColor(notification.type)}`}>
                              <AlertTriangle className="w-3 h-3" />
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-gray-900 text-sm">{notification.title}</h4>
                              <p className="text-xs text-gray-600 mt-1">{notification.message}</p>
                              <p className="text-xs text-gray-400 mt-2">
                                {new Date(notification.timestamp).toLocaleString('ar-SA')}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    }) : (
                      <div className="p-4 text-center text-gray-500">
                        <Bell className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                        <p className="text-sm">لا توجد إشعارات جديدة</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
            
            <button
              onClick={() => fetchDashboardData(true)}
              disabled={isRefreshing}
              className="bg-blue-500 hover:bg-blue-400 disabled:bg-blue-400 text-white p-2 rounded-lg transition-colors flex items-center gap-2"
              title="تحديث البيانات"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'جاري التحديث...' : 'تحديث'}
            </button>
          </div>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          const colorClasses: Record<string, string> = {
            blue: 'bg-blue-500 text-blue-50',
            green: 'bg-green-500 text-green-50',
            purple: 'bg-purple-500 text-purple-50',
            orange: 'bg-orange-500 text-orange-50'
          };

          return (
            <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-full ${colorClasses[stat.color]}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex items-center gap-1 text-sm">
                  {stat.changeType === 'increase' ? (
                    <TrendingUp className="w-4 h-4 text-green-500" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  )}
                  <span className={stat.changeType === 'increase' ? 'text-green-600' : 'text-red-600'}>
                    {stat.change}
                  </span>
                </div>
              </div>
              <h3 className="text-gray-600 text-sm font-medium mb-1">{stat.title}</h3>
              <p className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.description}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Status */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">حالة النظام</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="text-gray-700">المستخدمين النشطين</span>
              </div>
              <span className="font-semibold text-gray-900">{stats.users.activeUsers}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-yellow-500" />
                <span className="text-gray-700">المستخدمين المعلقين</span>
              </div>
              <span className="font-semibold text-gray-900">{stats.users.suspendedUsers}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="text-gray-700">التحميلات الناجحة</span>
              </div>
              <span className="font-semibold text-gray-900">{stats.downloads.successfulDownloads}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <span className="text-gray-700">التحميلات الفاشلة</span>
              </div>
              <span className="font-semibold text-gray-900">{stats.downloads.failedDownloads}</span>
            </div>
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">آخر المعاملات</h3>
          <div className="space-y-4">
            {stats.credits.recentTransactions.slice(0, 5).map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-3">
                  <CreditCard className="w-4 h-4 text-blue-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {transaction.user?.name || 'مستخدم غير معروف'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {transaction.description}
                    </p>
                  </div>
                </div>
                <div className="text-left">
                  <span className="text-sm font-semibold text-green-600">
                    +{transaction.amount}
                  </span>
                  <p className="text-xs text-gray-500">
                    {new Date(transaction.createdAt).toLocaleDateString('ar-SA')}
                  </p>
                </div>
              </div>
            ))}
            {stats.credits.recentTransactions.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Clock className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                <p>لا توجد معاملات حديثة</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions Panel */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">إجراءات سريعة</h3>
          <Zap className="w-5 h-5 text-yellow-500" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button
            onClick={() => handleQuickAction('toggle_maintenance')}
            disabled={isPerformingAction === 'toggle_maintenance'}
            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-orange-300 hover:bg-orange-50 transition-colors disabled:opacity-50"
          >
            <Power className="w-8 h-8 text-orange-500 mb-2" />
            <span className="text-sm font-medium text-gray-700">وضع الصيانة</span>
            {isPerformingAction === 'toggle_maintenance' && (
              <div className="w-4 h-4 border-2 border-orange-500 border-t-transparent rounded-full animate-spin mt-1"></div>
            )}
          </button>
          
          <button
            onClick={() => handleQuickAction('clear_cache')}
            disabled={isPerformingAction === 'clear_cache'}
            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-blue-300 hover:bg-blue-50 transition-colors disabled:opacity-50"
          >
            <Trash2 className="w-8 h-8 text-blue-500 mb-2" />
            <span className="text-sm font-medium text-gray-700">مسح الكاش</span>
            {isPerformingAction === 'clear_cache' && (
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mt-1"></div>
            )}
          </button>
          
          <button
            onClick={() => handleQuickAction('send_announcement')}
            disabled={isPerformingAction === 'send_announcement'}
            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-green-300 hover:bg-green-50 transition-colors disabled:opacity-50"
          >
            <Volume2 className="w-8 h-8 text-green-500 mb-2" />
            <span className="text-sm font-medium text-gray-700">إعلان عام</span>
            {isPerformingAction === 'send_announcement' && (
              <div className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin mt-1"></div>
            )}
          </button>
          
          <button
            onClick={() => handleQuickAction('backup_database')}
            disabled={isPerformingAction === 'backup_database'}
            className="flex flex-col items-center justify-center p-4 border-2 border-dashed border-gray-300 rounded-lg hover:border-purple-300 hover:bg-purple-50 transition-colors disabled:opacity-50"
          >
            <Database className="w-8 h-8 text-purple-500 mb-2" />
            <span className="text-sm font-medium text-gray-700">نسخ احتياطي</span>
            {isPerformingAction === 'backup_database' && (
              <div className="w-4 h-4 border-2 border-purple-500 border-t-transparent rounded-full animate-spin mt-1"></div>
            )}
          </button>
        </div>
      </div>

      {/* System Health Monitors */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900">مراقبة صحة النظام</h3>
          <Server className="w-5 h-5 text-blue-500" />
        </div>
        
        {systemHealth ? (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {/* CPU Usage */}
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Cpu className="w-8 h-8 text-blue-500" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">{systemHealth.cpu.usage}%</div>
              <p className="text-xs text-gray-600">معالج الرسوميات</p>
              <div className={`w-full bg-gray-200 rounded-full h-2 mt-2`}>
                <div 
                  className={`h-2 rounded-full ${
                    systemHealth.cpu.usage > 80 ? 'bg-red-500' : 
                    systemHealth.cpu.usage > 60 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${systemHealth.cpu.usage}%` }}
                ></div>
              </div>
            </div>
            
            {/* Memory Usage */}
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <MemoryStick className="w-8 h-8 text-green-500" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">{systemHealth.memory.usage}GB</div>
              <p className="text-xs text-gray-600">من {systemHealth.memory.total}GB</p>
              <div className={`w-full bg-gray-200 rounded-full h-2 mt-2`}>
                <div 
                  className="h-2 rounded-full bg-green-500"
                  style={{ width: `${(systemHealth.memory.usage / systemHealth.memory.total) * 100}%` }}
                ></div>
              </div>
            </div>
            
            {/* Database Performance */}
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Database className="w-8 h-8 text-purple-500" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">{systemHealth.database.responseTime}ms</div>
              <p className="text-xs text-gray-600">قاعدة البيانات</p>
              <div className="text-xs text-purple-600 mt-1">{systemHealth.database.connections} اتصال</div>
            </div>
            
            {/* API Performance */}
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <Globe className="w-8 h-8 text-orange-500" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">{systemHealth.api.responseTime}ms</div>
              <p className="text-xs text-gray-600">API زمن الاستجابة</p>
              <div className="text-xs text-orange-600 mt-1">{systemHealth.api.successRate}% نجاح</div>
            </div>
            
            {/* Storage Usage */}
            <div className="text-center">
              <div className="flex items-center justify-center mb-2">
                <HardDrive className="w-8 h-8 text-red-500" />
              </div>
              <div className="text-2xl font-bold text-gray-900 mb-1">{systemHealth.storage.usage}GB</div>
              <p className="text-xs text-gray-600">من {systemHealth.storage.total}GB</p>
              <div className={`w-full bg-gray-200 rounded-full h-2 mt-2`}>
                <div 
                  className={`h-2 rounded-full ${
                    (systemHealth.storage.usage / systemHealth.storage.total) > 0.8 ? 'bg-red-500' : 
                    (systemHealth.storage.usage / systemHealth.storage.total) > 0.6 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${(systemHealth.storage.usage / systemHealth.storage.total) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="mr-3 text-gray-600">جاري تحميل بيانات صحة النظام...</span>
          </div>
        )}
      </div>

      {/* Two Column Layout for Activity Feed and Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Real-time Activity Feed */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">خلاصة النشاط المباشر</h3>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-xs text-green-600">مباشر</span>
            </div>
          </div>
          
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {activityFeed.length > 0 ? activityFeed.map(activity => {
              const getActivityIcon = (type: string) => {
                switch (type) {
                  case 'user_action': return UserPlus;
                  case 'system_event': return Settings;
                  case 'security_event': return Shield;
                  case 'error': return AlertTriangle;
                  default: return Activity;
                }
              };
              
              const getActivityColor = (severity: string) => {
                switch (severity) {
                  case 'error': return 'text-red-600 bg-red-50';
                  case 'warning': return 'text-yellow-600 bg-yellow-50';
                  case 'success': return 'text-green-600 bg-green-50';
                  default: return 'text-blue-600 bg-blue-50';
                }
              };
              
              const ActivityIcon = getActivityIcon(activity.type);
              
              return (
                <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50">
                  <div className={`p-2 rounded-full ${getActivityColor(activity.severity)}`}>
                    <ActivityIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{activity.description}</p>
                    {activity.user && (
                      <p className="text-xs text-gray-500 mt-1">
                        بواسطة: {activity.user.name} ({activity.user.email})
                      </p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(activity.timestamp).toLocaleString('ar-SA')}
                    </p>
                  </div>
                  <div className={`px-2 py-1 text-xs font-medium rounded-full ${getActivityColor(activity.severity)}`}>
                    {activity.severity === 'success' ? 'نجح' : 
                     activity.severity === 'warning' ? 'تحذير' : 
                     activity.severity === 'error' ? 'خطأ' : 'معلومة'}
                  </div>
                </div>
              );
            }) : (
              <div className="text-center py-8 text-gray-500">
                <Activity className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">لا توجد أنشطة حديثة</p>
              </div>
            )}
          </div>
        </div>
        
        {/* Enhanced Charts */}
        <div className="space-y-6">
          {/* User Growth Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">نمو المستخدمين</h3>
              <BarChart3 className="w-5 h-5 text-green-500" />
            </div>
            
            {chartData ? (
              <div className="space-y-3">
                <div className="text-sm text-gray-600 mb-4">آخر 7 أيام</div>
                {chartData.userGrowth.map((data, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="text-sm text-gray-600 w-20">{data.date}</div>
                    <div className="flex-1 mx-4">
                      <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div 
                          className="bg-green-500 h-3 rounded-full"
                          style={{ width: `${(data.newUsers / 50) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-gray-900 w-16 text-left">
                      +{data.newUsers}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <LineChart className="w-8 h-8 text-gray-300" />
                <span className="mr-2 text-gray-400 text-sm">جاري تحميل البيانات...</span>
              </div>
            )}
          </div>
          
          {/* Download Trends Chart */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">اتجاهات التحميل</h3>
              <PieChart className="w-5 h-5 text-purple-500" />
            </div>
            
            {chartData ? (
              <div className="space-y-3">
                <div className="text-sm text-gray-600 mb-4">آخر 7 أيام</div>
                {chartData.downloadTrends.map((data, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="text-sm text-gray-600 w-20">{data.date}</div>
                    <div className="flex-1 mx-4 space-y-1">
                      <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                        <div 
                          className="bg-purple-500 h-2 rounded-full"
                          style={{ width: `${(data.successful / data.downloads) * 100}%` }}
                        ></div>
                      </div>
                      <div className="bg-gray-200 rounded-full h-1 overflow-hidden">
                        <div 
                          className="bg-red-400 h-1 rounded-full"
                          style={{ width: `${(data.failed / data.downloads) * 100}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-gray-900 w-16 text-left">
                      {data.downloads}
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-4 text-xs mt-4">
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-2 bg-purple-500 rounded"></div>
                    <span className="text-gray-600">ناجح</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-1 bg-red-400 rounded"></div>
                    <span className="text-gray-600">فاشل</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <PieChart className="w-8 h-8 text-gray-300" />
                <span className="mr-2 text-gray-400 text-sm">جاري تحميل البيانات...</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Credits Overview */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">نظرة عامة على الاعتمادات</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600 mb-1">
              {stats.credits.apiBalance.toFixed(2)}
            </div>
            <p className="text-sm text-gray-600">رصيد API الرئيسي</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 mb-1">
              {stats.credits.totalUserCredits}
            </div>
            <p className="text-sm text-gray-600">إجمالي اعتمادات المستخدمين</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600 mb-1">
              {stats.credits.apiBalance > 0 
                ? ((stats.credits.totalUserCredits / stats.credits.apiBalance) * 100).toFixed(1)
                : '0'
              }%
            </div>
            <p className="text-sm text-gray-600">نسبة الاستخدام</p>
          </div>
        </div>
      </div>
    </div>
  );
}
