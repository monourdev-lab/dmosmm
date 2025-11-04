"use client";

import { useEffect, useState } from 'react';
import { Plus, Edit3, Trash2, RefreshCw, Search, AlertCircle, AlertTriangle, CheckCircle, Info, Power, PowerOff, Calendar } from 'lucide-react';

export const dynamic = 'force-dynamic'

type NewsItem = {
  id: string;
  title: string;
  content: string;
  type: 'INFO' | 'WARNING' | 'SUCCESS' | 'ERROR' | 'MAINTENANCE' | 'UPDATE' | 'PROMOTION';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  publishAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  creator: { id: string; name: string; email: string };
};

type FormData = {
  title: string;
  content: string;
  type: NewsItem['type'];
  priority: NewsItem['priority'];
  publishAt: string;
  expiresAt: string;
  isActive: boolean;
};

export default function AdminNewsPage() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [filtered, setFiltered] = useState<NewsItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<NewsItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  const [formData, setFormData] = useState<FormData>({
    title: '',
    content: '',
    type: 'INFO',
    priority: 'MEDIUM',
    publishAt: '',
    expiresAt: '',
    isActive: true,
  });

  useEffect(() => { fetchNews(); }, []);
  useEffect(() => { applyFilters(); }, [items, searchTerm, statusFilter, typeFilter, priorityFilter]);

  const fetchNews = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('لا يوجد رمز مصادقة');
      const res = await fetch('/api/admin/news?limit=100', { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('فشل في الجلب');
      const result = await res.json();
      if (result.success) setItems(result.data.news);
      else throw new Error(result.error);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'فشل في تحميل الأخبار');
    } finally { setIsLoading(false); }
  };

  const applyFilters = () => {
    let list = [...items];
    if (searchTerm) list = list.filter(i => i.title.toLowerCase().includes(searchTerm.toLowerCase()) || i.content.toLowerCase().includes(searchTerm.toLowerCase()));
    const now = new Date();
    if (statusFilter !== 'all') {
      list = list.filter(i => {
        const p = i.publishAt ? new Date(i.publishAt) : null;
        const e = i.expiresAt ? new Date(i.expiresAt) : null;
        switch (statusFilter) {
          case 'active': return i.isActive && (!p || p <= now) && (!e || e > now);
          case 'inactive': return !i.isActive;
          case 'expired': return !!e && e <= now;
          case 'scheduled': return !!p && p > now;
          default: return true;
        }
      });
    }
    if (typeFilter !== 'all') list = list.filter(i => i.type === typeFilter);
    if (priorityFilter !== 'all') list = list.filter(i => i.priority === priorityFilter);
    setFiltered(list);
    setCurrentPage(1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('لا يوجد رمز مصادقة');
      const url = '/api/admin/news';
      const method = editing ? 'PUT' : 'POST';
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        ...formData,
        publishAt: formData.publishAt || new Date().toISOString(),
        expiresAt: formData.expiresAt || null,
      };
      const res = await fetch(url, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const result = await res.json();
      if (result.success) { await fetchNews(); resetForm(); alert(editing ? 'تم تحديث الخبر بنجاح!' : 'تم إنشاء الخبر بنجاح!'); }
      else throw new Error(result.error);
    } catch (e) { alert('فشل في حفظ الخبر: ' + (e instanceof Error ? e.message : 'Unknown error')); }
  };

  const handleDelete = async (id: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('لا يوجد رمز مصادقة');
      const res = await fetch(`/api/admin/news?id=${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      const result = await res.json();
      if (result.success) { await fetchNews(); setDeleteId(null); alert('تم حذف الخبر بنجاح!'); }
      else throw new Error(result.error);
    } catch (e) { alert('فشل في حذف الخبر: ' + (e instanceof Error ? e.message : 'Unknown error')); }
  };

  const handleToggleStatus = async (id: string, current: boolean) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('لا يوجد رمز مصادقة');
      const res = await fetch('/api/admin/news', { method: 'PUT', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ id, isActive: !current }) });
      const result = await res.json();
      if (result.success) { await fetchNews(); alert(`تم ${!current ? 'تفعيل' : 'إلغاء تفعيل'} الخبر!`); }
      else throw new Error(result.error);
    } catch (e) { alert('فشل في تغيير حالة الخبر: ' + (e instanceof Error ? e.message : 'Unknown error')); }
  };

  const resetForm = () => {
    setFormData({ title: '', content: '', type: 'INFO', priority: 'MEDIUM', publishAt: '', expiresAt: '', isActive: true });
    setShowForm(false);
    setEditing(null);
  };

  const startEdit = (item: NewsItem) => {
    setFormData({
      title: item.title,
      content: item.content,
      type: item.type,
      priority: item.priority,
      publishAt: item.publishAt ? new Date(item.publishAt).toISOString().slice(0, 16) : '',
      expiresAt: item.expiresAt ? new Date(item.expiresAt).toISOString().slice(0, 16) : '',
      isActive: item.isActive,
    });
    setEditing(item);
    setShowForm(true);
  };

  const getStatusLabel = (item: NewsItem) => {
    const now = new Date();
    const p = item.publishAt ? new Date(item.publishAt) : null;
    const e = item.expiresAt ? new Date(item.expiresAt) : null;
    if (!item.isActive) return { label: 'معطل', color: 'bg-gray-500' };
    if (e && e <= now) return { label: 'منتهي الصلاحية', color: 'bg-red-500' };
    if (p && p > now) return { label: 'مجدول', color: 'bg-blue-500' };
    return { label: 'نشط', color: 'bg-green-500' };
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'ERROR': return <AlertCircle className="w-4 h-4" />;
      case 'WARNING': return <AlertTriangle className="w-4 h-4" />;
      case 'SUCCESS': return <CheckCircle className="w-4 h-4" />;
      case 'MAINTENANCE': return <Info className="w-4 h-4" />;
      case 'UPDATE': return <RefreshCw className="w-4 h-4" />;
      case 'PROMOTION': return <Info className="w-4 h-4" />;
      default: return <Info className="w-4 h-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT': return 'text-red-700 bg-red-50';
      case 'HIGH': return 'text-red-600 bg-red-50';
      case 'MEDIUM': return 'text-yellow-600 bg-yellow-50';
      case 'LOW': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const pageItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="mr-3 text-gray-600 dark:text-gray-300">جاري تحميل الأخبار...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">الأخبار والتحديثات</h1>
          <p className="text-gray-600 dark:text-gray-400">إنشاء وإدارة أخبار المنصة</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={fetchNews} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center gap-2 text-gray-900 dark:text-gray-100">
            <RefreshCw className="w-4 h-4" /> تحديث
          </button>
          <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 flex items-center gap-2">
            <Plus className="w-4 h-4" /> إنشاء خبر جديد
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{items.length}</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">إجمالي الأخبار</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">{items.filter(i => {
            const now = new Date();
            const p = i.publishAt ? new Date(i.publishAt) : null;
            const e = i.expiresAt ? new Date(i.expiresAt) : null;
            return i.isActive && (!p || p <= now) && (!e || e > now);
          }).length}</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">نشطة الآن</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{items.filter(i => {
            const p = i.publishAt ? new Date(i.publishAt) : null;
            return p && p > new Date();
          }).length}</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">مجدولة</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="text-2xl font-bold text-red-600 dark:text-red-400">{items.filter(i => {
            const e = i.expiresAt ? new Date(i.expiresAt) : null;
            return e && e <= new Date();
          }).length}</div>
          <div className="text-sm text-gray-600 dark:text-gray-400">منتهية الصلاحية</div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="relative">
            <Search className="absolute right-3 top-3 h-4 w-4 text-gray-400 dark:text-gray-500" />
            <input type="text" placeholder="البحث في الأخبار..." className="w-full pr-10 p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
          </div>
          <select className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="all">جميع الحالات</option>
            <option value="active">نشطة</option>
            <option value="inactive">معطلة</option>
            <option value="scheduled">مجدولة</option>
            <option value="expired">منتهية الصلاحية</option>
          </select>
          <select className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">جميع الأنواع</option>
            <option value="INFO">معلومات</option>
            <option value="WARNING">تحذير</option>
            <option value="SUCCESS">نجاح</option>
            <option value="ERROR">خطأ</option>
            <option value="MAINTENANCE">صيانة</option>
            <option value="UPDATE">تحديث</option>
            <option value="PROMOTION">عرض ترويجي</option>
          </select>
          <select className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)}>
            <option value="all">جميع الأولويات</option>
            <option value="URGENT">طارئة</option>
            <option value="HIGH">عالية</option>
            <option value="MEDIUM">متوسطة</option>
            <option value="LOW">منخفضة</option>
          </select>
          <button onClick={() => { setSearchTerm(''); setStatusFilter('all'); setTypeFilter('all'); setPriorityFilter('all'); }} className="px-4 py-2 text-gray-600 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">مسح الفلاتر</button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">العنوان</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">النوع</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">الأولوية</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">الحالة</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">التواريخ</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {pageItems.map(item => {
                const status = getStatusLabel(item);
                return (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900 dark:text-gray-100">{item.title}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">{item.content}</div>
                      <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">بواسطة: {item.creator.name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">{getTypeIcon(item.type)} <span className="text-sm">{item.type}</span></div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getPriorityColor(item.priority)}`}>{item.priority}</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 text-xs font-medium text-white rounded-full ${status.color}`}>{status.label}</span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                      <div>
                        <div>إنشاء: {new Date(item.createdAt).toLocaleDateString('ar-SA')}</div>
                        {item.publishAt && (<div>نشر: {new Date(item.publishAt).toLocaleDateString('ar-SA')}</div>)}
                        {item.expiresAt && (<div>انتهاء: {new Date(item.expiresAt).toLocaleDateString('ar-SA')}</div>)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button onClick={() => handleToggleStatus(item.id, item.isActive)} className={`p-2 rounded-lg ${item.isActive ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20' : 'text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20'}`} title={item.isActive ? 'إلغاء التفعيل' : 'تفعيل'}>
                          {item.isActive ? <PowerOff className="w-4 h-4" /> : <Power className="w-4 h-4" />}
                        </button>
                        <button onClick={() => startEdit(item)} className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg" title="تعديل">
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteId(item.id)} className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg" title="حذف">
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
        {totalPages > 1 && (
          <div className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <div className="text-sm text-gray-700 dark:text-gray-300">عرض {(currentPage - 1) * itemsPerPage + 1} إلى {Math.min(currentPage * itemsPerPage, filtered.length)} من {filtered.length} خبر</div>
            <div className="flex items-center gap-2">
              <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700">السابق</button>
              <span className="px-3 py-2 text-gray-700 dark:text-gray-300">{currentPage} من {totalPages}</span>
              <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-3 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg disabled:opacity-50 hover:bg-gray-50 dark:hover:bg-gray-700">التالي</button>
            </div>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-gray-900 dark:text-gray-100">{editing ? 'تعديل الخبر' : 'إنشاء خبر جديد'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">العنوان</label>
                <input type="text" required className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">المحتوى</label>
                <textarea required rows={4} className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-blue-500" value={formData.content} onChange={e => setFormData({ ...formData, content: e.target.value })} />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">النوع</label>
                  <select className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value as FormData['type'] })}>
                    <option value="INFO">معلومات</option>
                    <option value="WARNING">تحذير</option>
                    <option value="SUCCESS">نجاح</option>
                    <option value="ERROR">خطأ</option>
                    <option value="MAINTENANCE">صيانة</option>
                    <option value="UPDATE">تحديث</option>
                    <option value="PROMOTION">عرض ترويجي</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">الأولوية</label>
                  <select className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={formData.priority} onChange={e => setFormData({ ...formData, priority: e.target.value as FormData['priority'] })}>
                    <option value="LOW">منخفضة</option>
                    <option value="MEDIUM">متوسطة</option>
                    <option value="HIGH">عالية</option>
                    <option value="URGENT">طارئة</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">تاريخ النشر</label>
                  <div className="relative">
                    <Calendar className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                    <input type="datetime-local" className="w-full p-3 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={formData.publishAt} onChange={e => setFormData({ ...formData, publishAt: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">تاريخ الانتهاء</label>
                  <div className="relative">
                    <Calendar className="absolute right-3 top-3 h-4 w-4 text-gray-400" />
                    <input type="datetime-local" className="w-full p-3 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100" value={formData.expiresAt} onChange={e => setFormData({ ...formData, expiresAt: e.target.value })} />
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input id="isActive" type="checkbox" checked={formData.isActive} onChange={e => setFormData({ ...formData, isActive: e.target.checked })} />
                <label htmlFor="isActive" className="text-gray-700 dark:text-gray-300">نشط</label>
              </div>
              <div className="flex items-center justify-end gap-3">
                <button type="button" onClick={resetForm} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">إلغاء</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 dark:bg-blue-700 text-white rounded-lg hover:bg-blue-700">{editing ? 'تحديث' : 'إنشاء'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-3">تأكيد الحذف</h3>
            <p className="text-gray-700 dark:text-gray-300 mb-6">هل أنت متأكد من حذف هذا الخبر؟ لا يمكن التراجع.</p>
            <div className="flex items-center justify-end gap-3">
              <button onClick={() => setDeleteId(null)} className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">إلغاء</button>
              <button onClick={() => handleDelete(deleteId!)} className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">حذف</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}