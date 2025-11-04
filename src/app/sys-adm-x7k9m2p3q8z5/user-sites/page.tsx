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
  Sparkles, MousePointer, Plus, Minus, Hash, Mail,
  Calendar, UserX, Power, Ban, CheckCircle2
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

export default function UserSitesManagementPage() {
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [usersList, setUsersList] = useState<User[]>([]);
  const [userSiteData, setUserSiteData] = useState<UserSiteData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  
  // Search and filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [permissionFilter, setPermissionFilter] = useState<string>('');
  
  // Bulk operations
  const [selectedSites, setSelectedSites] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<'ENABLED' | 'DISABLED'>('ENABLED');
  const [bulkNote, setBulkNote] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);

  // Individual site editing
  const [editingSite, setEditingSite] = useState<string | null>(null);
  const [editNote, setEditNote] = useState('');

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
        console.log('Users API response:', responseData); // Debug log
        
        // Check if response has the expected structure
        if (responseData.success && responseData.data && responseData.data.users && Array.isArray(responseData.data.users)) {
          setUsersList(responseData.data.users.map((user: any) => ({
            id: user.id,
            name: user.name,
            email: user.email
          })));
        } else if (responseData.users && Array.isArray(responseData.users)) {
          // Fallback for direct users array
          setUsersList(responseData.users.map((user: any) => ({
            id: user.id,
            name: user.name,
            email: user.email
          })));
        } else {
          console.error('Unexpected API response structure:', responseData);
          setError('Failed to load users - unexpected response format');
        }
      } else {
        console.error('Failed to fetch users:', response.status, await response.text());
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
        const data = await response.json();
        setSuccessMessage(`Site permission updated successfully`);
        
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

        setEditingSite(null);
        setEditNote('');
        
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

  const handleBulkUpdate = async () => {
    if (!selectedUserId || selectedSites.size === 0) return;

    setIsSaving(true);
    setError('');
    setSuccessMessage('');

    try {
      const token = localStorage.getItem('adminToken');
      const permissions = Array.from(selectedSites).map(siteId => ({
        siteId,
        status: bulkAction
      }));

      const response = await fetch('/api/sys-adm-x7k9m2p3q8z5/user-sites', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: selectedUserId,
          permissions,
          note: bulkNote
        })
      });

      if (response.ok) {
        const data = await response.json();
        setSuccessMessage(`Bulk updated ${data.summary.successful} site permissions`);
        
        // Refresh data
        await fetchUserSitePermissions(selectedUserId);
        
        setShowBulkModal(false);
        setSelectedSites(new Set());
        setBulkNote('');
        
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        const errorData = await response.json();
        setError(errorData.error || 'Failed to bulk update permissions');
      }
    } catch (error) {
      console.error('Error bulk updating permissions:', error);
      setError('Failed to bulk update permissions');
    } finally {
      setIsSaving(false);
    }
  };

  // Filter sites based on search and filters
  const filteredSites = useMemo(() => {
    if (!userSiteData) return [];

    return userSiteData.sites.filter(site => {
      const matchesSearch = !searchQuery || 
        site.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        site.domain.toLowerCase().includes(searchQuery.toLowerCase()) ||
        site.description.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory = !categoryFilter || site.category === categoryFilter;
      const matchesStatus = !statusFilter || site.status === statusFilter;
      const matchesPermission = !permissionFilter || site.permission === permissionFilter;

      return matchesSearch && matchesCategory && matchesStatus && matchesPermission;
    });
  }, [userSiteData, searchQuery, categoryFilter, statusFilter, permissionFilter]);

  const handleSiteSelection = (siteId: string, checked: boolean) => {
    setSelectedSites(prev => {
      const newSet = new Set(prev);
      if (checked) {
        newSet.add(siteId);
      } else {
        newSet.delete(siteId);
      }
      return newSet;
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedSites(new Set(filteredSites.map(site => site.id)));
    } else {
      setSelectedSites(new Set());
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'design': return <Star className="h-4 w-4 text-purple-500 dark:text-purple-400" />;
      case 'filehost': return <Archive className="h-4 w-4 text-blue-500 dark:text-blue-400" />;
      case 'cloud': return <Database className="h-4 w-4 text-green-500 dark:text-green-400" />;
      case 'torrent': return <Download className="h-4 w-4 text-red-500 dark:text-red-400" />;
      default: return <Globe className="h-4 w-4 text-gray-500 dark:text-gray-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const configs = {
      online: { color: 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300', icon: CheckCircle },
      offline: { color: 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300', icon: XCircle },
      maintenance: { color: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300', icon: Settings },
      limited: { color: 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300', icon: AlertTriangle }
    };

    const config = configs[status as keyof typeof configs] || configs.offline;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        <Icon className="h-3 w-3 mr-1" />
        {status}
      </span>
    );
  };

  const getPermissionBadge = (permission: string) => {
    if (permission === 'ENABLED') {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300">
          <Unlock className="h-3 w-3 mr-1" />
          Enabled
        </span>
      );
    } else {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300">
          <Lock className="h-3 w-3 mr-1" />
          Disabled
        </span>
      );
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900" dir="rtl">
      <div className="w-full p-4 space-y-6">
        {/* Page Header */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div className="mr-4">
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  إدارة صلاحيات المواقع للمستخدمين
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  تحكم في إمكانية وصول المستخدمين للمواقع المختلفة
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center gap-3 lg:mt-0">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-700 px-3 py-2">
                <div className="text-sm text-gray-500 dark:text-gray-400">إجمالي المستخدمين</div>
                <div className="text-xl font-bold text-gray-900 dark:text-white">{usersList.length}</div>
              </div>
              <button
                onClick={() => {
                  if (selectedUserId) {
                    fetchUserSitePermissions(selectedUserId);
                  } else {
                    fetchUsers();
                  }
                }}
                disabled={isLoading}
                className="inline-flex items-center rounded-md bg-blue-600 dark:bg-blue-500 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 dark:hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:ring-offset-2 dark:focus:ring-offset-gray-800 disabled:opacity-50"
              >
                <RefreshCw className={`ml-2 h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                تحديث
              </button>
            </div>
          </div>
        </div>

        {/* User Selection Section */}
        <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-600">
                <UserCheck className="h-5 w-5 text-white" />
              </div>
              <div className="mr-4">
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  اختيار المستخدم
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  اختر مستخدماً لإدارة صلاحيات الوصول للمواقع
                </p>
              </div>
            </div>
            {selectedUserId && (
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-sm font-medium text-gray-900 dark:text-white">المستخدم المحدد</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">إدارة الصلاحيات</div>
                </div>
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500">
                  <Check className="h-4 w-4 text-white" />
                </div>
              </div>
            )}
          </div>
          
          {/* User Search */}
          <div className="mb-4">
            <div className="relative">
              <Search className="h-5 w-5 absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="البحث عن المستخدمين بالاسم أو البريد الإلكتروني أو المعرف..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pr-10 pl-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          
          {/* User Cards Grid */}
          {usersList.length === 0 && !error ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-500 dark:text-blue-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-300">Loading users...</p>
                <button 
                  onClick={fetchUsers}
                  className="mt-3 text-sm text-blue-500 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline"
                >
                  Retry
                </button>
              </div>
            </div>
          ) : usersList.length === 0 && error ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <XCircle className="h-8 w-8 text-red-500 dark:text-red-400 mx-auto mb-4" />
                <p className="text-red-600 dark:text-red-300 mb-3">Failed to load users</p>
                <button 
                  onClick={() => {
                    setError('');
                    fetchUsers();
                  }}
                  className="bg-red-500 dark:bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-600 dark:hover:bg-red-700 transition-colors"
                >
                  Try Again
                </button>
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
                    {/* Selection Indicator */}
                    {isSelected && (
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-lg">
                        <Check className="h-3 w-3 text-white" />
                      </div>
                    )}
                    
                    {/* Avatar */}
                    <div className="flex items-center mb-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm ${
                        isSelected 
                          ? 'bg-gradient-to-r from-green-500 to-green-600' 
                          : 'bg-gradient-to-r from-blue-500 to-purple-600'
                      }`}>
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="ml-3 flex-1">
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
                    
                    {/* Action Button */}
                    <div className="flex items-center justify-between">
                      <div className={`px-2 py-1 rounded-full text-xs font-medium ${
                        isSelected 
                          ? 'bg-green-200 text-green-800 dark:bg-green-800/30 dark:text-green-200'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'
                      }`}>
                        {isSelected ? 'Selected' : 'Available'}
                      </div>
                      <div className={`p-1 rounded-lg ${
                        isSelected 
                          ? 'text-green-500' 
                          : 'text-gray-400 group-hover:text-blue-500'
                      }`}>
                        <MousePointer className="h-3 w-3" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          
          {/* Selected User Stats */}
          {selectedUserId && userSiteData && (
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-2xl p-4 border border-blue-200/50 dark:border-blue-700/30">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-blue-600 dark:text-blue-400 text-sm font-medium">Total Sites</p>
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
                    <p className="text-green-600 dark:text-green-400 text-sm font-medium">Enabled Sites</p>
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
                    <p className="text-red-600 dark:text-red-400 text-sm font-medium">Restricted Sites</p>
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
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 px-4 py-3 rounded-md">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 px-4 py-3 rounded-md">
            {successMessage}
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 dark:text-blue-400" />
            <span className="ml-3 text-gray-600 dark:text-gray-400">Loading user permissions...</span>
          </div>
        )}

        {/* Site Permissions Table */}
        {userSiteData && !isLoading && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border dark:border-gray-700 overflow-hidden">
          {/* Filters and Search */}
          <div className="p-6 border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="h-5 w-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                  <input
                    type="text"
                    placeholder="Search sites..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                  />
                </div>
              </div>
              
              <div className="flex gap-3">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                >
                  <option value="">All Categories</option>
                  <option value="design">Design</option>
                  <option value="filehost">File Hosting</option>
                  <option value="cloud">Cloud</option>
                  <option value="torrent">Torrent</option>
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                >
                  <option value="">All Status</option>
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="limited">Limited</option>
                </select>

                <select
                  value={permissionFilter}
                  onChange={(e) => setPermissionFilter(e.target.value)}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                >
                  <option value="">All Permissions</option>
                  <option value="ENABLED">Enabled</option>
                  <option value="DISABLED">Disabled</option>
                </select>
              </div>
            </div>

            {/* Bulk Actions */}
            {selectedSites.size > 0 && (
              <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-md border dark:border-blue-800/30">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-blue-700 dark:text-blue-300">
                    {selectedSites.size} site{selectedSites.size > 1 ? 's' : ''} selected
                  </span>
                  <button
                    onClick={() => setShowBulkModal(true)}
                    className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-md hover:bg-blue-700 dark:hover:bg-blue-600 text-sm"
                  >
                    Bulk Update Permissions
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900 border-b dark:border-gray-700">
                <tr>
                  <th className="px-6 py-3 text-right">
                    <input
                      type="checkbox"
                      checked={selectedSites.size === filteredSites.length && filteredSites.length > 0}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                      className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 border-gray-300 dark:border-gray-600 rounded"
                    />
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    الموقع
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    الفئة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    الحالة
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    الصلاحية
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    الإجراءات
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredSites.map((site) => (
                  <tr key={site.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedSites.has(site.id)}
                        onChange={(e) => handleSiteSelection(site.id, e.target.checked)}
                        className="h-4 w-4 text-blue-600 dark:text-blue-400 focus:ring-blue-500 dark:focus:ring-blue-400 border-gray-300 dark:border-gray-600 rounded"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8 bg-gray-100 dark:bg-gray-700 rounded-md flex items-center justify-center mr-3">
                          {getCategoryIcon(site.category)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white flex items-center">
                            {site.name}
                            {site.premium && <Crown className="h-4 w-4 text-yellow-500 dark:text-yellow-400 ml-2" />}
                          </div>
                          <div className="text-sm text-gray-500 dark:text-gray-400">{site.domain}</div>
                          <div className="text-xs text-gray-400 dark:text-gray-500">{site.description}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-300 capitalize">
                        {site.category.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(site.status)}
                    </td>
                    <td className="px-6 py-4">
                      {getPermissionBadge(site.permission)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {editingSite === site.id ? (
                          <>
                            <select
                              value={site.permission}
                              onChange={(e) => {
                                const newPermission = e.target.value as 'ENABLED' | 'DISABLED';
                                updateSitePermission(site.id, newPermission, editNote);
                              }}
                              disabled={isSaving}
                              className="text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                            >
                              <option value="ENABLED">Enabled</option>
                              <option value="DISABLED">Disabled</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Note (optional)"
                              value={editNote}
                              onChange={(e) => setEditNote(e.target.value)}
                              className="text-sm border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-24 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                            />
                            <button
                              onClick={() => {
                                setEditingSite(null);
                                setEditNote('');
                              }}
                              className="p-1 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300"
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => {
                                setEditingSite(site.id);
                                setEditNote('');
                              }}
                              disabled={isSaving}
                              className="p-1 text-gray-400 dark:text-gray-500 hover:text-blue-600 dark:hover:text-blue-400"
                              title="Edit permission"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => updateSitePermission(
                                site.id, 
                                site.permission === 'ENABLED' ? 'DISABLED' : 'ENABLED'
                              )}
                              disabled={isSaving}
                              className={`p-1 ${
                                site.permission === 'ENABLED' 
                                  ? 'text-red-400 dark:text-red-500 hover:text-red-600 dark:hover:text-red-400' 
                                  : 'text-green-400 dark:text-green-500 hover:text-green-600 dark:hover:text-green-400'
                              }`}
                              title={site.permission === 'ENABLED' ? 'Disable' : 'Enable'}
                            >
                              {site.permission === 'ENABLED' ? (
                                <Lock className="h-4 w-4" />
                              ) : (
                                <Unlock className="h-4 w-4" />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredSites.length === 0 && (
            <div className="text-center py-12 text-gray-500 dark:text-gray-400">
              <Globe className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
              <p>No sites found matching your filters</p>
            </div>
          )}
        </div>
      )}

        {/* Bulk Update Modal */}
        {showBulkModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md border dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Bulk Update Permissions
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                Update permissions for {selectedSites.size} selected sites
              </p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Action
                  </label>
                  <select
                    value={bulkAction}
                    onChange={(e) => setBulkAction(e.target.value as 'ENABLED' | 'DISABLED')}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                  >
                    <option value="ENABLED">Enable Sites</option>
                    <option value="DISABLED">Disable Sites</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={bulkNote}
                    onChange={(e) => setBulkNote(e.target.value)}
                    placeholder="Reason for this change..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowBulkModal(false)}
                  disabled={isSaving}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkUpdate}
                  disabled={isSaving}
                  className="px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-md hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 flex items-center"
                >
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                  Update Permissions
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
