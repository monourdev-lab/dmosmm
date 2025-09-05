'use client';

import { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit3, 
  Trash2, 
  Eye, 
  Calendar,
  Clock,
  Users,
  Filter,
  Search,
  AlertCircle,
  Info,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Download,
  MoreHorizontal,
  Power,
  PowerOff
} from 'lucide-react';

interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR' | 'SYSTEM';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  targetRole: string | null;
  publishAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    name: string;
    email: string;
  };
}

interface AnnouncementFormData {
  title: string;
  content: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR' | 'SYSTEM';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  targetRole: string;
  publishAt: string;
  expiresAt: string;
  isActive: boolean;
}

export default function AnnouncementsManagementPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [filteredAnnouncements, setFilteredAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  
  // Filters and Search
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // all, active, inactive, expired, scheduled
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  // Form State
  const [formData, setFormData] = useState<AnnouncementFormData>({
    title: '',
    content: '',
    type: 'INFO',
    priority: 'MEDIUM',
    targetRole: 'all',
    publishAt: '',
    expiresAt: '',
    isActive: true
  });

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [announcements, searchTerm, statusFilter, typeFilter, priorityFilter]);

  const fetchAnnouncements = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('No auth token');

      const response = await fetch('/api/admin/announcements?limit=100', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) throw new Error('Failed to fetch');

      const result = await response.json();
      if (result.success) {
        setAnnouncements(result.data.announcements);
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to load announcements');
    } finally {
      setIsLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...announcements];

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(a => 
        a.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        a.content.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    const now = new Date();
    if (statusFilter !== 'all') {
      filtered = filtered.filter(a => {
        const publishDate = a.publishAt ? new Date(a.publishAt) : null;
        const expiryDate = a.expiresAt ? new Date(a.expiresAt) : null;
        
        switch (statusFilter) {
          case 'active':
            return a.isActive && 
                   (!publishDate || publishDate <= now) && 
                   (!expiryDate || expiryDate > now);
          case 'inactive':
            return !a.isActive;
          case 'expired':
            return expiryDate && expiryDate <= now;
          case 'scheduled':
            return publishDate && publishDate > now;
          default:
            return true;
        }
      });
    }

    // Type filter
    if (typeFilter !== 'all') {
      filtered = filtered.filter(a => a.type === typeFilter);
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      filtered = filtered.filter(a => a.priority === priorityFilter);
    }

    setFilteredAnnouncements(filtered);
    setCurrentPage(1); // Reset to first page when filtering
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('No auth token');

      const url = editingAnnouncement 
        ? `/api/admin/announcements/${editingAnnouncement.id}`
        : '/api/admin/announcements';
      
      const method = editingAnnouncement ? 'PUT' : 'POST';

      const payload = {
        ...formData,
        targetRole: formData.targetRole === 'all' ? null : formData.targetRole,
        publishAt: formData.publishAt || null,
        expiresAt: formData.expiresAt || null,
        ...(editingAnnouncement && { id: editingAnnouncement.id })
      };

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();
      if (result.success) {
        await fetchAnnouncements();
        resetForm();
        alert(editingAnnouncement ? 'تم تحديث الإعلان بنجاح!' : 'تم إنشاء الإعلان بنجاح!');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      alert('فشل في حفظ الإعلان: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('No auth token');

      const response = await fetch(`/api/admin/announcements?id=${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const result = await response.json();
      if (result.success) {
        await fetchAnnouncements();
        setDeleteConfirm(null);
        alert('تم حذف الإعلان بنجاح!');
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      alert('فشل في حذف الإعلان: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: boolean) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('No auth token');

      const response = await fetch('/api/admin/announcements', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          id,
          isActive: !currentStatus
        })
      });

      const result = await response.json();
      if (result.success) {
        await fetchAnnouncements();
        alert(`تم ${!currentStatus ? 'تفعيل' : 'إلغاء تفعيل'} الإعلان!`);
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      alert('فشل في تغيير حالة الإعلان: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      content: '',
      type: 'INFO',
      priority: 'MEDIUM',
      targetRole: 'all',
      publishAt: '',
      expiresAt: '',
      isActive: true
    });
    setShowCreateForm(false);
    setEditingAnnouncement(null);
  };

  const startEdit = (announcement: Announcement) => {
    setFormData({
      title: announcement.title,
      content: announcement.content,
      type: announcement.type,
      priority: announcement.priority,
      targetRole: announcement.targetRole || 'all',
      publishAt: announcement.publishAt ? new Date(announcement.publishAt).toISOString().slice(0, 16) : '',
      expiresAt: announcement.expiresAt ? new Date(announcement.expiresAt).toISOString().slice(0, 16) : '',
      isActive: announcement.isActive
    });
    setEditingAnnouncement(announcement);
    setShowCreateForm(true);
  };

  const getStatusLabel = (announcement: Announcement) => {
    const now = new Date();
    const publishDate = announcement.publishAt ? new Date(announcement.publishAt) : null;
    const expiryDate = announcement.expiresAt ? new Date(announcement.expiresAt) : null;

    if (!announcement.isActive) return { label: 'معطل', color: 'bg-gray-500' };
    if (expiryDate && expiryDate <= now) return { label: 'منتهي الصلاحية', color: 'bg-red-500' };
    if (publishDate && publishDate > now) return { label: 'مجدول', color: 'bg-blue-500' };
    return { label: 'نشط', color: 'bg-green-500' };
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'ERROR': return <AlertCircle className="w-4 h-4" />;
      case 'WARNING': return <AlertTriangle className="w-4 h-4" />;
      case 'SUCCESS': return <CheckCircle className="w-4 h-4" />;
      case 'SYSTEM': return <Info className="w-4 h-4" />;
      default: return <Info className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'HIGH': return 'text-red-600 bg-red-50';
      case 'MEDIUM': return 'text-yellow-600 bg-yellow-50';
      case 'LOW': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  // Pagination
  const totalPages = Math.ceil(filteredAnnouncements.length / itemsPerPage);
  const paginatedAnnouncements = filteredAnnouncements.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="mr-3 text-gray-600 dark:text-gray-300">جاري تحميل الإعلانات...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">إدارة الإعلانات</h1>
          <p className="text-gray-600 dark:text-gray-400 transition-colors">إنشاء وإدارة إعلانات النظام</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={fetchAnnouncements}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 transition-colors text-gray-900 dark:text-gray-100"
          >
            <RefreshCw className="w-4 h-4" />
            تحديث
          </button>
          <button
            onClick={() => setShowCreateForm(true)}
            className="px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            إنشاء إعلان جديد
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 transition-colors">
            {announcements.length}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400 transition-colors">إجمالي الإعلانات</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400 transition-colors">
            {announcements.filter(a => {
              const now = new Date();
              const publishDate = a.publishAt ? new Date(a.publishAt) : null;
              const expiryDate = a.expiresAt ? new Date(a.expiresAt) : null;
              return a.isActive && (!publishDate || publishDate <= now) && (!expiryDate || expiryDate > now);
            }).length}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400 transition-colors">نشطة الآن</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
          <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 transition-colors">
            {announcements.filter(a => {
              const publishDate = a.publishAt ? new Date(a.publishAt) : null;
              return publishDate && publishDate > new Date();
            }).length}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400 transition-colors">مجدولة</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
          <div className="text-2xl font-bold text-red-600 dark:text-red-400 transition-colors">
            {announcements.filter(a => {
              const expiryDate = a.expiresAt ? new Date(a.expiresAt) : null;
              return expiryDate && expiryDate <= new Date();
            }).length}
          </div>
          <div className="text-sm text-gray-600 dark:text-gray-400 transition-colors">منتهية الصلاحية</div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute right-3 top-3 h-4 w-4 text-gray-400 dark:text-gray-500 transition-colors" />
            <input
              type="text"
              placeholder="البحث في الإعلانات..."
              className="w-full pr-10 p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 transition-colors"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          {/* Status Filter */}
          <select
            className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">جميع الحالات</option>
            <option value="active">نشطة</option>
            <option value="inactive">معطلة</option>
            <option value="scheduled">مجدولة</option>
            <option value="expired">منتهية الصلاحية</option>
          </select>

          {/* Type Filter */}
          <select
            className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">جميع الأنواع</option>
            <option value="INFO">معلومات</option>
            <option value="WARNING">تحذير</option>
            <option value="SUCCESS">نجاح</option>
            <option value="ERROR">خطأ</option>
            <option value="SYSTEM">نظام</option>
          </select>

          {/* Priority Filter */}
          <select
            className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="all">جميع الأولويات</option>
            <option value="HIGH">عالية</option>
            <option value="MEDIUM">متوسطة</option>
            <option value="LOW">منخفضة</option>
          </select>

          {/* Clear Filters */}
          <button
            onClick={() => {
              setSearchTerm('');
              setStatusFilter('all');
              setTypeFilter('all');
              setPriorityFilter('all');
            }}
            className="px-4 py-2 text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
          >
            مسح الفلاتر
          </button>
        </div>
      </div>

      {/* Announcements Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase transition-colors">العنوان</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase transition-colors">النوع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase transition-colors">الأولوية</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase transition-colors">الحالة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase transition-colors">التاريخ</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase transition-colors">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700 transition-colors">
              {paginatedAnnouncements.map((announcement) => {
                const status = getStatusLabel(announcement);
                return (
                  <tr key={announcement.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-gray-100 transition-colors">{announcement.title}</div>
                        <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs transition-colors">
                          {announcement.content}
                        </div>
                        <div className="text-xs text-gray-400 dark:text-gray-500 mt-1 transition-colors">
                          بواسطة: {announcement.creator.name}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300 transition-colors">
                        {getTypeIcon(announcement.type)}
                        <span className="text-sm">{announcement.type}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(announcement.priority)}`}>
                        {announcement.priority === 'HIGH' ? 'عالية' : 
                         announcement.priority === 'MEDIUM' ? 'متوسطة' : 'منخفضة'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium text-white rounded-full ${status.color}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 transition-colors">
                      <div>
                        <div>إنشاء: {new Date(announcement.createdAt).toLocaleDateString('ar-SA')}</div>
                        {announcement.publishAt && (
                          <div>نشر: {new Date(announcement.publishAt).toLocaleDateString('ar-SA')}</div>
                        )}
                        {announcement.expiresAt && (
                          <div>انتهاء: {new Date(announcement.expiresAt).toLocaleDateString('ar-SA')}</div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleToggleStatus(announcement.id, announcement.isActive)}
                          className={`p-2 rounded-lg transition-colors ${
                            announcement.isActive 
                              ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20' 
                              : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'
                          }`}
                          title={announcement.isActive ? 'إلغاء التفعيل' : 'تفعيل'}
                        >
                          {announcement.isActive ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => startEdit(announcement)}
                          className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          title="تعديل"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(announcement.id)}
                          className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                          title="حذف"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between transition-colors">
            <div className="text-sm text-gray-700 dark:text-gray-300 transition-colors">
              عرض {(currentPage - 1) * itemsPerPage + 1} إلى {Math.min(currentPage * itemsPerPage, filteredAnnouncements.length)} من {filteredAnnouncements.length} إعلان
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                السابق
              </button>
              <span className="px-3 py-2 text-gray-700 dark:text-gray-300 transition-colors">
                {currentPage} من {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                التالي
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Form Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto transition-colors">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100 transition-colors">
              {editingAnnouncement ? 'تعديل الإعلان' : 'إنشاء إعلان جديد'}
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 transition-colors">العنوان</label>
                <input
                  type="text"
                  required
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={formData.title}
                  onChange={(e) => setFormData({...formData, title: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 transition-colors">المحتوى</label>
                <textarea
                  required
                  rows={4}
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={formData.content}
                  onChange={(e) => setFormData({...formData, content: e.target.value})}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 transition-colors">النوع</label>
                  <select
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                  >
                    <option value="INFO">معلومات</option>
                    <option value="WARNING">تحذير</option>
                    <option value="SUCCESS">نجاح</option>
                    <option value="ERROR">خطأ</option>
                    <option value="SYSTEM">نظام</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 transition-colors">الأولوية</label>
                  <select
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={formData.priority}
                    onChange={(e) => setFormData({...formData, priority: e.target.value as any})}
                  >
                    <option value="HIGH">عالية</option>
                    <option value="MEDIUM">متوسطة</option>
                    <option value="LOW">منخفضة</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 transition-colors">الجمهور المستهدف</label>
                  <select
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={formData.targetRole}
                    onChange={(e) => setFormData({...formData, targetRole: e.target.value})}
                  >
                    <option value="all">جميع المستخدمين</option>
                    <option value="USER">المستخدمين فقط</option>
                    <option value="ADMIN">المدراء فقط</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 transition-colors">تاريخ النشر (اختياري)</label>
                  <input
                    type="datetime-local"
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={formData.publishAt}
                    onChange={(e) => setFormData({...formData, publishAt: e.target.value})}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 transition-colors">تاريخ انتهاء الصلاحية (اختياري)</label>
                  <input
                    type="datetime-local"
                    className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 transition-colors focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={formData.expiresAt}
                    onChange={(e) => setFormData({...formData, expiresAt: e.target.value})}
                  />
                </div>
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="isActive"
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600 rounded transition-colors"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                />
                <label htmlFor="isActive" className="mr-2 text-sm text-gray-700 dark:text-gray-300 transition-colors">
                  تفعيل الإعلان
                </label>
              </div>

              <div className="flex items-center gap-3 pt-4">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 transition-colors"
                >
                  {editingAnnouncement ? 'تحديث' : 'إنشاء'}
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full transition-colors">
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-4 transition-colors">تأكيد الحذف</h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6 transition-colors">
              هل أنت متأكد من حذف هذا الإعلان؟ لا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="px-4 py-2 bg-red-600 dark:bg-red-700 text-white rounded-lg hover:bg-red-700 dark:hover:bg-red-600 transition-colors"
              >
                حذف
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-center gap-3 transition-colors">
          <AlertCircle className="w-5 h-5 text-red-500 dark:text-red-400 transition-colors" />
          <span className="text-red-700 dark:text-red-300 transition-colors">{error}</span>
        </div>
      )}
    </div>
  );
}
