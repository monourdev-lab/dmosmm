'use client';

import React, { useMemo } from 'react';
import { useUserSitePermissions } from '@/contexts/UserSitePermissionsContext';
import {
  BarChart3,
  TrendingUp,
  Globe,
  Zap,
  Star,
  Shield,
  Clock,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  PieChart,
  Activity,
  Users,
  Filter,
  Eye,
  Settings
} from 'lucide-react';

interface SitePermissionsAnalyticsProps {
  className?: string;
  showHeader?: boolean;
  compactView?: boolean;
}

const SitePermissionsAnalytics: React.FC<SitePermissionsAnalyticsProps> = ({
  className = '',
  showHeader = true,
  compactView = false
}) => {
  const {
    enabledSites,
    loading,
    error,
    refreshSites,
    isRefreshing,
    lastUpdated,
    stats
  } = useUserSitePermissions();

  // Enhanced statistics calculations
  const enhancedStats = useMemo(() => {
    if (!stats || !enabledSites.length) return null;

    // Category colors mapping
    const categoryColors: Record<string, string> = {
      'stock-photos': 'bg-blue-500',
      'stock-videos': 'bg-purple-500', 
      'design-resources': 'bg-green-500',
      'audio': 'bg-orange-500',
      'templates': 'bg-pink-500',
      'icons': 'bg-indigo-500',
      'fonts': 'bg-yellow-500',
      'other': 'bg-gray-500'
    };

    // Calculate cost analysis
    const totalCostPotential = enabledSites.reduce((sum, site) => sum + (site.cost || 1), 0);
    const averageCost = totalCostPotential / enabledSites.length;
    
    // Status breakdown
    const statusBreakdown = enabledSites.reduce((acc, site) => {
      acc[site.status] = (acc[site.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Category breakdown with colors
    const categoryBreakdownWithColors = Object.entries(stats.categoryBreakdown).map(([category, count]) => ({
      category,
      count,
      color: categoryColors[category] || categoryColors.other,
      percentage: Math.round((count / stats.totalSites) * 100)
    }));

    return {
      ...stats,
      totalCostPotential,
      averageCost,
      statusBreakdown,
      categoryBreakdownWithColors,
      utilizationScore: Math.round((stats.enabledCount / (stats.totalSites || 1)) * 100)
    };
  }, [stats, enabledSites]);

  if (loading && !enabledSites.length) {
    return (
      <div className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 ${className}`}>
        <div className="flex items-center justify-center space-y-4">
          <div className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600"></div>
            <p className="text-gray-600 dark:text-gray-400">جاري تحليل صلاحيات المواقع...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`rounded-xl border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 p-6 ${className}`}>
        <div className="text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-red-500" />
          <h3 className="mb-2 text-lg font-semibold text-red-700 dark:text-red-400">خطأ في تحميل التحليلات</h3>
          <p className="mb-4 text-red-600 dark:text-red-300">{error}</p>
          <button
            onClick={refreshSites}
            disabled={isRefreshing}
            className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-red-600 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'جاري إعادة المحاولة...' : 'إعادة المحاولة'}</span>
          </button>
        </div>
      </div>
    );
  }

  if (!enhancedStats) {
    return (
      <div className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 ${className}`}>
        <div className="text-center text-gray-500 dark:text-gray-400">
          <PieChart className="mx-auto mb-4 h-12 w-12" />
          <p>لا توجد بيانات تحليلية متاحة</p>
        </div>
      </div>
    );
  }

  const formatTime = (date: Date | null) => {
    if (!date) return 'غير محدد';
    
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'الآن';
    if (minutes === 1) return 'منذ دقيقة';
    if (minutes < 60) return `منذ ${minutes} دقيقة`;
    
    const hours = Math.floor(minutes / 60);
    if (hours === 1) return 'منذ ساعة';
    if (hours < 24) return `منذ ${hours} ساعة`;
    
    return date.toLocaleDateString('ar-EG');
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      {showHeader && (
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 p-2">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                تحليلات صلاحيات المواقع
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                آخر تحديث: {formatTime(lastUpdated)}
              </p>
            </div>
          </div>
          
          <button
            onClick={refreshSites}
            disabled={isRefreshing}
            className="inline-flex items-center space-x-2 space-x-reverse rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 transition-all hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>تحديث</span>
          </button>
        </div>
      )}

      {/* Key Metrics Cards */}
      <div className={`grid gap-4 ${compactView ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
        {/* Total Sites */}
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-600 dark:text-blue-400">إجمالي المواقع</p>
              <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{enhancedStats.totalSites}</p>
            </div>
            <div className="rounded-full bg-blue-500 p-2">
              <Globe className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>

        {/* Enabled Sites */}
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-600 dark:text-green-400">المواقع المفعّلة</p>
              <p className="text-2xl font-bold text-green-900 dark:text-green-100">{enhancedStats.enabledCount}</p>
            </div>
            <div className="rounded-full bg-green-500 p-2">
              <CheckCircle className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>

        {/* Premium Sites */}
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-600 dark:text-purple-400">المواقع المدفوعة</p>
              <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">{enhancedStats.premiumCount}</p>
            </div>
            <div className="rounded-full bg-purple-500 p-2">
              <Star className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>

        {/* Utilization Score */}
        <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-600 dark:text-orange-400">معدل الاستخدام</p>
              <p className="text-2xl font-bold text-orange-900 dark:text-orange-100">{enhancedStats.utilizationScore}%</p>
            </div>
            <div className="rounded-full bg-orange-500 p-2">
              <TrendingUp className="h-5 w-5 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Charts and Detailed Analytics */}
      {!compactView && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Category Breakdown */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
            <div className="mb-4 flex items-center space-x-3 space-x-reverse">
              <PieChart className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">توزيع الفئات</h3>
            </div>
            
            <div className="space-y-3">
              {enhancedStats.categoryBreakdownWithColors.map(({ category, count, color, percentage }) => (
                <div key={category} className="flex items-center space-x-3 space-x-reverse">
                  <div className={`h-3 w-3 rounded-full ${color}`}></div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {category === 'stock-photos' ? 'صور مخزون' :
                         category === 'stock-videos' ? 'فيديوهات مخزون' :
                         category === 'design-resources' ? 'مصادر التصميم' :
                         category === 'audio' ? 'ملفات صوتية' :
                         category === 'templates' ? 'قوالب' :
                         category === 'icons' ? 'أيقونات' :
                         category === 'fonts' ? 'خطوط' : 'أخرى'}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">{count} ({percentage}%)</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                      <div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }}></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Status & Cost Analysis */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
            <div className="mb-4 flex items-center space-x-3 space-x-reverse">
              <BarChart3 className="h-5 w-5 text-gray-600 dark:text-gray-400" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">تحليل التكاليف والحالة</h3>
            </div>
            
            <div className="space-y-4">
              {/* Status Breakdown */}
              <div>
                <h4 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">حالة المواقع</h4>
                <div className="space-y-2">
                  {Object.entries(enhancedStats.statusBreakdown).map(([status, count]) => (
                    <div key={status} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <div className={`h-2 w-2 rounded-full ${
                          status === 'online' ? 'bg-green-500' :
                          status === 'offline' ? 'bg-red-500' :
                          'bg-yellow-500'
                        }`}></div>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {status === 'online' ? 'متاح' : 
                           status === 'offline' ? 'غير متاح' : 'صيانة'}
                        </span>
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{count}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cost Analysis */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h4 className="mb-2 text-sm font-medium text-gray-700 dark:text-gray-300">تحليل التكلفة</h4>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">إجمالي النقاط المحتملة</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {enhancedStats.totalCostPotential.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 dark:text-gray-400">متوسط التكلفة لكل موقع</span>
                    <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {enhancedStats.averageCost.toFixed(1)} نقطة
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      {!compactView && (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 p-6">
          <div className="mb-4 flex items-center space-x-3 space-x-reverse">
            <Settings className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">إجراءات سريعة</h3>
          </div>
          
          <div className="flex flex-wrap gap-3">
            <button
              onClick={refreshSites}
              disabled={isRefreshing}
              className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white transition-all hover:bg-primary-600 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>تحديث البيانات</span>
            </button>
            
            <button className="inline-flex items-center space-x-2 space-x-reverse rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 transition-all hover:bg-gray-50 dark:hover:bg-gray-600">
              <Eye className="h-4 w-4" />
              <span>عرض التفاصيل</span>
            </button>
            
            <button className="inline-flex items-center space-x-2 space-x-reverse rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 transition-all hover:bg-gray-50 dark:hover:bg-gray-600">
              <Filter className="h-4 w-4" />
              <span>تصفية المواقع</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SitePermissionsAnalytics;
