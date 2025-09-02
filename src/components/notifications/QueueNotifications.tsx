'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
// Custom UI Components
const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`bg-white rounded-lg border shadow-sm ${className}`}>
    {children}
  </div>
);

const CardHeader: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`p-4 pb-0 ${className}`}>{children}</div>
);

const CardContent: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`p-4 ${className}`}>{children}</div>
);

const CardTitle: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <h3 className={`text-lg font-semibold ${className}`}>{children}</h3>
);

const Button: React.FC<{ 
  children: React.ReactNode; 
  variant?: 'default' | 'outline' | 'ghost' | 'destructive'; 
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
}> = ({ children, variant = 'default', size = 'md', onClick, className = "", disabled = false }) => {
  const variantClasses = {
    default: 'bg-blue-600 text-white hover:bg-blue-700',
    outline: 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
    ghost: 'text-gray-700 hover:bg-gray-100',
    destructive: 'bg-red-600 text-white hover:bg-red-700'
  };
  
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg'
  };
  
  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center rounded-md font-medium transition-colors ${variantClasses[variant]} ${sizeClasses[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

const Badge: React.FC<{ 
  children: React.ReactNode; 
  variant?: 'default' | 'destructive' | 'secondary'; 
  className?: string 
}> = ({ children, variant = 'default', className = "" }) => {
  const variantClasses = {
    default: 'bg-blue-100 text-blue-800',
    destructive: 'bg-red-100 text-red-800',
    secondary: 'bg-gray-100 text-gray-800'
  };
  
  return (
    <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${variantClasses[variant]} ${className}`}>
      {children}
    </span>
  );
};

const Progress: React.FC<{ value: number; className?: string }> = ({ value, className = "" }) => (
  <div className={`w-full bg-gray-200 rounded-full ${className}`}>
    <div 
      className="bg-blue-600 h-full rounded-full transition-all duration-300" 
      style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
    />
  </div>
);

const ScrollArea: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`overflow-auto ${className}`}>{children}</div>
);

const Separator: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div className={`h-px bg-gray-200 ${className}`} />
);

const Switch: React.FC<{ 
  checked: boolean; 
  onCheckedChange: (checked: boolean) => void;
  className?: string;
}> = ({ checked, onCheckedChange, className = "" }) => (
  <button
    onClick={() => onCheckedChange(!checked)}
    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${checked ? 'bg-blue-600' : 'bg-gray-200'} ${className}`}
  >
    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
  </button>
);
import { useQueue, useQueueNotifications, QueueNotification } from '@/contexts/QueueContext';
import {
  Bell, BellRing, X, Check, CheckCircle, XCircle, AlertTriangle,
  Clock, Download, Upload, Pause, Play, Settings, Volume2, VolumeX,
  Minimize2, Maximize2, Filter, RotateCcw, Trash2, Star, 
  TrendingUp, Zap, Target, DollarSign, Info, AlertCircle
} from 'lucide-react';

// Notification types with enhanced metadata
interface EnhancedNotification extends QueueNotification {
  priority: 'low' | 'normal' | 'high' | 'urgent';
  category: 'download' | 'queue' | 'system' | 'ai' | 'security' | 'optimization';
  progress?: number;
  persistent?: boolean;
  soundEnabled?: boolean;
  autoClose?: number; // milliseconds
}

interface NotificationSettings {
  enabled: boolean;
  soundEnabled: boolean;
  showPersistent: boolean;
  autoCloseDelay: number;
  categories: Record<string, boolean>;
  priorities: Record<string, boolean>;
  positionPreference: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  maxVisible: number;
}

// Default notification settings
const defaultSettings: NotificationSettings = {
  enabled: true,
  soundEnabled: true,
  showPersistent: false,
  autoCloseDelay: 5000,
  categories: {
    download: true,
    queue: true,
    system: true,
    ai: true,
    security: true,
    optimization: true,
  },
  priorities: {
    low: false,
    normal: true,
    high: true,
    urgent: true,
  },
  positionPreference: 'top-right',
  maxVisible: 5,
};

// Notification icons mapping
const notificationIcons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
  download: Download,
  queue: Clock,
  system: Settings,
  ai: Zap,
  security: AlertCircle,
  optimization: TrendingUp,
};

// Sound files for different notification types
const notificationSounds = {
  success: '/sounds/success.mp3',
  error: '/sounds/error.mp3',
  warning: '/sounds/warning.mp3',
  info: '/sounds/info.mp3',
  urgent: '/sounds/urgent.mp3',
};

const QueueNotifications: React.FC = () => {
  const { state, addNotification } = useQueue();
  const { notifications, unreadCount, urgentCount, markRead, clear } = useQueueNotifications();
  
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [settings, setSettings] = useState<NotificationSettings>(defaultSettings);
  const [showSettings, setShowSettings] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [toastNotifications, setToastNotifications] = useState<EnhancedNotification[]>([]);
  
  const audioRef = useRef<HTMLAudioElement>(null);
  const toastTimeouts = useRef<Map<string, NodeJS.Timeout>>(new Map());

  // Enhanced notifications with metadata
  const enhancedNotifications: EnhancedNotification[] = notifications.map(notification => ({
    ...notification,
    priority: urgentCount > 0 && notification.type === 'error' ? 'urgent' : 
              notification.type === 'error' ? 'high' :
              notification.type === 'warning' ? 'normal' : 'low',
    category: notification.itemId ? 'download' : 
              notification.title.includes('طابور') ? 'queue' :
              notification.title.includes('ذكي') ? 'ai' :
              notification.title.includes('أمان') ? 'security' : 'system',
    persistent: notification.type === 'error' && urgentCount > 0,
    soundEnabled: settings.soundEnabled,
    autoClose: notification.type === 'success' ? 3000 : 
               notification.type === 'info' ? 5000 : undefined,
  }));

  // Play notification sound
  const playSound = useCallback((type: string, priority: string) => {
    if (!settings.soundEnabled) return;
    
    const soundFile = priority === 'urgent' ? notificationSounds.urgent :
                      notificationSounds[type as keyof typeof notificationSounds];
    
    if (soundFile && audioRef.current) {
      audioRef.current.src = soundFile;
      audioRef.current.play().catch(console.error);
    }
  }, [settings.soundEnabled]);

  // Add toast notification
  const addToast = useCallback((notification: EnhancedNotification) => {
    if (!settings.enabled) return;
    if (!settings.categories[notification.category]) return;
    if (!settings.priorities[notification.priority]) return;
    
    setToastNotifications(prev => {
      const newToasts = [notification, ...prev].slice(0, settings.maxVisible);
      return newToasts;
    });

    // Play sound
    playSound(notification.type, notification.priority);

    // Auto-close non-persistent notifications
    if (notification.autoClose && !notification.persistent) {
      const timeout = setTimeout(() => {
        removeToast(notification.id);
      }, notification.autoClose);
      
      toastTimeouts.current.set(notification.id, timeout);
    }
  }, [settings, playSound]);

  // Remove toast notification
  const removeToast = useCallback((id: string) => {
    setToastNotifications(prev => prev.filter(n => n.id !== id));
    
    const timeout = toastTimeouts.current.get(id);
    if (timeout) {
      clearTimeout(timeout);
      toastTimeouts.current.delete(id);
    }
  }, []);

  // Listen for new notifications
  useEffect(() => {
    const latestNotification = enhancedNotifications[0];
    if (latestNotification && !latestNotification.read) {
      addToast(latestNotification);
    }
  }, [enhancedNotifications.length, addToast]);

  // Queue event listeners for smart notifications
  useEffect(() => {
    const queueStats = {
      pending: state.items.filter(item => item.status === 'pending').length,
      downloading: state.items.filter(item => item.status === 'downloading').length,
      completed: state.items.filter(item => item.status === 'completed').length,
      failed: state.items.filter(item => item.status === 'failed').length,
    };

    // Smart queue insights
    if (queueStats.failed > 5 && queueStats.failed > queueStats.completed * 0.3) {
      addNotification({
        type: 'warning',
        title: 'معدل فشل مرتفع',
        message: `${queueStats.failed} عنصر فشل في التحميل. تحقق من الروابط والاتصال.`,
        read: false,
      });
    }

    if (queueStats.pending > 50) {
      addNotification({
        type: 'info',
        title: 'طابور كبير',
        message: `لديك ${queueStats.pending} عنصر في الانتظار. فكر في استخدام الجدولة الذكية.`,
        read: false,
      });
    }

    if (queueStats.downloading === 0 && queueStats.pending > 0) {
      addNotification({
        type: 'info',
        title: 'الطابور متوقف',
        message: 'التحميل متوقف. اضغط على بدء لاستكمال التحميلات.',
        read: false,
        actions: [
          {
            label: 'بدء التحميل',
            action: () => {
              // Start queue logic would go here
              console.log('Starting queue...');
            }
          }
        ]
      });
    }
  }, [state.items, addNotification]);

  // Filter notifications
  const filteredNotifications = enhancedNotifications.filter(notification => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'unread') return !notification.read;
    if (activeFilter === 'urgent') return notification.priority === 'urgent';
    return notification.category === activeFilter;
  });

  // Priority styles
  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'border-l-4 border-red-500 bg-red-50';
      case 'high': return 'border-l-4 border-orange-500 bg-orange-50';
      case 'normal': return 'border-l-4 border-blue-500 bg-blue-50';
      default: return 'border-l-4 border-gray-500 bg-gray-50';
    }
  };

  const getNotificationIcon = (notification: EnhancedNotification) => {
    const IconComponent = notificationIcons[notification.category as keyof typeof notificationIcons] || 
                         notificationIcons[notification.type as keyof typeof notificationIcons] ||
                         Info;
    return IconComponent;
  };

  return (
    <>
      {/* Notification Bell */}
      <div className="relative">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(!isOpen)}
          className="relative"
        >
          {urgentCount > 0 ? (
            <BellRing className="w-5 h-5 text-red-500 animate-pulse" />
          ) : (
            <Bell className="w-5 h-5" />
          )}
          
          {unreadCount > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 p-0 text-xs"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </div>

      {/* Toast Notifications */}
      <div className={`fixed z-50 space-y-2 pointer-events-none ${
        settings.positionPreference.includes('top') ? 'top-4' : 'bottom-4'
      } ${
        settings.positionPreference.includes('right') ? 'right-4' : 'left-4'
      }`}>
        {toastNotifications.map((notification) => {
          const IconComponent = getNotificationIcon(notification);
          
          return (
            <Card 
              key={notification.id}
              className={`pointer-events-auto max-w-sm animate-in slide-in-from-right ${
                getPriorityStyle(notification.priority)
              } ${notification.priority === 'urgent' ? 'animate-pulse' : ''}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <IconComponent className={`w-5 h-5 mt-0.5 ${
                    notification.priority === 'urgent' ? 'text-red-500' :
                    notification.priority === 'high' ? 'text-orange-500' :
                    'text-blue-500'
                  }`} />
                  
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm">{notification.title}</h4>
                    <p className="text-sm text-muted-foreground mt-1 truncate">
                      {notification.message}
                    </p>
                    
                    {notification.progress !== undefined && (
                      <Progress value={notification.progress} className="h-2 mt-2" />
                    )}
                    
                    {notification.actions && (
                      <div className="flex gap-2 mt-3">
                        {notification.actions.map((action, index) => (
                          <Button 
                            key={index}
                            size="sm" 
                            variant="outline"
                            onClick={action.action}
                          >
                            {action.label}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                  
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0"
                    onClick={() => removeToast(notification.id)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Notification Panel */}
      {isOpen && (
        <Card className="absolute top-12 right-0 w-96 max-h-96 shadow-lg z-40">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">الإشعارات</CardTitle>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowSettings(!showSettings)}
                >
                  <Settings className="w-4 h-4" />
                </Button>
                
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsMinimized(!isMinimized)}
                >
                  {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                </Button>
                
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>
            
            {!isMinimized && (
              <>
                {/* Quick Stats */}
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span>{notifications.length} إجمالي</span>
                  <span>{unreadCount} غير مقروء</span>
                  {urgentCount > 0 && (
                    <Badge variant="destructive" className="text-xs">
                      {urgentCount} عاجل
                    </Badge>
                  )}
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-1 mt-3">
                  {['all', 'unread', 'download', 'queue', 'ai', 'urgent'].map((filter) => (
                    <Button
                      key={filter}
                      size="sm"
                      variant={activeFilter === filter ? 'default' : 'ghost'}
                      onClick={() => setActiveFilter(filter)}
                      className="text-xs h-7"
                    >
                      {filter === 'all' ? 'الكل' :
                       filter === 'unread' ? 'غير مقروء' :
                       filter === 'download' ? 'تحميل' :
                       filter === 'queue' ? 'طابور' :
                       filter === 'ai' ? 'ذكي' : 'عاجل'}
                    </Button>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex justify-between mt-3">
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => filteredNotifications.forEach(n => markRead(n.id))}
                      disabled={filteredNotifications.filter(n => !n.read).length === 0}
                    >
                      <Check className="w-4 h-4 ml-2" />
                      تمييز الكل كمقروء
                    </Button>
                  </div>
                  
                  <Button 
                    size="sm" 
                    variant="destructive"
                    onClick={() => clear(filteredNotifications.map(n => n.id))}
                    disabled={filteredNotifications.length === 0}
                  >
                    <Trash2 className="w-4 h-4 ml-2" />
                    مسح الكل
                  </Button>
                </div>
              </>
            )}
          </CardHeader>

          {!isMinimized && (
            <CardContent className="p-0">
              {/* Settings Panel */}
              {showSettings && (
                <div className="p-4 border-b bg-gray-50 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">تفعيل الإشعارات</span>
                    <Switch 
                      checked={settings.enabled} 
                      onCheckedChange={(enabled) => 
                        setSettings(prev => ({ ...prev, enabled }))
                      }
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">الأصوات</span>
                    <Switch 
                      checked={settings.soundEnabled} 
                      onCheckedChange={(soundEnabled) => 
                        setSettings(prev => ({ ...prev, soundEnabled }))
                      }
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <span className="text-sm font-medium">الفئات</span>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.entries(settings.categories).map(([category, enabled]) => (
                        <div key={category} className="flex items-center gap-2">
                          <Switch 
                            checked={enabled}
                            onCheckedChange={(enabled) => 
                              setSettings(prev => ({
                                ...prev,
                                categories: { ...prev.categories, [category]: enabled }
                              }))
                            }
                            className="scale-75"
                          />
                          <span className="text-xs">
                            {category === 'download' ? 'تحميل' :
                             category === 'queue' ? 'طابور' :
                             category === 'system' ? 'نظام' :
                             category === 'ai' ? 'ذكي' :
                             category === 'security' ? 'أمان' : 'تحسين'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Notifications List */}
              <ScrollArea className="h-64">
                {filteredNotifications.length > 0 ? (
                  <div className="space-y-1">
                    {filteredNotifications.map((notification, index) => {
                      const IconComponent = getNotificationIcon(notification);
                      
                      return (
                        <div key={notification.id}>
                          <div 
                            className={`p-3 hover:bg-gray-50 cursor-pointer transition-colors ${
                              !notification.read ? 'bg-blue-50' : ''
                            }`}
                            onClick={() => !notification.read && markRead(notification.id)}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`p-1.5 rounded-full ${
                                notification.priority === 'urgent' ? 'bg-red-100' :
                                notification.priority === 'high' ? 'bg-orange-100' :
                                'bg-blue-100'
                              }`}>
                                <IconComponent className={`w-4 h-4 ${
                                  notification.priority === 'urgent' ? 'text-red-600' :
                                  notification.priority === 'high' ? 'text-orange-600' :
                                  'text-blue-600'
                                }`} />
                              </div>
                              
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-medium text-sm truncate">
                                    {notification.title}
                                  </h4>
                                  {!notification.read && (
                                    <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                                  )}
                                </div>
                                
                                <p className="text-xs text-muted-foreground mb-1">
                                  {notification.message}
                                </p>
                                
                                <div className="flex items-center justify-between">
                                  <span className="text-xs text-muted-foreground">
                                    {new Intl.RelativeTimeFormat('ar').format(
                                      Math.floor((notification.timestamp.getTime() - Date.now()) / (1000 * 60)),
                                      'minute'
                                    )}
                                  </span>
                                  
                                  <Badge 
                                    variant={
                                      notification.priority === 'urgent' ? 'destructive' :
                                      notification.priority === 'high' ? 'default' : 'secondary'
                                    }
                                    className="text-xs"
                                  >
                                    {notification.priority === 'urgent' ? 'عاجل' :
                                     notification.priority === 'high' ? 'مهم' : 'عادي'}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </div>
                          {index < filteredNotifications.length - 1 && <Separator />}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-32 text-muted-foreground">
                    <Bell className="w-8 h-8 mb-2" />
                    <p className="text-sm">لا توجد إشعارات</p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          )}
        </Card>
      )}

      {/* Audio element for notification sounds */}
      <audio ref={audioRef} preload="none" />
    </>
  );
};

export default QueueNotifications;
