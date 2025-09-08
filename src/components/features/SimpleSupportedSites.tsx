'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CheckCircle, ArrowLeft } from 'lucide-react';

interface SiteData {
  id: string;
  name: string;
  icon?: string;
  status: string;
}

interface FeaturedSite {
  name: string;
  icon: string;
  status: string;
}

export default function SimpleSupportedSites() {
  const [sites, setSites] = useState<SiteData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  useEffect(() => {
    fetchSites();
  }, []);
  
  const fetchSites = async () => {
    try {
      setLoading(true);
      console.log('🔄 Fetching sites for SimpleSupportedSites...');
      
      const response = await fetch('/api/public/supported-sites?status=online&withIcons=true');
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

  const totalSites = sites.length;
  const onlineSites = sites.filter(s => s.status === 'online').length;

  // Use first 16 sites from database (already ordered by admin)
  const featuredSites: FeaturedSite[] = sites.slice(0, 16).map(site => ({
    name: site.name,
    icon: site.icon || '/icons/default.png',
    status: site.status
  }));

  // Helper function to check if icon is an emoji or image path
  const isEmojiIcon = (iconPath: string): boolean => {
    return !iconPath.startsWith('/icons/');
  };

  // Fallback colors for sites
  const getSiteColor = (siteName: string): string => {
    const colorMap: { [key: string]: string } = {
      'shutterstock': 'bg-red-500',
      'adobe stock': 'bg-purple-500',
      'freepik': 'bg-green-500',
      'getty images': 'bg-gray-700',
      'istock': 'bg-blue-500',
      'depositphotos': 'bg-orange-500',
      'dreamstime': 'bg-pink-500',
      'vectorstock': 'bg-yellow-500',
      'vecteezy': 'bg-red-400',
      'envato elements': 'bg-green-600',
      'creative fabrica': 'bg-purple-600',
      'flaticon': 'bg-orange-600',
      'iconscout': 'bg-blue-600',
      'ui8': 'bg-indigo-500',
      'motion array': 'bg-teal-500',
      'storyblocks': 'bg-purple-700'
    };
    return colorMap[siteName.toLowerCase()] || 'bg-primary-500';
  };

  if (loading) {
    return (
      <div className="mt-12">
        <div className="text-center mb-8">
          <h4 className="text-lg font-semibold text-accent-800 mb-2">
            المواقع المدعومة
          </h4>
          <p className="text-sm text-accent-600">
            جاري تحميل المواقع...
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
          {[...Array(16)].map((_, i) => (
            <div key={i} className="bg-gray-200 animate-pulse rounded-xl p-4 h-20"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-12 text-center">
        <div className="text-red-600 mb-4">خطأ في تحميل المواقع</div>
        <button 
          onClick={fetchSites}
          className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  return (
    <div className="mt-12">
      {/* Header */}
      <div className="text-center mb-8">
        <h4 className="text-lg font-semibold text-accent-800 dark:text-white mb-2">
          المواقع المدعومة
        </h4>
        <p className="text-sm text-accent-600 dark:text-gray-300">
          ندعم أكثر من <span className="font-bold text-primary-500 dark:text-primary-400">{totalSites}</span> موقع من أشهر مواقع التصميم والملفات
        </p>
      </div>

      {/* Static Grid Container */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
        {featuredSites.map((site, index) => (
          <div
            key={index}
            className="relative bg-white dark:bg-gray-800 rounded-xl border border-accent-200 dark:border-gray-700 p-4 hover:shadow-lg dark:hover:shadow-gray-900/50 hover:border-primary-300 dark:hover:border-primary-600 transition-all duration-300 group"
          >
            {/* Status indicator */}
            <div className="absolute top-2 right-2">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
            </div>
            
            {/* Site Icon */}
            <div className="w-12 h-12 bg-white dark:bg-gray-700 rounded-lg flex items-center justify-center mb-3 mx-auto shadow-sm group-hover:shadow-md group-hover:scale-105 transition-all duration-200 border border-accent-100 dark:border-gray-600">
              {isEmojiIcon(site.icon) ? (
                <div className={`w-full h-full ${getSiteColor(site.name)} rounded-lg flex items-center justify-center text-white text-lg`}>
                  {site.icon}
                </div>
              ) : (
                <img
                  src={site.icon}
                  alt={site.name}
                  className="w-10 h-10 object-contain"
                  onError={(e) => {
                    // Fallback to colored div with first letter on error
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    if (parent && !parent.querySelector('.fallback-logo')) {
                      const fallback = document.createElement('div');
                      fallback.className = `fallback-logo w-full h-full ${getSiteColor(site.name)} rounded-lg flex items-center justify-center text-white font-bold text-sm`;
                      fallback.textContent = site.name.charAt(0);
                      parent.appendChild(fallback);
                    }
                  }}
                />
              )}
            </div>
            
            {/* Site Name */}
            <h4 className="text-xs font-medium text-accent-900 dark:text-white text-center leading-tight" title={site.name}>
              {site.name.length > 12 ? site.name.substring(0, 12) + '...' : site.name}
            </h4>
            
            {/* Status */}
            <div className="flex justify-center mt-2">
              <CheckCircle className="w-3 h-3 text-green-500" />
            </div>
          </div>
        ))}
      </div>

      {/* Call to Action */}
      <div className="text-center mt-8">
        <div className="inline-flex items-center gap-3 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border border-primary-200 dark:border-primary-700 rounded-full px-6 py-3 shadow-lg dark:shadow-gray-900/50">
          <span className="text-sm text-accent-700 dark:text-gray-300">
            وأكثر من <span className="font-bold text-primary-600 dark:text-primary-400">{totalSites - featuredSites.length}</span> موقع آخر
          </span>
          <Link
            href="/supported-sites"
            className="flex items-center gap-1 text-primary-500 dark:text-primary-400 hover:text-primary-600 dark:hover:text-primary-300 font-medium text-sm transition-colors"
          >
            <span>اكتشف الكل</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>
      </div>

    </div>
  );
}
