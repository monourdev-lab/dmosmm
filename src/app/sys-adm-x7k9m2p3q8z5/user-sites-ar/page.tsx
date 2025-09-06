'use client';

import { useState, useEffect, useMemo } from 'react';
import { 
  Search, Filter, Globe, Shield, Check, X, User, Settings,
  AlertTriangle, CheckCircle, XCircle, Clock, Loader2,
  Edit, Save, RotateCcw, Users, ExternalLink, Eye,
  FileText, Archive, Activity, Zap, Lock, Unlock,
  ChevronDown, ChevronUp, Info, Star, Award, Crown,
  Download, Upload, Package, Database, Layers,
  BarChart3, PieChart, TrendingUp, RefreshCw, UserCheck,
  Sparkles, MousePointer, Target, Palette, Cloud,
  HardDrive, Rss, Filter as FilterIcon, SortAsc,
  SortDesc, Grid3x3, List, ToggleLeft, ToggleRight,
  Power, PowerOff, Sliders, BarChart, TrendingDown
} from 'lucide-react';

interface User {
  id: string;
  name: string;
  email: string;
}

interface Site {
  id: string;
  name: string;
  domain: string;
  category: 'design' | 'filehost' | 'cloud' | 'torrent';
  status: 'online' | 'offline' | 'maintenance' | 'limited';
  premium: boolean;
  description: string;
  permission: 'ENABLED' | 'DISABLED';
}

interface UserSiteData {
  user: User;
  sites: Site[];
  totalSites: number;
  disabledSites: number;
}

// Arabic translations
const translations = {
  title: 'لوحة التحكم في صلاحيات المواقع',
  subtitle: 'إدارة وتحكم في صلاحيات الوصول للمواقع لكل مستخدم على حدة',
  selectUser: 'اختيار المستخدم',
  selectUserDesc: 'اختر مستخدماً لإدارة صلاحيات الوصول للمواقع الخاصة به',
  selectedUser: 'المستخدم المختار',
  managingPermissions: 'إدارة الصلاحيات',
  loadingUsers: 'جاري تحميل المستخدمين...',
  failedToLoad: 'فشل في تحميل المستخدمين',
  tryAgain: 'حاول مرة أخرى',
  retry: 'إعادة المحاولة',
  selected: 'مُختار',
  available: 'متاح',
  totalSites: 'إجمالي المواقع',
  enabledSites: 'المواقع المفعلة',
  restrictedSites: 'المواقع المحجوبة',
  searchSites: 'البحث في المواقع...',
  allCategories: 'جميع الفئات',
  design: 'تصميم',
  filehost: 'استضافة الملفات',
  cloud: 'التخزين السحابي',
  torrent: 'التورنت',
  allStatus: 'جميع الحالات',
  online: 'متصل',
  offline: 'غير متصل',
  maintenance: 'صيانة',
  limited: 'محدود',
  allPermissions: 'جميع الصلاحيات',
  enabled: 'مفعل',
  disabled: 'معطل',
  sitesSelected: 'موقع مختار',
  bulkUpdate: 'تحديث متعدد',
  site: 'الموقع',
  category: 'الفئة',
  status: 'الحالة',
  permission: 'الصلاحية',
  actions: 'الإجراءات',
  noSitesFound: 'لم يتم العثور على مواقع مطابقة للفلاتر',
  bulkUpdateTitle: 'التحديث المتعدد للصلاحيات',
  updatePermissionsFor: 'تحديث الصلاحيات لـ',
  selectedSites: 'المواقع المختارة',
  action: 'الإجراء',
  enableSites: 'تفعيل المواقع',
  disableSites: 'تعطيل المواقع',
  note: 'ملاحظة (اختيارية)',
  reasonForChange: 'سبب هذا التغيير...',
  cancel: 'إلغاء',
  updatePermissions: 'تحديث الصلاحيات',
  refresh: 'تحديث',
  premium: 'مميز',
  free: 'مجاني',
  viewDetails: 'عرض التفاصيل',
  quickToggle: 'تبديل سريع',
  cardView: 'عرض البطاقات',
  listView: 'عرض القائمة',
  sortBy: 'ترتيب حسب',
  name: 'الاسم',
  domain: 'النطاق',
  filterBy: 'تصفية حسب'
};

// Toggle Switch Component
const ToggleSwitch = ({ 
  enabled, 
  onChange, 
  disabled = false, 
  size = 'md' 
}: { 
  enabled: boolean; 
  onChange: (enabled: boolean) => void; 
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) => {
  const sizeClasses = {
    sm: 'w-8 h-4',
    md: 'w-11 h-6',
    lg: 'w-14 h-8'
  };

  const thumbClasses = {
    sm: 'w-3 h-3',
    md: 'w-5 h-5',
    lg: 'w-7 h-7'
  };

  return (
    <button
      type="button"
      className={`relative inline-flex ${sizeClasses[size]} items-center justify-center rounded-full border-2 border-transparent transition-colors ease-in-out duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      } ${
        enabled
          ? 'bg-gradient-to-r from-green-500 to-green-600 shadow-lg shadow-green-500/25'
          : 'bg-gray-200 dark:bg-gray-700'
      }`}
      disabled={disabled}
      onClick={() => !disabled && onChange(!enabled)}
    >
      <span className="sr-only">{enabled ? translations.enabled : translations.disabled}</span>
      <span
        aria-hidden="true"
        className={`inline-block ${thumbClasses[size]} transform rounded-full bg-white shadow ring-0 transition ease-in-out duration-200 ${
          enabled ? 'translate-x-3 rtl:-translate-x-3' : 'translate-x-0'
        }`}
      />
      {enabled ? (
        <Check className="absolute w-3 h-3 text-white" />
      ) : (
        <X className="absolute w-3 h-3 text-gray-400" />
      )}
    </button>
  );
};

export default function UserSitesManagementPageAR() {
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [usersList, setUsersList] = useState<User[]>([]);
  const [userSiteData, setUserSiteData] = useState<UserSiteData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // View and filtering state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [permissionFilter, setPermissionFilter] = useState<string>('');
  const [sortBy, setSortBy] = useState<'name' | 'domain' | 'category' | 'status'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  
  // Bulk operations
  const [selectedSites, setSelectedSites] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<'ENABLED' | 'DISABLED'>('ENABLED');
  const [bulkNote, setBulkNote] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (selectedUserId) {
      fetchUserSitePermissions(selectedUserId);
    }
  }, [selectedUserId]);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/sys-adm-x7k9m2p3q8z5/users?limit=1000', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const responseData = await response.json();
        
        if (responseData.success && responseData.data && responseData.data.users && Array.isArray(responseData.data.users)) {
          setUsersList(responseData.data.users.map((user: any) => ({
            id: user.id,
            name: user.name,
            email: user.email
          })));
        }
      } else {
        setError(`Failed to fetch users: ${response.status}`);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
      setError('Error connecting to server');
    }
  };

  const fetchUserSitePermissions = async (userId: string) => {
    setIsLoading(true);
    setError('');
    
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/sys-adm-x7k9m2p3q8z5/user-sites?userId=${userId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setUserSiteData(data);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to fetch user site permissions');
      }
    } catch (error) {
      console.error('Error fetching user site permissions:', error);
      setError('Failed to fetch user site permissions');
    } finally {
      setIsLoading(false);
    }
  };

  const updateSitePermission = async (siteId: string, status: 'ENABLED' | 'DISABLED', note: string = '') => {
    if (!selectedUserId) return;

    setIsSaving(true);
    setError('');
    setSuccessMessage('');

    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/sys-adm-x7k9m2p3q8z5/user-sites', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: selectedUserId,
          siteId,
          status,
          note
        })
      });

      if (response.ok) {
        setSuccessMessage('تم تحديث صلاحية الموقع بنجاح');
        
        // Update local state
        setUserSiteData(prev => {
          if (!prev) return prev;
          
          return {
            ...prev,
            sites: prev.sites.map(site => 
              site.id === siteId ? { ...site, permission: status } : site
            ),
            disabledSites: prev.sites.filter(site => 
              site.id === siteId ? status === 'DISABLED' : site.permission === 'DISABLED'
            ).length
          };
        });
        
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to update permission');
      }
    } catch (error) {
      console.error('Error updating site permission:', error);
      setError('Failed to update permission');
    } finally {
      setIsSaving(false);
    }
  };

  // Filter and sort sites
  const filteredAndSortedSites = useMemo(() => {
    if (!userSiteData) return [];

    let filtered = userSiteData.sites.filter(site => {
      const matchesSearch = !searchQuery || 
        site.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        site.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
        site.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = !categoryFilter || site.category === categoryFilter;
      const matchesStatus = !statusFilter || site.status === statusFilter;
      const matchesPermission = !permissionFilter || site.permission === permissionFilter;

      return matchesSearch && matchesCategory && matchesStatus && matchesPermission;
    });

    // Sort
    filtered.sort((a, b) => {
      let compareValue = 0;
      
      switch (sortBy) {
        case 'name':
          compareValue = a.name.localeCompare(b.name);
          break;
        case 'domain':
          compareValue = a.domain.localeCompare(b.domain);
          break;
        case 'category':
          compareValue = a.category.localeCompare(b.category);
          break;
        case 'status':
          compareValue = a.status.localeCompare(b.status);
          break;
      }
      
      return sortOrder === 'asc' ? compareValue : -compareValue;
    });

    return filtered;
  }, [userSiteData, searchQuery, categoryFilter, statusFilter, permissionFilter, sortBy, sortOrder]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'design': return <Palette className="h-5 w-5 text-purple-500" />;
      case 'filehost': return <HardDrive className="h-5 w-5 text-blue-500" />;
      case 'cloud': return <Cloud className="h-5 w-5 text-green-500" />;
      case 'torrent': return <Rss className="h-5 w-5 text-red-500" />;
      default: return <Globe className="h-5 w-5 text-gray-500" />;
    }
  };

  const getCategoryName = (category: string) => {
    const categoryNames = {
      design: translations.design,
      filehost: translations.filehost,
      cloud: translations.cloud,
      torrent: translations.torrent
    };
    return categoryNames[category as keyof typeof categoryNames] || category;
  };

  const getStatusBadge = (status: string) => {
    const configs = {
      online: { color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle, text: translations.online },
      offline: { color: 'bg-red-100 text-red-800 border-red-200', icon: XCircle, text: translations.offline },
      maintenance: { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Settings, text: translations.maintenance },
      limited: { color: 'bg-orange-100 text-orange-800 border-orange-200', icon: AlertTriangle, text: translations.limited }
    };

    const config = configs[status as keyof typeof configs] || configs.offline;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${config.color}`}>
        <Icon className="h-3 w-3 ml-1" />
        {config.text}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900" dir="rtl">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        {/* Arabic Header */}
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border border-white/20 dark:border-gray-700/20 rounded-3xl p-8 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 space-x-reverse">
              <div className="w-16 h-16 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Shield className="h-8 w-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {translations.title}
                </h1>
                <p className="text-gray-600 dark:text-gray-300 mt-1">
                  {translations.subtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-left">
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{usersList.length}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">المستخدمين</div>
              </div>
              <button
                onClick={() => fetchUserSitePermissions(selectedUserId)}
                disabled={!selectedUserId || isLoading}
                className="flex items-center px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:from-blue-600 hover:to-blue-700 disabled:opacity-50 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 disabled:transform-none"
              >
                <RefreshCw className={`h-4 w-4 ml-2 ${isLoading ? 'animate-spin' : ''}`} />
                {translations.refresh}
              </button>
            </div>
          </div>
        </div>

        {/* User Selection Cards */}
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border border-white/20 dark:border-gray-700/20 rounded-3xl p-8 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-gradient-to-tr from-green-500 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg ml-4">
                <UserCheck className="h-6 w-6 text-white" />
              </div>
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-green-600 to-teal-600 bg-clip-text text-transparent">
                  {translations.selectUser}
                </h2>
                <p className="text-gray-600 dark:text-gray-300">{translations.selectUserDesc}</p>
              </div>
            </div>
            {selectedUserId && (
              <div className="flex items-center gap-3">
                <div className="text-left">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">{translations.selectedUser}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{translations.managingPermissions}</div>
                </div>
                <div className="w-10 h-10 bg-green-500 rounded-full flex items-center justify-center">
                  <Check className="h-5 w-5 text-white" />
                </div>
              </div>
            )}
          </div>

          {/* User Cards Grid */}
          {usersList.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-300">{translations.loadingUsers}</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {usersList.map(user => {
                const isSelected = selectedUserId === user.id;
                return (
                  <div
                    key={user.id}
                    onClick={() => setSelectedUserId(user.id)}
                    className={`relative p-4 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 hover:shadow-lg ${
                      isSelected 
                        ? 'border-green-500 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 shadow-lg scale-105' 
                        : 'border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-800/50 hover:border-blue-300 dark:hover:border-blue-600'
                    } backdrop-blur-sm`}
                  >
                    {isSelected && (
                      <div className="absolute -top-2 -left-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                        <Check className="h-3 w-3 text-white" />
                      </div>
                    )}
                    
                    <div className="flex items-center mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${
                        isSelected 
                          ? 'bg-gradient-to-r from-green-500 to-green-600' 
                          : 'bg-gradient-to-r from-blue-500 to-purple-600'
                      }`}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="mr-3 flex-1">
                        <h3 className={`font-semibold text-sm truncate ${
                          isSelected ? 'text-green-800 dark:text-green-200' : 'text-gray-900 dark:text-white'
                        }`}>
                          {user.name}
                        </h3>
                        <p className={`text-xs truncate ${
                          isSelected ? 'text-green-600 dark:text-green-300' : 'text-gray-500 dark:text-gray-400'
                        }`}>
                          {user.email}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                        isSelected 
                          ? 'bg-green-200 text-green-800 dark:bg-green-800/30 dark:text-green-200'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {isSelected ? translations.selected : translations.available}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Stats Cards */}
          {selectedUserId && userSiteData && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-2xl p-4 border border-blue-200/50 dark:border-blue-700/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-600 dark:text-blue-400 text-sm font-medium">{translations.totalSites}</p>
                    <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">{userSiteData.totalSites}</p>
                  </div>
                  <div className="w-10 h-10 bg-blue-500 rounded-xl flex items-center justify-center">
                    <Globe className="h-5 w-5 text-white" />
                  </div>
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-2xl p-4 border border-green-200/50 dark:border-green-700/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-green-600 dark:text-green-400 text-sm font-medium">{translations.enabledSites}</p>
                    <p className="text-2xl font-bold text-green-700 dark:text-green-300">{userSiteData.totalSites - userSiteData.disabledSites}</p>
                  </div>
                  <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
                    <Unlock className="h-5 w-5 text-white" />
                  </div>
                </div>
              </div>
              
              <div className="bg-gradient-to-br from-red-50 to-red-100 dark:from-red-900/20 dark:to-red-800/20 rounded-2xl p-4 border border-red-200/50 dark:border-red-700/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-red-600 dark:text-red-400 text-sm font-medium">{translations.restrictedSites}</p>
                    <p className="text-2xl font-bold text-red-700 dark:text-red-300">{userSiteData.disabledSites}</p>
                  </div>
                  <div className="w-10 h-10 bg-red-500 rounded-xl flex items-center justify-center">
                    <Lock className="h-5 w-5 text-white" />
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Messages */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-2xl">
            <div className="flex items-center">
              <XCircle className="h-5 w-5 ml-2" />
              {error}
            </div>
          </div>
        )}

        {successMessage && (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-2xl">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 ml-2" />
              {successMessage}
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <span className="mr-3 text-gray-600">جاري تحميل صلاحيات المستخدم...</span>
          </div>
        )}

        {/* Site Permissions Management */}
        {userSiteData && !isLoading && (
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border border-white/20 dark:border-gray-700/20 rounded-3xl shadow-xl">
            {/* Enhanced Filters and Controls */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex flex-col lg:flex-row gap-4 mb-4">
                {/* Search */}
                <div className="flex-1">
                  <div className="relative">
                    <Search className="h-5 w-5 absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      placeholder={translations.searchSites}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pr-10 pl-4 py-3 bg-white/50 dark:bg-gray-700/50 border border-gray-300 dark:border-gray-600 rounded-2xl focus:outline-none focus:ring-4 focus:ring-blue-500/20 focus:border-blue-500 backdrop-blur-sm transition-all duration-300"
                    />
                  </div>
                </div>
                
                {/* View Toggle */}
                <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-700 rounded-2xl p-1">
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 rounded-xl transition-all ${viewMode === 'list' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-600 hover:text-gray-800'}`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 rounded-xl transition-all ${viewMode === 'grid' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-600 hover:text-gray-800'}`}
                  >
                    <Grid3x3 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Filters Row */}
              <div className="flex flex-wrap gap-3">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-4 py-2 bg-white/50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{translations.allCategories}</option>
                  <option value="design">{translations.design}</option>
                  <option value="filehost">{translations.filehost}</option>
                  <option value="cloud">{translations.cloud}</option>
                  <option value="torrent">{translations.torrent}</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 bg-white/50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{translations.allStatus}</option>
                  <option value="online">{translations.online}</option>
                  <option value="offline">{translations.offline}</option>
                  <option value="maintenance">{translations.maintenance}</option>
                  <option value="limited">{translations.limited}</option>
                </select>

                <select
                  value={permissionFilter}
                  onChange={(e) => setPermissionFilter(e.target.value)}
                  className="px-4 py-2 bg-white/50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{translations.allPermissions}</option>
                  <option value="ENABLED">{translations.enabled}</option>
                  <option value="DISABLED">{translations.disabled}</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-4 py-2 bg-white/50 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="name">{translations.name}</option>
                  <option value="domain">{translations.domain}</option>
                  <option value="category">{translations.category}</option>
                  <option value="status">{translations.status}</option>
                </select>

                <button
                  onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                  className="px-4 py-2 bg-white/50 border border-gray-300 rounded-xl hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 flex items-center gap-2"
                >
                  {sortOrder === 'asc' ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
                </button>
              </div>

              {/* Bulk Selection */}
              {selectedSites.size > 0 && (
                <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-blue-700 dark:text-blue-300">
                      {selectedSites.size} {translations.sitesSelected}
                    </span>
                    <button
                      onClick={() => setShowBulkModal(true)}
                      className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 text-sm transition-colors"
                    >
                      {translations.bulkUpdate}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sites Grid/List */}
            <div className="p-6">
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredAndSortedSites.map((site) => (
                    <div key={site.id} className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 hover:shadow-xl transition-all duration-300">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center">
                          {getCategoryIcon(site.category)}
                          <div className="mr-3">
                            <h3 className="font-bold text-gray-900 dark:text-white text-sm">{site.name}</h3>
                            <p className="text-xs text-gray-500">{site.domain}</p>
                          </div>
                        </div>
                        {site.premium && <Crown className="h-5 w-5 text-yellow-500" />}
                      </div>

                      <p className="text-xs text-gray-600 mb-4 line-clamp-2">{site.description}</p>

                      <div className="flex items-center justify-between">
                        <div className="space-y-2">
                          {getStatusBadge(site.status)}
                          <div className="text-xs text-gray-500">{getCategoryName(site.category)}</div>
                        </div>

                        <ToggleSwitch
                          enabled={site.permission === 'ENABLED'}
                          onChange={(enabled) => updateSitePermission(site.id, enabled ? 'ENABLED' : 'DISABLED')}
                          disabled={isSaving}
                          size="md"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            {translations.site}
                          </th>
                          <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            {translations.category}
                          </th>
                          <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            {translations.status}
                          </th>
                          <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            {translations.permission}
                          </th>
                          <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                            {translations.actions}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-gray-600">
                        {filteredAndSortedSites.map((site) => (
                          <tr key={site.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex items-center">
                                <div className="flex-shrink-0 h-10 w-10 bg-gray-100 dark:bg-gray-700 rounded-xl flex items-center justify-center ml-4">
                                  {getCategoryIcon(site.category)}
                                </div>
                                <div>
                                  <div className="text-sm font-medium text-gray-900 dark:text-white flex items-center">
                                    {site.name}
                                    {site.premium && <Crown className="h-4 w-4 text-yellow-500 mr-2" />}
                                  </div>
                                  <div className="text-sm text-gray-500">{site.domain}</div>
                                  <div className="text-xs text-gray-400 max-w-xs truncate">{site.description}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300">
                                {getCategoryName(site.category)}
                              </span>
                            </td>
                            <td className="px-6 py-4">
                              {getStatusBadge(site.status)}
                            </td>
                            <td className="px-6 py-4">
                              <ToggleSwitch
                                enabled={site.permission === 'ENABLED'}
                                onChange={(enabled) => updateSitePermission(site.id, enabled ? 'ENABLED' : 'DISABLED')}
                                disabled={isSaving}
                                size="md"
                              />
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => updateSitePermission(site.id, site.permission === 'ENABLED' ? 'DISABLED' : 'ENABLED')}
                                  disabled={isSaving}
                                  className={`p-2 rounded-xl transition-colors ${
                                    site.permission === 'ENABLED' 
                                      ? 'text-red-500 hover:text-red-700 hover:bg-red-50' 
                                      : 'text-green-500 hover:text-green-700 hover:bg-green-50'
                                  }`}
                                  title={site.permission === 'ENABLED' ? translations.disabled : translations.enabled}
                                >
                                  {site.permission === 'ENABLED' ? (
                                    <PowerOff className="h-4 w-4" />
                                  ) : (
                                    <Power className="h-4 w-4" />
                                  )}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {filteredAndSortedSites.length === 0 && (
                    <div className="text-center py-12 text-gray-500">
                      <Globe className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                      <p>{translations.noSitesFound}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bulk Update Modal */}
        {showBulkModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 w-full max-w-md">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4 text-center">
                {translations.bulkUpdateTitle}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 text-center">
                {translations.updatePermissionsFor} {selectedSites.size} {translations.selectedSites}
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 text-right">
                    {translations.action}
                  </label>
                  <select
                    value={bulkAction}
                    onChange={(e) => setBulkAction(e.target.value as 'ENABLED' | 'DISABLED')}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="ENABLED">{translations.enableSites}</option>
                    <option value="DISABLED">{translations.disableSites}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 text-right">
                    {translations.note}
                  </label>
                  <input
                    type="text"
                    value={bulkNote}
                    onChange={(e) => setBulkNote(e.target.value)}
                    placeholder={translations.reasonForChange}
                    className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-right"
                  />
                </div>
              </div>

              <div className="flex justify-center gap-3 mt-6">
                <button
                  onClick={() => setShowBulkModal(false)}
                  disabled={isSaving}
                  className="px-6 py-3 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 transition-colors"
                >
                  {translations.cancel}
                </button>
                <button
                  onClick={() => {
                    // Handle bulk update here
                    setShowBulkModal(false);
                  }}
                  disabled={isSaving}
                  className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 transition-colors"
                >
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {translations.updatePermissions}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
