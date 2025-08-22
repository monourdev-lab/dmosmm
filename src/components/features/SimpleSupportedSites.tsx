'use client';

import Link from 'next/link';
import { CheckCircle, ArrowLeft } from 'lucide-react';
import { supportedSites, getTotalSitesCount, getOnlineSitesCount } from '@/data/supportedSites';

export default function SimpleSupportedSites() {
  const totalSites = getTotalSitesCount();
  const onlineSites = getOnlineSitesCount();

  // Extended list of popular sites with real logos
  const featuredSites = [
    { name: 'Shutterstock', icon: '/icons/shutterstock.png', status: 'online' },
    { name: 'Adobe Stock', icon: '/icons/adobestock.png', status: 'online' },
    { name: 'Freepik', icon: '/icons/freepik.png', status: 'online' },
    { name: 'Getty Images', icon: '/icons/gettyimages.png', status: 'online' },
    { name: 'iStock', icon: '/icons/istockphoto.png', status: 'online' },
    { name: 'Depositphotos', icon: '/icons/depositphotos.png', status: 'online' },
    { name: 'Dreamstime', icon: '/icons/dreamstime.png', status: 'online' },
    { name: 'VectorStock', icon: '/icons/vectorstock.png', status: 'online' },
    { name: 'Vecteezy', icon: '/icons/vecteezy.png', status: 'online' },
    { name: 'Envato Elements', icon: '/icons/envato.png', status: 'online' },
    { name: 'Creative Fabrica', icon: '/icons/creativefabrica.png', status: 'online' },
    { name: 'Flaticon', icon: '/icons/flaticon.png', status: 'online' },
    { name: 'IconScout', icon: '/icons/iconscout.png', status: 'online' },
    { name: 'UI8', icon: '/icons/ui8.png', status: 'online' },
    { name: 'Motion Array', icon: '/icons/motionarray.png', status: 'online' },
    { name: 'Storyblocks', icon: '/icons/storyblocks.png', status: 'online' }
  ];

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

  return (
    <div className="mt-12">
      {/* Header */}
      <div className="text-center mb-8">
        <h4 className="text-lg font-semibold text-accent-800 mb-2">
          المواقع المدعومة
        </h4>
        <p className="text-sm text-accent-600">
          ندعم أكثر من <span className="font-bold text-primary-500">{totalSites}</span> موقع من أشهر مواقع التصميم والملفات
        </p>
      </div>

      {/* Static Grid Container */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
        {featuredSites.map((site, index) => (
          <div
            key={index}
            className="relative bg-white rounded-xl border border-accent-200 p-4 hover:shadow-lg hover:border-primary-300 transition-all duration-300 group"
          >
            {/* Status indicator */}
            <div className="absolute top-2 right-2">
              <div className="w-2 h-2 rounded-full bg-green-400"></div>
            </div>
            
            {/* Site Icon */}
            <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center mb-3 mx-auto shadow-sm group-hover:shadow-md group-hover:scale-105 transition-all duration-200 border border-accent-100">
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
            <h4 className="text-xs font-medium text-accent-900 text-center leading-tight" title={site.name}>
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
        <div className="inline-flex items-center gap-3 bg-white/80 backdrop-blur-sm border border-primary-200 rounded-full px-6 py-3 shadow-lg">
          <span className="text-sm text-accent-700">
            وأكثر من <span className="font-bold text-primary-600">{totalSites - featuredSites.length}</span> موقع آخر
          </span>
          <Link
            href="/supported-sites"
            className="flex items-center gap-1 text-primary-500 hover:text-primary-600 font-medium text-sm transition-colors"
          >
            <span>اكتشف الكل</span>
            <ArrowLeft className="w-4 h-4" />
          </Link>
        </div>
      </div>

    </div>
  );
}
