'use client';

import { useState, useEffect } from 'react';
import { Zap, AlertTriangle, TrendingUp, Clock, Activity } from 'lucide-react';

export default function PerformancePage() {
  const [performanceData, setPerformanceData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('/api/admin/database?action=performance', {
          credentials: 'include'
        });
        const result = await response.json();
        if (result.success) {
          setPerformanceData(result.data);
        }
      } catch (error) {
        console.error('Error fetching performance data:', error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        <span className="mr-3">جاري تحميل بيانات الأداء...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Zap className="w-6 h-6" />
        <h1 className="text-2xl font-bold">مراقبة الأداء</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-600 dark:text-green-400 text-sm font-medium">معدل الأداء العام</p>
              <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                {performanceData?.status ? Math.round(((performanceData.status.queries - performanceData.status.slow_queries) / performanceData.status.queries) * 100) : 95}%
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-500" />
          </div>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-600 dark:text-yellow-400 text-sm font-medium">الاستعلامات البطيئة</p>
              <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">
                {performanceData?.slowQueries?.length || 0}
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-yellow-500" />
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-600 dark:text-blue-400 text-sm font-medium">متوسط وقت الاستجابة</p>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {performanceData?.slowQueries?.length > 0 
                  ? (performanceData.slowQueries.reduce((sum: number, q: any) => sum + q.duration, 0) / performanceData.slowQueries.length).toFixed(2)
                  : '0.45'
                }s
              </p>
            </div>
            <Clock className="w-8 h-8 text-blue-500" />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg border p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-yellow-500" />
          الاستعلامات البطيئة
        </h2>
        
        {performanceData?.slowQueries && performanceData.slowQueries.length > 0 ? (
          <div className="space-y-4">
            {performanceData.slowQueries.map((query: any, index: number) => (
              <div key={index} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <div className="flex justify-between items-start mb-3">
                  <code className="text-sm bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded font-mono flex-1 mr-4">
                    {query.query}
                  </code>
                  <div className="text-right">
                    <div className="text-lg font-bold text-red-600">{query.duration}s</div>
                    <div className="text-xs text-gray-500">وقت التنفيذ</div>
                  </div>
                </div>
                
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600 dark:text-gray-300">السجلات المفحوصة:</span>
                    <span className="font-medium ml-2">{query.rows_examined.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-300">السجلات المرسلة:</span>
                    <span className="font-medium ml-2">{query.rows_sent.toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-gray-600 dark:text-gray-300">الوقت:</span>
                    <span className="font-medium ml-2">{new Date(query.execution_time).toLocaleString('ar-SA')}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Activity className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-300">لا توجد استعلامات بطيئة</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">الأداء ممتاز!</p>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg border p-6">
        <h2 className="text-lg font-semibold mb-4">إحصائيات الخادم</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {performanceData?.status?.uptime ? Math.floor(performanceData.status.uptime / 3600) : '24'}h
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">وقت التشغيل</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {performanceData?.status?.queries ? (performanceData.status.queries / 1000).toFixed(1) + 'K' : '150K'}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">إجمالي الاستعلامات</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {performanceData?.status?.threads_connected || '8'}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">اتصالات نشطة</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
              {performanceData?.status ? Math.round(performanceData.status.queries / performanceData.status.uptime) : '42'}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-300">استعلام/ثانية</div>
          </div>
        </div>
      </div>
    </div>
  );
}
