'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Search, Filter, Plus, MoreVertical, Mail, Phone, Users, 
  Calendar, CreditCard, Ban, CheckCircle, AlertTriangle,
  UserCheck, UserX, Edit, Trash2, Download, ChevronDown,
  Settings, Clock, FileDown, DollarSign, Shield, User,
  PlayCircle, PauseCircle, StopCircle, Eye, Activity as ActivityIcon,
  Zap, Crown, Award, TrendingUp, RefreshCw, History, X, Save,
  Edit3, ChevronUp, ArrowUpDown, SlidersHorizontal, Target,
  BarChart3, PieChart, Layers, Command, BookOpen, Star,
  Bookmark, Tag, Filter as FilterIcon, Columns, MousePointer,
  Maximize2, Minimize2, Copy, ExternalLink, Lightbulb,
  Brain, Sparkles, Wand2, Gauge, Globe, Smartphone, Tablet
} from 'lucide-react';
import Avatar from '@/components/ui/Avatar';

interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  image: string | null;
  credits: number;
  status: 'ACTIVE' | 'SUSPENDED' | 'BANNED';
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  createdAt: string;
  lastLogin: string | null;
  downloadCount: number;
  
  // Subscription fields
  planType: 'NONE' | 'TIME_BASED' | 'CREDIT_BASED';
  planId: string | null;
  planStartDate: string | null;
  planEndDate: string | null;
  planCredits: number | null;
  plan: {
    id: string;
    name: string;
    type: 'TIME_BASED' | 'CREDIT_BASED';
    credits: number;
  } | null;
  userSubscriptions?: {
    id: string;
    type: 'TIME_BASED' | 'CREDIT_BASED';
    status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'SUSPENDED';
    creditsTotal: number;
    creditsUsed: number;
    startDate: string;
    endDate: string | null;
  }[];
}

interface UsersData {
  users: User[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function AdminUsersPage() {
  const [usersData, setUsersData] = useState<UsersData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [creditAmount, setCreditAmount] = useState('');
  const [creditDescription, setCreditDescription] = useState('');
  const [newStatus, setNewStatus] = useState<'ACTIVE' | 'SUSPENDED' | 'BANNED'>('ACTIVE');
  const [statusReason, setStatusReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  
  // Bulk actions state
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showBulkCreditModal, setShowBulkCreditModal] = useState(false);
  const [showBulkStatusModal, setShowBulkStatusModal] = useState(false);
  const [showBulkDeleteModal, setShowBulkDeleteModal] = useState(false);
  
  // User activity history modal state
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [userActivityData, setUserActivityData] = useState<any>(null);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [activityFilters, setActivityFilters] = useState({
    type: 'all',
    page: 1,
    limit: 20
  });
  const [bulkCreditAmount, setBulkCreditAmount] = useState('');
  const [bulkCreditDescription, setBulkCreditDescription] = useState('');
  const [bulkStatus, setBulkStatus] = useState<'ACTIVE' | 'SUSPENDED' | 'BANNED'>('ACTIVE');
  const [bulkStatusReason, setBulkStatusReason] = useState('');
  
  // Inline editing state
  const [editingCell, setEditingCell] = useState<{ userId: string; field: string } | null>(null);
  const [editingValue, setEditingValue] = useState<string>('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  
  // Subscription form states
  const [planType, setPlanType] = useState<'TIME_BASED' | 'CREDIT_BASED'>('TIME_BASED');
  const [planName, setPlanName] = useState('');
  const [planCredits, setPlanCredits] = useState('');
  const [planStartDate, setPlanStartDate] = useState('');
  const [planEndDate, setPlanEndDate] = useState('');
  const [availablePlans, setAvailablePlans] = useState<any[]>([]);

  // Filters and sorting
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    role: '',
    planType: '',
    dateFrom: '',
    dateTo: '',
    minCredits: '',
    maxCredits: '',
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
    page: 1,
    limit: 20
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  
  // User creation modal state
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [newUserData, setNewUserData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'USER' as 'USER' | 'ADMIN' | 'SUPER_ADMIN',
    credits: '100'
  });
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  
  // Role change modal state
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [newRole, setNewRole] = useState<'USER' | 'ADMIN' | 'SUPER_ADMIN'>('USER');
  const [roleChangeReason, setRoleChangeReason] = useState('');

  // Plan management modal states
  const [showPlanManagementModal, setShowPlanManagementModal] = useState(false);
  const [planAction, setPlanAction] = useState<'suspend' | 'remove' | 'activate'>('suspend');
  const [planActionReason, setPlanActionReason] = useState('');

  // Advanced UI states
  const [showColumnSelector, setShowColumnSelector] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState({
    user: true,
    status: true,
    role: true,
    plan: true,
    expiry: true,
    credits: true,
    downloads: true,
    registered: true,
    actions: true
  });
  const [tableView, setTableView] = useState<'grid' | 'list' | 'compact'>('list');
  const [quickFilters, setQuickFilters] = useState<string[]>([]);
  const [savedFilters, setSavedFilters] = useState<any[]>([]);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedUserNotes, setSelectedUserNotes] = useState<{[key: string]: string}>({});

  useEffect(() => {
    // Check if admin token exists
    const token = localStorage.getItem('adminToken');
    if (!token) {
      setError('يرجى تسجيل الدخول كمدير أولاً');
      setIsLoading(false);
      return;
    }
    
    fetchUsers();
    fetchPlans();
  }, [filters]);

  // Handle URL parameters for pre-selecting users
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const userIdParam = urlParams.get('userId');
      if (userIdParam && userIdParam !== filters.search) {
        setFilters(prev => ({ ...prev, search: userIdParam, page: 1 }));
      }
    }
  }, []);

  const fetchPlans = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch('/api/admin/plans', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setAvailablePlans(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch plans:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const queryParams = new URLSearchParams({
        page: filters.page.toString(),
        limit: filters.limit.toString(),
        ...(filters.search && { search: filters.search }),
        ...(filters.status && { status: filters.status }),
        ...(filters.role && { role: filters.role }),
        ...(filters.planType && { planType: filters.planType }),
        ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
        ...(filters.dateTo && { dateTo: filters.dateTo }),
        ...(filters.minCredits && { minCredits: filters.minCredits }),
        ...(filters.maxCredits && { maxCredits: filters.maxCredits }),
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });

      const response = await fetch(`/api/admin/users?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setUsersData(data.data);
      } else {
        setError('خطأ في تحميل بيانات المستخدمين');
      }
    } catch (error) {
      setError('خطأ في الاتصال بالخادم');
    } finally {
      setIsLoading(false);
    }
  };

  // Create new user handler
  const handleCreateUser = async () => {
    if (!newUserData.name || !newUserData.email || !newUserData.password) {
      alert('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    setIsCreatingUser(true);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: newUserData.name,
          email: newUserData.email,
          phone: newUserData.phone || null,
          password: newUserData.password,
          role: newUserData.role,
          credits: parseInt(newUserData.credits) || 0
        })
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setShowCreateUserModal(false);
        setNewUserData({
          name: '',
          email: '',
          phone: '',
          password: '',
          role: 'USER',
          credits: '100'
        });
        await fetchUsers();
        alert(`تم إنشاء المستخدم ${data.data.name} بنجاح`);
      } else {
        alert(data.error || 'خطأ في إنشاء المستخدم');
      }
    } catch (error) {
      console.error('User creation error:', error);
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setIsCreatingUser(false);
    }
  };

  // Change user role handler
  const handleChangeRole = async () => {
    if (!selectedUser) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/users/${selectedUser.id}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          role: newRole,
          reason: roleChangeReason || 'تغيير الدور من لوحة الإدارة'
        })
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setShowRoleModal(false);
        setRoleChangeReason('');
        setSelectedUser(null);
        await fetchUsers();
        alert(`تم تغيير دور المستخدم إلى ${newRole === 'ADMIN' ? 'مدير' : newRole === 'SUPER_ADMIN' ? 'مدير عام' : 'مستخدم'}`);
      } else {
        alert(data.error || 'خطأ في تغيير دور المستخدم');
      }
    } catch (error) {
      console.error('Role change error:', error);
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignCredits = async () => {
    if (!selectedUser || !creditAmount || !creditDescription) {
      alert('يرجى ملء جميع الحقول المطلوبة');
      return;
    }

    const amount = parseInt(creditAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('يرجى إدخال مبلغ صحيح للاعتمادات');
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        alert('لم يتم العثور على رمز المصادقة. يرجى تسجيل الدخول مرة أخرى.');
        return;
      }
      
      const response = await fetch(`/api/admin/users/${selectedUser.id}/credits`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: amount,
          description: creditDescription
        })
      });

      const data = await response.json().catch(() => ({}));
      
      if (response.ok) {
        setShowCreditModal(false);
        setCreditAmount('');
        setCreditDescription('');
        const userName = selectedUser.name;
        setSelectedUser(null);
        await fetchUsers();
        alert(`تم إضافة ${amount} اعتماد بنجاح لـ ${userName}`);
      } else {
        console.error('Credit assignment error:', data);
        alert(data.error || data.message || 'خطأ في إضافة الاعتمادات');
      }
    } catch (error) {
      console.error('Credit assignment exception:', error);
      alert('خطأ في الاتصال بالخادم. يرجى المحاولة مرة أخرى.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleChangeStatus = async () => {
    if (!selectedUser) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/users/${selectedUser.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          status: newStatus,
          reason: statusReason
        })
      });

      if (response.ok) {
        setShowStatusModal(false);
        setStatusReason('');
        setSelectedUser(null);
        fetchUsers();
      } else {
        const data = await response.json();
        alert(data.error || 'خطأ في تغيير حالة المستخدم');
      }
    } catch (error) {
      alert('خطأ في الاتصال');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAssignSubscription = async () => {
    if (!selectedUser || !planName || !planCredits) return;
    
    if (planType === 'TIME_BASED' && (!planStartDate || !planEndDate)) {
      alert('يرجى إدخال تاريخ البداية والانتهاء للخطة الزمنية');
      return;
    }

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/users/${selectedUser.id}/subscription`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          planType,
          planName,
          credits: parseInt(planCredits),
          startDate: planStartDate || new Date().toISOString(),
          endDate: planType === 'TIME_BASED' ? planEndDate : null
        })
      });

      if (response.ok) {
        setShowSubscriptionModal(false);
        resetSubscriptionForm();
        setSelectedUser(null);
        fetchUsers();
        alert('تم تعيين الاشتراك بنجاح');
      } else {
        const data = await response.json();
        alert(data.error || 'خطأ في تعيين الاشتراك');
      }
    } catch (error) {
      alert('خطأ في الاتصال');
    } finally {
      setActionLoading(false);
    }
  };

  const resetSubscriptionForm = () => {
    setPlanType('TIME_BASED');
    setPlanName('');
    setPlanCredits('');
    setPlanStartDate('');
    setPlanEndDate('');
  };

  // Plan management handler
  const handlePlanManagement = async () => {
    if (!selectedUser) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch(`/api/admin/users/${selectedUser.id}/plan`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          action: planAction,
          reason: planActionReason || `${planAction === 'suspend' ? 'تعليق' : planAction === 'remove' ? 'إزالة' : 'تفعيل'} الخطة من لوحة الإدارة`
        })
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setShowPlanManagementModal(false);
        setPlanActionReason('');
        setSelectedUser(null);
        await fetchUsers();
        const actionText = planAction === 'suspend' ? 'تعليق' : planAction === 'remove' ? 'إزالة' : 'تفعيل';
        alert(`تم ${actionText} خطة المستخدم بنجاح`);
      } else {
        alert(data.error || 'خطأ في إدارة الخطة');
      }
    } catch (error) {
      console.error('Plan management error:', error);
      alert('خطأ في الاتصال بالخادم');
    } finally {
      setActionLoading(false);
    }
  };

  // Fetch user activity history
  const fetchUserActivity = async (userId: string) => {
    setActivityLoading(true);
    setActivityError('');
    
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setActivityError('لم يتم العثور على رمز المصادقة');
        return;
      }

      const queryParams = new URLSearchParams({
        type: activityFilters.type,
        page: activityFilters.page.toString(),
        limit: activityFilters.limit.toString()
      });

      const response = await fetch(`/api/admin/users/${userId}/activity?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setUserActivityData(data.data);
      } else {
        const data = await response.json();
        setActivityError(data.error || 'خطأ في تحميل تاريخ النشاط');
      }
    } catch (error) {
      setActivityError('خطأ في الاتصال بالخادم');
    } finally {
      setActivityLoading(false);
    }
  };

  // Handle activity modal open
  const handleShowActivity = (user: User) => {
    setSelectedUser(user);
    setShowActivityModal(true);
    setUserActivityData(null);
    setActivityFilters({ type: 'all', page: 1, limit: 20 });
    fetchUserActivity(user.id);
  };

  // Bulk actions handlers
  const handleSelectAll = () => {
    if (!usersData) return;
    const allUserIds = usersData.users.map(user => user.id);
    if (selectedUsers.size === allUserIds.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(allUserIds));
    }
  };

  const handleSelectUser = (userId: string) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const handleBulkCredits = async () => {
    if (selectedUsers.size === 0 || !bulkCreditAmount || !bulkCreditDescription) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const promises = Array.from(selectedUsers).map(userId =>
        fetch(`/api/admin/users/${userId}/credits`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            amount: parseInt(bulkCreditAmount),
            description: bulkCreditDescription
          })
        })
      );

      const results = await Promise.all(promises);
      const successful = results.filter(r => r.ok).length;
      
      if (successful > 0) {
        alert(`تم إضافة الاعتمادات لـ ${successful} مستخدم`);
        setShowBulkCreditModal(false);
        setBulkCreditAmount('');
        setBulkCreditDescription('');
        setSelectedUsers(new Set());
        fetchUsers();
      } else {
        alert('فشل في إضافة الاعتمادات');
      }
    } catch (error) {
      alert('خطأ في الاتصال');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkStatusChange = async () => {
    if (selectedUsers.size === 0) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const promises = Array.from(selectedUsers).map(userId =>
        fetch(`/api/admin/users/${userId}/status`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            status: bulkStatus,
            reason: bulkStatusReason
          })
        })
      );

      const results = await Promise.all(promises);
      const successful = results.filter(r => r.ok).length;
      
      if (successful > 0) {
        alert(`تم تغيير حالة ${successful} مستخدم`);
        setShowBulkStatusModal(false);
        setBulkStatusReason('');
        setSelectedUsers(new Set());
        fetchUsers();
      } else {
        alert('فشل في تغيير الحالة');
      }
    } catch (error) {
      alert('خطأ في الاتصال');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedUsers.size === 0) return;

    setActionLoading(true);
    try {
      const token = localStorage.getItem('adminToken');
      const promises = Array.from(selectedUsers).map(userId =>
        fetch(`/api/admin/users/${userId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
      );

      const results = await Promise.all(promises);
      const successful = results.filter(r => r.ok).length;
      
      if (successful > 0) {
        alert(`تم حذف ${successful} مستخدم`);
        setShowBulkDeleteModal(false);
        setSelectedUsers(new Set());
        fetchUsers();
      } else {
        alert('فشل في حذف المستخدمين');
      }
    } catch (error) {
      alert('خطأ في الاتصال');
    } finally {
      setActionLoading(false);
    }
  };

  // Inline editing handlers
  const startEdit = (userId: string, field: string, currentValue: string | number) => {
    setEditingCell({ userId, field });
    setEditingValue(String(currentValue));
  };

  const cancelEdit = () => {
    setEditingCell(null);
    setEditingValue('');
  };

  const saveEdit = async () => {
    if (!editingCell || !editingValue.trim()) return;

    setIsSavingEdit(true);
    try {
      const token = localStorage.getItem('adminToken');
      let endpoint = '';
      let requestBody: any = {};

      switch (editingCell.field) {
        case 'name':
        case 'phone':
          endpoint = `/api/admin/users/${editingCell.userId}`;
          requestBody = { [editingCell.field]: editingValue };
          break;
        case 'role':
          endpoint = `/api/admin/users/${editingCell.userId}/role`;
          requestBody = { role: editingValue };
          break;
        case 'credits':
          const creditValue = parseInt(editingValue);
          if (isNaN(creditValue) || creditValue < 0) {
            alert('يرجى إدخال رقم صحيح للاعتمادات');
            return;
          }
          endpoint = `/api/admin/users/${editingCell.userId}/credits/set`;
          requestBody = { credits: creditValue, description: 'تعديل مباشر من لوحة الإدارة' };
          break;
        default:
          return;
      }

      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });

      if (response.ok) {
        fetchUsers(); // Refresh the data
        cancelEdit();
      } else {
        const data = await response.json();
        alert(data.error || 'فشل في حفظ التغييرات');
      }
    } catch (error) {
      alert('خطأ في الاتصال');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveEdit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancelEdit();
    }
  };

  // Inline edit component
  const InlineEditCell = ({ 
    userId, 
    field, 
    value, 
    type = 'text', 
    options, 
    className = '' 
  }: {
    userId: string;
    field: string;
    value: string | number;
    type?: 'text' | 'select' | 'number';
    options?: { value: string; label: string }[];
    className?: string;
  }) => {
    const isEditing = editingCell?.userId === userId && editingCell?.field === field;
    
    if (isEditing) {
      if (type === 'select' && options) {
        return (
          <div className="flex items-center gap-1">
            <select
              value={editingValue}
              onChange={(e) => setEditingValue(e.target.value)}
              onKeyDown={handleKeyPress}
              className="text-sm border border-blue-300 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoFocus
            >
              {options.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <button
              onClick={saveEdit}
              disabled={isSavingEdit}
              className="p-1 text-green-600 hover:text-green-800 disabled:opacity-50"
              title="حفظ (Enter)"
            >
              <Save className="w-3 h-3" />
            </button>
            <button
              onClick={cancelEdit}
              disabled={isSavingEdit}
              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
              title="إلغاء (Escape)"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      } else {
        return (
          <div className="flex items-center gap-1">
            <input
              type={type}
              value={editingValue}
              onChange={(e) => setEditingValue(e.target.value)}
              onKeyDown={handleKeyPress}
              className={`text-sm border border-blue-300 rounded px-2 py-1 focus:ring-2 focus:ring-blue-500 focus:border-transparent ${className}`}
              style={{ width: type === 'number' ? '80px' : '120px' }}
              autoFocus
            />
            <button
              onClick={saveEdit}
              disabled={isSavingEdit}
              className="p-1 text-green-600 hover:text-green-800 disabled:opacity-50"
              title="حفظ (Enter)"
            >
              <Save className="w-3 h-3" />
            </button>
            <button
              onClick={cancelEdit}
              disabled={isSavingEdit}
              className="p-1 text-red-600 hover:text-red-800 disabled:opacity-50"
              title="إلغاء (Escape)"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        );
      }
    }

    return (
      <div className="group flex items-center gap-2">
        <span className={className}>{value}</span>
        <button
          onClick={() => startEdit(userId, field, value)}
          className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-blue-600 transition-opacity"
          title="تحرير"
        >
          <Edit3 className="w-3 h-3" />
        </button>
      </div>
    );
  };

  // Sorting handler
  const handleSort = (column: string) => {
    setFilters(prev => ({
      ...prev,
      sortBy: column,
      sortOrder: prev.sortBy === column && prev.sortOrder === 'asc' ? 'desc' : 'asc',
      page: 1
    }));
  };

  // Get sort icon
  const getSortIcon = (column: string) => {
    if (filters.sortBy !== column) {
      return <ArrowUpDown className="w-4 h-4 text-gray-400" />;
    }
    return filters.sortOrder === 'asc' ? 
      <ChevronUp className="w-4 h-4 text-blue-600" /> : 
      <ChevronDown className="w-4 h-4 text-blue-600" />;
  };

  // Reset filters
  const resetFilters = () => {
    setFilters({
      search: '',
      status: '',
      role: '',
      planType: '',
      dateFrom: '',
      dateTo: '',
      minCredits: '',
      maxCredits: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      page: 1,
      limit: 20
    });
    setShowAdvancedFilters(false);
  };

  // Export functionality
  const handleExport = async (format: 'csv' | 'excel') => {
    try {
      const token = localStorage.getItem('adminToken');
      const queryParams = new URLSearchParams({
        format,
        ...(filters.search && { search: filters.search }),
        ...(filters.status && { status: filters.status }),
        ...(filters.role && { role: filters.role }),
        ...(filters.planType && { planType: filters.planType }),
        ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
        ...(filters.dateTo && { dateTo: filters.dateTo }),
        ...(filters.minCredits && { minCredits: filters.minCredits }),
        ...(filters.maxCredits && { maxCredits: filters.maxCredits }),
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
      });

      const response = await fetch(`/api/admin/users/export?${queryParams}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `users_export_${new Date().toISOString().split('T')[0]}.${format === 'csv' ? 'csv' : 'xlsx'}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert('فشل في تصدير البيانات');
      }
    } catch (error) {
      alert('خطأ في تصدير البيانات');
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">نشط</span>;
      case 'SUSPENDED':
        return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">معلق</span>;
      case 'BANNED':
        return <span className="px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">محظور</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">غير معروف</span>;
    }
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN':
        return <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs font-medium rounded-full">مدير عام</span>;
      case 'ADMIN':
        return <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">مدير</span>;
      case 'USER':
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">مستخدم</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">غير معروف</span>;
    }
  };

  // Modern plan display component
  const getPlanDisplay = (user: User) => {
    // Check if user has manual credits even when planType is NONE
    const hasManualCredits = user.credits && user.credits > 0;
    
    if (user.planType === 'NONE' && !hasManualCredits) {
      return (
        <div className="flex items-center gap-2 text-gray-400">
          <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
          <span className="text-sm">بدون خطة</span>
        </div>
      );
    }
    
    // Show manual credits as a credit plan even when planType is NONE
    if (user.planType === 'NONE' && hasManualCredits) {
      return (
        <div className="bg-gradient-to-r from-emerald-50 to-green-50 rounded-lg p-3 border border-emerald-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-emerald-800">أرصدة يدوية</span>
            </div>
            <span className="px-2 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-700">
              نشط
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-600">الرصيد المتاح</span>
            <span className="text-lg font-bold text-emerald-800">{user.credits}</span>
          </div>
        </div>
      );
    }

    if (user.planType === 'CREDIT_BASED') {
      const totalCredits = user.credits;
      const hasCredits = totalCredits > 0;
      
      return (
        <div className="bg-gradient-to-r from-emerald-50 to-green-50 rounded-lg p-3 border border-emerald-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium text-emerald-800">خطة اعتمادات</span>
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              hasCredits ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
            }`}>
              {hasCredits ? 'نشط' : 'منتهي'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-emerald-600">الرصيد المتاح</span>
            <span className="text-lg font-bold text-emerald-800">{totalCredits}</span>
          </div>
          {user.plan && (
            <div className="mt-1 text-xs text-emerald-600 truncate" title={user.plan.name}>
              {user.plan.name}
            </div>
          )}
        </div>
      );
    }

    if (user.planType === 'TIME_BASED') {
      const isExpired = user.planEndDate && new Date(user.planEndDate) < new Date();
      const endDate = user.planEndDate ? new Date(user.planEndDate) : null;
      const daysLeft = endDate ? Math.max(0, Math.ceil((endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))) : 0;
      
      return (
        <div className={`rounded-lg p-3 border ${
          isExpired 
            ? 'bg-gradient-to-r from-red-50 to-orange-50 border-red-100' 
            : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-100'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                isExpired ? 'bg-red-500' : 'bg-blue-500 animate-pulse'
              }`}></div>
              <span className={`text-sm font-medium ${
                isExpired ? 'text-red-800' : 'text-blue-800'
              }`}>خطة شهرية</span>
            </div>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              isExpired 
                ? 'bg-red-100 text-red-700' 
                : 'bg-blue-100 text-blue-700'
            }`}>
              {isExpired ? 'منتهية' : 'نشط'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className={`text-xs ${
              isExpired ? 'text-red-600' : 'text-blue-600'
            }`}>
              {isExpired ? 'انتهت منذ' : 'باقي'}
            </span>
            <span className={`text-lg font-bold ${
              isExpired ? 'text-red-800' : 'text-blue-800'
            }`}>
              {isExpired ? 'منتهية' : `${daysLeft} يوم`}
            </span>
          </div>
          {endDate && (
            <div className={`mt-1 text-xs ${
              isExpired ? 'text-red-600' : 'text-blue-600'
            }`}>
              {isExpired ? 'انتهت في: ' : 'تنتهي في: '}
              {endDate.toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'short', 
                day: 'numeric' 
              })}
            </div>
          )}
          {user.plan && (
            <div className={`mt-1 text-xs truncate ${
              isExpired ? 'text-red-600' : 'text-blue-600'
            }`} title={user.plan.name}>
              {user.plan.name}
            </div>
          )}
        </div>
      );
    }

    return null;
  };

  const formatPlanDate = (dateString: string | null) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Helper functions to calculate stats from users data
  const calculateStats = (users: User[]) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    return {
      totalUsers: users.length,
      activeUsers: users.filter(u => u.status === 'ACTIVE').length,
      suspendedUsers: users.filter(u => u.status === 'SUSPENDED').length,
      bannedUsers: users.filter(u => u.status === 'BANNED').length,
      newUsersToday: users.filter(u => new Date(u.createdAt) >= today).length,
    };
  };

  const stats = usersData ? calculateStats(usersData.users) : null;

  // Advanced analytics calculations
  const advancedStats = useMemo(() => {
    if (!usersData) return null;
    
    const users = usersData.users;
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    return {
      ...stats,
      usersWithPlans: users.filter(u => u.planType !== 'NONE').length,
      creditPlanUsers: users.filter(u => u.planType === 'CREDIT_BASED').length,
      timePlanUsers: users.filter(u => u.planType === 'TIME_BASED').length,
      totalCreditsDistributed: users.reduce((sum, u) => sum + u.credits, 0),
      totalDownloads: users.reduce((sum, u) => sum + u.downloadCount, 0),
      newUsersThisWeek: users.filter(u => new Date(u.createdAt) >= weekAgo).length,
      newUsersThisMonth: users.filter(u => new Date(u.createdAt) >= monthAgo).length,
      expiredPlans: users.filter(u => {
        return u.planType === 'TIME_BASED' && u.planEndDate && new Date(u.planEndDate) < now;
      }).length,
      activePlans: users.filter(u => {
        if (u.planType === 'NONE') return false;
        if (u.planType === 'CREDIT_BASED') return u.credits > 0;
        if (u.planType === 'TIME_BASED') {
          return u.planEndDate && new Date(u.planEndDate) >= now;
        }
        return false;
      }).length
    };
  }, [usersData, stats]);

  // Handle column visibility
  const toggleColumnVisibility = (column: string) => {
    setVisibleColumns(prev => ({
      ...prev,
      [column]: !prev[column as keyof typeof prev]
    }));
  };

  // Handle quick filters
  const addQuickFilter = (filterType: string, value: string) => {
    const filterKey = `${filterType}:${value}`;
    if (!quickFilters.includes(filterKey)) {
      setQuickFilters(prev => [...prev, filterKey]);
      // Apply the filter
      setFilters(prev => ({ ...prev, [filterType]: value, page: 1 }));
    }
  };

  const removeQuickFilter = (filterKey: string) => {
    setQuickFilters(prev => prev.filter(f => f !== filterKey));
    const [filterType] = filterKey.split(':');
    setFilters(prev => ({ ...prev, [filterType]: '', page: 1 }));
  };

  // Handle refresh with animation
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await fetchUsers();
    } finally {
      setTimeout(() => setIsRefreshing(false), 500); // Keep animation for a bit
    }
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600">جاري تحميل المستخدمين...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
        <AlertTriangle className="w-5 h-5 text-red-500" />
        <span className="text-red-700">{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full max-w-full overflow-hidden">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <UserCheck className="w-8 h-8 text-green-500" />
            <div>
              <p className="text-sm text-gray-600">إجمالي المستخدمين</p>
              <p className="text-2xl font-bold text-gray-900">{usersData?.pagination?.total || 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-8 h-8 text-green-500" />
            <div>
              <p className="text-sm text-gray-600">المستخدمين النشطين</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.activeUsers || 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-yellow-500" />
            <div>
              <p className="text-sm text-gray-600">المستخدمين المعلقين</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.suspendedUsers || 0}</p>
            </div>
          </div>
        </div>
        <div className="bg-white rounded-lg p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <Plus className="w-8 h-8 text-blue-500" />
            <div>
              <p className="text-sm text-gray-600">مستخدمين جدد اليوم</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.newUsersToday || 0}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Enhanced Header with Analytics Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-gray-900">إدارة المستخدمين</h2>
          {advancedStats && (
            <div className="hidden md:flex items-center gap-2 text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
              <Gauge className="w-4 h-4" />
              <span>{advancedStats.totalUsers?.toLocaleString('ar') || 0} مستخدم</span>
              <span className="text-green-600">•</span>
              <span>{advancedStats.activePlans || 0} خطة نشطة</span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowAnalytics(!showAnalytics)}
            className={`flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors ${
              showAnalytics 
                ? 'bg-purple-100 text-purple-700 hover:bg-purple-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            {showAnalytics ? 'إخفاء التحليلات' : 'عرض التحليلات'}
          </button>
          <div className="relative">
            <button
              onClick={() => setShowColumnSelector(!showColumnSelector)}
              className="flex items-center gap-2 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              <Columns className="w-4 h-4" />
              الأعمدة
            </button>
            {showColumnSelector && (
              <div className="absolute left-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
                <div className="p-3">
                  <h4 className="text-sm font-medium text-gray-900 mb-2">عرض الأعمدة</h4>
                  {Object.entries(visibleColumns).map(([key, visible]) => {
                    const labels: Record<string, string> = {
                      user: 'المستخدم',
                      status: 'الحالة',
                      role: 'الدور',
                      plan: 'الخطة',
                      expiry: 'تاريخ الانتهاء',
                      credits: 'الاعتمادات',
                      downloads: 'التحميلات',
                      registered: 'تاريخ التسجيل',
                      actions: 'الإجراءات'
                    };
                    return (
                      <label key={key} className="flex items-center gap-2 py-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={visible}
                          onChange={() => toggleColumnVisibility(key)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="text-sm text-gray-700">{labels[key] || key}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTableView('list')}
              className={`p-2 rounded-lg transition-colors ${
                tableView === 'list' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="عرض قائمة"
            >
              <Layers className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTableView('compact')}
              className={`p-2 rounded-lg transition-colors ${
                tableView === 'compact' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="عرض مضغوط"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setTableView('grid')}
              className={`p-2 rounded-lg transition-colors ${
                tableView === 'grid' 
                  ? 'bg-blue-100 text-blue-700' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
              title="عرض شبكة"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className={`flex items-center gap-2 px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 ${
              isRefreshing ? 'cursor-not-allowed' : ''
            }`}
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            تحديث
          </button>
          <button
            onClick={() => setShowCreateUserModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all transform hover:scale-105"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">إضافة مستخدم جديد</span>
            <span className="sm:hidden">جديد</span>
          </button>
        </div>
      </div>

      {/* Analytics Dashboard */}
      {showAnalytics && advancedStats && (
        <div className="bg-gradient-to-br from-purple-50 to-blue-50 rounded-xl border border-purple-100 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">لوحة التحليلات</h3>
                <p className="text-sm text-gray-600">نظرة عامة على إحصائيات المستخدمين والخطط</p>
              </div>
            </div>
            <button
              onClick={() => setShowAnalytics(false)}
              className="text-gray-400 hover:text-gray-600 p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 mb-6">
            <div className="bg-white rounded-lg p-4 border border-gray-100 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-3">
                <Users className="w-8 h-8 text-blue-500" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{advancedStats.totalUsers}</p>
                  <p className="text-xs text-gray-600">إجمالي المستخدمين</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-gray-100 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-3">
                <Crown className="w-8 h-8 text-purple-500" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{advancedStats.usersWithPlans}</p>
                  <p className="text-xs text-gray-600">لديهم خطط</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-gray-100 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-3">
                <Zap className="w-8 h-8 text-yellow-500" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{advancedStats.activePlans}</p>
                  <p className="text-xs text-gray-600">خطط نشطة</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-gray-100 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-3">
                <CreditCard className="w-8 h-8 text-green-500" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{advancedStats.totalCreditsDistributed.toLocaleString('ar')}</p>
                  <p className="text-xs text-gray-600">إجمالي الاعتمادات</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-gray-100 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-3">
                <Download className="w-8 h-8 text-indigo-500" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{advancedStats.totalDownloads.toLocaleString('ar')}</p>
                  <p className="text-xs text-gray-600">إجمالي التحميلات</p>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 border border-gray-100 hover:shadow-sm transition-shadow">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-8 h-8 text-emerald-500" />
                <div>
                  <p className="text-2xl font-bold text-gray-900">{advancedStats.newUsersThisMonth}</p>
                  <p className="text-xs text-gray-600">جدد هذا الشهر</p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-gray-700 ml-2">إجراءات سريعة:</span>
            <button
              onClick={() => addQuickFilter('status', 'ACTIVE')}
              className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-full hover:bg-green-200 transition-colors"
            >
              المستخدمين النشطين
            </button>
            <button
              onClick={() => addQuickFilter('planType', 'TIME_BASED')}
              className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 transition-colors"
            >
              الخطط الزمنية
            </button>
            <button
              onClick={() => addQuickFilter('planType', 'CREDIT_BASED')}
              className="px-3 py-1 text-xs bg-purple-100 text-purple-700 rounded-full hover:bg-purple-200 transition-colors"
            >
              خطط الاعتمادات
            </button>
            <button
              onClick={() => addQuickFilter('planType', 'NONE')}
              className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors"
            >
              بدون خطة
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">البحث والفلترة</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <SlidersHorizontal className="w-4 h-4" />
              {showAdvancedFilters ? 'إخفاء الفلاتر المتقدمة' : 'الفلاتر المتقدمة'}
            </button>
            <button
              onClick={resetFilters}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              إعادة تعيين
            </button>
            <div className="relative">
              <select
                onChange={(e) => e.target.value && handleExport(e.target.value as 'csv' | 'excel')}
                value=""
                className="px-3 py-2 text-sm text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-blue-500"
              >
                <option value="">تصدير البيانات</option>
                <option value="csv">تصدير CSV</option>
                <option value="excel">تصدير Excel</option>
              </select>
              <Download className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="w-5 h-5 text-gray-400 absolute right-3 top-1/2 transform -translate-y-1/2" />
            <input
              type="text"
              placeholder="البحث بالاسم أو البريد الإلكتروني..."
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          
          <select
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">كل الحالات</option>
            <option value="ACTIVE">نشط</option>
            <option value="SUSPENDED">معلق</option>
            <option value="BANNED">محظور</option>
          </select>
          
          <select
            value={filters.role}
            onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">كل الأدوار</option>
            <option value="USER">مستخدم</option>
            <option value="ADMIN">مدير</option>
            <option value="SUPER_ADMIN">مدير عام</option>
          </select>
          
          <select
            value={filters.limit}
            onChange={(e) => setFilters({ ...filters, limit: Number(e.target.value), page: 1 })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value={10}>10 نتائج</option>
            <option value={20}>20 نتيجة</option>
            <option value={50}>50 نتيجة</option>
          </select>
        </div>

        {/* Quick Filters Display */}
        {quickFilters.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-700">الفلاتر النشطة:</span>
              <button
                onClick={() => {
                  setQuickFilters([]);
                  resetFilters();
                }}
                className="text-xs text-red-600 hover:text-red-800"
              >
                مسح جميع الفلاتر
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {quickFilters.map((filterKey) => {
                const [filterType, value] = filterKey.split(':');
                const filterLabels: Record<string, string> = {
                  status: 'الحالة',
                  role: 'الدور',
                  planType: 'نوع الخطة'
                };
                const valueLabels: Record<string, string> = {
                  'ACTIVE': 'نشط',
                  'SUSPENDED': 'معلق',
                  'BANNED': 'محظور',
                  'USER': 'مستخدم',
                  'ADMIN': 'مدير',
                  'SUPER_ADMIN': 'مدير عام',
                  'TIME_BASED': 'خطة زمنية',
                  'CREDIT_BASED': 'خطة اعتمادات',
                  'NONE': 'بدون خطة'
                };
                return (
                  <div
                    key={filterKey}
                    className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                  >
                    <span>
                      {filterLabels[filterType] || filterType}: {valueLabels[value] || value}
                    </span>
                    <button
                      onClick={() => removeQuickFilter(filterKey)}
                      className="text-blue-500 hover:text-blue-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Advanced Filters */}
        {showAdvancedFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <select
                value={filters.planType}
                onChange={(e) => setFilters({ ...filters, planType: e.target.value, page: 1 })}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">نوع الخطة</option>
                <option value="NONE">بدون خطة</option>
                <option value="TIME_BASED">خطة زمنية</option>
                <option value="CREDIT_BASED">خطة اعتمادات</option>
              </select>
              
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="أقل عدد اعتمادات"
                  value={filters.minCredits}
                  onChange={(e) => setFilters({ ...filters, minCredits: e.target.value, page: 1 })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <input
                  type="number"
                  placeholder="أكبر عدد اعتمادات"
                  value={filters.maxCredits}
                  onChange={(e) => setFilters({ ...filters, maxCredits: e.target.value, page: 1 })}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">من تاريخ</label>
                  <input
                    type="date"
                    value={filters.dateFrom}
                    onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value, page: 1 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">إلى تاريخ</label>
                  <input
                    type="date"
                    value={filters.dateTo}
                    onChange={(e) => setFilters({ ...filters, dateTo: e.target.value, page: 1 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bulk Actions Bar */}
      {selectedUsers.size > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-blue-800 font-medium">
              تم تحديد {selectedUsers.size} مستخدم
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowBulkCreditModal(true)}
                className="px-3 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 flex items-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                إضافة اعتمادات
              </button>
              <button
                onClick={() => setShowBulkStatusModal(true)}
                className="px-3 py-2 bg-yellow-600 text-white text-sm rounded-lg hover:bg-yellow-700 flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4" />
                تغيير الحالة
              </button>
              <button
                onClick={() => setShowBulkDeleteModal(true)}
                className="px-3 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 flex items-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                حذف المستخدمين
              </button>
            </div>
          </div>
          <button
            onClick={() => setSelectedUsers(new Set())}
            className="text-blue-600 hover:text-blue-800 text-sm"
          >
            إلغاء التحديد
          </button>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <input
                    type="checkbox"
                    checked={usersData ? selectedUsers.size === usersData.users.length && usersData.users.length > 0 : false}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('name')}>
                  <div className="flex items-center gap-2 justify-end">
                    المستخدم
                    {getSortIcon('name')}
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('status')}>
                  <div className="flex items-center gap-2 justify-end">
                    الحالة
                    {getSortIcon('status')}
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('role')}>
                  <div className="flex items-center gap-2 justify-end">
                    الدور
                    {getSortIcon('role')}
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('planType')}>
                  <div className="flex items-center gap-2 justify-end">
                    الخطة
                    {getSortIcon('planType')}
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('planEndDate')}>
                  <div className="flex items-center gap-2 justify-end">
                    تاريخ الانتهاء
                    {getSortIcon('planEndDate')}
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('credits')}>
                  <div className="flex items-center gap-2 justify-end">
                    الاعتمادات
                    {getSortIcon('credits')}
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('downloadCount')}>
                  <div className="flex items-center gap-2 justify-end">
                    التحميلات
                    {getSortIcon('downloadCount')}
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('createdAt')}>
                  <div className="flex items-center gap-2 justify-end">
                    تاريخ التسجيل
                    {getSortIcon('createdAt')}
                  </div>
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">إجراءات</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {usersData?.users.map((user) => (
                <tr key={user.id} className={`hover:bg-gray-50 ${selectedUsers.has(user.id) ? 'bg-blue-50' : ''}`}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedUsers.has(user.id)}
                      onChange={() => handleSelectUser(user.id)}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <Avatar
                        src={user.image}
                        name={user.name}
                        email={user.email}
                        size="md"
                        className="flex-shrink-0"
                      />
                      <div className="mr-4 flex-1">
                        <InlineEditCell
                          userId={user.id}
                          field="name"
                          value={user.name}
                          className="text-sm font-medium text-gray-900"
                        />
                        <div className="text-sm text-gray-500">{user.email}</div>
                        <InlineEditCell
                          userId={user.id}
                          field="phone"
                          value={user.phone || 'لا يوجد'}
                          className="text-xs text-gray-400"
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getStatusBadge(user.status)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <InlineEditCell
                      userId={user.id}
                      field="role"
                      value={user.role}
                      type="select"
                      options={[
                        { value: 'USER', label: 'مستخدم' },
                        { value: 'ADMIN', label: 'مدير' },
                        { value: 'SUPER_ADMIN', label: 'مدير عام' }
                      ]}
                    />
                    <div className="mt-1">{getRoleBadge(user.role)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {getPlanDisplay(user)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.planType === 'TIME_BASED' ? (
                      <div>
                        <div>{formatPlanDate(user.planEndDate)}</div>
                        {user.planEndDate && new Date(user.planEndDate) < new Date() && (
                          <div className="text-red-600 text-xs">منتهية</div>
                        )}
                      </div>
                    ) : user.planType === 'CREDIT_BASED' ? (
                      <span className="text-gray-400">لا ينتهي</span>
                    ) : (
                      <span className="text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-blue-500" />
                      <InlineEditCell
                        userId={user.id}
                        field="credits"
                        value={user.credits}
                        type="number"
                        className="text-sm font-medium text-gray-900"
                      />
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {user.downloadCount}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(user.createdAt).toLocaleDateString('en-US')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setShowCreditModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-900 p-1"
                        title="إضافة اعتمادات"
                      >
                        <CreditCard className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setNewStatus(user.status);
                          setShowStatusModal(true);
                        }}
                        className="text-yellow-600 hover:text-yellow-900 p-1"
                        title="تغيير الحالة"
                      >
                        <UserCheck className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setShowSubscriptionModal(true);
                        }}
                        className="text-purple-600 hover:text-purple-900 p-1"
                        title="إدارة الاشتراك"
                      >
                        <Calendar className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleShowActivity(user)}
                        className="text-indigo-600 hover:text-indigo-900 p-1"
                        title="تاريخ النشاط والتحميلات"
                      >
                        <History className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          // Open downloads page filtered by this user
                          window.open(`/admin/downloads?userId=${user.id}`, '_blank');
                        }}
                        className="text-blue-600 hover:text-blue-900 p-1"
                        title="عرض تحميلات المستخدم"
                      >
                        <FileDown className="w-4 h-4" />
                      </button>
                      {user.planType !== 'NONE' && (
                        <button
                          onClick={() => {
                            setSelectedUser(user);
                            setPlanAction('suspend');
                            setShowPlanManagementModal(true);
                          }}
                          className="text-orange-600 hover:text-orange-900 p-1"
                          title="إدارة الخطة"
                        >
                          <Settings className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {usersData && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                disabled={filters.page <= 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                السابق
              </button>
              <button
                onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                disabled={filters.page >= usersData.pagination.totalPages}
                className="mr-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                التالي
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  عرض{' '}
                  <span className="font-medium">
                    {((filters.page - 1) * filters.limit) + 1}
                  </span>{' '}
                  إلى{' '}
                  <span className="font-medium">
                    {Math.min(filters.page * filters.limit, usersData.pagination.total)}
                  </span>{' '}
                  من{' '}
                  <span className="font-medium">{usersData.pagination.total}</span>{' '}
                  نتيجة
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                  <button
                    onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                    disabled={filters.page <= 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    السابق
                  </button>
                  <span className="relative inline-flex items-center px-4 py-2 border border-gray-300 bg-white text-sm font-medium text-gray-700">
                    {filters.page} من {usersData.pagination.totalPages}
                  </span>
                  <button
                    onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                    disabled={filters.page >= usersData.pagination.totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    التالي
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Credit Modal */}
      {showCreditModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              إضافة اعتمادات لـ {selectedUser.name}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  عدد الاعتمادات
                </label>
                <input
                  type="number"
                  min="1"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="مثال: 100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  وصف المعاملة
                </label>
                <input
                  type="text"
                  value={creditDescription}
                  onChange={(e) => setCreditDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="مثال: إضافة اعتمادات شراء"
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowCreditModal(false);
                    setCreditAmount('');
                    setCreditDescription('');
                    setSelectedUser(null);
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={actionLoading}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleAssignCredits}
                  disabled={actionLoading || !creditAmount || !creditDescription}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading ? 'جاري الإضافة...' : 'إضافة الاعتمادات'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Modal */}
      {showStatusModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              تغيير حالة {selectedUser.name}
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الحالة الجديدة
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as 'ACTIVE' | 'SUSPENDED' | 'BANNED')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="ACTIVE">نشط</option>
                  <option value="SUSPENDED">معلق</option>
                  <option value="BANNED">محظور</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  سبب التغيير (اختياري)
                </label>
                <textarea
                  value={statusReason}
                  onChange={(e) => setStatusReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="اذكر سبب تغيير الحالة..."
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowStatusModal(false);
                    setStatusReason('');
                    setSelectedUser(null);
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={actionLoading}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleChangeStatus}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading ? 'جاري التغيير...' : 'تغيير الحالة'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subscription Modal */}
      {showSubscriptionModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-lg w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              إدارة اشتراك {selectedUser.name}
            </h3>
            
            {/* Current Plan Info */}
            {selectedUser.planType !== 'NONE' && (
              <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                <h4 className="font-medium text-gray-900 mb-2">الاشتراك الحالي:</h4>
                <div className="text-sm text-gray-600">
                  <p>نوع الخطة: {selectedUser.planType === 'TIME_BASED' ? 'زمنية' : 'اعتمادات'}</p>
                  {selectedUser.plan && <p>اسم الخطة: {selectedUser.plan.name}</p>}
                  <p>الاعتمادات: {selectedUser.credits}</p>
                  {selectedUser.planType === 'TIME_BASED' && (
                    <>
                      <p>تاريخ البداية: {formatPlanDate(selectedUser.planStartDate)}</p>
                      <p>تاريخ الانتهاء: {formatPlanDate(selectedUser.planEndDate)}</p>
                    </>
                  )}
                </div>
              </div>
            )}
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  نوع الخطة
                </label>
                <select
                  value={planType}
                  onChange={(e) => setPlanType(e.target.value as 'TIME_BASED' | 'CREDIT_BASED')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="TIME_BASED">خطة زمنية (تنتهي في تاريخ محدد)</option>
                  <option value="CREDIT_BASED">خطة اعتمادات (تنتهي عند نفاد الاعتمادات)</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  اسم الخطة
                </label>
                <input
                  type="text"
                  value={planName}
                  onChange={(e) => setPlanName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="مثال: خطة شهرية، خطة 1000 اعتماد"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  عدد الاعتمادات
                </label>
                <input
                  type="number"
                  min="1"
                  value={planCredits}
                  onChange={(e) => setPlanCredits(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="100"
                />
              </div>
              
              {planType === 'TIME_BASED' && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      تاريخ البداية
                    </label>
                    <input
                      type="date"
                      value={planStartDate}
                      onChange={(e) => setPlanStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      تاريخ الانتهاء
                    </label>
                    <input
                      type="date"
                      value={planEndDate}
                      onChange={(e) => setPlanEndDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </>
              )}
              
              {planType === 'CREDIT_BASED' && (
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>ملاحظة:</strong> الخطة الاعتمادية لا تنتهي بتاريخ محدد، بل تنتهي عندما ينفد رصيد المستخدم من الاعتمادات.
                  </p>
                </div>
              )}
              
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowSubscriptionModal(false);
                    resetSubscriptionForm();
                    setSelectedUser(null);
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={actionLoading}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleAssignSubscription}
                  disabled={actionLoading || !planName || !planCredits}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading ? 'جاري التعيين...' : 'تعيين الاشتراك'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Credit Modal */}
      {showBulkCreditModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              إضافة اعتمادات لـ {selectedUsers.size} مستخدم
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  عدد الاعتمادات
                </label>
                <input
                  type="number"
                  min="1"
                  value={bulkCreditAmount}
                  onChange={(e) => setBulkCreditAmount(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="مثال: 100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  وصف المعاملة
                </label>
                <input
                  type="text"
                  value={bulkCreditDescription}
                  onChange={(e) => setBulkCreditDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="مثال: إضافة اعتمادات جماعية"
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowBulkCreditModal(false);
                    setBulkCreditAmount('');
                    setBulkCreditDescription('');
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={actionLoading}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleBulkCredits}
                  disabled={actionLoading || !bulkCreditAmount || !bulkCreditDescription}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading ? 'جاري الإضافة...' : 'إضافة الاعتمادات'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Status Modal */}
      {showBulkStatusModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              تغيير حالة {selectedUsers.size} مستخدم
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الحالة الجديدة
                </label>
                <select
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as 'ACTIVE' | 'SUSPENDED' | 'BANNED')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="ACTIVE">نشط</option>
                  <option value="SUSPENDED">معلق</option>
                  <option value="BANNED">محظور</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  سبب التغيير (اختياري)
                </label>
                <textarea
                  value={bulkStatusReason}
                  onChange={(e) => setBulkStatusReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="اذكر سبب تغيير الحالة..."
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowBulkStatusModal(false);
                    setBulkStatusReason('');
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={actionLoading}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleBulkStatusChange}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading ? 'جاري التغيير...' : 'تغيير الحالة'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Modal */}
      {showBulkDeleteModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              تأكيد حذف {selectedUsers.size} مستخدم
            </h3>
            <div className="space-y-4">
              <div className="p-4 bg-red-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="w-6 h-6 text-red-500" />
                  <div>
                    <h4 className="font-medium text-red-800">تحذير!</h4>
                    <p className="text-sm text-red-700">
                      هذا الإجراء لا يمكن التراجع عنه. سيتم حذف جميع بيانات المستخدمين المحددين نهائياً.
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setShowBulkDeleteModal(false)}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={actionLoading}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleBulkDelete}
                  disabled={actionLoading}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {actionLoading ? 'جاري الحذف...' : 'حذف المستخدمين'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create User Modal */}
      {showCreateUserModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              إضافة مستخدم جديد
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الاسم *
                  </label>
                  <input
                    type="text"
                    value={newUserData.name}
                    onChange={(e) => setNewUserData({ ...newUserData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="اسم المستخدم"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    البريد الإلكتروني *
                  </label>
                  <input
                    type="email"
                    value={newUserData.email}
                    onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="user@example.com"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    رقم الهاتف
                  </label>
                  <input
                    type="tel"
                    value={newUserData.phone}
                    onChange={(e) => setNewUserData({ ...newUserData, phone: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="+966xxxxxxxxx"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    كلمة المرور *
                  </label>
                  <input
                    type="password"
                    value={newUserData.password}
                    onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="كلمة مرور قوية"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    دور المستخدم
                  </label>
                  <select
                    value={newUserData.role}
                    onChange={(e) => setNewUserData({ ...newUserData, role: e.target.value as 'USER' | 'ADMIN' | 'SUPER_ADMIN' })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="USER">مستخدم</option>
                    <option value="ADMIN">مدير</option>
                    <option value="SUPER_ADMIN">مدير عام</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    عدد الاعتمادات الأولي
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={newUserData.credits}
                    onChange={(e) => setNewUserData({ ...newUserData, credits: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="100"
                  />
                </div>
              </div>
              
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>ملاحظة:</strong> سيتم إنشاء المستخدم بحالة نشطة افتراضياً. يمكنك تغيير الحالة والدور لاحقاً.
                </p>
              </div>
              
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowCreateUserModal(false);
                    setNewUserData({
                      name: '',
                      email: '',
                      phone: '',
                      password: '',
                      role: 'USER',
                      credits: '100'
                    });
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={isCreatingUser}
                >
                  إلغاء
                </button>
                <button
                  onClick={handleCreateUser}
                  disabled={isCreatingUser || !newUserData.name || !newUserData.email || !newUserData.password}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isCreatingUser ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      جاري الإنشاء...
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      إنشاء المستخدم
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Plan Management Modal */}
      {showPlanManagementModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              إدارة خطة {selectedUser.name}
            </h3>
            
            {/* Current Plan Info */}
            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-2">الخطة الحالية:</h4>
              <div className="text-sm text-gray-600">
                <p>نوع الخطة: {selectedUser.planType === 'TIME_BASED' ? 'خطة زمنية' : 'خطة اعتمادات'}</p>
                {selectedUser.plan && <p>اسم الخطة: {selectedUser.plan.name}</p>}
                <p>الاعتمادات: {selectedUser.credits}</p>
                {selectedUser.planType === 'TIME_BASED' && (
                  <>
                    <p>تاريخ البداية: {formatPlanDate(selectedUser.planStartDate)}</p>
                    <p>تاريخ الانتهاء: {formatPlanDate(selectedUser.planEndDate)}</p>
                    <p className={`font-medium ${
                      selectedUser.planEndDate && new Date(selectedUser.planEndDate) < new Date()
                        ? 'text-red-600' : 'text-green-600'
                    }`}>
                      الحالة: {selectedUser.planEndDate && new Date(selectedUser.planEndDate) < new Date() ? 'منتهية' : 'نشطة'}
                    </p>
                  </>
                )}
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  الإجراء المطلوب
                </label>
                <select
                  value={planAction}
                  onChange={(e) => setPlanAction(e.target.value as 'suspend' | 'remove' | 'activate')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="suspend">تعليق الخطة</option>
                  <option value="remove">إزالة الخطة نهائياً</option>
                  <option value="activate">تفعيل الخطة</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  سبب الإجراء (اختياري)
                </label>
                <textarea
                  value={planActionReason}
                  onChange={(e) => setPlanActionReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="اذكر سبب هذا الإجراء..."
                />
              </div>
              
              {/* Warning Messages */}
              {planAction === 'remove' && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                    <span className="text-red-800 font-medium">تحذير!</span>
                  </div>
                  <p className="text-red-700 text-sm mt-1">
                    سيتم إزالة الخطة نهائياً وإعادة تعيين اعتمادات المستخدم إلى الصفر. هذا الإجراء لا يمكن التراجع عنه.
                  </p>
                </div>
              )}
              
              {planAction === 'suspend' && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <PauseCircle className="w-5 h-5 text-yellow-500" />
                    <span className="text-yellow-800 font-medium">معلومة</span>
                  </div>
                  <p className="text-yellow-700 text-sm mt-1">
                    سيتم تعليق الخطة مؤقتاً ومنع المستخدم من استخدام الاعتمادات. يمكن تفعيلها مرة أخرى لاحقاً.
                  </p>
                </div>
              )}
              
              {planAction === 'activate' && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <PlayCircle className="w-5 h-5 text-green-500" />
                    <span className="text-green-800 font-medium">تأكيد</span>
                  </div>
                  <p className="text-green-700 text-sm mt-1">
                    سيتم تفعيل الخطة والسماح للمستخدم باستخدام الاعتمادات المتاحة.
                  </p>
                </div>
              )}
              
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowPlanManagementModal(false);
                    setPlanActionReason('');
                    setSelectedUser(null);
                  }}
                  className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  disabled={actionLoading}
                >
                  إلغاء
                </button>
                <button
                  onClick={handlePlanManagement}
                  disabled={actionLoading}
                  className={`px-4 py-2 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 ${
                    planAction === 'remove' 
                      ? 'bg-red-600 hover:bg-red-700' 
                      : planAction === 'suspend'
                      ? 'bg-yellow-600 hover:bg-yellow-700'
                      : 'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {actionLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      جاري المعالجة...
                    </>
                  ) : (
                    <>
                      {planAction === 'remove' && <StopCircle className="w-4 h-4" />}
                      {planAction === 'suspend' && <PauseCircle className="w-4 h-4" />}
                      {planAction === 'activate' && <PlayCircle className="w-4 h-4" />}
                      {planAction === 'suspend' ? 'تعليق الخطة' : planAction === 'remove' ? 'إزالة الخطة' : 'تفعيل الخطة'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* User Activity History Modal */}
      {showActivityModal && selectedUser && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="bg-gradient-to-l from-indigo-600 to-indigo-700 text-white p-6 rounded-t-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                    <span className="text-indigo-600 font-bold text-lg">
                      {selectedUser.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-bold">تاريخ نشاط المستخدم</h3>
                    <p className="text-indigo-100 text-sm">
                      {selectedUser.name} ({selectedUser.email})
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowActivityModal(false);
                    setSelectedUser(null);
                    setUserActivityData(null);
                  }}
                  className="text-white hover:text-indigo-200 p-2 rounded-lg hover:bg-indigo-600 transition-colors"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-hidden">
              {activityLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-gray-600">جاري تحميل تاريخ النشاط...</span>
                  </div>
                </div>
              ) : activityError ? (
                <div className="p-6">
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-center gap-3">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                    <span className="text-red-700">{activityError}</span>
                  </div>
                </div>
              ) : userActivityData ? (
                <div className="flex flex-col h-full">
                  {/* Activity Summary */}
                  <div className="p-6 bg-gray-50 border-b">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4">ملخص النشاط</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white rounded-lg p-4 text-center border">
                        <FileDown className="w-8 h-8 text-blue-500 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-gray-900">{userActivityData.summary.totalDownloads}</div>
                        <div className="text-sm text-gray-600">التحميلات</div>
                        <button 
                          onClick={() => {
                            if (selectedUser) {
                              window.open(`/admin/downloads?userId=${selectedUser.id}`, '_blank');
                            }
                          }}
                          className="mt-2 text-xs text-blue-600 hover:text-blue-800"
                        >
                          عرض التفاصيل →
                        </button>
                      </div>
                      <div className="bg-white rounded-lg p-4 text-center border">
                        <DollarSign className="w-8 h-8 text-green-500 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-gray-900">{userActivityData.summary.totalCreditTransactions}</div>
                        <div className="text-sm text-gray-600">معاملات الاعتمادات</div>
                      </div>
                      <div className="bg-white rounded-lg p-4 text-center border">
                        <Shield className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-gray-900">{userActivityData.summary.totalAdminActions}</div>
                        <div className="text-sm text-gray-600">الإجراءات الإدارية</div>
                      </div>
                      <div className="bg-white rounded-lg p-4 text-center border">
                        <ActivityIcon className="w-8 h-8 text-orange-500 mx-auto mb-2" />
                        <div className="text-2xl font-bold text-gray-900">{userActivityData.summary.totalActivities}</div>
                        <div className="text-sm text-gray-600">إجمالي الأنشطة</div>
                      </div>
                    </div>
                  </div>

                  {/* Activity Filters */}
                  <div className="p-6 bg-white border-b">
                    <div className="flex items-center gap-4">
                      <h5 className="text-md font-medium text-gray-900">فلتر النشاط:</h5>
                      <select
                        value={activityFilters.type}
                        onChange={(e) => {
                          const newFilters = { ...activityFilters, type: e.target.value, page: 1 };
                          setActivityFilters(newFilters);
                          if (selectedUser) {
                            fetchUserActivity(selectedUser.id);
                          }
                        }}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="all">جميع الأنشطة</option>
                        <option value="downloads">التحميلات فقط</option>
                        <option value="credits">معاملات الاعتمادات فقط</option>
                        <option value="admin">الإجراءات الإدارية فقط</option>
                      </select>
                      <select
                        value={activityFilters.limit}
                        onChange={(e) => {
                          const newFilters = { ...activityFilters, limit: parseInt(e.target.value), page: 1 };
                          setActivityFilters(newFilters);
                          if (selectedUser) {
                            fetchUserActivity(selectedUser.id);
                          }
                        }}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value={10}>10 نشاط</option>
                        <option value={20}>20 نشاط</option>
                        <option value={50}>50 نشاط</option>
                      </select>
                    </div>
                  </div>

                  {/* Activity List */}
                  <div className="flex-1 overflow-y-auto">
                    {userActivityData.activities.length === 0 ? (
                      <div className="text-center py-12">
                        <Clock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <h6 className="text-lg font-medium text-gray-900 mb-2">لا توجد أنشطة</h6>
                        <p className="text-gray-500">لم يتم العثور على أنشطة لهذا المستخدم مع الفلتر المحدد.</p>
                      </div>
                    ) : (
                      <div className="p-6 space-y-4">
                        {userActivityData.activities.map((activity: any) => {
                          const getActivityIcon = (type: string) => {
                            switch (type) {
                              case 'download':
                                return <FileDown className="w-5 h-5 text-blue-500" />;
                              case 'credit':
                                return <DollarSign className="w-5 h-5 text-green-500" />;
                              case 'admin':
                                return <Shield className="w-5 h-5 text-purple-500" />;
                              default:
                                return <ActivityIcon className="w-5 h-5 text-gray-500" />;
                            }
                          };

                          const getStatusBadge = (status: string, type: string) => {
                            if (type === 'download') {
                              switch (status) {
                                case 'COMPLETED':
                                  return <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">مكتمل</span>;
                                case 'FAILED':
                                  return <span className="px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">فاشل</span>;
                                case 'PENDING':
                                  return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">قيد المعالجة</span>;
                                default:
                                  return <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-medium rounded-full">{status}</span>;
                              }
                            } else if (type === 'credit') {
                              return status === 'COMPLETED' ? 
                                <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full">مكتمل</span> :
                                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">خصم</span>;
                            } else {
                              return <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">مكتمل</span>;
                            }
                          };

                          return (
                            <div key={activity.id} className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                              <div className="flex items-start gap-4">
                                <div className="flex-shrink-0 mt-1">
                                  {getActivityIcon(activity.type)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-2">
                                    <h6 className="text-sm font-medium text-gray-900 truncate">
                                      {activity.title}
                                    </h6>
                                    <div className="flex items-center gap-2">
                                      {getStatusBadge(activity.status, activity.type)}
                                      <span className="text-xs text-gray-500">
                                        {new Date(activity.createdAt).toLocaleString('en-US')}
                                      </span>
                                    </div>
                                  </div>
                                  <p className="text-sm text-gray-600 mb-3">{activity.description}</p>
                                  
                                  {/* Activity Details */}
                                  {activity.details && (
                                    <div className="bg-gray-50 rounded-md p-3">
                                      {activity.type === 'download' && (
                                        <div className="grid grid-cols-2 gap-3 text-xs">
                                          {activity.details.url && (
                                            <div>
                                              <span className="font-medium text-gray-700">الرابط:</span>
                                              <p className="text-gray-600 break-all">{activity.details.url}</p>
                                            </div>
                                          )}
                                          {activity.details.fileSize && (
                                            <div>
                                              <span className="font-medium text-gray-700">حجم الملف:</span>
                                              <p className="text-gray-600">{(activity.details.fileSize / (1024 * 1024)).toFixed(2)} ميجابايت</p>
                                            </div>
                                          )}
                                          {activity.details.duration && (
                                            <div>
                                              <span className="font-medium text-gray-700">المدة:</span>
                                              <p className="text-gray-600">{activity.details.duration} ثانية</p>
                                            </div>
                                          )}
                                          {activity.details.error && (
                                            <div className="col-span-2">
                                              <span className="font-medium text-red-700">الخطأ:</span>
                                              <p className="text-red-600">{activity.details.error}</p>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                      {activity.type === 'credit' && (
                                        <div className="text-xs">
                                          <span className="font-medium text-gray-700">المبلغ:</span>
                                          <span className={`ml-2 font-semibold ${
                                            activity.details.amount > 0 ? 'text-green-600' : 'text-red-600'
                                          }`}>
                                            {activity.details.amount > 0 ? '+' : ''}{activity.details.amount}
                                          </span>
                                          {activity.details.type && (
                                            <span className="ml-4">
                                              <span className="font-medium text-gray-700">النوع:</span>
                                              <span className="ml-1 text-gray-600">{activity.details.type}</span>
                                            </span>
                                          )}
                                        </div>
                                      )}
                                      {activity.type === 'admin' && (
                                        <div className="text-xs space-y-1">
                                          {activity.details.admin && (
                                            <div>
                                              <span className="font-medium text-gray-700">المدير:</span>
                                              <span className="ml-1 text-gray-600">
                                                {activity.details.admin.name} ({activity.details.admin.email})
                                              </span>
                                            </div>
                                          )}
                                          {activity.details.ipAddress && (
                                            <div>
                                              <span className="font-medium text-gray-700">عنوان IP:</span>
                                              <span className="ml-1 text-gray-600">{activity.details.ipAddress}</span>
                                            </div>
                                          )}
                                          {activity.details.details && (
                                            <div>
                                              <span className="font-medium text-gray-700">التفاصيل:</span>
                                              <p className="text-gray-600 mt-1">{activity.details.details}</p>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Pagination */}
                  {userActivityData.pagination.totalPages > 1 && (
                    <div className="p-6 bg-gray-50 border-t">
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-gray-700">
                          عرض {((userActivityData.pagination.page - 1) * userActivityData.pagination.limit) + 1} إلى{' '}
                          {Math.min(userActivityData.pagination.page * userActivityData.pagination.limit, userActivityData.pagination.total)}{' '}
                          من {userActivityData.pagination.total} نشاط
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              if (activityFilters.page > 1) {
                                const newFilters = { ...activityFilters, page: activityFilters.page - 1 };
                                setActivityFilters(newFilters);
                                if (selectedUser) {
                                  fetchUserActivity(selectedUser.id);
                                }
                              }
                            }}
                            disabled={activityFilters.page <= 1}
                            className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            السابق
                          </button>
                          <span className="px-3 py-2 text-sm text-gray-700">
                            {activityFilters.page} من {userActivityData.pagination.totalPages}
                          </span>
                          <button
                            onClick={() => {
                              if (activityFilters.page < userActivityData.pagination.totalPages) {
                                const newFilters = { ...activityFilters, page: activityFilters.page + 1 };
                                setActivityFilters(newFilters);
                                if (selectedUser) {
                                  fetchUserActivity(selectedUser.id);
                                }
                              }
                            }}
                            disabled={activityFilters.page >= userActivityData.pagination.totalPages}
                            className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            التالي
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
