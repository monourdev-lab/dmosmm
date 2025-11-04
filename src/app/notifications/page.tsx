"use client";

import { useState, useMemo, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { Bell, Search, Filter, Check, CheckCheck, Trash2, ArrowLeft, Settings } from 'lucide-react';
import { useNotifications, Notification } from '@/hooks/useNotifications';
import { formatDistanceToNow, format } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { UserCreditsProvider } from '@/contexts/UserCreditsContext';
import { UserPlansProvider } from '@/contexts/UserPlansContext';
import { UserSitePermissionsProvider } from '@/contexts/UserSitePermissionsContext';

interface NotificationCardProps {
  notification: Notification;
  locale: string;
  onMarkAsRead: (id: string, isRead: boolean) => void;
  onDelete: (id: string) => void;
}

function NotificationCard({ notification, locale, onMarkAsRead, onDelete }: NotificationCardProps) {
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'border-l-red-500 bg-red-50';
      case 'high': return 'border-l-orange-500 bg-orange-50';
      case 'normal': return 'border-l-blue-500 bg-blue-50';
      case 'low': return 'border-l-gray-500 bg-gray-50';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  const getPriorityText = (priority: string) => {
    const translations = {
      urgent: { en: 'Urgent', ar: 'عاجل' },
      high: { en: 'High', ar: 'مهم' },
      normal: { en: 'Normal', ar: 'عادي' },
      low: { en: 'Low', ar: 'منخفض' },
    };
    return translations[priority as keyof typeof translations]?.[locale as 'en' | 'ar'] || priority;
  };

  const timeAgo = formatDistanceToNow(
    new Date(notification.createdAt), 
    { 
      addSuffix: true, 
      locale: locale === 'ar' ? ar : enUS 
    }
  );

  const fullDate = format(
    new Date(notification.createdAt),
    'PPP p',
    { locale: locale === 'ar' ? ar : enUS }
  );

  const handleClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id, true);
    }
    
    if (notification.actionUrl) {
      window.open(notification.actionUrl, '_blank');
    }
  };

  return (
    <div 
      className={`
        border-l-4 p-6 rounded-lg shadow-sm hover:shadow-md transition-all duration-200
        ${getPriorityColor(notification.priority)}
        ${!notification.isRead ? 'bg-white dark:bg-gray-800' : 'bg-gray-50 dark:bg-gray-900 opacity-90'}
        ${notification.actionUrl ? 'cursor-pointer' : ''}
      `}
      onClick={notification.actionUrl ? handleClick : undefined}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-2">
            {notification.imageUrl && (
              <img 
                src={notification.imageUrl} 
                alt="" 
                className="w-10 h-10 rounded-full object-cover"
              />
            )}
            
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2 py-1 text-xs rounded-full ${
                notification.priority === 'urgent' ? 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-300' :
                notification.priority === 'high' ? 'bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-300' :
                notification.priority === 'normal' ? 'bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-300' :
                'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200'
              }`}>
                {getPriorityText(notification.priority)}
              </span>
              
              <span className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-full">
                {notification.type}
              </span>
              
              {!notification.isRead && (
                <span className="px-2 py-1 text-xs bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-300 rounded-full">
                  {locale === 'ar' ? 'جديد' : 'New'}
                </span>
              )}
            </div>
          </div>
          
          <h3 className={`font-semibold text-lg mb-2 ${!notification.isRead ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-200'}`}>
            {locale === 'ar' ? notification.titleAr : notification.title}
          </h3>
          
          <p className={`text-sm mb-3 leading-relaxed ${!notification.isRead ? 'text-gray-700 dark:text-gray-300' : 'text-gray-600 dark:text-gray-400'}`}>
            {locale === 'ar' ? notification.messageAr : notification.message}
          </p>
          
          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
            <span title={fullDate}>{timeAgo}</span>
            {notification.expiresAt && (
              <span className="text-orange-600 dark:text-orange-400">
                {locale === 'ar' ? 'ينتهي في' : 'Expires'} {formatDistanceToNow(new Date(notification.expiresAt), { locale: locale === 'ar' ? ar : enUS })}
              </span>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMarkAsRead(notification.id, !notification.isRead);
            }}
            className="p-2 hover:bg-white/50 dark:hover:bg-gray-700 rounded-full text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
            title={notification.isRead ? "Mark as unread" : "Mark as read"}
          >
            {notification.isRead ? <Check size={16} /> : <CheckCheck size={16} />}
          </button>
          
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="p-2 hover:bg-white/50 dark:hover:bg-gray-700 rounded-full text-gray-500 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            title="Delete notification"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function NotificationsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations('notifications');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'unread' | 'read'>('all');
  const [filterPriority, setFilterPriority] = useState<'all' | 'urgent' | 'high' | 'normal' | 'low'>('all');
  const [selectedNotifications, setSelectedNotifications] = useState<string[]>([]);

  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    isConnected,
    markAsRead,
    deleteNotification,
    markAllAsRead,
    deleteAllRead,
    fetchNotifications,
  } = useNotifications();

  // Filter and search notifications
  const filteredNotifications = useMemo(() => {
    return notifications.filter(notification => {
      // Search filter
      const matchesSearch = searchQuery === '' || 
        (locale === 'ar' ? notification.titleAr : notification.title).toLowerCase().includes(searchQuery.toLowerCase()) ||
        (locale === 'ar' ? notification.messageAr : notification.message).toLowerCase().includes(searchQuery.toLowerCase());

      // Type filter
      const matchesType = filterType === 'all' || 
        (filterType === 'unread' && !notification.isRead) ||
        (filterType === 'read' && notification.isRead);

      // Priority filter
      const matchesPriority = filterPriority === 'all' || notification.priority === filterPriority;

      return matchesSearch && matchesType && matchesPriority;
    });
  }, [notifications, searchQuery, filterType, filterPriority, locale]);

  const handleSelectAll = () => {
    if (selectedNotifications.length === filteredNotifications.length) {
      setSelectedNotifications([]);
    } else {
      setSelectedNotifications(filteredNotifications.map(n => n.id));
    }
  };

  const handleBulkMarkAsRead = async () => {
    for (const id of selectedNotifications) {
      await markAsRead(id, true);
    }
    setSelectedNotifications([]);
  };

  const handleBulkDelete = async () => {
    for (const id of selectedNotifications) {
      await deleteNotification(id);
    }
    setSelectedNotifications([]);
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace('/login');
    }
  }, [status, router]);

  if (status === 'loading' || status === 'unauthenticated') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <UserCreditsProvider>
      <UserPlansProvider>
        <UserSitePermissionsProvider>
          <DashboardLayout>
            <div className="max-w-4xl mx-auto p-2 sm:p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Link 
              href="/dashboard"
              className="p-2 hover:bg-white dark:hover:bg-gray-800 rounded-full transition-colors"
            >
              <ArrowLeft size={20} className="text-gray-600 dark:text-gray-300" />
            </Link>
            
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
                <Bell size={28} />
                {locale === 'ar' ? 'الإشعارات' : 'Notifications'}
              </h1>
              
              <div className="flex items-center gap-4 mt-2">
                <p className="text-gray-600 dark:text-gray-300">
                  {locale === 'ar' 
                    ? `${notifications.length} إشعار إجمالي، ${unreadCount} غير مقروء`
                    : `${notifications.length} total, ${unreadCount} unread`
                  }
                </p>
                
                <div className={`flex items-center gap-2 text-sm ${
                  isConnected ? 'text-green-600' : 'text-red-600'
                }`}>
                  <div className={`w-2 h-2 rounded-full ${
                    isConnected ? 'bg-green-500' : 'bg-red-500'
                  }`} />
                  {isConnected ? 
                    (locale === 'ar' ? 'متصل' : 'Connected') : 
                    (locale === 'ar' ? 'غير متصل' : 'Disconnected')
                  }
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6 border border-transparent dark:border-gray-700">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <div className="relative">
                <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" />
                <input
                  type="text"
                  placeholder={locale === 'ar' ? 'البحث في الإشعارات...' : 'Search notifications...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-900 dark:text-gray-100 placeholder:dark:text-gray-400"
                />
              </div>
            </div>
            
            {/* Filters */}
            <div className="flex gap-3">
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-900 dark:text-gray-100"
              >
                <option value="all">{locale === 'ar' ? 'الكل' : 'All'}</option>
                <option value="unread">{locale === 'ar' ? 'غير مقروء' : 'Unread'}</option>
                <option value="read">{locale === 'ar' ? 'مقروء' : 'Read'}</option>
              </select>
              
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-900 dark:text-gray-100"
              >
                <option value="all">{locale === 'ar' ? 'جميع الأولويات' : 'All Priorities'}</option>
                <option value="urgent">{locale === 'ar' ? 'عاجل' : 'Urgent'}</option>
                <option value="high">{locale === 'ar' ? 'مهم' : 'High'}</option>
                <option value="normal">{locale === 'ar' ? 'عادي' : 'Normal'}</option>
                <option value="low">{locale === 'ar' ? 'منخفض' : 'Low'}</option>
              </select>
            </div>
          </div>

          {/* Bulk Actions */}
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={selectedNotifications.length === filteredNotifications.length && filteredNotifications.length > 0}
                onChange={handleSelectAll}
                className="rounded border-gray-300 dark:border-gray-700 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-600 dark:text-gray-300">
                {locale === 'ar' ? 'تحديد الكل' : 'Select All'}
                {selectedNotifications.length > 0 && ` (${selectedNotifications.length})`}
              </span>
            </div>
            
            <div className="flex gap-2">
              {selectedNotifications.length > 0 && (
                <>
                  <button
                    onClick={handleBulkMarkAsRead}
                    className="flex items-center gap-2 px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 rounded hover:bg-blue-200 dark:hover:bg-blue-900/30 transition-colors"
                  >
                    <CheckCheck size={14} />
                    {locale === 'ar' ? 'تعيين كمقروء' : 'Mark as Read'}
                  </button>
                  
                  <button
                    onClick={handleBulkDelete}
                    className="flex items-center gap-2 px-3 py-1 text-sm bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors"
                  >
                    <Trash2 size={14} />
                    {locale === 'ar' ? 'حذف' : 'Delete'}
                  </button>
                </>
              )}
              
              <button
                onClick={markAllAsRead}
                disabled={unreadCount === 0}
                className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
              >
                <CheckCheck size={14} />
                {locale === 'ar' ? 'قراءة الكل' : 'Mark All Read'}
              </button>
              
              <button
                onClick={deleteAllRead}
                disabled={notifications.filter(n => n.isRead).length === 0}
                className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
              >
                <Trash2 size={14} />
                {locale === 'ar' ? 'حذف المقروءة' : 'Delete Read'}
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <p className="text-red-700 dark:text-red-300">{error}</p>
            <button
              onClick={() => fetchNotifications()}
              className="text-sm text-red-800 dark:text-red-300 hover:underline mt-2"
            >
              {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
            </button>
          </div>
        )}

        {/* Notifications List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-500 dark:text-gray-400">
                {locale === 'ar' ? 'جاري تحميل الإشعارات...' : 'Loading notifications...'}
              </p>
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="text-center py-12">
              <Bell size={48} className="text-gray-400 dark:text-gray-500 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                {locale === 'ar' ? 'لا توجد إشعارات' : 'No notifications'}
              </h3>
              <p className="text-gray-600 dark:text-gray-300">
                {searchQuery || filterType !== 'all' || filterPriority !== 'all' 
                  ? (locale === 'ar' ? 'لم يتم العثور على إشعارات تطابق البحث أو المرشحات' : 'No notifications match your search or filters')
                  : (locale === 'ar' ? 'ستظهر الإشعارات الجديدة هنا' : 'New notifications will appear here')
                }
              </p>
            </div>
          ) : (
            filteredNotifications.map((notification) => (
              <div key={notification.id} className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selectedNotifications.includes(notification.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setSelectedNotifications(prev => [...prev, notification.id]);
                    } else {
                      setSelectedNotifications(prev => prev.filter(id => id !== notification.id));
                    }
                  }}
                  className="mt-6 rounded border-gray-300 dark:border-gray-700 text-blue-600 focus:ring-blue-500"
                />
                
                <div className="flex-1">
                  <NotificationCard
                    notification={notification}
                    locale={locale}
                    onMarkAsRead={markAsRead}
                    onDelete={deleteNotification}
                  />
                </div>
              </div>
            ))
          )}
        </div>
            </div>
          </DashboardLayout>
        </UserSitePermissionsProvider>
      </UserPlansProvider>
    </UserCreditsProvider>
  );
}
