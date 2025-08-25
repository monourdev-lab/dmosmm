'use client';

import { useState, useRef, useEffect } from 'react';
import { useLocale } from 'next-intl';
import { Bell, X, Check, CheckCheck, Trash2, Settings } from 'lucide-react';
import { useNotifications, Notification } from '@/hooks/useNotifications';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';

interface NotificationItemProps {
  notification: Notification;
  locale: string;
  onMarkAsRead: (id: string, isRead: boolean) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

function NotificationItem({ 
  notification, 
  locale, 
  onMarkAsRead, 
  onDelete,
  onClose 
}: NotificationItemProps) {
  const handleClick = () => {
    if (!notification.isRead) {
      onMarkAsRead(notification.id, true);
    }
    
    if (notification.actionUrl) {
      window.location.href = notification.actionUrl;
      onClose();
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'border-l-red-500 bg-red-50';
      case 'high': return 'border-l-orange-500 bg-orange-50';
      case 'normal': return 'border-l-blue-500 bg-blue-50';
      case 'low': return 'border-l-gray-500 bg-gray-50';
      default: return 'border-l-gray-500 bg-gray-50';
    }
  };

  const timeAgo = formatDistanceToNow(
    new Date(notification.createdAt), 
    { 
      addSuffix: true, 
      locale: locale === 'ar' ? ar : enUS 
    }
  );

  return (
    <div 
      className={`
        border-l-4 p-4 hover:bg-gray-100 transition-colors cursor-pointer
        ${getPriorityColor(notification.priority)}
        ${!notification.isRead ? 'bg-white' : 'bg-gray-50 opacity-75'}
      `}
      onClick={handleClick}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          {notification.imageUrl && (
            <img 
              src={notification.imageUrl} 
              alt="" 
              className="w-8 h-8 rounded-full mb-2 object-cover"
            />
          )}
          
          <h4 className={`font-semibold text-sm ${!notification.isRead ? 'text-gray-900' : 'text-gray-600'}`}>
            {locale === 'ar' ? notification.titleAr : notification.title}
          </h4>
          
          <p className={`text-xs mt-1 ${!notification.isRead ? 'text-gray-700' : 'text-gray-500'}`}>
            {locale === 'ar' ? notification.messageAr : notification.message}
          </p>
          
          <p className="text-xs text-gray-400 mt-2">
            {timeAgo}
          </p>
        </div>
        
        <div className="flex items-center gap-1">
          {!notification.isRead && (
            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
          )}
          
          <button
            onClick={(e) => {
              e.stopPropagation();
              onMarkAsRead(notification.id, !notification.isRead);
            }}
            className="p-1 hover:bg-gray-200 rounded-full text-gray-500 hover:text-gray-700"
            title={notification.isRead ? "Mark as unread" : "Mark as read"}
          >
            {notification.isRead ? <Check size={12} /> : <CheckCheck size={12} />}
          </button>
          
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(notification.id);
            }}
            className="p-1 hover:bg-gray-200 rounded-full text-gray-500 hover:text-red-600"
            title="Delete notification"
          >
            <X size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function NotificationBell() {
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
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

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Notification Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 hover:bg-gray-100 rounded-full transition-colors"
        aria-label="Notifications"
      >
        <Bell size={20} className="text-gray-600" />
        
        {/* Connection status indicator */}
        <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${
          isConnected ? 'bg-green-400' : 'bg-gray-400'
        }`} title={isConnected ? 'Connected' : 'Disconnected'} />
        
        {/* Unread count badge */}
        {unreadCount > 0 && (
          <div className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </div>
        )}
      </button>

      {/* Notification Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white border rounded-lg shadow-lg z-50 max-h-96 overflow-hidden">
          {/* Header */}
          <div className="p-4 border-b bg-gray-50">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">
                {locale === 'ar' ? 'الإشعارات' : 'Notifications'}
              </h3>
              
              <div className="flex items-center gap-2">
                {/* Connection status */}
                <div className={`w-2 h-2 rounded-full ${
                  isConnected ? 'bg-green-500' : 'bg-red-500'
                }`} />
                
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 hover:bg-gray-200 rounded-full"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            
            {unreadCount > 0 && (
              <p className="text-sm text-gray-600 mt-1">
                {locale === 'ar' 
                  ? `${unreadCount} إشعارات غير مقروءة`
                  : `${unreadCount} unread notifications`
                }
              </p>
            )}
          </div>

          {/* Bulk Actions */}
          {notifications.length > 0 && (
            <div className="p-3 border-b bg-gray-50 flex gap-2 text-xs">
              <button
                onClick={() => markAllAsRead()}
                className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                disabled={unreadCount === 0}
              >
                <CheckCheck size={12} />
                {locale === 'ar' ? 'قراءة الكل' : 'Mark all read'}
              </button>
              
              <button
                onClick={() => deleteAllRead()}
                className="flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                disabled={notifications.filter(n => n.isRead).length === 0}
              >
                <Trash2 size={12} />
                {locale === 'ar' ? 'حذف المقروءة' : 'Delete read'}
              </button>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-red-50 border-b">
              <p className="text-sm text-red-600">{error}</p>
              <button
                onClick={() => fetchNotifications()}
                className="text-xs text-red-700 hover:underline mt-1"
              >
                {locale === 'ar' ? 'إعادة المحاولة' : 'Retry'}
              </button>
            </div>
          )}

          {/* Notifications List */}
          <div className="max-h-64 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 text-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-sm text-gray-500 mt-2">
                  {locale === 'ar' ? 'جاري التحميل...' : 'Loading...'}
                </p>
              </div>
            ) : notifications.length === 0 ? (
              <div className="p-8 text-center">
                <Bell size={32} className="text-gray-400 mx-auto mb-3" />
                <p className="text-sm text-gray-500">
                  {locale === 'ar' ? 'لا توجد إشعارات' : 'No notifications'}
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {notifications.map((notification) => (
                  <NotificationItem
                    key={notification.id}
                    notification={notification}
                    locale={locale}
                    onMarkAsRead={markAsRead}
                    onDelete={deleteNotification}
                    onClose={() => setIsOpen(false)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="p-3 border-t bg-gray-50 text-center">
              <button 
                className="text-xs text-blue-600 hover:text-blue-800 hover:underline"
                onClick={() => {
                  // Navigate to full notifications page
                  window.location.href = '/notifications';
                  setIsOpen(false);
                }}
              >
                {locale === 'ar' ? 'عرض جميع الإشعارات' : 'View all notifications'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
