'use client';

import { useState, useEffect } from 'react';
import { Crown, Zap, Globe, CheckCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

interface SiteData {
  id: string;
  name: string;
  domain: string;
  category: string;
  status: string;
  premium: boolean;
  description: string;
  descriptionAr: string;
  logo?: string;
}

const staticCategories = [
  {
    name: 'Shutterstock',
    domain: 'shutterstock.com',
    category: 'design',
    premium: true,
    status: 'online',
    description: 'أكبر مكتبة للصور الاحترافية',
    logo: '🎨'
  },
  {
    name: 'Freepik',
    domain: 'freepik.com',
    category: 'design',
    premium: true,
    status: 'online',
    description: 'فيكتور وتصاميم جرافيكية',
    logo: '🎯'
  },
  {
    name: 'Getty Images',
    domain: 'gettyimages.com',
    category: 'design',
    premium: true,
    status: 'online',
    description: 'صور احترافية عالية الجودة',
    logo: '📸'
  },
  {
    name: 'Adobe Stock',
    domain: 'stock.adobe.com',
    category: 'design',
    premium: true,
    status: 'online',
    description: 'محتوى إبداعي متنوع',
    logo: '🎪'
  },
  {
    name: 'Pexels',
    domain: 'pexels.com',
    category: 'design',
    premium: false,
    status: 'online',
    description: 'صور مجانية عالية الجودة',
    logo: '📷'
  },
  {
    name: 'Unsplash',
    domain: 'unsplash.com',
    category: 'design',
    premium: false,
    status: 'online',
    description: 'أجمل الصور المجانية',
    logo: '🌅'
  },
  {
    name: 'Vecteezy',
    domain: 'vecteezy.com',
    category: 'design',
    premium: true,
    status: 'online',
    description: 'فيكتور وملفات PSD',
    logo: '📐'
  },
  {
    name: 'Envato Elements',
    domain: 'elements.envato.com',
    category: 'design',
    premium: true,
    status: 'online',
    description: 'قوالب وتصاميم متكاملة',
    logo: '🎨'
  },
];

// Function to get logo emoji based on site name/domain
const getSiteLogo = (siteName: string, domain: string): string => {
  const logoMap: Record<string, string> = {
    'shutterstock.com': '🎨',
    'freepik.com': '🎯', 
    'gettyimages.com': '📸',
    'stock.adobe.com': '🎪',
    'pexels.com': '📷',
    'unsplash.com': '🌅',
    'vecteezy.com': '📐',
    'elements.envato.com': '🎨',
    'pixabay.com': '🖼️',
    'depositphotos.com': '📊',
    'bigstockphoto.com': '🏞️',
    '123rf.com': '🎨'
  };
  
  return logoMap[domain.toLowerCase()] || logoMap[siteName.toLowerCase()] || '🌐';
};

export default function SupportedSitesPreview() {
  const [sites, setSites] = useState<SiteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  useEffect(() => {
    fetchSites();
  }, []);
  
  const fetchSites = async () => {
    try {
      setLoading(true);
      console.log('🔄 Fetching sites for SupportedSitesPreview...');
      
      const response = await fetch('/api/public/supported-sites?status=online');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      
      const data = await response.json();
      if (data.success && data.sites) {
        setSites(data.sites);
        console.log(`✅ Loaded ${data.sites.length} sites with admin ordering`);
      } else {
        throw new Error(data.error || 'Failed to fetch sites');
      }
    } catch (error: any) {
      console.error('❌ Error fetching sites:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };
  
  // Use first 8 sites from database (already ordered by admin)
  const popularSites = sites.slice(0, 8);
  
  const categories = [
    { name: 'مواقع التصميم', count: sites.filter(s => s.category === 'design').length, icon: '🎨' },
    { name: 'رفع الملفات', count: sites.filter(s => s.category === 'filehost').length, icon: '📁' },
    { name: 'التخزين السحابي', count: sites.filter(s => s.category === 'cloud').length, icon: '☁️' },
  ];
  if (loading) {
    return (
      <section className="py-16 md:py-24 bg-gradient-to-br from-gray-50 to-blue-50/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 mb-6">
            المواقع 
            <span className="text-primary-600"> المدعومة</span>
          </h2>
          <p className="text-xl text-accent-600">جاري تحميل المواقع...</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-gray-200 animate-pulse rounded-2xl p-6 h-32"></div>
            ))}
          </div>
        </div>
      </section>
    );
  }
  
  if (error) {
    return (
      <section className="py-16 md:py-24 bg-gradient-to-br from-gray-50 to-blue-50/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="text-red-600 mb-4">خطأ في تحميل المواقع</div>
          <button 
            onClick={fetchSites}
            className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors"
          >
            إعادة المحاولة
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16 md:py-24 bg-gradient-to-br from-gray-50 to-blue-50/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 mb-6">
            المواقع 
            <span className="text-primary-600"> المدعومة</span>
          </h2>
          <p className="text-xl text-accent-600 max-w-3xl mx-auto mb-8">
            نحن ندعم أكثر من 25 موقع من أشهر مواقع التصميم والملفات في العالم
          </p>

          {/* Categories Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-2xl mx-auto mb-8">
            {categories.map((category, index) => (
              <div key={index} className="bg-white rounded-2xl p-6 shadow-lg border border-accent-100">
                <div className="text-3xl mb-2">{category.icon}</div>
                <div className="text-2xl font-bold text-primary-600 mb-1">{category.count}</div>
                <div className="text-sm text-accent-600">{category.name}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Popular Sites Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {popularSites.map((site, index) => (
            <div
              key={index}
              className="bg-white rounded-2xl p-6 shadow-lg border border-accent-100 hover:shadow-xl hover:border-primary-200 transition-all duration-300 hover:-translate-y-1"
            >
              {/* Site Header */}
              <div className="flex items-center justify-between mb-4">
                <div className="text-3xl">{site.logo || getSiteLogo(site.name, site.domain)}</div>
                <div className="flex items-center gap-1">
                  {site.premium && <Crown className="w-4 h-4 text-primary-500" />}
                  <CheckCircle className="w-4 h-4 text-green-500" />
                </div>
              </div>

              {/* Site Info */}
              <h3 className="font-bold text-accent-900 mb-2 truncate">
                {site.name}
              </h3>
              <p className="text-xs text-accent-500 mb-3 truncate">
                {site.domain}
              </p>
              <p className="text-sm text-accent-600 mb-4 line-clamp-2">
                {site.description}
              </p>

              {/* Status Badge */}
              <div className="flex items-center justify-between">
                <span className="text-xs px-3 py-1 bg-green-100 text-green-600 rounded-full font-medium">
                  متاح
                </span>
                {site.premium && (
                  <span className="text-xs px-3 py-1 bg-primary-100 text-primary-600 rounded-full font-medium">
                    مدفوع
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* More Sites CTA */}
        <div className="text-center">
          <div className="bg-white rounded-3xl p-8 shadow-xl border border-accent-100">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <div className="text-center sm:text-right">
                <h3 className="text-2xl font-bold text-accent-900 mb-2">
                  وأكثر من 17 موقع آخر
                </h3>
                <p className="text-accent-600">
                  اكتشف جميع المواقع المدعومة وحالتها الحالية
                </p>
              </div>
              <Link
                href="/supported-sites"
                className="inline-flex items-center gap-2 px-8 py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 transition-colors"
              >
                <span>شاهد جميع المواقع</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Feature Highlights */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h4 className="font-bold text-accent-900 mb-2">متاحة على مدار الساعة</h4>
            <p className="text-accent-600 text-sm">
              نراقب حالة جميع المواقع باستمرار لضمان الخدمة
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Zap className="w-8 h-8 text-blue-600" />
            </div>
            <h4 className="font-bold text-accent-900 mb-2">تحديثات مستمرة</h4>
            <p className="text-accent-600 text-sm">
              نضيف مواقع جديدة باستمرار حسب طلبات العملاء
            </p>
          </div>
          
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Globe className="w-8 h-8 text-purple-600" />
            </div>
            <h4 className="font-bold text-accent-900 mb-2">تنوع شامل</h4>
            <p className="text-accent-600 text-sm">
              من الصور إلى الفيديو والملفات الصوتية والقوالب
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
