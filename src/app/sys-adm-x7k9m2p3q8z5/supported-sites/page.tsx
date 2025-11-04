'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  AlertCircle, 
  AlertTriangle,
  DollarSign, 
  Edit, 
  Save, 
  Trash2,
  TrendingUp,
  Activity,
  Search,
  Calendar,
  RefreshCw,
  Plus,
  Filter,
  SortAsc,
  SortDesc,
  Grid3X3,
  List,
  Star,
  Eye,
  EyeOff,
  Upload,
  Download,
  Settings,
  BarChart3,
  Zap,
  Globe,
  Image as ImageIcon,
  Palette,
  MousePointer,
  CheckSquare,
  Square,
  ArrowUp,
  ArrowDown,
  Copy,
  ExternalLink,
  FileText,
  Tag,
  Clock,
  Users,
  Trophy,
  Target,
  Layers,
  Maximize2,
  MoreHorizontal,
  ChevronDown,
  X,
  Info,
} from 'lucide-react';

type SiteCategory = 'DESIGN' | 'FILEHOST' | 'CLOUD' | 'TORRENT' | 'VIDEO' | 'AUDIO' | 'GRAPHICS' | 'PHOTOGRAPHY' | 'TEMPLATES' | 'ICONS' | 'FONTS' | 'OTHER';
type SiteStatus = 'ONLINE' | 'OFFLINE' | 'MAINTENANCE' | 'DEPRECATED' | 'TESTING';
type SiteQuality = 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR';
type IconType = 'IMAGE' | 'EMOJI' | 'SVG';
type PriceType = 'CREDITS' | 'USD' | 'FREE';
type DownloadSpeed = 'VERY_FAST' | 'FAST' | 'MEDIUM' | 'SLOW' | 'VERY_SLOW';

interface Site {
  id: string;
  siteId: string;
  name: string;
  nameAr?: string;
  domain?: string;
  category: SiteCategory;
  subcategory?: string;
  description?: string;
  descriptionAr?: string;
  icon?: string;
  iconType: IconType;
  status: SiteStatus;
  isActive: boolean;
  isPremium: boolean;
  isFeatured: boolean;
  creditsRequired: number;
  originalPrice?: number;
  priceType: PriceType;
  sortOrder: number;
  popularity: number;
  quality: SiteQuality;
  features: string[];
  featuresAr: string[];
  tags: string[];
  supportedFormats: string[];
  downloadSpeed: DownloadSpeed;
  successRate: number;
  avgResponseTime?: number;
  lastChecked?: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords: string[];
  createdBy?: string;
  lastUpdatedBy?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  // For compatibility with existing UI
  isCustomPricing?: boolean;
  lastUpdated?: string;
  analyticsPreview?: {
    totalDownloads: number;
    totalCreditsEarned: number;
    avgSuccessRate: number;
    recentActivity: any[];
  };
}

interface SiteStats {
  totalSites: number;
  avgCreditsRequired: number;
  avgSuccessRate: number;
  avgPopularity: number;
  // For compatibility
  averageCredits?: number;
  sitesWithCustomPricing?: number;
  categories: Array<{
    category: string;
    count: number;
    avgCredits: number;
  }>;
}

interface PaginationData {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

type ViewMode = 'grid' | 'list';
type SortField = 'name' | 'category' | 'status' | 'creditsRequired' | 'popularity' | 'sortOrder' | 'successRate' | 'createdAt' | 'updatedAt';
type SortOrder = 'asc' | 'desc';

export default function SiteManagementPage() {
  // Core state
  const [sites, setSites] = useState<Site[]>([]);
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 100,
    totalCount: 0,
    totalPages: 1
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // UI state
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedSites, setSelectedSites] = useState<string[]>([]);
  const [editingSite, setEditingSite] = useState<string | null>(null);
const [showNewSiteModal, setShowNewSiteModal] = useState(false);
// حالة نموذج إضافة موقع جديد
const [newSite, setNewSite] = useState({
  siteId: '',
  name: '',
  domain: '',
  category: 'DESIGN' as 'DESIGN' | 'FILEHOST' | 'CLOUD' | 'TORRENT',
  creditsRequired: 1,
});
const resetNewSite = () => setNewSite({
  siteId: '',
  name: '',
  domain: '',
  category: 'DESIGN' as 'DESIGN' | 'FILEHOST' | 'CLOUD' | 'TORRENT',
  creditsRequired: 1,
});
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [expandedSiteId, setExpandedSiteId] = useState<string | null>(null);

  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    category: 'all' as string,
    status: 'all' as string,
    quality: 'all' as string,
    premium: 'all' as string,
    featured: 'all' as string,
    active: 'all' as string
  });
  const [sortField, setSortField] = useState<SortField>('sortOrder');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');

  // Drag and drop
  const [isDragging, setIsDragging] = useState(false);
  const [draggedSite, setDraggedSite] = useState<Site | null>(null);
  const [dragOverSite, setDragOverSite] = useState<string | null>(null);
  const dragCounter = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSites();
  }, [pagination.page, pagination.limit, sortField, sortOrder]);

  useEffect(() => {
    // Auto-dismiss success message after 5 seconds
    if (success) {
      const timer = setTimeout(() => setSuccess(''), 5000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  // Fetch sites with advanced filtering and pagination
  const fetchSites = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('Authentication required. Please login again.');
        return;
      }

      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        sort: sortField,
        order: sortOrder,
        ...(searchTerm && { search: searchTerm }),
        ...(filters.category !== 'all' && { category: filters.category }),
        ...(filters.status !== 'all' && { status: filters.status }),
        ...(filters.quality !== 'all' && { quality: filters.quality }),
        ...(filters.premium !== 'all' && { premium: filters.premium }),
        ...(filters.featured !== 'all' && { featured: filters.featured }),
        ...(filters.active !== 'all' && { active: filters.active })
      });

      const response = await fetch(`/api/admin/sites?${params}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setSites(data.data.sites);
        setStats(data.data.stats);
        setPagination(data.data.pagination);
      } else {
        throw new Error(data.error || 'Failed to fetch sites');
      }
    } catch (error: any) {
      console.error('Site fetch error:', error);
      setError(`Error loading sites: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Clean up database to show only curated sites - improved version
  const cleanupDatabase = async () => {
    if (!confirm('هذا الإجراء سيحذف جميع المواقع غير المدرجة في القائمة المختارة ويبقي على 40 موقع تصميم فقط. هل أنت متأكد؟')) {
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      setSuccess('');
      
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('Authentication required. Please login again.');
        return;
      }

      console.log('🗥️ Starting database cleanup...');
      
      // Use the dedicated cleanup endpoint for better reliability
      const response = await fetch('/api/admin/sites/cleanup', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.details || errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (data.success && data.data) {
        const { syncResults, finalCount, curatedCount, summary } = data.data;
        
        const message = `✅ تم تنظيف قاعدة البيانات بنجاح!\n\n` +
                       `📊 النتيجة النهائية: ${finalCount} موقع نشط من ${curatedCount} موقع مختار\n` +
                       `🗑️ مواقع محذوفة: ${syncResults.removed || 0}\n` +
                       `✨ مواقع جديدة: ${syncResults.created || 0}\n` +
                       `🔄 مواقع محدثة: ${syncResults.updated || 0}\n\n` +
                       `🎆 يجب أن ترى الآن ${finalCount} موقع في لوحة الإدارة!`;
        
        setSuccess(message);
        
        // Show errors if any
        if (syncResults.errors && syncResults.errors.length > 0) {
          console.warn('⚠️ Sync errors:', syncResults.errors);
          setError(`تحذير: ${syncResults.errors.length} أخطاء في المزامنة: ${syncResults.errors.join(', ')}`);
        }
        
        console.log('✅ Cleanup completed successfully:', {
          finalCount,
          curatedCount,
          syncResults
        });
        
        // Refresh the data to show updated counts
        setTimeout(async () => {
          await fetchSites();
        }, 1000);
        
      } else {
        throw new Error(data.error || 'Failed to cleanup database');
      }
    } catch (error: any) {
      console.error('💥 Cleanup error:', error);
      setError(`خطأ في تنظيف قاعدة البيانات: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Site management functions
  const updateSite = async (siteId: string, updates: Partial<Site>) => {
    try {
      setSaving(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`/api/admin/sites/${siteId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setSuccess('Site updated successfully');
        fetchSites();
        setEditingSite(null);
      } else {
        throw new Error(data.error || 'Failed to update site');
      }
    } catch (error: any) {
      console.error('Site update error:', error);
      setError(`Update failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Temporary bulk update - can be removed or replaced with full site management
  const [bulkUpdateCredits, setBulkUpdateCredits] = useState('');
  
  const bulkUpdatePricing = async () => {
    if (selectedSites.length === 0 || !bulkUpdateCredits) {
      setError('Please select sites and enter credits amount');
      return;
    }

    try {
      setSaving(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        throw new Error('Authentication required');
      }

      const updates: { [key: string]: Partial<Site> } = {};
      selectedSites.forEach(siteId => {
        updates[siteId] = { creditsRequired: parseFloat(bulkUpdateCredits) };
      });
      
      await bulkUpdateSites(updates);
    } catch (error: any) {
      setError(`Bulk update failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const updateSitePricing = async (siteId: string, creditsRequired: number) => {
    await updateSite(siteId, { creditsRequired });
  };
  
  const deleteSitePricing = async (siteId: string) => {
    if (!confirm('Reset site to default pricing?')) {
      return;
    }
    // Reset to default pricing by removing custom pricing
    await updateSite(siteId, { creditsRequired: 1 }); // Or whatever default is
  };

  const showSuccess = (message: string) => {
    setError('');
    setSuccess(message);
  };

  // New site management functions
  const createSite = async (siteData: Partial<Site>) => {
    try {
      setSaving(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch('/api/admin/sites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(siteData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setSuccess('Site created successfully');
        fetchSites();
        setShowNewSiteModal(false);
      } else {
        throw new Error(data.error || 'Failed to create site');
      }
    } catch (error: any) {
      console.error('Site creation error:', error);
      setError(`Creation failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const deleteSite = async (siteId: string, hardDelete = false) => {
    if (!confirm(`Are you sure you want to ${hardDelete ? 'permanently delete' : 'deactivate'} this site?`)) {
      return;
    }

    try {
      setSaving(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch(`/api/admin/sites/${siteId}?hardDelete=${hardDelete}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setSuccess(hardDelete ? 'Site permanently deleted' : 'Site deactivated');
        fetchSites();
      } else {
        throw new Error(data.error || 'Failed to delete site');
      }
    } catch (error: any) {
      console.error('Site deletion error:', error);
      setError(`Deletion failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const bulkUpdateSites = async (updates: { [key: string]: Partial<Site> }) => {
    try {
      setSaving(true);
      const token = localStorage.getItem('adminToken');
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch('/api/admin/sites', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ updates })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setSuccess(`Bulk update completed for ${Object.keys(updates).length} sites`);
        fetchSites();
        setSelectedSites([]);
        setShowBulkModal(false);
      } else {
        throw new Error(data.error || 'Failed to perform bulk update');
      }
    } catch (error: any) {
      console.error('Bulk update error:', error);
      setError(`Bulk update failed: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const reorderSites = async (draggedSiteId: string, targetSiteId: string, position: 'before' | 'after') => {
    try {
      console.log(`🔄 Reordering: Moving ${draggedSiteId} ${position} ${targetSiteId}`);
      
      const token = localStorage.getItem('adminToken');
      if (!token) {
        throw new Error('Authentication required');
      }

      const response = await fetch('/api/admin/sites', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ 
          reorder: { 
            draggedSiteId, 
            targetSiteId, 
            position 
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Reorder API error:', errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      if (data.success) {
        console.log('✅ Reorder successful');
        await fetchSites();
        setSuccess('تم تحديث ترتيب المواقع بنجاح');
      } else {
        throw new Error(data.error || 'Reorder failed');
      }
    } catch (error: any) {
      console.error('❌ Reorder error:', error);
      setError(`خطأ في تحديث الترتيب: ${error.message}`);
    }
  };

  // Apply filters to sites
  const filteredSites = sites.filter(site => {
    const matchesSearch = site.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         site.siteId.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (site.domain && site.domain.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = filters.category === 'all' || site.category === filters.category;
    const matchesStatus = filters.status === 'all' || site.status === filters.status;
    const matchesQuality = filters.quality === 'all' || site.quality === filters.quality;
    const matchesPremium = filters.premium === 'all' || 
                          (filters.premium === 'true' && site.isPremium) ||
                          (filters.premium === 'false' && !site.isPremium);
    const matchesFeatured = filters.featured === 'all' || 
                           (filters.featured === 'true' && site.isFeatured) ||
                           (filters.featured === 'false' && !site.isFeatured);
    const matchesActive = filters.active === 'all' || 
                         (filters.active === 'true' && site.isActive) ||
                         (filters.active === 'false' && !site.isActive);
    
    return matchesSearch && matchesCategory && matchesStatus && matchesQuality &&
           matchesPremium && matchesFeatured && matchesActive;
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

  const getStatusBadge = (status: string) => {
    const config = {
      'online': { label: 'متصل', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' },
      'offline': { label: 'غير متصل', className: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300' },
      'maintenance': { label: 'صيانة', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' }
    };
    return config[status as keyof typeof config] || { label: status, className: 'bg-gray-100 text-gray-800' };
  };

  const clearFilters = () => {
    setFilters({
      category: 'all',
      status: 'all',
      quality: 'all',
      premium: 'all',
      featured: 'all',
      active: 'all'
    });
    setSearchTerm('');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600 dark:text-gray-300">جاري تحميل أسعار المواقع...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-blue-600 to-blue-700 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Settings className="w-8 h-8" />
            <div>
              <h2 className="text-2xl font-bold mb-2">إدارة المواقع المدعومة</h2>
              <p className="text-blue-100">تحكم في الأسعار والأيقونات وترتيب المواقع وجميع الإعدادات</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={cleanupDatabase}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-200 border border-red-400/30 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="إزالة المواقع غير المدرجة في القائمة المختارة - سيبقي 40 موقع تصميم فقط"
            >
              <Trash2 className="w-4 h-4" />
              تنظيف قاعدة البيانات
            </button>
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              {viewMode === 'grid' ? <List className="w-4 h-4" /> : <Grid3X3 className="w-4 h-4" />}
              {viewMode === 'grid' ? 'عرض قائمة' : 'عرض شبكة'}
            </button>
            <button
              onClick={() => setShowNewSiteModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
            >
              <Plus className="w-4 h-4" />
              موقع جديد
            </button>
          </div>
        </div>
      </div>

      {/* Success Message */}
      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex items-center gap-3 transition-colors">
          <div className="w-5 h-5 text-green-500 dark:text-green-400 flex-shrink-0">
            ✓
          </div>
          <div className="text-green-700 dark:text-green-300 whitespace-pre-line flex-1">{success}</div>
          <button
            onClick={() => setSuccess('')}
            className="text-green-500 dark:text-green-400 hover:text-green-700 dark:hover:text-green-200"
          >
            ✕
          </button>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-center gap-3 transition-colors">
          <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0" />
          <span className="text-red-700 dark:text-red-300">{error}</span>
          <button
            onClick={() => setError('')}
            className="mr-auto text-red-500 dark:text-red-400 hover:text-red-700 dark:hover:text-red-200"
          >
            ✕
          </button>
        </div>
      )}

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full transition-colors">
                <Activity className="w-6 h-6 text-blue-600 dark:text-blue-400 transition-colors" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">إجمالي المواقع</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">
                  {stats.totalSites}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-full transition-colors">
                <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400 transition-colors" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">مواقع مسعرة مخصص</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">
                  {stats.sitesWithCustomPricing || 0}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">
                  {Math.round(((stats.sitesWithCustomPricing || 0) / stats.totalSites) * 100)}% من المواقع
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-full transition-colors">
                <TrendingUp className="w-6 h-6 text-purple-600 dark:text-purple-400 transition-colors" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">متوسط النقاط</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">
                  {(stats.averageCredits || stats.avgCreditsRequired || 0).toFixed(1)}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-full transition-colors">
                <AlertCircle className="w-6 h-6 text-orange-600 dark:text-orange-400 transition-colors" />
              </div>
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400 transition-colors">يحتاج تكوين</p>
                <p className="text-2xl font-bold text-orange-600 dark:text-orange-400 transition-colors">
                  {sites.filter(s => !s.isCustomPricing && s.status === 'ONLINE').length}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 transition-colors">مواقع تستخدم التسعير الافتراضي</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters and Search */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 transition-colors">الفلاتر والبحث</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={clearFilters}
              className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
            >
              مسح الفلاتر
            </button>
            <button
              onClick={() => fetchSites()}
              disabled={loading}
              className="flex items-center gap-2 px-3 py-1 text-sm text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              تحديث
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 dark:text-gray-500 absolute right-3 top-1/2 transform -translate-y-1/2 transition-colors" />
            <input
              type="text"
              placeholder="ابحث باسم الموقع..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pr-10 pl-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 transition-colors"
            />
          </div>
          
          <select
            value={filters.category}
            onChange={(e) => setFilters({...filters, category: e.target.value})}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
          >
            <option value="all">جميع الفئات</option>
            <option value="design">تصميم</option>
            <option value="filehost">استضافة ملفات</option>
            <option value="cloud">سحابة</option>
            <option value="torrent">تورنت</option>
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters({...filters, status: e.target.value})}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
          >
            <option value="all">جميع الحالات</option>
            <option value="online">متصل</option>
            <option value="offline">غير متصل</option>
            <option value="maintenance">صيانة</option>
          </select>

          <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
            عرض {filteredSites.length} من {sites.length} موقع
          </div>
        </div>
      </div>

      {/* Bulk Update */}
      {selectedSites.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 transition-colors">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-4 transition-colors">
            تحديث مجمع ({selectedSites.length} موقع محدد)
          </h3>
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-blue-800 dark:text-blue-200 mb-2 transition-colors">
                عدد النقاط الجديد
              </label>
              <input
                type="number"
                min="0.1"
                max="50"
                step="0.1"
                value={bulkUpdateCredits}
                onChange={(e) => setBulkUpdateCredits(e.target.value)}
                placeholder="أدخل عدد النقاط (مثل: 0.5 أو 1 أو 2.5)"
                className="w-full px-3 py-2 border border-blue-300 dark:border-blue-600 rounded-lg focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
              />
            </div>
            <button
              onClick={bulkUpdatePricing}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              <Save className="h-4 w-4" />
              تحديث المحدد
            </button>
            <button 
              onClick={() => setSelectedSites([])}
              className="px-4 py-2 border border-blue-300 text-blue-600 hover:bg-blue-50 dark:border-blue-600 dark:text-blue-400 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
            >
              إلغاء التحديد
            </button>
          </div>
        </div>
      )}

      {/* Sites Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 transition-colors">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 transition-colors">
            قائمة المواقع ({filteredSites.length})
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 transition-colors">
            أدر أسعار النقاط لكل موقع مدعوم
          </p>
        </div>

        {viewMode === 'grid' ? (
          <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSites.map((site) => (
              <div key={site.siteId} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 bg-white dark:bg-gray-800 transition-colors">
                <div className="flex items-center gap-3 mb-3">
                  {site.icon ? (
                    <img src={site.icon} alt={site.name} className="w-10 h-10 rounded-lg object-cover border border-gray-200 dark:border-gray-600" />
                  ) : (
                    <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center border border-gray-200 dark:border-gray-600">
                      <ImageIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{site.name}</div>
                      {site.isFeatured && (
                        <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      )}
                    </div>
                    <div className="text-xs text-gray-500 dark:text-gray-400 truncate">{site.siteId} • {site.domain || 'لا يوجد نطاق'}</div>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300">
                    {getCategoryLabel(site.category)}
                  </span>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusBadge(site.status).className}`}>
                    {getStatusBadge(site.status).label}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <button
                    onClick={() => setEditingSite(site.siteId)}
                    className="flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-700 px-2 py-1 rounded transition-colors"
                  >
                    <span className="font-bold text-lg text-gray-900 dark:text-gray-100">{site.creditsRequired}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">نقطة</span>
                    <Edit className="w-3 h-3 text-gray-400" />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => updateSite(site.siteId, { isFeatured: !site.isFeatured })}
                      className={`flex items-center justify-center w-8 h-8 ${site.isFeatured ? 'text-yellow-500 hover:text-yellow-600' : 'text-gray-400 hover:text-yellow-500'}`}
                      title={site.isFeatured ? 'إزالة من المميز' : 'جعل مميز'}
                    >
                      <Star className={`h-4 w-4 ${site.isFeatured ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={() => updateSite(site.siteId, { isActive: !site.isActive, status: site.isActive ? 'OFFLINE' : 'ONLINE' })}
                      className={`flex items-center justify-center w-8 h-8 ${site.isActive ? 'text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200' : 'text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200'}`}
                      title={site.isActive ? 'إلغاء تنشيط' : 'تنشيط'}
                    >
                      {site.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => deleteSite(site.siteId, false)}
                      className="flex items-center justify-center w-8 h-8 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200"
                      title="حذف الموقع"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {editingSite === site.siteId && (
                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="number"
                      min="0.1"
                      max="50"
                      step="0.1"
                      defaultValue={site.creditsRequired}
                      className="w-24 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          const target = e.target as HTMLInputElement;
                          updateSitePricing(site.siteId, parseFloat(target.value));
                        }
                        if (e.key === 'Escape') {
                          setEditingSite(null);
                        }
                      }}
                      autoFocus
                    />
                    <button
                      onClick={(e) => {
                        const input = (e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement);
                        if (input) {
                          updateSitePricing(site.siteId, parseFloat(input.value));
                        }
                      }}
                      className="flex items-center justify-center w-8 h-8 text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200"
                    >
                      <Save className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            ))}
            {filteredSites.length === 0 && (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">لا توجد مواقع مطابقة</div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600 transition-colors">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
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
                    className="rounded"
                  />
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  ترتيب
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  أيقونة + اسم الموقع
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  الفئة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  النقاط المطلوبة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  الحالة
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider transition-colors">
                  الإجراءات
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700 transition-colors">
              {filteredSites.map((site, index) => (
                <tr 
                  key={site.siteId} 
                  className={`transition-colors ${
                    draggedSite?.siteId === site.siteId 
                      ? 'opacity-50 bg-blue-100 dark:bg-blue-900/30' 
                      : dragOverSite === site.siteId 
                        ? 'bg-blue-50 dark:bg-blue-900/20 border-y-2 border-blue-300 dark:border-blue-600'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700/50'
                  }`}
                  draggable
                  onDragStart={(e) => {
                    setDraggedSite(site);
                    setIsDragging(true);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    setDragOverSite(site.siteId);
                  }}
                  onDragLeave={() => {
                    setDragOverSite(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverSite(null);
                    if (draggedSite && draggedSite.siteId !== site.siteId) {
                      // Determine position based on current vs target index
                      const currentIndex = filteredSites.findIndex(s => s.siteId === draggedSite.siteId);
                      const targetIndex = index;
                      
                      console.log(`🎯 Drop: ${draggedSite.name} (${currentIndex}) -> ${site.name} (${targetIndex})`);
                      
                      if (currentIndex < targetIndex) {
                        // Moving down: place after target
                        reorderSites(draggedSite.siteId, site.siteId, 'after');
                      } else {
                        // Moving up: place before target
                        reorderSites(draggedSite.siteId, site.siteId, 'before');
                      }
                    }
                    setDraggedSite(null);
                    setIsDragging(false);
                  }}
                  onDragEnd={() => {
                    setDraggedSite(null);
                    setDragOverSite(null);
                    setIsDragging(false);
                  }}
                >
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
                      className="rounded"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <div className="cursor-move p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" title="اسحب لإعادة الترتيب">
                        <MoreHorizontal className="w-4 h-4" />
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            if (index > 0) {
                              const prevSite = filteredSites[index - 1];
                              reorderSites(site.siteId, prevSite.siteId, 'before');
                            }
                          }}
                          disabled={index === 0}
                          className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="تقديم"
                        >
                          <ArrowUp className="w-4 h-4" />
                        </button>
                        <span className="text-sm font-medium text-gray-600 dark:text-gray-400 min-w-[2rem] text-center">
                          {site.sortOrder}
                        </span>
                        <button
                          onClick={() => {
                            if (index < filteredSites.length - 1) {
                              const nextSite = filteredSites[index + 1];
                              reorderSites(site.siteId, nextSite.siteId, 'after');
                            }
                          }}
                          disabled={index === filteredSites.length - 1}
                          className="p-1 text-gray-400 hover:text-blue-600 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="تأخير"
                        >
                          <ArrowDown className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      {/* Icon Display/Edit */}
                      <div className="flex items-center gap-2">
                        {site.icon ? (
                          <div className="relative group">
                            <img 
                              src={site.icon} 
                              alt={site.name} 
                              className="w-10 h-10 rounded-lg object-cover border border-gray-200 dark:border-gray-600"
                              onError={(e) => {
                                const target = e.target as HTMLImageElement;
                                target.style.display = 'none';
                              }}
                            />
                            <button
                              onClick={() => {
                                const newIcon = prompt('أدخل رابط الأيقونة الجديدة:', site.icon);
                                if (newIcon !== null) {
                                  updateSite(site.siteId, { icon: newIcon });
                                }
                              }}
                              className="absolute -top-1 -left-1 w-5 h-5 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              title="تغيير الأيقونة"
                            >
                              <Edit className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-center border border-gray-200 dark:border-gray-600 group relative">
                            <ImageIcon className="w-5 h-5 text-gray-400 dark:text-gray-500" />
                            <button
                              onClick={() => {
                                const newIcon = prompt('أدخل رابط الأيقونة:');
                                if (newIcon) {
                                  updateSite(site.siteId, { icon: newIcon });
                                }
                              }}
                              className="absolute -top-1 -left-1 w-5 h-5 bg-green-600 hover:bg-green-700 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              title="إضافة أيقونة"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                      
                      {/* Site Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors truncate">
                            {site.name}
                          </div>
                          {site.isFeatured && (
                            <span title="مميز">
                              <Star className="w-4 h-4 text-yellow-500 fill-current" />
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 transition-colors truncate">
                          {site.siteId} • {site.domain || 'لا يوجد نطاق'}
                        </div>
                        <div className="flex items-center gap-1 mt-1">
                          {site.isPremium && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300 transition-colors">
                              مميز
                            </span>
                          )}
                          {!site.isActive && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300 transition-colors">
                              معطل
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => {
                        const newCategory = prompt('اختر فئة (تصميم, استضافة ملفات, سحابة, تورنت):', getCategoryLabel(site.category));
                        if (newCategory) {
                          const categoryMap: {[key: string]: SiteCategory} = {
                            'تصميم': 'DESIGN',
                            'استضافة ملفات': 'FILEHOST',
                            'سحابة': 'CLOUD',
                            'تورنت': 'TORRENT'
                          };
                          const mappedCategory = categoryMap[newCategory] || site.category;
                          updateSite(site.siteId, { category: mappedCategory });
                        }
                      }}
                      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors cursor-pointer"
                      title="انقر لتغيير الفئة"
                    >
                      {getCategoryLabel(site.category)}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {editingSite === site.siteId ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0.1"
                          max="50"
                          step="0.1"
                          defaultValue={site.creditsRequired}
                          className="w-20 px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const target = e.target as HTMLInputElement;
                              updateSitePricing(site.siteId, parseFloat(target.value));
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
                              updateSitePricing(site.siteId, parseFloat(input.value));
                            }
                          }}
                          className="flex items-center justify-center w-8 h-8 text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200 transition-colors"
                        >
                          <Save className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setEditingSite(site.siteId)}
                        className="flex items-center gap-2 hover:bg-gray-100 dark:hover:bg-gray-700 px-2 py-1 rounded transition-colors"
                      >
                        <span className="font-bold text-lg text-gray-900 dark:text-gray-100 transition-colors">
                          {site.creditsRequired}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400 transition-colors">نقطة</span>
                        <Edit className="w-3 h-3 text-gray-400" />
                      </button>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => {
                        const statusOptions = [
                          { value: 'ONLINE', label: 'متصل' },
                          { value: 'OFFLINE', label: 'غير متصل' },
                          { value: 'MAINTENANCE', label: 'صيانة' }
                        ];
                        const currentLabel = getStatusBadge(site.status).label;
                        const newStatus = prompt(`اختر حالة (${statusOptions.map(s => s.label).join(', ')}):`, currentLabel);
                        if (newStatus) {
                          const statusMap = statusOptions.find(s => s.label === newStatus);
                          if (statusMap) {
                            updateSite(site.siteId, { 
                              status: statusMap.value as SiteStatus,
                              isActive: statusMap.value === 'ONLINE'
                            });
                          }
                        }
                      }}
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors hover:opacity-80 cursor-pointer ${getStatusBadge(site.status).className}`}
                      title="انقر لتغيير الحالة"
                    >
                      {getStatusBadge(site.status).label}
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setExpandedSiteId(expandedSiteId === site.siteId ? null : site.siteId)}
                        className="flex items-center justify-center w-8 h-8 text-gray-600 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 transition-colors"
                        title="عرض تفاصيل"
                      >
                        <Info className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          const newFeatured = !site.isFeatured;
                          updateSite(site.siteId, { isFeatured: newFeatured });
                        }}
                        className={`flex items-center justify-center w-8 h-8 transition-colors ${
                          site.isFeatured 
                            ? 'text-yellow-500 hover:text-yellow-600' 
                            : 'text-gray-400 hover:text-yellow-500'
                        }`}
                        title={site.isFeatured ? 'إزالة من المميز' : 'جعل مميز'}
                      >
                        <Star className={`h-4 w-4 ${site.isFeatured ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        onClick={() => {
                          const newActive = !site.isActive;
                          updateSite(site.siteId, { 
                            isActive: newActive,
                            status: newActive ? 'ONLINE' : 'OFFLINE'
                          });
                        }}
                        className={`flex items-center justify-center w-8 h-8 transition-colors ${
                          site.isActive 
                            ? 'text-green-600 hover:text-green-800 dark:text-green-400 dark:hover:text-green-200' 
                            : 'text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200'
                        }`}
                        title={site.isActive ? 'إلغاء تنشيط' : 'تنشيط'}
                      >
                        {site.isActive ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                      <button
                        onClick={() => deleteSite(site.siteId, false)}
                        className="flex items-center justify-center w-8 h-8 text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200 transition-colors"
                        title="حذف الموقع"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredSites.length === 0 && (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400 transition-colors">
              <DollarSign className="w-12 h-12 mx-auto mb-4 text-gray-400 dark:text-gray-500 transition-colors" />
              <p className="text-lg font-medium">لا توجد مواقع</p>
              <p className="text-sm">لم يتم العثور على مواقع تطابق المعايير المحددة</p>
            </div>
          )}
        </div>
        )}
      {/* New Site Modal */}
      {showNewSiteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg w-full max-w-lg p-6 border border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">إضافة موقع جديد</h3>
              <button onClick={() => { setShowNewSiteModal(false); resetNewSite(); }} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                <span aria-hidden="true">&times;</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">معرف الموقع</label>
                <input
                  type="text"
                  value={newSite.siteId || ''}
                  onChange={(e) => setNewSite({ ...newSite, siteId: e.target.value })}
                  placeholder="مثال: vecteezy"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">اسم الموقع</label>
                <input
                  type="text"
                  value={newSite.name || ''}
                  onChange={(e) => setNewSite({ ...newSite, name: e.target.value })}
                  placeholder="اسم الموقع"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">النطاق (اختياري)</label>
                <input
                  type="url"
                  value={newSite.domain || ''}
                  onChange={(e) => setNewSite({ ...newSite, domain: e.target.value })}
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">الفئة</label>
                <select
                  value={newSite.category || 'DESIGN'}
                  onChange={(e) => setNewSite({ ...newSite, category: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                >
                  <option value="DESIGN">تصميم</option>
                  <option value="FILEHOST">استضافة ملفات</option>
                  <option value="CLOUD">سحابة</option>
                  <option value="TORRENT">تورنت</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">النقاط المطلوبة</label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  max={50}
                  value={newSite.creditsRequired || 1}
                  onChange={(e) => setNewSite({ ...newSite, creditsRequired: parseFloat(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                onClick={() => { setShowNewSiteModal(false); resetNewSite(); }}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
              >
                إلغاء
              </button>
              <button
                onClick={async () => { await createSite(newSite); resetNewSite(); setShowNewSiteModal(false); }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                disabled={!newSite.siteId || !newSite.name}
              >
                إنشاء
              </button>
            </div>
          </div>
        </div>
      )}

      </div>
    </div>
  );
}
