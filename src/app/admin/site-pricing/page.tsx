'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';

// Simple toast notification function
const toast = {
  success: (message: string) => {
    console.log('✅ Success:', message);
    alert('✅ ' + message);
  },
  error: (message: string) => {
    console.error('❌ Error:', message);
    alert('❌ ' + message);
  }
};

interface SitePricing {
  siteId: string;
  siteName: string;
  creditsRequired: number;
  isCustomPricing: boolean;
  category: string;
  premium: boolean;
  status: 'online' | 'offline' | 'maintenance';
  effectiveFrom?: string;
  lastUpdated?: string;
  updatedBy?: string;
}

interface PricingStats {
  totalSites: number;
  sitesWithCustomPricing: number;
  averageCredits: number;
  categoryBreakdown: Record<string, { sites: number; avgCredits: number }>;
}

export default function SitePricingPage() {
  const { data: session } = useSession();
  const [sites, setSites] = useState<SitePricing[]>([]);
  const [stats, setStats] = useState<PricingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingSite, setEditingSite] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [bulkUpdateCredits, setBulkUpdateCredits] = useState('');
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [error, setError] = useState<string>('');

  // Check if user has admin access
  const isAdmin = session?.user?.role === 'ADMIN' || session?.user?.role === 'SUPER_ADMIN';

  useEffect(() => {
    if (isAdmin) {
      fetchSitePricing();
      fetchPricingStats();
    }
  }, [isAdmin]);

  const fetchSitePricing = async () => {
    try {
      setError('');
      const response = await fetch('/api/admin/site-pricing');
      if (response.ok) {
        const apiData = await response.json();
        if (apiData.success && apiData.data && apiData.data.sites) {
          // Transform the API data to match our interface
          const transformedSites = apiData.data.sites.map((siteData: any) => ({
            siteId: siteData.siteInfo.id,
            siteName: siteData.siteInfo.name,
            creditsRequired: siteData.pricing ? siteData.pricing.creditsRequired : 1,
            isCustomPricing: siteData.hasPricing,
            category: siteData.siteInfo.category,
            premium: siteData.siteInfo.premium,
            status: siteData.siteInfo.status,
            effectiveFrom: siteData.pricing?.effectiveFrom,
            lastUpdated: siteData.pricing?.lastUpdated,
            updatedBy: siteData.pricing?.updatedBy
          }));
          setSites(transformedSites);
        } else {
          setError('تنسيق البيانات غير صحيح');
        }
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Error loading sites: HTTP ' + response.status);
      }
    } catch (error) {
      console.error('Error fetching sites:', error);
      setError('خطأ في الشبكة - تأكد من تشغيل الخادم');
    } finally {
      setLoading(false);
    }
  };

  const fetchPricingStats = async () => {
    try {
      const response = await fetch('/api/admin/pricing-stats');
      if (response.ok) {
        const data = await response.json();
        setStats(data.data.statistics);
      }
    } catch (error) {
      console.error('Error fetching pricing stats:', error);
    }
  };

  const updateSitePricing = async (siteId: string, creditsRequired: number) => {
    try {
      const response = await fetch('/api/admin/site-pricing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          siteId,
          creditsRequired,
          isActive: true,
          effectiveFrom: new Date().toISOString()
        }),
      });

      if (response.ok) {
        toast.success('تم تحديث السعر بنجاح');
        fetchSitePricing();
        fetchPricingStats();
        setEditingSite(null);
      } else {
        toast.error('فشل في تحديث السعر');
      }
    } catch (error) {
      toast.error('خطأ في الشبكة');
    }
  };

  const bulkUpdatePricing = async () => {
    if (selectedSites.length === 0 || !bulkUpdateCredits) {
      toast.error('يرجى اختيار المواقع وإدخال عدد النقاط');
      return;
    }

    try {
      const response = await fetch('/api/admin/site-pricing', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          updates: selectedSites.map(siteId => ({
            siteId,
            creditsRequired: parseInt(bulkUpdateCredits),
            isActive: true,
            effectiveFrom: new Date().toISOString()
          }))
        }),
      });

      if (response.ok) {
        toast.success(`تم تحديث ${selectedSites.length} موقع بنجاح`);
        fetchSitePricing();
        fetchPricingStats();
        setSelectedSites([]);
        setBulkUpdateCredits('');
      } else {
        toast.error('فشل في التحديث المجمع');
      }
    } catch (error) {
      toast.error('خطأ في الشبكة');
    }
  };

  // Filter sites based on search and filters
  const filteredSites = sites.filter(site => {
    const matchesSearch = site.siteName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         site.siteId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'all' || site.category === filterCategory;
    const matchesStatus = filterStatus === 'all' || site.status === filterStatus;
    
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const getCategoryLabel = (category: string) => {
    const labels = {
      'design': 'تصميم',
      'filehost': 'استضافة ملفات',
      'cloud': 'سحابة',
      'torrent': 'تورنت'
    };
    return labels[category as keyof typeof labels] || category;
  };

  const getStatusColor = (status: string) => {
    const colors = {
      'online': 'bg-green-100 text-green-800',
      'offline': 'bg-red-100 text-red-800',
      'maintenance': 'bg-yellow-100 text-yellow-800'
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <div className="text-6xl mb-4">⚠️</div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">غير مصرح</h3>
          <p className="text-gray-600">يتطلب صلاحيات المسؤول للوصول</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center p-8">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600">جاري تحميل البيانات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6" dir="rtl">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">إدارة أسعار المواقع</h1>
          <p className="text-gray-600">تحكم في نقاط الائتمان المطلوبة لكل موقع مدعوم</p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
            <div className="flex items-center">
              <span className="mr-2">❌</span>
              <span>{error}</span>
              <button
                onClick={() => setError('')}
                className="mr-auto text-red-500 hover:text-red-700"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">إجمالي المواقع</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalSites}</p>
                </div>
                <div className="text-3xl">📊</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">مواقع مسعرة مخصص</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.sitesWithCustomPricing}</p>
                  <p className="text-xs text-gray-500">
                    {Math.round((stats.sitesWithCustomPricing / stats.totalSites) * 100)}% من المواقع
                  </p>
                </div>
                <div className="text-3xl">💰</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">متوسط النقاط</p>
                  <p className="text-2xl font-bold text-green-600">{stats.averageCredits.toFixed(1)}</p>
                </div>
                <div className="text-3xl">📈</div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-lg shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">يحتاج تكوين</p>
                  <p className="text-2xl font-bold text-orange-600">
                    {sites.filter(s => !s.isCustomPricing && s.status === 'online').length}
                  </p>
                  <p className="text-xs text-gray-500">مواقع تستخدم التسعير الافتراضي</p>
                </div>
                <div className="text-3xl">⚙️</div>
              </div>
            </div>
          </div>
        )}

        {/* Filters and Search */}
        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">الفلاتر والبحث</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">البحث</label>
              <input
                type="text"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ابحث باسم الموقع..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الفئة</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
              >
                <option value="all">جميع الفئات</option>
                <option value="design">تصميم</option>
                <option value="filehost">استضافة ملفات</option>
                <option value="cloud">سحابة</option>
                <option value="torrent">تورنت</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">الحالة</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
              >
                <option value="all">جميع الحالات</option>
                <option value="online">متصل</option>
                <option value="offline">غير متصل</option>
                <option value="maintenance">صيانة</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bulk Update */}
        {selectedSites.length > 0 && (
          <div className="bg-white p-6 rounded-lg shadow mb-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">تحديث مجمع ({selectedSites.length} موقع محدد)</h3>
            <div className="flex items-end gap-4">
              <div className="flex-1">
                <label className="block text-sm font-medium text-gray-700 mb-2">عدد النقاط الجديد</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={bulkUpdateCredits}
                  onChange={(e) => setBulkUpdateCredits(e.target.value)}
                  placeholder="أدخل عدد النقاط"
                />
              </div>
              <button
                onClick={bulkUpdatePricing}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                تحديث المحدد
              </button>
              <button
                onClick={() => setSelectedSites([])}
                className="px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                إلغاء التحديد
              </button>
            </div>
          </div>
        )}

        {/* Sites Table */}
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900">قائمة المواقع ({filteredSites.length})</h3>
            <p className="text-gray-600">أدر أسعار النقاط لكل موقع مدعوم</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                    <input
                      type="checkbox"
                      checked={selectedSites.length === filteredSites.length && filteredSites.length > 0}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedSites(filteredSites.map(s => s.siteId));
                        } else {
                          setSelectedSites([]);
                        }
                      }}
                    />
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">اسم الموقع</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الفئة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">النقاط المطلوبة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">النوع</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الحالة</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">آخر تحديث</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredSites.map((site) => (
                  <tr key={site.siteId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedSites.includes(site.siteId)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedSites([...selectedSites, site.siteId]);
                          } else {
                            setSelectedSites(selectedSites.filter(id => id !== site.siteId));
                          }
                        }}
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="font-medium text-gray-900">{site.siteName}</div>
                      {site.premium && (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                          مميز
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {getCategoryLabel(site.category)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {editingSite === site.siteId ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            max="10"
                            defaultValue={site.creditsRequired}
                            className="w-20 px-2 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                const target = e.target as HTMLInputElement;
                                updateSitePricing(site.siteId, parseInt(target.value));
                              }
                              if (e.key === 'Escape') {
                                setEditingSite(null);
                              }
                            }}
                            autoFocus
                          />
                          <button
                            onClick={(e) => {
                              const input = e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement;
                              if (input) {
                                updateSitePricing(site.siteId, parseInt(input.value));
                              }
                            }}
                            className="text-green-600 hover:text-green-900"
                          >
                            ✅
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-lg">{site.creditsRequired}</span>
                          <span className="text-xs text-gray-500">نقطة</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${site.isCustomPricing ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {site.isCustomPricing ? 'مخصص' : 'افتراضي'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(site.status)}`}>
                        {site.status === 'online' ? 'متصل' : site.status === 'offline' ? 'غير متصل' : 'صيانة'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {site.lastUpdated ? new Date(site.lastUpdated).toLocaleDateString('ar-SA') : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <button
                        onClick={() => setEditingSite(editingSite === site.siteId ? null : site.siteId)}
                        className="text-blue-600 hover:text-blue-900 mr-3"
                      >
                        {editingSite === site.siteId ? 'إلغاء' : 'تعديل'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {filteredSites.length === 0 && (
            <div className="text-center py-12">
              <div className="text-4xl mb-4">📁</div>
              <p className="text-gray-500">لا توجد مواقع تطابق الفلاتر المحددة</p>
            </div>
          )}
        </div>

        {/* Refresh Button */}
        <div className="mt-6 text-center">
          <button
            onClick={() => {
              fetchSitePricing();
              fetchPricingStats();
            }}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            🔄 تحديث البيانات
          </button>
        </div>
      </div>
    </div>
  );
}
