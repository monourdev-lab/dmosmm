'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Bell,
  X,
  Check,
  AlertTriangle,
  Info,
  CheckCircle2,
  XCircle,
  Download,
  Upload,
  RefreshCw,
  Clock,
  Star,
  Settings,
  Trash2,
  Filter,
  Search,
  ExternalLink,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  Minimize2,
  Maximize2
} from 'lucide-react';

export type NotificationType = 
  | 'success' 
  | 'error' 
  | 'warning' 
  | 'info' 
  | 'download_complete'
  | 'download_failed'
  | 'queue_update'
  | 'system'
  | 'ai_analysis';

export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface Notification {
  id: string;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  persistent?: boolean;
  actions?: Array<{
    label: string;
    action: string;
    style?: 'primary' | 'secondary' | 'danger';
  }>;
  metadata?: {
    downloadId?: string;
    fileUrl?: string;
    progress?: number;
    fileSize?: number;
    fileName?: string;
  };
  icon?: React.ReactNode;
  autoClose?: number; // Auto-close after X seconds
}

interface NotificationCenterProps {
  notifications: Notification[];
  onMarkAsRead: (notificationId: string) => void;
  onMarkAllAsRead: () => void;
  onRemove: (notificationId: string) => void;
  onClear: () => void;
  onAction: (notificationId: string, action: string) => void;
  maxNotifications?: number;
  soundEnabled?: boolean;
  className?: string;
}

export default function NotificationCenter({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onRemove,
  onClear,
  onAction,
  maxNotifications = 50,
  soundEnabled = true,
  className = ''
}: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | NotificationType>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [soundMuted, setSoundMuted] = useState(!soundEnabled);
  const audioRef = useRef<HTMLAudioElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;
  const hasUrgent = notifications.some(n => n.priority === 'urgent' && !n.read);

  // Play notification sound for new notifications
  useEffect(() => {
    if (soundEnabled && !soundMuted && audioRef.current) {
      const newNotifications = notifications.filter(n => 
        !n.read && 
        (Date.now() - n.timestamp.getTime()) < 5000 // New in last 5 seconds
      );
      
      if (newNotifications.length > 0) {
        audioRef.current.play().catch(() => {
          // Handle audio play failure silently
        });
      }
    }
  }, [notifications, soundEnabled, soundMuted]);

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'success':
      case 'download_complete':
        return <CheckCircle2 className="h-5 w-5 text-green-500" />;
      case 'error':
      case 'download_failed':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />;
      case 'info':
      case 'system':
        return <Info className="h-5 w-5 text-blue-500" />;
      case 'queue_update':
        return <RefreshCw className="h-5 w-5 text-purple-500" />;
      case 'ai_analysis':
        return <Star className="h-5 w-5 text-purple-500" />;
      default:
        return <Bell className="h-5 w-5 text-gray-500" />;
    }
  };

  const getPriorityStyle = (priority: NotificationPriority) => {
    switch (priority) {
      case 'urgent':
        return 'border-l-4 border-red-500 bg-red-50 dark:bg-red-900/10';
      case 'high':
        return 'border-l-4 border-orange-500 bg-orange-50 dark:bg-orange-900/10';
      case 'normal':
        return 'border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-900/10';
      case 'low':
        return 'border-l-4 border-gray-500 bg-gray-50 dark:bg-gray-900/10';
    }
  };

  const getActionButtonStyle = (style?: string) => {
    switch (style) {
      case 'primary':
        return 'bg-blue-500 hover:bg-blue-600 text-white';
      case 'danger':
        return 'bg-red-500 hover:bg-red-600 text-white';
      case 'secondary':
      default:
        return 'bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300';
    }
  };

  const filteredNotifications = notifications
    .filter(notification => {
      if (filter !== 'all' && notification.type !== filter) return false;
      if (searchTerm && !notification.title.toLowerCase().includes(searchTerm.toLowerCase()) && 
          !notification.message.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      return true;
    })
    .slice(0, maxNotifications);

  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return 'الآن';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} دقيقة`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} ساعة`;
    return `${Math.floor(diffInSeconds / 86400)} يوم`;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const units = ['بايت', 'كيلو', 'ميجا', 'جيجا'];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  return (
    <>
      {/* Notification Bell */}
      <div className={`relative ${className}`}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`relative rounded-full p-2 transition-colors ${
            hasUrgent
              ? 'bg-red-100 text-red-600 hover:bg-red-200 animate-pulse'
              : unreadCount > 0
              ? 'bg-blue-100 text-blue-600 hover:bg-blue-200'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-400 dark:hover:bg-gray-600'
          }`}
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className={`absolute -top-1 -right-1 inline-flex items-center justify-center rounded-full text-xs font-bold text-white min-w-[18px] h-[18px] px-1 ${
              hasUrgent ? 'bg-red-500 animate-bounce' : 'bg-blue-500'
            }`}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </button>

        {/* Notification Panel */}
        {isOpen && (
          <div className="absolute left-0 top-full mt-2 w-96 max-h-[600px] rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl z-50 overflow-hidden">
            {/* Header */}
            <div className="border-b border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 space-x-reverse">
                  <Bell className="h-5 w-5 text-gray-600 dark:text-gray-400" />
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    الإشعارات
                  </h3>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-blue-500 px-2 py-0.5 text-xs font-medium text-white">
                      {unreadCount} جديد
                    </span>
                  )}
                </div>

                <div className="flex items-center space-x-1 space-x-reverse">
                  <button
                    onClick={() => setSoundMuted(!soundMuted)}
                    className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600"
                    title={soundMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
                  >
                    {soundMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>

                  <button
                    onClick={() => setIsMinimized(!isMinimized)}
                    className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600"
                    title={isMinimized ? 'توسيع' : 'تصغير'}
                  >
                    {isMinimized ? <Maximize2 size={16} /> : <Minimize2 size={16} />}
                  </button>

                  <button
                    onClick={() => setIsOpen(false)}
                    className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              {!isMinimized && (
                <>
                  {/* Search and Filter */}
                  <div className="mt-4 space-y-2">
                    <div className="relative">
                      <Search className="absolute right-3 top-2.5 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="البحث في الإشعارات..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 pr-10 pl-3 py-2 text-sm"
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value as any)}
                        className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1 text-sm"
                      >
                        <option value="all">جميع الإشعارات</option>
                        <option value="download_complete">تحميل مكتمل</option>
                        <option value="download_failed">تحميل فاشل</option>
                        <option value="queue_update">تحديث الطابور</option>
                        <option value="ai_analysis">تحليل AI</option>
                        <option value="system">النظام</option>
                      </select>

                      <div className="flex items-center space-x-2 space-x-reverse">
                        {unreadCount > 0 && (
                          <button
                            onClick={onMarkAllAsRead}
                            className="text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
                          >
                            تمييز كـ مقروء
                          </button>
                        )}

                        <button
                          onClick={onClear}
                          className="text-sm text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-200"
                        >
                          مسح الكل
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Notifications List */}
            {!isMinimized && (
              <div className="max-h-96 overflow-y-auto">
                {filteredNotifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="mx-auto h-12 w-12 text-gray-400" />
                    <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">
                      لا توجد إشعارات
                    </h3>
                    <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                      ستظهر الإشعارات الجديدة هنا
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200 dark:divide-gray-700">
                    {filteredNotifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-700/50 ${
                          !notification.read ? getPriorityStyle(notification.priority) : 'bg-white dark:bg-gray-800'
                        }`}
                      >
                        <div className="flex items-start space-x-3 space-x-reverse">
                          {/* Notification Icon */}
                          <div className="flex-shrink-0 mt-0.5">
                            {notification.icon || getNotificationIcon(notification.type)}
                          </div>

                          {/* Notification Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <p className={`text-sm font-medium ${
                                  !notification.read ? 'text-gray-900 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'
                                }`}>
                                  {notification.title}
                                </p>
                                <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                                  {notification.message}
                                </p>

                                {/* Download Progress (if applicable) */}
                                {notification.metadata?.progress !== undefined && (
                                  <div className="mt-2">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="text-gray-500">التقدم</span>
                                      <span className="font-medium">{notification.metadata.progress}%</span>
                                    </div>
                                    <div className="mt-1 h-1.5 rounded-full bg-gray-200 dark:bg-gray-700">
                                      <div
                                        className="h-full rounded-full bg-blue-500 transition-all duration-300"
                                        style={{ width: `${notification.metadata.progress}%` }}
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* File Info */}
                                {notification.metadata?.fileName && (
                                  <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                    {notification.metadata.fileName}
                                    {notification.metadata.fileSize && (
                                      <span> • {formatFileSize(notification.metadata.fileSize)}</span>
                                    )}
                                  </div>
                                )}

                                {/* Actions */}
                                {notification.actions && notification.actions.length > 0 && (
                                  <div className="mt-3 flex items-center space-x-2 space-x-reverse">
                                    {notification.actions.map((action, index) => (
                                      <button
                                        key={index}
                                        onClick={() => onAction(notification.id, action.action)}
                                        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${getActionButtonStyle(action.style)}`}
                                      >
                                        {action.label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Timestamp and Actions */}
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {formatTimeAgo(notification.timestamp)}
                                </span>

                                {!notification.read && (
                                  <button
                                    onClick={() => onMarkAsRead(notification.id)}
                                    className="rounded-full p-1 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/20"
                                    title="تمييز كـ مقروء"
                                  >
                                    <Check size={14} />
                                  </button>
                                )}

                                <button
                                  onClick={() => onRemove(notification.id)}
                                  className="rounded-full p-1 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/20"
                                  title="إزالة"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Footer */}
            {!isMinimized && notifications.length > 0 && (
              <div className="border-t border-gray-200 dark:border-gray-700 p-3">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>
                    {filteredNotifications.length} من {notifications.length} إشعار
                  </span>
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <button
                      onClick={() => setIsOpen(false)}
                      className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Notifications for High Priority */}
      <div className="fixed top-4 left-4 z-40 space-y-2 max-w-sm">
        {notifications
          .filter(n => (n.priority === 'urgent' || n.priority === 'high') && !n.read && !isOpen)
          .slice(0, 3)
          .map((notification) => (
            <div
              key={notification.id}
              className={`rounded-lg border shadow-lg p-4 transition-all duration-300 transform ${getPriorityStyle(notification.priority)} ${
                notification.priority === 'urgent' ? 'animate-bounce' : ''
              }`}
            >
              <div className="flex items-start space-x-3 space-x-reverse">
                <div className="flex-shrink-0">
                  {notification.icon || getNotificationIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                    {notification.title}
                  </p>
                  <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                    {notification.message}
                  </p>

                  {/* Quick Actions for Floating */}
                  {notification.actions && (
                    <div className="mt-2 flex items-center space-x-2 space-x-reverse">
                      {notification.actions.slice(0, 2).map((action, index) => (
                        <button
                          key={index}
                          onClick={() => onAction(notification.id, action.action)}
                          className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${getActionButtonStyle(action.style)}`}
                        >
                          {action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  onClick={() => onRemove(notification.id)}
                  className="flex-shrink-0 rounded-full p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600"
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          ))}
      </div>

      {/* Hidden Audio Element for Notification Sounds */}
      <audio
        ref={audioRef}
        preload="auto"
        src="/sounds/notification.mp3" // Add notification sound file
      />
    </>
  );
}

// Toast Notifications Component for Temporary Messages
export function ToastNotifications({
  notifications,
  onRemove,
  position = 'top-right',
  maxToasts = 5
}: {
  notifications: Array<Omit<Notification, 'persistent'> & { duration?: number }>;
  onRemove: (id: string) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
  maxToasts?: number;
}) {
  const getPositionClasses = () => {
    switch (position) {
      case 'top-right':
        return 'top-4 right-4';
      case 'top-left':
        return 'top-4 left-4';
      case 'bottom-right':
        return 'bottom-4 right-4';
      case 'bottom-left':
        return 'bottom-4 left-4';
      case 'top-center':
        return 'top-4 left-1/2 transform -translate-x-1/2';
      case 'bottom-center':
        return 'bottom-4 left-1/2 transform -translate-x-1/2';
    }
  };

  const getToastColor = (type: NotificationType) => {
    switch (type) {
      case 'success':
      case 'download_complete':
        return 'bg-green-500 text-white';
      case 'error':
      case 'download_failed':
        return 'bg-red-500 text-white';
      case 'warning':
        return 'bg-yellow-500 text-white';
      case 'info':
      default:
        return 'bg-blue-500 text-white';
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch (type) {
      case 'success':
      case 'download_complete':
        return <CheckCircle2 className="h-5 w-5 text-white" />;
      case 'error':
      case 'download_failed':
        return <XCircle className="h-5 w-5 text-white" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-white" />;
      case 'info':
      case 'system':
        return <Info className="h-5 w-5 text-white" />;
      case 'queue_update':
        return <RefreshCw className="h-5 w-5 text-white" />;
      case 'ai_analysis':
        return <Star className="h-5 w-5 text-white" />;
      default:
        return <Bell className="h-5 w-5 text-white" />;
    }
  };

  // Auto-remove toasts after duration
  useEffect(() => {
    notifications.forEach((notification) => {
      if (notification.duration) {
        const timer = setTimeout(() => {
          onRemove(notification.id);
        }, notification.duration);

        return () => clearTimeout(timer);
      }
    });
  }, [notifications, onRemove]);

  return (
    <div className={`fixed z-50 space-y-2 ${getPositionClasses()}`}>
      {notifications.slice(0, maxToasts).map((notification) => (
        <div
          key={notification.id}
          className={`rounded-lg shadow-lg p-4 min-w-[300px] max-w-md transform transition-all duration-300 ${getToastColor(notification.type)}`}
        >
          <div className="flex items-start space-x-3 space-x-reverse">
            <div className="flex-shrink-0">
              {getNotificationIcon(notification.type)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{notification.title}</p>
              <p className="mt-1 text-sm opacity-90">{notification.message}</p>
            </div>
            <button
              onClick={() => onRemove(notification.id)}
              className="flex-shrink-0 rounded-full p-1 hover:bg-white/20 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
