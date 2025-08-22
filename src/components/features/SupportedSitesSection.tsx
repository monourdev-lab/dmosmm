'use client';

import { useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Clock, Crown, Zap, Globe, RefreshCw } from 'lucide-react';
import { supportedSites, getSitesByCategory, getTotalSitesCount, type SupportedSite } from '@/data/supportedSites';
import { useSiteStatus } from '@/hooks/useSiteStatus';

export default function SupportedSitesSection() {
  const [activeCategory, setActiveCategory] = useState<'all' | 'design' | 'filehost' | 'cloud'>('all');
  const [showAllSites, setShowAllSites] = useState(false);
  
  // Use live status management
  const {
    getSiteStatus,
    getSiteLastChecked,
    getOnlineSitesCount,
    getStatusCounts,
    lastUpdate,
    isChecking,
    manualRefresh
  } = useSiteStatus();
  
  const categories = [
    { key: 'all', label: 'جميع المواقع', labelEn: 'All Sites' },
    { key: 'design', label: 'مواقع التصميم', labelEn: 'Design Sites' },
    { key: 'filehost', label: 'رفع الملفات', labelEn: 'File Hosting' },
    { key: 'cloud', label: 'التخزين السحابي', labelEn: 'Cloud Storage' }
  ];

  const getFilteredSites = () => {
    const sites = activeCategory === 'all' ? supportedSites : getSitesByCategory(activeCategory as any);
    return showAllSites ? sites : sites.slice(0, 12);
  };

  const getStatusIcon = (status: SupportedSite['status']) => {
    switch (status) {
      case 'online':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'offline':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'maintenance':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'limited':
        return <Clock className="w-4 h-4 text-orange-500" />;
      default:
        return <XCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusText = (status: SupportedSite['status']) => {
    switch (status) {
      case 'online':
        return { ar: 'متاح', en: 'Online', color: 'text-green-600' };
      case 'offline':
        return { ar: 'غير متاح', en: 'Offline', color: 'text-red-600' };
      case 'maintenance':
        return { ar: 'صيانة', en: 'Maintenance', color: 'text-yellow-600' };
      case 'limited':
        return { ar: 'محدود', en: 'Limited', color: 'text-orange-600' };
      default:
        return { ar: 'غير معروف', en: 'Unknown', color: 'text-gray-600' };
    }
  };

  const getSpeedIcon = (speed: SupportedSite['downloadSpeed']) => {
    switch (speed) {
      case 'premium':
        return <Crown className="w-4 h-4 text-primary-500" />;
      case 'fast':
        return <Zap className="w-4 h-4 text-green-500" />;
      case 'medium':
        return <Globe className="w-4 h-4 text-blue-500" />;
      default:
        return <Globe className="w-4 h-4 text-gray-500" />;
    }
  };

  const filteredSites = getFilteredSites();
  const totalSites = getTotalSitesCount();
  const onlineSites = getOnlineSitesCount();

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h3 className="text-2xl font-bold text-accent-900 mb-3">
            المواقع المدعومة
          </h3>
          <p className="text-accent-600 mb-4">
            نحن ندعم أكثر من <span className="font-bold text-primary-500">{totalSites}</span> موقع، 
            منها <span className="font-bold text-green-600">{onlineSites}</span> موقع متاح حالياً
          </p>
          
          {/* Categories Filter */}
          <div className="flex flex-wrap justify-center gap-2 mb-6">
            {categories.map((category) => (
              <button
                key={category.key}
                onClick={() => setActiveCategory(category.key as any)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  activeCategory === category.key
                    ? 'bg-primary-500 text-white'
                    : 'bg-accent-100 text-accent-700 hover:bg-accent-200'
                }`}
              >
                {category.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status Update Info */}
        <div className="flex justify-center items-center gap-4 mb-6 text-sm text-accent-600">
          <div className="flex items-center gap-2">
            <span>آخر تحديث: {lastUpdate.toLocaleTimeString('ar-SA')}</span>
            {isChecking && <div className="animate-spin w-4 h-4 border-2 border-primary-500 border-t-transparent rounded-full"></div>}
          </div>
          <button
            onClick={manualRefresh}
            disabled={isChecking}
            className="flex items-center gap-1 px-3 py-1 bg-accent-100 hover:bg-accent-200 rounded-lg transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />
            <span>تحديث الحالة</span>
          </button>
        </div>

        {/* Sites Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-8">
          {filteredSites.map((site) => {
            const currentStatus = getSiteStatus(site.id);
            const statusInfo = getStatusText(currentStatus);
            
            return (
              <div
                key={site.id}
                className={`bg-white border border-accent-200 rounded-lg p-4 text-center hover:shadow-md transition-all duration-200 ${
                  currentStatus === 'online' 
                    ? 'hover:border-green-300' 
                    : currentStatus === 'offline'
                    ? 'opacity-60'
                    : 'hover:border-yellow-300'
                }`}
              >
                {/* Site Name and Premium Badge */}
                <div className="flex items-center justify-center mb-2">
                  <h4 className="font-semibold text-accent-800 text-sm truncate">
                    {site.name}
                  </h4>
                  {site.premium && (
                    <Crown className="w-3 h-3 text-primary-500 mr-1 flex-shrink-0" />
                  )}
                </div>
                
                {/* Domain */}
                <p className="text-xs text-accent-500 mb-3 truncate">
                  {site.domain}
                </p>
                
                {/* Status and Speed */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    {getStatusIcon(currentStatus)}
                    <span className={`text-xs font-medium mr-1 ${statusInfo.color}`}>
                      {statusInfo.ar}
                    </span>
                  </div>
                  
                  <div className="flex items-center">
                    {getSpeedIcon(site.downloadSpeed)}
                  </div>
                </div>
                
                {/* Category Badge */}
                <div className="mt-2">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    site.category === 'design' 
                      ? 'bg-purple-100 text-purple-600'
                      : site.category === 'cloud'
                      ? 'bg-blue-100 text-blue-600'
                      : 'bg-green-100 text-green-600'
                  }`}>
                    {site.category === 'design' ? 'تصميم' : 
                     site.category === 'cloud' ? 'سحابي' : 'ملفات'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Show More/Less Button */}
        {(activeCategory === 'all' ? supportedSites.length : getSitesByCategory(activeCategory as any).length) > 12 && (
          <div className="text-center">
            <button
              onClick={() => setShowAllSites(!showAllSites)}
              className="px-6 py-3 bg-accent-100 text-accent-700 font-medium rounded-lg hover:bg-accent-200 transition-colors"
            >
              {showAllSites ? 'إظهار أقل' : `إظهار جميع المواقع (${activeCategory === 'all' ? totalSites : getSitesByCategory(activeCategory as any).length})`}
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="mt-8 pt-6 border-t border-accent-100">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="bg-green-50 rounded-lg p-4">
              <div className="flex items-center justify-center mb-2">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div className="text-2xl font-bold text-green-600">{getOnlineSitesCount()}</div>
              <div className="text-sm text-green-700">مواقع متاحة</div>
            </div>
            
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center justify-center mb-2">
                <Globe className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-2xl font-bold text-blue-600">{getSitesByCategory('design').length}</div>
              <div className="text-sm text-blue-700">مواقع تصميم</div>
            </div>
            
            <div className="bg-purple-50 rounded-lg p-4">
              <div className="flex items-center justify-center mb-2">
                <Globe className="w-6 h-6 text-purple-600" />
              </div>
              <div className="text-2xl font-bold text-purple-600">{getSitesByCategory('filehost').length}</div>
              <div className="text-sm text-purple-700">مواقع ملفات</div>
            </div>
            
            <div className="bg-primary-50 rounded-lg p-4">
              <div className="flex items-center justify-center mb-2">
                <Crown className="w-6 h-6 text-primary-600" />
              </div>
              <div className="text-2xl font-bold text-primary-600">{supportedSites.filter(s => s.premium).length}</div>
              <div className="text-sm text-primary-700">مواقع مدفوعة</div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-6 flex flex-wrap justify-center gap-4 text-sm text-accent-600">
          <div className="flex items-center">
            <CheckCircle className="w-4 h-4 text-green-500 ml-1" />
            <span>متاح</span>
          </div>
          <div className="flex items-center">
            <XCircle className="w-4 h-4 text-red-500 ml-1" />
            <span>غير متاح</span>
          </div>
          <div className="flex items-center">
            <AlertTriangle className="w-4 h-4 text-yellow-500 ml-1" />
            <span>صيانة</span>
          </div>
          <div className="flex items-center">
            <Crown className="w-4 h-4 text-primary-500 ml-1" />
            <span>مدفوع</span>
          </div>
          <div className="flex items-center">
            <Zap className="w-4 h-4 text-green-500 ml-1" />
            <span>سريع</span>
          </div>
        </div>
      </div>
    </section>
  );
}
