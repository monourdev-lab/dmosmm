'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { CheckCircle, XCircle, AlertTriangle, Clock } from 'lucide-react';

interface SiteData {
  id: string;
  name: string;
  nameAr?: string;
  domain: string;
  category: string;
  status: string;
  premium: boolean;
  description: string;
  descriptionAr: string;
  icon?: string;
  features: string[];
  downloadSpeed: string;
  successRate: number;
  creditsRequired: number;
  sortOrder: number;
}

export default function SupportedSitesInfiniteSlider() {
  const [isClient, setIsClient] = useState(false);
  const [sites, setSites] = useState<SiteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setIsClient(true);
    fetchSites();
  }, []);

  const fetchSites = async () => {
    try {
      setLoading(true);
      console.log('🔄 Fetching sites from database API...');
      
      const response = await fetch('/api/public/supported-sites?withIcons=true&status=online');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      if (data.success && data.sites) {
        setSites(data.sites);
        console.log(`✅ Loaded ${data.sites.length} sites from database with admin ordering`);
      } else {
        throw new Error(data.error || 'Failed to fetch sites');
      }
    } catch (error: any) {
      console.error('❌ Error fetching sites:', error);
      setError(error.message);
      // Keep sites empty to show loading state
    } finally {
      setLoading(false);
    }
  };

  // Filter sites that have icons (already filtered by API)
  const sitesWithIcons = sites.filter(site => site.icon && site.status === 'online');
  
  // Double the array for seamless infinite scrolling
  const extendedSites = [...sitesWithIcons, ...sitesWithIcons, ...sitesWithIcons];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <CheckCircle className="w-3 h-3 text-green-500" />;
      case 'offline':
        return <XCircle className="w-3 h-3 text-red-500" />;
      case 'maintenance':
        return <AlertTriangle className="w-3 h-3 text-yellow-500" />;
      case 'limited':
        return <Clock className="w-3 h-3 text-orange-500" />;
      default:
        return <XCircle className="w-3 h-3 text-gray-400" />;
    }
  };

  if (!isClient || loading) {
    return (
      <div className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
              المواقع المدعومة
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
              {loading ? 'جاري تحميل المواقع...' : `نحن ندعم أكثر من ${sites.length} موقعاً عالمياً لتحميل الملفات التصميمية والاستضافة`}
            </p>
          </div>
          <div className="animate-pulse flex space-x-4 justify-center">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex-shrink-0 w-32 h-20 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="py-16 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="text-red-600 dark:text-red-400 mb-4">خطأ في تحميل المواقع</div>
          <button 
            onClick={fetchSites}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  return (
    <section className="py-16 bg-white dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
            المواقع المدعومة
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-8">
            نحن ندعم أكثر من {sites.length} موقعاً عالمياً لتحميل الملفات التصميمية والاستضافة
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <div className="bg-blue-50 dark:bg-blue-900/20 px-6 py-3 rounded-full border border-blue-200 dark:border-blue-800">
              <span className="text-blue-600 dark:text-blue-300 font-semibold">{sitesWithIcons.length}</span>
              <span className="text-gray-600 dark:text-gray-300 mr-2">موقع مع أيقونات</span>
            </div>
            <div className="bg-green-50 dark:bg-green-900/20 px-6 py-3 rounded-full border border-green-200 dark:border-green-800">
              <span className="text-green-600 dark:text-green-300 font-semibold">{sites.filter(s => s.status === 'online').length}</span>
              <span className="text-gray-600 dark:text-gray-300 mr-2">موقع متاح حالياً</span>
            </div>
          </div>
        </div>

        {/* Infinite Slider */}
        <div className="relative overflow-hidden">
          {/* Gradient overlays for smooth edges */}
          <div className="absolute left-0 top-0 w-20 h-full bg-gradient-to-r from-white dark:from-gray-900 to-transparent z-10"></div>
          <div className="absolute right-0 top-0 w-20 h-full bg-gradient-to-l from-white dark:from-gray-900 to-transparent z-10"></div>
          
          {/* Slider container */}
          <div className="flex animate-scroll-rtl">
            {extendedSites.map((site, index) => (
              <div
                key={`${site.id}-${index}`}
                className="flex-shrink-0 mx-3 group"
              >
                <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-300 transform group-hover:scale-105 min-w-[140px] max-w-[140px]">
                  {/* Site Icon */}
                  <div className="flex justify-center mb-3">
                    <div className="relative w-16 h-16 overflow-hidden rounded-lg">
                      <Image
                        src={site.icon!}
                        alt={site.name}
                        fill
                        className="object-contain p-2"
                        onError={(e) => {
                          // Fallback to first letter if image fails
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                        }}
                      />
                      {/* Fallback letter */}
                      <div className="absolute inset-0 bg-gradient-to-br from-blue-500 to-purple-600 text-white font-bold text-2xl flex items-center justify-center rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                        {site.name.charAt(0)}
                      </div>
                    </div>
                  </div>

                  {/* Site Name */}
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 text-center mb-2 truncate">
                    {site.name}
                  </h3>

                  {/* Status and Premium Badge */}
                  <div className="flex items-center justify-center gap-2">
                    {getStatusIcon(site.status)}
                    {site.premium && (
                      <div className="w-3 h-3 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full"></div>
                    )}
                  </div>

                  {/* Category Badge */}
                  <div className="mt-2 text-center">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      site.category === 'design' 
                        ? 'bg-purple-100 dark:bg-purple-900/20 text-purple-600 dark:text-purple-300'
                        : site.category === 'cloud'
                        ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300'
                        : 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-300'
                    }`}>
                      {site.category === 'design' ? 'تصميم' : 
                       site.category === 'cloud' ? 'سحابي' : 'ملفات'}
                    </span>
                  </div>

                  {/* Hover Details */}
                  <div className="absolute inset-0 bg-black bg-opacity-90 text-white p-3 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-center text-center">
                    <h4 className="font-semibold text-sm mb-1">{site.name}</h4>
                    <p className="text-xs text-gray-300 mb-2 line-clamp-2">{site.descriptionAr}</p>
                    <div className="flex items-center justify-center gap-1">
                      {getStatusIcon(site.status)}
                      <span className="text-xs">
                        {site.status === 'online' ? 'متاح' : 'غير متاح'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Statistics Row */}
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/30 rounded-2xl p-6">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-300 mb-1">
              {sites.filter(s => s.category === 'design').length}
            </div>
            <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">مواقع التصميم</div>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-900/30 rounded-2xl p-6">
            <div className="text-3xl font-bold text-green-600 dark:text-green-300 mb-1">
              {sites.filter(s => s.category === 'filehost').length}
            </div>
            <div className="text-sm text-green-700 dark:text-green-300 font-medium">مواقع الملفات</div>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-900/30 rounded-2xl p-6">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-300 mb-1">
              {sites.filter(s => s.category === 'cloud').length}
            </div>
            <div className="text-sm text-purple-700 dark:text-purple-300 font-medium">التخزين السحابي</div>
          </div>
          <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-900/30 rounded-2xl p-6">
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-300 mb-1">
              {sites.filter(s => s.premium).length}
            </div>
            <div className="text-sm text-orange-700 dark:text-orange-300 font-medium">مواقع مدفوعة</div>
          </div>
        </div>

        {/* Call to Action */}
        <div className="mt-12 text-center">
          <p className="text-gray-600 dark:text-gray-300 mb-6">
            جاهز لتحميل ملفاتك من أي من هذه المواقع؟
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/pricing"
              className="bg-blue-600 text-white px-8 py-4 rounded-lg font-medium hover:bg-blue-700 transition-colors inline-flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105"
            >
              ابدأ الآن
              <span className="text-xl">←</span>
            </a>
            <a
              href="/faq"
              className="border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 px-8 py-4 rounded-lg font-medium hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors inline-flex items-center justify-center gap-2"
            >
              الأسئلة الشائعة
              <span className="text-xl">؟</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
