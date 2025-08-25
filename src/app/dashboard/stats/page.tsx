'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { 
  BarChart3, 
  Download, 
  CreditCard, 
  Calendar, 
  TrendingUp, 
  FileImage,
  Clock,
  Star
} from 'lucide-react';

interface StatsData {
  totalDownloads: number;
  creditsUsed: number;
  creditsRemaining: number;
  monthlyDownloads: number;
  weeklyDownloads: number;
  favoriteSource: string;
  totalSaved: number;
  avgDownloadsPerDay: number;
}

export default function StatsPage() {
  const [stats, setStats] = useState<StatsData>({
    totalDownloads: 0,
    creditsUsed: 0,
    creditsRemaining: 1250,
    monthlyDownloads: 0,
    weeklyDownloads: 0,
    favoriteSource: 'Shutterstock',
    totalSaved: 0,
    avgDownloadsPerDay: 0
  });
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('month');

  useEffect(() => {
    const loadStats = async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/dashboard/stats');
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setStats({
              totalDownloads: data.stats.totalDownloads,
              creditsUsed: 0,
              creditsRemaining: data.stats.currentCredits,
              monthlyDownloads: 0,
              weeklyDownloads: 0,
              favoriteSource: 'Shutterstock',
              totalSaved: data.stats.savedFiles,
              avgDownloadsPerDay: 0
            });
          }
        }
      } catch (error) {
        console.error('Failed to load stats:', error);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, [timeframe]);

  const StatCard = ({ 
    icon: Icon, 
    title, 
    value, 
    subtitle, 
    color = 'primary',
    loading = false 
  }: {
    icon: any;
    title: string;
    value: string | number;
    subtitle?: string;
    color?: string;
    loading?: boolean;
  }) => (
    <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-200">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-2 space-x-reverse mb-2">
            <Icon 
              size={20} 
              className={`text-${color}-500 dark:text-${color}-400`}
            />
            <h3 className="text-sm font-medium text-accent-600 dark:text-gray-400">{title}</h3>
          </div>
          {loading ? (
            <div className="animate-pulse">
              <div className="h-8 bg-accent-200 dark:bg-gray-600 rounded mb-1"></div>
              {subtitle && <div className="h-4 bg-accent-100 dark:bg-gray-700 rounded w-2/3"></div>}
            </div>
          ) : (
            <>
              <p className="text-2xl font-bold text-accent-900 dark:text-gray-100">{value}</p>
              {subtitle && (
                <p className="text-xs text-accent-500 dark:text-gray-400 mt-1">{subtitle}</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );

  const downloadTrendData = [
    { month: 'يناير', downloads: 28 },
    { month: 'فبراير', downloads: 35 },
    { month: 'مارس', downloads: 42 },
    { month: 'أبريل', downloads: 38 },
    { month: 'مايو', downloads: 45 },
    { month: 'يونيو', downloads: 42 },
  ];

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen transition-colors duration-200">
        <div className="p-6">
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-accent-900 dark:text-white mb-2">الإحصائيات</h1>
            <p className="text-accent-600 dark:text-gray-400">
              تتبع استخدامك وأداء تحميل الملفات
            </p>
          </div>

          <div className="flex space-x-2 space-x-reverse mb-6">
            {['week', 'month', 'quarter', 'year'].map((period) => (
              <button
                key={period}
                onClick={() => setTimeframe(period)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-200 ${
                  timeframe === period
                    ? 'bg-primary-500 dark:bg-primary-600 text-white shadow-md'
                    : 'bg-white dark:bg-gray-800 text-accent-700 dark:text-gray-300 border border-accent-200 dark:border-gray-600 hover:bg-accent-50 dark:hover:bg-gray-700 hover:shadow-sm'
                }`}
              >
                {period === 'week' && 'أسبوع'}
                {period === 'month' && 'شهر'}
                {period === 'quarter' && '3 أشهر'}
                {period === 'year' && 'سنة'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              icon={Download}
              title="إجمالي التحميلات"
              value={stats.totalDownloads}
              subtitle="جميع الملفات المحملة"
              loading={loading}
            />
            <StatCard
              icon={CreditCard}
              title="النقاط المستخدمة"
              value={stats.creditsUsed}
              subtitle="من إجمالي النقاط"
              color="orange"
              loading={loading}
            />
            <StatCard
              icon={Calendar}
              title="تحميلات هذا الشهر"
              value={stats.monthlyDownloads}
              subtitle={`${stats.weeklyDownloads} هذا الأسبوع`}
              color="green"
              loading={loading}
            />
            <StatCard
              icon={TrendingUp}
              title="متوسط يومي"
              value={`${stats.avgDownloadsPerDay} ملف`}
              subtitle="معدل التحميل اليومي"
              color="blue"
              loading={loading}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-200 hover:shadow-lg dark:hover:shadow-gray-900/20">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-accent-900 dark:text-white">تطور التحميلات</h2>
                <div className="flex items-center space-x-2 space-x-reverse text-sm text-accent-600 dark:text-gray-400">
                  <BarChart3 size={16} />
                  <span>آخر 6 أشهر</span>
                </div>
              </div>
              
              {loading ? (
                <div className="animate-pulse space-y-3">
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div key={i} className="flex items-end space-x-2 space-x-reverse">
                      <div className="bg-accent-200 dark:bg-gray-600 rounded w-16 h-8"></div>
                      <div className="bg-primary-200 dark:bg-primary-700 rounded w-8 h-12"></div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {downloadTrendData.map((item, index) => (
                    <div key={index} className="flex items-center space-x-4 space-x-reverse">
                      <span className="text-sm text-accent-600 dark:text-gray-400 w-16">{item.month}</span>
                      <div className="flex-1 bg-accent-100 dark:bg-gray-700 rounded-full h-3">
                        <div 
                          className="bg-primary-500 dark:bg-primary-400 h-3 rounded-full transition-all duration-500 delay-100"
                          style={{ 
                            width: `${(item.downloads / Math.max(...downloadTrendData.map(d => d.downloads))) * 100}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-sm font-medium text-accent-900 dark:text-gray-100 w-8">{item.downloads}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-200 hover:shadow-lg dark:hover:shadow-gray-900/20">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-accent-900 dark:text-white">المصادر المفضلة</h2>
                  <Star size={16} className="text-yellow-500 dark:text-yellow-400" />
                </div>
                
                {loading ? (
                  <div className="animate-pulse space-y-3">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="flex justify-between items-center">
                        <div className="bg-accent-200 dark:bg-gray-600 rounded w-24 h-4"></div>
                        <div className="bg-accent-100 dark:bg-gray-700 rounded w-12 h-4"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-accent-700 dark:text-gray-300">Shutterstock</span>
                      <span className="text-accent-900 dark:text-white font-medium">156 ملف</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-accent-700 dark:text-gray-300">Adobe Stock</span>
                      <span className="text-accent-900 dark:text-white font-medium">67 ملف</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-accent-700 dark:text-gray-300">Getty Images</span>
                      <span className="text-accent-900 dark:text-white font-medium">25 ملف</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-200 hover:shadow-lg dark:hover:shadow-gray-900/20">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-accent-900 dark:text-white">النشاط الأخير</h2>
                  <Clock size={16} className="text-accent-500 dark:text-gray-400" />
                </div>
                
                <div className="space-y-3">
                  {loading ? (
                    <div className="animate-pulse space-y-3">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="flex items-center space-x-3 space-x-reverse">
                          <div className="bg-accent-200 dark:bg-gray-600 rounded-full w-8 h-8"></div>
                          <div className="flex-1">
                            <div className="bg-accent-200 dark:bg-gray-600 rounded w-32 h-4 mb-1"></div>
                            <div className="bg-accent-100 dark:bg-gray-700 rounded w-20 h-3"></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-8 h-8 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                          <Download size={14} className="text-green-600 dark:text-green-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-accent-900 dark:text-white">تم تحميل 5 ملفات</p>
                          <p className="text-xs text-accent-500 dark:text-gray-400">منذ ساعتين</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                          <CreditCard size={14} className="text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-accent-900 dark:text-white">تم استخدام 150 نقطة</p>
                          <p className="text-xs text-accent-500 dark:text-gray-400">أمس</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                          <FileImage size={14} className="text-purple-600 dark:text-purple-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-accent-900 dark:text-white">حفظ 3 ملفات جديدة</p>
                          <p className="text-xs text-accent-500 dark:text-gray-400">منذ 3 أيام</p>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
