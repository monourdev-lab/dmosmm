'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { safeFormatArabicDate, getRelativeTimeArabic } from '@/lib/dateUtils';
import { 
  Calendar,
  Bell,
  Gift,
  Zap,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Info,
  Star
} from 'lucide-react';

export default function NewsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [newsItems, setNewsItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) router.push('/login');
  }, [session, status, router]);

  useEffect(() => {
    if (session) {
      loadNews();
    }
  }, [session]);

  const loadNews = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/news');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Map icon strings to actual icon components
          const newsWithIcons = data.news.map((item: any) => ({
            ...item,
            icon: getIconComponent(item.icon),
            bgColor: getBgColorForType(item.type)
          }));
          setNewsItems(newsWithIcons);
        }
      }
    } catch (error) {
      console.error('Error loading news:', error);
    } finally {
      setLoading(false);
    }
  };

  const getIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      'Zap': Zap,
      'Gift': Gift,
      'TrendingUp': TrendingUp,
      'Bell': Bell,
      'CheckCircle': CheckCircle,
      'AlertTriangle': AlertTriangle,
      'Info': Info,
      'Star': Star
    };
    return iconMap[iconName] || Bell;
  };

  const getBgColorForType = (type: string) => {
    const colorMap: { [key: string]: string } = {
      'جديد': 'bg-green-50',
      'تحديث': 'bg-blue-50',
      'إضافة': 'bg-purple-50',
      'تحسين': 'bg-emerald-50',
      'إشعار': 'bg-yellow-50',
      'ترحيب': 'bg-pink-50',
      'إطلاق': 'bg-indigo-50'
    };
    return colorMap[type] || 'bg-gray-50';
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }


  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-accent-900">الأخبار والتحديثات</h1>
            <p className="mt-1 text-accent-600">
              آخر الأخبار والتحديثات على منصة دكان مصمم
            </p>
          </div>
          <div className="mt-4 sm:mt-0">
            <div className="flex items-center space-x-2 space-x-reverse text-sm text-accent-600">
              <Bell size={16} />
              <span>{newsItems.length} إشعار جديد</span>
            </div>
          </div>
        </div>

        {/* News Items */}
        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="bg-white rounded-lg shadow-sm border border-accent-200 overflow-hidden">
                <div className="h-1 bg-gray-200"></div>
                <div className="p-6">
                  <div className="animate-pulse">
                    <div className="flex items-start space-x-3 space-x-reverse mb-4">
                      <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                      </div>
                      <div className="w-16 h-6 bg-gray-200 rounded-full"></div>
                    </div>
                    <div className="space-y-2">
                      <div className="h-3 bg-gray-100 rounded"></div>
                      <div className="h-3 bg-gray-100 rounded w-5/6"></div>
                      <div className="h-3 bg-gray-100 rounded w-4/6"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : newsItems.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg shadow-sm border border-accent-200">
            <Bell className="mx-auto text-gray-400 mb-4" size={48} />
            <h3 className="text-lg font-medium text-gray-900 mb-2">لا توجد أخبار</h3>
            <p className="text-gray-600">لم يتم نشر أي أخبار أو تحديثات بعد.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {newsItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className={`bg-white rounded-lg shadow-sm border border-accent-200 overflow-hidden hover:shadow-md transition-shadow`}>
                  <div className={`h-1 ${item.bgColor}`}></div>
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className={`w-12 h-12 ${item.bgColor} rounded-lg flex items-center justify-center`}>
                          <Icon className="text-accent-600" size={20} />
                        </div>
                        <div>
                          <h2 className="text-lg font-semibold text-accent-900">{item.title}</h2>
                          <div className="flex items-center space-x-2 space-x-reverse mt-1">
                            <Calendar size={14} className="text-accent-500" />
                            <span className="text-sm text-accent-500">
                              {safeFormatArabicDate(item.createdAt || item.date, 'تاريخ غير محدد')}
                            </span>
                            <span className="text-xs text-accent-400 mr-2">
                              ({getRelativeTimeArabic(item.createdAt || item.date)})
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className={`px-3 py-1 text-xs font-medium rounded-full border ${item.color}`}>
                        {item.type}
                      </span>
                    </div>
                    
                    <p className="text-accent-700 leading-relaxed">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Load More */}
        <div className="text-center">
          <button className="bg-white border border-accent-300 text-accent-700 px-6 py-2 rounded-lg hover:bg-accent-50 transition-colors">
            عرض المزيد من الأخبار
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
