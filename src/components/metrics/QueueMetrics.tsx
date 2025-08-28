'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQueue, useQueueStats } from '@/contexts/QueueContext';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  TrendingUp, TrendingDown, Clock, Download, CheckCircle, 
  XCircle, AlertCircle, DollarSign, Zap, Activity, 
  Target, Gauge, Users, Calendar, Filter,
  BarChart3, PieChart as PieChartIcon, LineChart as LineChartIcon
} from 'lucide-react';

// Types for metrics data
interface MetricCard {
  title: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: React.ElementType;
  color: string;
  trend?: 'up' | 'down' | 'neutral';
}

interface ChartData {
  timestamp: string;
  downloads: number;
  completed: number;
  failed: number;
  speed: number;
  cost: number;
}

interface TimeRange {
  label: string;
  value: string;
  days: number;
}

const timeRanges: TimeRange[] = [
  { label: 'آخر 24 ساعة', value: '24h', days: 1 },
  { label: 'آخر أسبوع', value: '7d', days: 7 },
  { label: 'آخر شهر', value: '30d', days: 30 },
  { label: 'آخر 3 أشهر', value: '90d', days: 90 },
];

const statusColors = {
  pending: '#f59e0b',
  downloading: '#3b82f6',
  completed: '#10b981',
  failed: '#ef4444',
  paused: '#6b7280',
  cancelled: '#9ca3af',
};

const QueueMetrics: React.FC = () => {
  const { state, sortedItems } = useQueue();
  const queueStats = useQueueStats();
  const [timeRange, setTimeRange] = useState<string>('7d');
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [chartData, setChartData] = useState<ChartData[]>([]);

  // Generate mock historical data for charts
  useEffect(() => {
    const selectedRange = timeRanges.find(range => range.value === timeRange);
    if (!selectedRange) return;

    const data: ChartData[] = [];
    const now = new Date();
    const intervalHours = selectedRange.days <= 1 ? 1 : selectedRange.days <= 7 ? 4 : 24;
    const dataPoints = Math.floor((selectedRange.days * 24) / intervalHours);

    for (let i = dataPoints - 1; i >= 0; i--) {
      const timestamp = new Date(now.getTime() - (i * intervalHours * 60 * 60 * 1000));
      data.push({
        timestamp: timestamp.toISOString(),
        downloads: Math.floor(Math.random() * 10) + 5,
        completed: Math.floor(Math.random() * 8) + 3,
        failed: Math.floor(Math.random() * 2),
        speed: Math.random() * 50 + 20, // MB/s
        cost: Math.random() * 5 + 2, // USD
      });
    }

    setChartData(data);
  }, [timeRange]);

  // Calculate key metrics
  const metrics = useMemo(() => {
    const totalItems = queueStats.pending + queueStats.downloading + queueStats.completed + queueStats.failed + queueStats.paused;
    const successRate = totalItems > 0 ? (queueStats.completed / totalItems) * 100 : 0;
    const failureRate = totalItems > 0 ? (queueStats.failed / totalItems) * 100 : 0;
    const avgSpeed = queueStats.averageSpeed || 0;
    const totalSize = state.metrics.totalSize / (1024 * 1024 * 1024); // GB
    const downloadedSize = state.metrics.downloadedSize / (1024 * 1024 * 1024); // GB
    const progress = totalSize > 0 ? (downloadedSize / totalSize) * 100 : 0;

    const metricCards: MetricCard[] = [
      {
        title: 'إجمالي العناصر',
        value: totalItems.toLocaleString('ar'),
        change: 12,
        changeLabel: 'من الأسبوع الماضي',
        icon: Download,
        color: 'text-blue-600',
        trend: 'up'
      },
      {
        title: 'معدل النجاح',
        value: `${successRate.toFixed(1)}%`,
        change: 3.2,
        changeLabel: 'تحسن هذا الشهر',
        icon: CheckCircle,
        color: 'text-green-600',
        trend: 'up'
      },
      {
        title: 'متوسط السرعة',
        value: `${avgSpeed.toFixed(1)} ميجابايت/ثانية`,
        change: -2.1,
        changeLabel: 'من الأسبوع الماضي',
        icon: Zap,
        color: 'text-yellow-600',
        trend: 'down'
      },
      {
        title: 'معدل الفشل',
        value: `${failureRate.toFixed(1)}%`,
        change: -0.8,
        changeLabel: 'تحسن من الشهر الماضي',
        icon: XCircle,
        color: 'text-red-600',
        trend: 'down'
      },
      {
        title: 'إجمالي البيانات',
        value: `${totalSize.toFixed(1)} جيجابايت`,
        change: 25,
        changeLabel: 'من الشهر الماضي',
        icon: Target,
        color: 'text-purple-600',
        trend: 'up'
      },
      {
        title: 'التكلفة المقدرة',
        value: `$${state.metrics.costEstimate?.toFixed(2) || '0.00'}`,
        change: -5,
        changeLabel: 'توفير هذا الشهر',
        icon: DollarSign,
        color: 'text-green-600',
        trend: 'down'
      }
    ];

    return { metricCards, totalItems, successRate, failureRate, progress, totalSize, downloadedSize };
  }, [queueStats, state.metrics]);

  // Status distribution data for pie chart
  const statusDistribution = useMemo(() => [
    { name: 'مكتمل', value: queueStats.completed, color: statusColors.completed },
    { name: 'قيد التحميل', value: queueStats.downloading, color: statusColors.downloading },
    { name: 'في الانتظار', value: queueStats.pending, color: statusColors.pending },
    { name: 'متوقف', value: queueStats.paused, color: statusColors.paused },
    { name: 'فاشل', value: queueStats.failed, color: statusColors.failed },
  ].filter(item => item.value > 0), [queueStats]);

  // Top error analysis
  const errorAnalysis = useMemo(() => {
    const errors: Record<string, number> = {};
    sortedItems
      .filter(item => item.status === 'failed' && item.error)
      .forEach(item => {
        const error = item.error!;
        errors[error] = (errors[error] || 0) + 1;
      });

    return Object.entries(errors)
      .map(([error, count]) => ({ error, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [sortedItems]);

  // Performance insights
  const performanceInsights = useMemo(() => {
    const insights = [];
    
    if (metrics.successRate < 80) {
      insights.push({
        type: 'warning',
        title: 'انخفاض معدل النجاح',
        message: 'معدل النجاح أقل من 80%. تحقق من اتصال الإنترنت والروابط.',
        icon: AlertCircle
      });
    }

    if (queueStats.averageSpeed < 10) {
      insights.push({
        type: 'info',
        title: 'بطء السرعة',
        message: 'متوسط سرعة التحميل أقل من 10 ميجابايت/ثانية. فكر في تحسين الشبكة.',
        icon: TrendingDown
      });
    }

    if (queueStats.failed > queueStats.completed * 0.2) {
      insights.push({
        type: 'error',
        title: 'معدل فشل مرتفع',
        message: 'معدل الفشل مرتفع. راجع جودة الروابط وإعدادات إعادة المحاولة.',
        icon: XCircle
      });
    }

    if (queueStats.pending > 100) {
      insights.push({
        type: 'info',
        title: 'طابور كبير',
        message: 'لديك العديد من العناصر في الانتظار. فكر في زيادة التحميل المتزامن.',
        icon: Clock
      });
    }

    return insights;
  }, [metrics.successRate, queueStats]);

  const formatXAxis = (tickItem: string) => {
    const date = new Date(tickItem);
    const selectedRange = timeRanges.find(range => range.value === timeRange);
    
    if (selectedRange?.days === 1) {
      return date.toLocaleTimeString('ar', { hour: '2-digit', minute: '2-digit' });
    } else if (selectedRange?.days <= 7) {
      return date.toLocaleDateString('ar', { weekday: 'short', day: 'numeric' });
    } else {
      return date.toLocaleDateString('ar', { month: 'short', day: 'numeric' });
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">تحليلات الطابور</h1>
          <p className="text-muted-foreground">مراقبة أداء التحميل وتحليل البيانات</p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {timeRanges.map(range => (
                <SelectItem key={range.value} value={range.value}>
                  {range.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Filter className="w-4 h-4 ml-2" />
            تصفية
          </Button>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {metrics.metricCards.map((metric, index) => (
          <Card key={index}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{metric.title}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <h3 className="text-2xl font-bold">{metric.value}</h3>
                    {metric.change && (
                      <Badge 
                        variant={metric.trend === 'up' ? 'default' : metric.trend === 'down' ? 'destructive' : 'secondary'}
                        className="text-xs"
                      >
                        {metric.trend === 'up' ? <TrendingUp className="w-3 h-3 ml-1" /> : 
                         metric.trend === 'down' ? <TrendingDown className="w-3 h-3 ml-1" /> : null}
                        {Math.abs(metric.change)}%
                      </Badge>
                    )}
                  </div>
                  {metric.changeLabel && (
                    <p className="text-xs text-muted-foreground mt-1">{metric.changeLabel}</p>
                  )}
                </div>
                <div className={`p-3 rounded-full bg-gray-100 ${metric.color}`}>
                  <metric.icon className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Overall Progress */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">تقدم التحميل الإجمالي</h3>
            <span className="text-sm text-muted-foreground">
              {metrics.downloadedSize.toFixed(1)} / {metrics.totalSize.toFixed(1)} جيجابايت
            </span>
          </div>
          <Progress value={metrics.progress} className="h-2 mb-2" />
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>تم تحميل {queueStats.completed} عنصر</span>
            <span>{metrics.progress.toFixed(1)}% مكتمل</span>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Analytics Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
          <TabsTrigger value="performance">الأداء</TabsTrigger>
          <TabsTrigger value="errors">التحليل</TabsTrigger>
          <TabsTrigger value="insights">الرؤى</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Download Trends Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LineChartIcon className="w-5 h-5" />
                  اتجاهات التحميل
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={formatXAxis}
                      fontSize={12}
                    />
                    <YAxis fontSize={12} />
                    <Tooltip 
                      labelFormatter={(value) => formatXAxis(value)}
                      formatter={(value, name) => [
                        value,
                        name === 'downloads' ? 'تحميلات' : 
                        name === 'completed' ? 'مكتمل' : 'فاشل'
                      ]}
                    />
                    <Legend />
                    <Area 
                      type="monotone" 
                      dataKey="downloads" 
                      stackId="1"
                      stroke="#3b82f6" 
                      fill="#3b82f6" 
                      fillOpacity={0.6}
                      name="تحميلات"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="completed" 
                      stackId="1"
                      stroke="#10b981" 
                      fill="#10b981" 
                      fillOpacity={0.6}
                      name="مكتمل"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Status Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="w-5 h-5" />
                  توزيع الحالات
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={statusDistribution}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {statusDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Speed Chart */}
            <Card>
              <CardHeader>
                <CardTitle>سرعة التحميل</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={formatXAxis}
                      fontSize={12}
                    />
                    <YAxis fontSize={12} />
                    <Tooltip 
                      labelFormatter={(value) => formatXAxis(value)}
                      formatter={(value) => [`${value} ميجابايت/ثانية`, 'السرعة']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="speed" 
                      stroke="#f59e0b" 
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Cost Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>تحليل التكاليف</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={formatXAxis}
                      fontSize={12}
                    />
                    <YAxis fontSize={12} />
                    <Tooltip 
                      labelFormatter={(value) => formatXAxis(value)}
                      formatter={(value) => [`$${value}`, 'التكلفة']}
                    />
                    <Bar dataKey="cost" fill="#8b5cf6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="errors" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Error Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>تحليل الأخطاء الشائعة</CardTitle>
              </CardHeader>
              <CardContent>
                {errorAnalysis.length > 0 ? (
                  <div className="space-y-4">
                    {errorAnalysis.map((error, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex-1">
                          <p className="text-sm font-medium truncate">{error.error}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Progress value={(error.count / queueStats.failed) * 100} className="h-2 flex-1" />
                            <span className="text-xs text-muted-foreground">{error.count}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
                    <p>لا توجد أخطاء للتحليل</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Success vs Failure Trend */}
            <Card>
              <CardHeader>
                <CardTitle>اتجاه النجاح مقابل الفشل</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={formatXAxis}
                      fontSize={12}
                    />
                    <YAxis fontSize={12} />
                    <Tooltip 
                      labelFormatter={(value) => formatXAxis(value)}
                      formatter={(value, name) => [
                        value,
                        name === 'completed' ? 'نجح' : 'فشل'
                      ]}
                    />
                    <Legend />
                    <Area 
                      type="monotone" 
                      dataKey="completed" 
                      stackId="1"
                      stroke="#10b981" 
                      fill="#10b981" 
                      name="نجح"
                    />
                    <Area 
                      type="monotone" 
                      dataKey="failed" 
                      stackId="1"
                      stroke="#ef4444" 
                      fill="#ef4444" 
                      name="فشل"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          {/* Performance Insights */}
          <Card>
            <CardHeader>
              <CardTitle>رؤى الأداء</CardTitle>
            </CardHeader>
            <CardContent>
              {performanceInsights.length > 0 ? (
                <div className="space-y-4">
                  {performanceInsights.map((insight, index) => (
                    <div 
                      key={index} 
                      className={`p-4 rounded-lg border-l-4 ${
                        insight.type === 'error' ? 'bg-red-50 border-red-500' :
                        insight.type === 'warning' ? 'bg-yellow-50 border-yellow-500' :
                        'bg-blue-50 border-blue-500'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <insight.icon 
                          className={`w-5 h-5 mt-0.5 ${
                            insight.type === 'error' ? 'text-red-500' :
                            insight.type === 'warning' ? 'text-yellow-500' :
                            'text-blue-500'
                          }`} 
                        />
                        <div>
                          <h4 className="font-medium">{insight.title}</h4>
                          <p className="text-sm text-muted-foreground mt-1">{insight.message}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Activity className="w-12 h-12 mx-auto mb-4 text-green-500" />
                  <p>الأداء ممتاز! لا توجد مشاكل للإبلاغ عنها</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>توصيات التحسين</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-green-50 rounded-lg border-l-4 border-green-500">
                  <div className="flex items-start gap-3">
                    <TrendingUp className="w-5 h-5 mt-0.5 text-green-500" />
                    <div>
                      <h4 className="font-medium">تحسين السرعة</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        استخدم الجدولة الذكية لتحميل الملفات الكبيرة في ساعات الذروة المنخفضة
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="p-4 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                  <div className="flex items-start gap-3">
                    <Target className="w-5 h-5 mt-0.5 text-blue-500" />
                    <div>
                      <h4 className="font-medium">تحسين الطابور</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        استخدم القوالب المحفوظة لتجميع التحميلات المتشابهة وتحسين الأداء
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-purple-50 rounded-lg border-l-4 border-purple-500">
                  <div className="flex items-start gap-3">
                    <DollarSign className="w-5 h-5 mt-0.5 text-purple-500" />
                    <div>
                      <h4 className="font-medium">توفير التكاليف</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        فعّل ضغط الملفات والتحميل التفاضلي لتقليل استهلاك البيانات
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default QueueMetrics;
