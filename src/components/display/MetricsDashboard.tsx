'use client';

import React, { useState, useEffect } from 'react';
import { 
  BarChart3,
  TrendingUp,
  TrendingDown,
  Download,
  Clock,
  Users,
  Calendar,
  Target,
  Zap,
  Award,
  Activity,
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  Archive,
  Globe,
  Smartphone,
  Monitor,
  Tablet,
  RefreshCw,
  Filter,
  Settings,
  Share2,
  Download as DownloadIcon,
  Eye,
  Heart,
  Star,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowUp,
  ArrowDown,
  Minus,
  Brain
} from 'lucide-react';

export interface MetricsData {
  downloads: {
    total: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
    growth: {
      daily: number;
      weekly: number;
      monthly: number;
    };
    bySource: Record<string, number>;
    byFileType: Record<string, number>;
    byDevice: Record<string, number>;
    hourlyPattern: Array<{ hour: number; count: number }>;
    dailyPattern: Array<{ date: string; count: number }>;
    monthlyPattern: Array<{ month: string; count: number }>;
  };
  
  usage: {
    activeUsers: number;
    totalUsers: number;
    avgSessionTime: number;
    bounceRate: number;
    topPages: Array<{ path: string; views: number; uniqueViews: number }>;
    userRetention: Array<{ period: string; rate: number }>;
  };
  
  performance: {
    avgDownloadSpeed: number;
    successRate: number;
    errorRate: number;
    avgQueueTime: number;
    serverResponse: number;
    uptime: number;
    errors: Array<{ type: string; count: number; lastOccurred: Date }>;
  };
  
  content: {
    totalFiles: number;
    totalSize: number;
    avgFileSize: number;
    popularCategories: Array<{ category: string; count: number; growth: number }>;
    qualityDistribution: Record<string, number>;
    aiAnalysisStats: {
      analyzed: number;
      avgQuality: number;
      avgCommercial: number;
      issuesDetected: number;
    };
  };
  
  business: {
    revenue: number;
    costs: number;
    profit: number;
    conversionRate: number;
    avgOrderValue: number;
    customerLifetimeValue: number;
    topCustomers: Array<{ id: string; name: string; value: number }>;
  };
}

interface MetricsDashboardProps {
  data: MetricsData;
  timeRange: '24h' | '7d' | '30d' | '90d' | '1y';
  onTimeRangeChange: (range: '24h' | '7d' | '30d' | '90d' | '1y') => void;
  onRefresh: () => Promise<void>;
  onExport: (format: 'pdf' | 'excel' | 'csv') => Promise<void>;
  isLoading?: boolean;
  autoRefresh?: boolean;
  className?: string;
}

export default function MetricsDashboard({
  data,
  timeRange,
  onTimeRangeChange,
  onRefresh,
  onExport,
  isLoading = false,
  autoRefresh = true,
  className = ''
}: MetricsDashboardProps) {
  const [activeMetric, setActiveMetric] = useState<'downloads' | 'usage' | 'performance' | 'content' | 'business'>('downloads');
  const [viewMode, setViewMode] = useState<'charts' | 'tables' | 'summary'>('charts');
  const [selectedMetrics, setSelectedMetrics] = useState<Set<string>>(new Set(['downloads', 'performance']));

  // Auto-refresh every 30 seconds
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      onRefresh();
    }, 30000);

    return () => clearInterval(interval);
  }, [autoRefresh, onRefresh]);

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}م`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}ك`;
    return num.toLocaleString('ar');
  };

  const formatFileSize = (bytes: number) => {
    const units = ['بايت', 'كيلو', 'ميجا', 'جيجا', 'تيرا'];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const formatDuration = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) return `${hours}س ${minutes}د`;
    if (minutes > 0) return `${minutes}د ${secs}ث`;
    return `${secs}ث`;
  };

  const getGrowthIcon = (growth: number) => {
    if (growth > 0) return <ArrowUp className="h-4 w-4 text-green-500" />;
    if (growth < 0) return <ArrowDown className="h-4 w-4 text-red-500" />;
    return <Minus className="h-4 w-4 text-gray-500" />;
  };

  const getGrowthColor = (growth: number) => {
    if (growth > 0) return 'text-green-600 bg-green-50 border-green-200';
    if (growth < 0) return 'text-red-600 bg-red-50 border-red-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const timeRangeOptions = [
    { value: '24h', label: '24 ساعة' },
    { value: '7d', label: '7 أيام' },
    { value: '30d', label: '30 يوم' },
    { value: '90d', label: '90 يوم' },
    { value: '1y', label: 'سنة' }
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Dashboard Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3 space-x-reverse">
          <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2">
            <BarChart3 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
              لوحة التحليلات
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              مراقبة الأداء وإحصائيات الاستخدام المفصلة
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 space-x-reverse">
          {/* Time Range Selector */}
          <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-1">
            {timeRangeOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => onTimeRangeChange(option.value as any)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  timeRange === option.value
                    ? 'bg-blue-500 text-white'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {/* Actions */}
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            title="تحديث البيانات"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => onExport('pdf')}
            className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 hover:bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors"
          >
            <DownloadIcon size={16} />
            <span>تصدير التقرير</span>
          </button>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Downloads */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">إجمالي التحميلات</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatNumber(data.downloads.total)}
              </p>
              <div className={`flex items-center space-x-1 space-x-reverse mt-1 text-xs rounded-full border px-2 py-0.5 w-fit ${getGrowthColor(data.downloads.growth.monthly)}`}>
                {getGrowthIcon(data.downloads.growth.monthly)}
                <span>{Math.abs(data.downloads.growth.monthly).toFixed(1)}%</span>
              </div>
            </div>
            <div className="rounded-full bg-blue-100 dark:bg-blue-900/30 p-3">
              <Download className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
        </div>

        {/* Active Users */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">المستخدمون النشطون</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatNumber(data.usage.activeUsers)}
              </p>
              <div className="flex items-center space-x-1 space-x-reverse mt-1 text-xs text-gray-500 dark:text-gray-400">
                <Users className="h-3 w-3" />
                <span>من أصل {formatNumber(data.usage.totalUsers)}</span>
              </div>
            </div>
            <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-3">
              <Users className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        {/* Success Rate */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">معدل النجاح</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {data.performance.successRate.toFixed(1)}%
              </p>
              <div className="flex items-center space-x-1 space-x-reverse mt-1 text-xs text-gray-500 dark:text-gray-400">
                <Activity className="h-3 w-3" />
                <span>أخطاء: {data.performance.errorRate.toFixed(1)}%</span>
              </div>
            </div>
            <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-3">
              <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        {/* Average Speed */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400">السرعة المتوسطة</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {(data.performance.avgDownloadSpeed / 1024 / 1024).toFixed(1)} م.ب/ث
              </p>
              <div className="flex items-center space-x-1 space-x-reverse mt-1 text-xs text-gray-500 dark:text-gray-400">
                <Zap className="h-3 w-3" />
                <span>زمن الاستجابة: {data.performance.serverResponse}مث</span>
              </div>
            </div>
            <div className="rounded-full bg-purple-100 dark:bg-purple-900/30 p-3">
              <Zap className="h-6 w-6 text-purple-600 dark:text-purple-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Metric Category Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-0 space-x-reverse">
          {[
            { id: 'downloads', label: 'التحميلات', icon: Download },
            { id: 'usage', label: 'الاستخدام', icon: Users },
            { id: 'performance', label: 'الأداء', icon: Activity },
            { id: 'content', label: 'المحتوى', icon: FileText },
            { id: 'business', label: 'الأعمال', icon: TrendingUp }
          ].map((tab) => {
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveMetric(tab.id as any)}
                className={`flex items-center space-x-2 space-x-reverse px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeMetric === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                <TabIcon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Downloads Metrics */}
      {activeMetric === 'downloads' && (
        <div className="space-y-6">
          {/* Downloads Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 dark:text-gray-100">اليوم</h4>
                <Calendar className="h-4 w-4 text-gray-400" />
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatNumber(data.downloads.today)}
              </div>
              <div className={`flex items-center space-x-1 space-x-reverse mt-2 text-xs rounded-full border px-2 py-1 w-fit ${getGrowthColor(data.downloads.growth.daily)}`}>
                {getGrowthIcon(data.downloads.growth.daily)}
                <span>{Math.abs(data.downloads.growth.daily).toFixed(1)}% من أمس</span>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 dark:text-gray-100">هذا الأسبوع</h4>
                <Calendar className="h-4 w-4 text-gray-400" />
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatNumber(data.downloads.thisWeek)}
              </div>
              <div className={`flex items-center space-x-1 space-x-reverse mt-2 text-xs rounded-full border px-2 py-1 w-fit ${getGrowthColor(data.downloads.growth.weekly)}`}>
                {getGrowthIcon(data.downloads.growth.weekly)}
                <span>{Math.abs(data.downloads.growth.weekly).toFixed(1)}% من الأسبوع الماضي</span>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-gray-900 dark:text-gray-100">هذا الشهر</h4>
                <Calendar className="h-4 w-4 text-gray-400" />
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatNumber(data.downloads.thisMonth)}
              </div>
              <div className={`flex items-center space-x-1 space-x-reverse mt-2 text-xs rounded-full border px-2 py-1 w-fit ${getGrowthColor(data.downloads.growth.monthly)}`}>
                {getGrowthIcon(data.downloads.growth.monthly)}
                <span>{Math.abs(data.downloads.growth.monthly).toFixed(1)}% من الشهر الماضي</span>
              </div>
            </div>
          </div>

          {/* Downloads by Source */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                التحميلات حسب المصدر
              </h4>
              <div className="space-y-3">
                {Object.entries(data.downloads.bySource)
                  .sort(([,a], [,b]) => b - a)
                  .slice(0, 6)
                  .map(([source, count]) => {
                    const percentage = (count / data.downloads.total) * 100;
                    return (
                      <div key={source} className="flex items-center justify-between">
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <Globe className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-900 dark:text-gray-100">{source}</span>
                        </div>
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <div className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                            <div 
                              className="h-full bg-blue-500 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100 w-12 text-left">
                            {formatNumber(count)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Downloads by File Type */}
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                التحميلات حسب نوع الملف
              </h4>
              <div className="space-y-3">
                {Object.entries(data.downloads.byFileType)
                  .sort(([,a], [,b]) => b - a)
                  .slice(0, 6)
                  .map(([type, count]) => {
                    const percentage = (count / data.downloads.total) * 100;
                    const getTypeIcon = () => {
                      if (type.includes('image')) return ImageIcon;
                      if (type.includes('video')) return Video;
                      if (type.includes('audio')) return Music;
                      if (type.includes('document')) return FileText;
                      return Archive;
                    };
                    const TypeIcon = getTypeIcon();
                    
                    return (
                      <div key={type} className="flex items-center justify-between">
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <TypeIcon className="h-4 w-4 text-gray-400" />
                          <span className="text-sm text-gray-900 dark:text-gray-100">{type}</span>
                        </div>
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <div className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                            <div 
                              className="h-full bg-green-500 rounded-full"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium text-gray-900 dark:text-gray-100 w-12 text-left">
                            {formatNumber(count)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>

          {/* Downloads by Device */}
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              التحميلات حسب الجهاز
            </h4>
            <div className="grid grid-cols-3 gap-6">
              {Object.entries(data.downloads.byDevice).map(([device, count]) => {
                const percentage = (count / data.downloads.total) * 100;
                const getDeviceIcon = () => {
                  switch (device) {
                    case 'desktop': return Monitor;
                    case 'mobile': return Smartphone;
                    case 'tablet': return Tablet;
                    default: return Monitor;
                  }
                };
                const DeviceIcon = getDeviceIcon();
                
                return (
                  <div key={device} className="text-center">
                    <div className="rounded-full bg-purple-100 dark:bg-purple-900/30 p-4 mx-auto w-fit mb-3">
                      <DeviceIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                    </div>
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {percentage.toFixed(1)}%
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                      {device === 'desktop' ? 'سطح المكتب' :
                       device === 'mobile' ? 'الهاتف' :
                       device === 'tablet' ? 'الجهاز اللوحي' : device}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {formatNumber(count)} تحميل
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Performance Metrics */}
      {activeMetric === 'performance' && (
        <div className="space-y-6">
          {/* Performance Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-lg border border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 dark:text-green-400">وقت التشغيل</p>
                  <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                    {data.performance.uptime.toFixed(2)}%
                  </p>
                </div>
                <CheckCircle2 className="h-8 w-8 text-green-500" />
              </div>
            </div>

            <div className="rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 dark:text-blue-400">متوسط وقت الطابور</p>
                  <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                    {formatDuration(data.performance.avgQueueTime)}
                  </p>
                </div>
                <Clock className="h-8 w-8 text-blue-500" />
              </div>
            </div>

            <div className="rounded-lg border border-purple-200 dark:border-purple-700 bg-purple-50 dark:bg-purple-900/20 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 dark:text-purple-400">زمن الاستجابة</p>
                  <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                    {data.performance.serverResponse}مث
                  </p>
                </div>
                <Zap className="h-8 w-8 text-purple-500" />
              </div>
            </div>
          </div>

          {/* Error Analysis */}
          {data.performance.errors.length > 0 && (
            <div className="rounded-lg border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 p-6">
              <h4 className="text-lg font-semibold text-red-900 dark:text-red-100 mb-4">
                تحليل الأخطاء
              </h4>
              <div className="space-y-3">
                {data.performance.errors
                  .sort((a, b) => b.count - a.count)
                  .slice(0, 5)
                  .map((error, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded border">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {error.type}
                        </span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-red-600 dark:text-red-400">
                          {formatNumber(error.count)}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          آخر حدوث: {new Intl.DateTimeFormat('ar', { 
                            hour: 'numeric', 
                            minute: 'numeric' 
                          }).format(error.lastOccurred)}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Content Metrics */}
      {activeMetric === 'content' && (
        <div className="space-y-6">
          {/* Content Overview */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-center">
              <FileText className="h-8 w-8 text-blue-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatNumber(data.content.totalFiles)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">إجمالي الملفات</div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-center">
              <Archive className="h-8 w-8 text-green-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatFileSize(data.content.totalSize)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">الحجم الإجمالي</div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-center">
              <Target className="h-8 w-8 text-purple-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {formatFileSize(data.content.avgFileSize)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">متوسط حجم الملف</div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 text-center">
              <Brain className="h-8 w-8 text-orange-500 mx-auto mb-2" />
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {data.content.aiAnalysisStats.analyzed}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">محلل بالذكاء الاصطناعي</div>
            </div>
          </div>

          {/* Popular Categories */}
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
              الفئات الأكثر شعبية
            </h4>
            <div className="space-y-3">
              {data.content.popularCategories
                .sort((a, b) => b.count - a.count)
                .slice(0, 8)
                .map((category, index) => {
                  const maxCount = Math.max(...data.content.popularCategories.map(c => c.count));
                  const percentage = (category.count / maxCount) * 100;
                  
                  return (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <div className={`w-3 h-3 rounded-full ${
                          index % 4 === 0 ? 'bg-blue-500' :
                          index % 4 === 1 ? 'bg-green-500' :
                          index % 4 === 2 ? 'bg-purple-500' : 'bg-orange-500'
                        }`} />
                        <span className="text-sm text-gray-900 dark:text-gray-100">{category.category}</span>
                      </div>
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-24 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                          <div 
                            className={`h-full rounded-full ${
                              index % 4 === 0 ? 'bg-blue-500' :
                              index % 4 === 1 ? 'bg-green-500' :
                              index % 4 === 2 ? 'bg-purple-500' : 'bg-orange-500'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 w-12 text-left">
                          {formatNumber(category.count)}
                        </span>
                        <div className={`flex items-center space-x-1 space-x-reverse text-xs rounded-full px-2 py-0.5 ${getGrowthColor(category.growth)}`}>
                          {getGrowthIcon(category.growth)}
                          <span>{Math.abs(category.growth).toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          {/* AI Analysis Stats */}
          {data.content.aiAnalysisStats.analyzed > 0 && (
            <div className="rounded-lg border border-purple-200 dark:border-purple-700 bg-purple-50 dark:bg-purple-900/20 p-6">
              <h4 className="text-lg font-semibold text-purple-900 dark:text-purple-100 mb-4">
                إحصائيات تحليل الذكاء الاصطناعي
              </h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-xl font-bold text-purple-900 dark:text-purple-100">
                    {data.content.aiAnalysisStats.avgQuality.toFixed(0)}
                  </div>
                  <div className="text-sm text-purple-700 dark:text-purple-300">متوسط الجودة</div>
                </div>
                
                <div className="text-center">
                  <div className="text-xl font-bold text-purple-900 dark:text-purple-100">
                    {data.content.aiAnalysisStats.avgCommercial.toFixed(0)}%
                  </div>
                  <div className="text-sm text-purple-700 dark:text-purple-300">القيمة التجارية</div>
                </div>
                
                <div className="text-center">
                  <div className="text-xl font-bold text-purple-900 dark:text-purple-100">
                    {((data.content.aiAnalysisStats.analyzed / data.content.totalFiles) * 100).toFixed(0)}%
                  </div>
                  <div className="text-sm text-purple-700 dark:text-purple-300">نسبة التحليل</div>
                </div>
                
                <div className="text-center">
                  <div className="text-xl font-bold text-purple-900 dark:text-purple-100">
                    {data.content.aiAnalysisStats.issuesDetected}
                  </div>
                  <div className="text-sm text-purple-700 dark:text-purple-300">مشاكل مكتشفة</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Business Metrics */}
      {activeMetric === 'business' && (
        <div className="space-y-6">
          {/* Financial Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-lg border border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 dark:text-green-400">الإيرادات</p>
                  <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                    ${formatNumber(data.business.revenue)}
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-500" />
              </div>
            </div>

            <div className="rounded-lg border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-red-600 dark:text-red-400">التكاليف</p>
                  <p className="text-2xl font-bold text-red-900 dark:text-red-100">
                    ${formatNumber(data.business.costs)}
                  </p>
                </div>
                <TrendingDown className="h-8 w-8 text-red-500" />
              </div>
            </div>

            <div className="rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 dark:text-blue-400">الربح</p>
                  <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                    ${formatNumber(data.business.profit)}
                  </p>
                </div>
                <Award className="h-8 w-8 text-blue-500" />
              </div>
            </div>
          </div>

          {/* Business KPIs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 text-center">
              <Target className="h-8 w-8 text-orange-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
                {data.business.conversionRate.toFixed(1)}%
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">معدل التحويل</div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 text-center">
              <Star className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
                ${data.business.avgOrderValue.toFixed(0)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">متوسط قيمة الطلب</div>
            </div>

            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 text-center">
              <Heart className="h-8 w-8 text-pink-500 mx-auto mb-2" />
              <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
                ${data.business.customerLifetimeValue.toFixed(0)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">قيمة العميل مدى الحياة</div>
            </div>
          </div>

          {/* Top Customers */}
          {data.business.topCustomers.length > 0 && (
            <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
              <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                أفضل العملاء
              </h4>
              <div className="space-y-3">
                {data.business.topCustomers.slice(0, 5).map((customer, index) => (
                  <div key={customer.id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                        index === 0 ? 'bg-yellow-500' :
                        index === 1 ? 'bg-gray-400' :
                        index === 2 ? 'bg-orange-500' : 'bg-blue-500'
                      }`}>
                        {index + 1}
                      </div>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {customer.name}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-gray-900 dark:text-gray-100">
                      ${formatNumber(customer.value)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Real-time Activity Feed */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            النشاط المباشر
          </h4>
          <div className="flex items-center space-x-2 space-x-reverse">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span className="text-sm text-green-600 dark:text-green-400">مباشر</span>
          </div>
        </div>

        <div className="space-y-2 max-h-40 overflow-y-auto">
          {/* Simulated real-time activity */}
          {[
            { action: 'تحميل جديد', user: 'أحمد محمد', file: 'design-template.psd', time: 'الآن' },
            { action: 'تحليل AI مكتمل', user: 'فاطمة أحمد', file: 'photo-shoot.jpg', time: 'منذ دقيقة' },
            { action: 'مجموعة جديدة', user: 'محمد علي', file: 'مجموعة التصاميم', time: 'منذ 2 دقيقة' },
            { action: 'مشاركة', user: 'سارة خالد', file: 'logo-designs.ai', time: 'منذ 3 دقائق' },
            { action: 'تحميل فاشل', user: 'عبدالله سعد', file: 'large-video.mp4', time: 'منذ 5 دقائق' }
          ].map((activity, index) => (
            <div key={index} className="flex items-center space-x-3 space-x-reverse text-sm p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700">
              <div className={`w-2 h-2 rounded-full ${
                activity.action.includes('فاشل') ? 'bg-red-500' :
                activity.action.includes('مكتمل') ? 'bg-green-500' :
                activity.action.includes('جديد') ? 'bg-blue-500' : 'bg-gray-500'
              }`} />
              <span className="text-gray-900 dark:text-gray-100">{activity.action}</span>
              <span className="text-gray-600 dark:text-gray-400">بواسطة {activity.user}</span>
              <span className="text-gray-500 dark:text-gray-500">({activity.file})</span>
              <span className="text-gray-400 dark:text-gray-500 text-xs">{activity.time}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
