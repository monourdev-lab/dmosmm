'use client';

// Debug logging removed for security

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { useUserCredits } from '@/contexts/UserCreditsContext';
import { 
  TrendingUp, 
  Download, 
  Clock, 
  Star,
  Calendar,
  Bell,
  Gift,
  Zap,
  ArrowRight
} from 'lucide-react';
import { X } from 'lucide-react';
// Remove direct import of getSupportedSites
import { formatArabicDate } from '@/lib/dateUtils';
import SiteLogo from '@/components/ui/SiteLogo';
import AnnouncementBanner from '@/components/AnnouncementBanner';

export default function DashboardPage() {
  // Component initialization (debug logs removed for security)
  const { data: session, status } = useSession();
  const router = useRouter();
  const { credits } = useUserCredits();
  const [supportedSites, setSupportedSites] = useState<any>({});
  const [userStats, setUserStats] = useState<any>(null);
  const [newsItems, setNewsItems] = useState<any[]>([]);
  const [selectedNews, setSelectedNews] = useState<any | null>(null);
  const [showNewsModal, setShowNewsModal] = useState(false);
  const [isLoadingSites, setIsLoadingSites] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingNews, setIsLoadingNews] = useState(true);
  
  useEffect(() => {
    if (status === 'loading') return; // Still loading
    if (!session) router.push('/login');
  }, [session, status, router]);

  useEffect(() => {
    if (session) {
      loadSupportedSites();
      loadUserStats();
      loadNews();
    }
  }, [session]);

  const loadSupportedSites = async () => {
    try {
      setIsLoadingSites(true);
      const response = await fetch('/api/stock/sites');
      const data = response.ok ? await response.json() : null;
      
      if (data && typeof data === 'object') {
        setSupportedSites(data);
      }
    } catch (error) {
      // Log only in development mode
      if (process.env.NODE_ENV === 'development') {
        console.error('Error loading supported sites:', error);
      }
    } finally {
      setIsLoadingSites(false);
    }
  };

  const loadUserStats = async () => {
    try {
      setIsLoadingStats(true);
      const response = await fetch('/api/dashboard/stats');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUserStats(data.stats);
        }
      }
    } catch (error) {
      // Log only in development mode
      if (process.env.NODE_ENV === 'development') {
        console.error('Error loading user stats:', error);
      }
    } finally {
      setIsLoadingStats(false);
    }
  };

  const loadNews = async () => {
    try {
      setIsLoadingNews(true);
      const response = await fetch('/api/news?limit=4');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          // Map icon strings to actual icon components
          const newsWithIcons = data.news.map((item: any) => ({
            ...item,
            // normalize fields for preview rendering
            description: item.content ?? item.description ?? '',
            date: item.publishAt ?? item.createdAt ?? item.date,
            type: item.typeLabel ?? item.type,
            icon: getIconComponent(item.typeIcon ?? item.icon)
          }));
          setNewsItems(newsWithIcons);
        }
      }
    } catch (error) {
      // Log only in development mode
      if (process.env.NODE_ENV === 'development') {
        console.error('Error loading news:', error);
      }
    } finally {
      setIsLoadingNews(false);
    }
  };

  const openNewsModal = (item: any) => {
    setSelectedNews(item);
    setShowNewsModal(true);
  };

  const closeNewsModal = () => {
    setShowNewsModal(false);
    setSelectedNews(null);
  };

  const getIconComponent = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      'Zap': Zap,
      'Gift': Gift,
      'TrendingUp': TrendingUp,
      'Bell': Bell,
      'Star': Star
    };
    return iconMap[iconName] || Bell;
  };

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  // Build stats array from real data - only show stats with non-zero values
  const stats = userStats ? [
    ...(userStats.totalDownloads > 0 ? [{
      title: 'إجمالي التحميلات',
      value: userStats.totalDownloads.toString(),
      change: '',
      icon: Download,
      color: 'bg-blue-500'
    }] : []),
    ...(userStats.earnedCredits > 0 ? [{
      title: 'النقاط المكتسبة',
      value: userStats.earnedCredits.toLocaleString(),
      change: '',
      icon: Star,
      color: 'bg-green-500'
    }] : []),
    ...(userStats.savedFiles > 0 ? [{
      title: 'الملفات المحفوظة',
      value: userStats.savedFiles.toString(),
      change: '',
      icon: TrendingUp,
      color: 'bg-purple-500'
    }] : []),
    ...(userStats.lastActivity && userStats.lastActivity !== 'لم يتم تسجيل أي نشاط' ? [{
      title: 'آخر نشاط',
      value: userStats.lastActivity,
      change: '',
      icon: Clock,
      color: 'bg-orange-500'
    }] : [])
  ] : [];

  // Get current credits from userStats or show loading
  const currentCredits = userStats ? userStats.currentCredits : 0;

  const quickActions = [
    {
      name: 'تحميل ملف جديد',
      href: '/dashboard/downloads',
      icon: Download,
      description: 'ابحث وحمل الملفات الأصلية',
      color: 'bg-primary-500'
    },
    {
      name: 'عرض الإحصائيات',
      href: '/dashboard/stats',
      icon: TrendingUp,
      description: 'تابع إحصائياتك الشخصية',
      color: 'bg-green-500'
    },
    {
      name: 'إدارة الملفات',
      href: '/dashboard/files',
      icon: Star,
      description: 'تصفح الملفات المحفوظة',
      color: 'bg-purple-500'
    }
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="bg-gradient-to-l from-primary-500 to-primary-600 rounded-xl p-6 text-white">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-2">
                مرحباً بك، {session?.user?.name} 👋
              </h2>
              <p className="text-primary-100 mb-4 md:mb-0">
                أهلاً بعودتك إلى دكان مصمم. إليك ملخص نشاطك اليوم.
              </p>
            </div>
            {credits && credits > 0 && (
              <div className="text-left">
                <div className="text-3xl font-bold">{credits.toLocaleString()}</div>
                <div className="text-primary-200 text-sm">النقاط المتاحة</div>
              </div>
            )}
          </div>
        </div>

        {/* Announcements */}
        <AnnouncementBanner className="mb-6" maxAnnouncements={2} />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-300">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 ${stat.color} rounded-lg flex items-center justify-center`}>
                    <Icon className="text-white" size={20} />
                  </div>
                  {stat.change && (
                    <span className="text-green-600 text-sm font-medium">{stat.change}</span>
                  )}
                </div>
                <div className="text-2xl font-bold text-accent-900 dark:text-gray-100 mb-1">{stat.value}</div>
                <div className="text-sm text-accent-600 dark:text-gray-400">{stat.title}</div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-300">
          <h3 className="text-lg font-semibold text-accent-900 dark:text-gray-100 mb-4">إجراءات سريعة</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <a
                  key={index}
                  href={action.href}
                  className="flex items-center p-4 rounded-lg border border-accent-200 dark:border-gray-600 hover:border-primary-300 dark:hover:border-primary-400 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all group"
                >
                  <div className={`w-12 h-12 ${action.color} rounded-lg flex items-center justify-center ml-4`}>
                    <Icon className="text-white" size={20} />
                  </div>
                  <div>
                    <div className="font-medium text-accent-900 dark:text-gray-100 group-hover:text-primary-600 dark:group-hover:text-primary-400">
                      {action.name}
                    </div>
                    <div className="text-sm text-accent-600 dark:text-gray-400">{action.description}</div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>

        {/* Supported Sites */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-300">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-accent-900 dark:text-gray-100">المواقع المدعومة</h3>
              <p className="text-sm text-accent-600 dark:text-gray-400">
                {Object.entries(supportedSites).filter(([key]) => key !== 'notificationChannel').length} موقع متاح للتحميل
              </p>
            </div>
            <a 
              href="/dashboard/downloads" 
              className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm font-medium flex items-center space-x-1 space-x-reverse"
            >
              <span>ابدأ التحميل</span>
              <ArrowRight size={16} />
            </a>
          </div>

          {isLoadingSites ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4 max-h-96 overflow-y-auto">
              {Object.entries(supportedSites).filter(([key]) => key !== 'notificationChannel').map(([siteKey, siteData]: [string, any]) => {
                // Site icon mapping
                const siteIcons: { [key: string]: string } = {
                  shutterstock: '🎨',
                  adobestock: '🎭', 
                  freepik: '🖼️',
                  istockphoto: '📸',
                  depositphotos: '📷',
                  dreamstime: '🌟',
                  '123rf': '🎯',
                  vectorstock: '📐',
                  gettyimages: '🖼️',
                  pond5: '🎬',
                  storyblocks: '📹',
                  pngtree: '🌳',
                  flaticon: '⚡',
                  vecteezy: '🎨',
                  rawpixel: '📱',
                  envato: '💼',
                  motionarray: '🎬',
                  iconscout: '🎯',
                  pixelsquid: '🔷',
                  ui8: '💻',
                  craftwork: '🔨',
                  yellowimages: '💛',
                  alamy: '🖼️',
                  footagecrate: '📦',
                  artgrid_4K: '🎬',
                  artgrid_HD: '🎬',
                  artlist_footage: '🎬',
                  epidemicsound: '🎵',
                  artlist_sound: '🎵',
                  soundstripe: '🎵',
                  motionelements: '🎞️',
                  // Additional sites from API response
                  mockupcloud: '☁️',
                  vshutter4k: '🎥',
                  vshutter: '📹',
                  istockphoto_video_fullhd: '📺',
                  designi: '✨',
                  pixelbuddha: '🧘',
                  designbr: '🇧🇷',
                  creativefabrica: '🏭',
                  uihut: '🏠',
                  vfreepik: '🎨',
                  mshutter: '📷',
                  vshutterSelect4K: '🎥',
                  vshutterSelectHD: '📹',
                  baixardesign: '📱',
                  adobestock_v4k: '🎥',
                  adobestock_vhd: '📹',
                  pixeden: '⭐',
                  istockphoto_video_hdweb_essentials: '📺',
                  mrmockup: '🎭',
                  lovepik: '💕',
                  artgrid_LOG: '📊',
                  deeezy: '😎',
                  depositphotos_video: '🎬',
                  flaticonpack: '📦',
                  istockphoto_video_4k: '🎥'
                };
                
                // Site name mapping
                const siteNames: { [key: string]: string } = {
                  shutterstock: 'Shutterstock',
                  adobestock: 'Adobe Stock',
                  freepik: 'Freepik',
                  istockphoto: 'iStock',
                  depositphotos: 'Depositphotos',
                  dreamstime: 'Dreamstime',
                  '123rf': '123RF',
                  vectorstock: 'VectorStock',
                  gettyimages: 'Getty Images',
                  pond5: 'Pond5',
                  storyblocks: 'Storyblocks',
                  pngtree: 'Pngtree',
                  flaticon: 'Flaticon',
                  vecteezy: 'Vecteezy',
                  rawpixel: 'Rawpixel',
                  envato: 'Envato',
                  motionarray: 'Motion Array',
                  iconscout: 'IconScout',
                  pixelsquid: 'PixelSquid',
                  ui8: 'UI8',
                  craftwork: 'Craftwork',
                  yellowimages: 'YellowImages',
                  alamy: 'Alamy',
                  footagecrate: 'FootageCrate',
                  artgrid_4K: 'Artgrid 4K',
                  artgrid_HD: 'Artgrid HD',
                  artlist_footage: 'Artlist Footage',
                  epidemicsound: 'Epidemic Sound',
                  artlist_sound: 'Artlist Sound',
                  soundstripe: 'Soundstripe',
                  motionelements: 'MotionElements',
                  // Additional sites from API response
                  mockupcloud: 'MockupCloud',
                  vshutter4k: 'Video Shutter 4K',
                  vshutter: 'Video Shutter',
                  istockphoto_video_fullhd: 'iStock Video Full HD',
                  designi: 'Designi',
                  pixelbuddha: 'PixelBuddha',
                  designbr: 'DesignBR',
                  creativefabrica: 'Creative Fabrica',
                  uihut: 'UIHut',
                  vfreepik: 'Video Freepik',
                  mshutter: 'Mobile Shutter',
                  vshutterSelect4K: 'Video Shutter Select 4K',
                  vshutterSelectHD: 'Video Shutter Select HD',
                  baixardesign: 'Baixar Design',
                  adobestock_v4k: 'Adobe Stock Video 4K',
                  adobestock_vhd: 'Adobe Stock Video HD',
                  pixeden: 'Pixeden',
                  istockphoto_video_hdweb_essentials: 'iStock Video HD Web',
                  mrmockup: 'Mr. Mockup',
                  lovepik: 'Lovepik',
                  artgrid_LOG: 'Artgrid LOG',
                  deeezy: 'Deeezy',
                  depositphotos_video: 'Depositphotos Video',
                  flaticonpack: 'Flaticon Pack',
                  istockphoto_video_4k: 'iStock Video 4K'
                };
                
                const isActive = siteData?.active;
                const price = siteData?.price || 0;
                const icon = siteIcons[siteKey] || '📁';
                const name = siteNames[siteKey] || siteKey;
                
                return (
                  <div 
                    key={siteKey} 
                    className={`relative p-3 rounded-lg border ${
                      isActive 
                        ? 'border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20' 
                        : 'border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700'
                    } text-center transition-all hover:shadow-md`}
                  >
                    {/* Status Indicator */}
                    <div className={`absolute -top-1 -right-1 w-3 h-3 rounded-full ${
                      isActive ? 'bg-green-500' : 'bg-gray-400'
                    }`}></div>
                    
                    {/* Logo */}
                    <div className="flex justify-center mb-2">
                      <SiteLogo 
                        siteKey={siteKey}
                        siteName={name}
                        size={32}
                        className=""
                      />
                    </div>
                    
                    {/* Site Name */}
                    <div className="text-xs font-medium text-accent-900 dark:text-gray-100 mb-1 truncate" title={name}>
                      {name}
                    </div>
                    
                    {/* Price */}
                    <div className={`text-xs font-bold ${
                      isActive ? 'text-green-600 dark:text-green-400' : 'text-gray-500 dark:text-gray-400'
                    }`}>
                      {price} نقطة
                    </div>
                    
                    {/* Inactive Overlay */}
                    {!isActive && (
                      <div className="absolute inset-0 bg-gray-200 dark:bg-gray-600 bg-opacity-50 dark:bg-opacity-70 rounded-lg flex items-center justify-center">
                        <span className="text-xs text-gray-600 dark:text-gray-300 font-medium">غير متاح</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* News & Updates */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-300">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-accent-900 dark:text-gray-100">الأخبار والتحديثات</h3>
            <a 
              href="/dashboard/news" 
              className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 text-sm font-medium"
            >
              عرض الكل
            </a>
          </div>

          <div className="space-y-4">
            {newsItems.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-start space-x-4 space-x-reverse p-4 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onClick={() => openNewsModal(item)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') openNewsModal(item); }}
                >
                  <div className="w-10 h-10 bg-accent-100 dark:bg-gray-700 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="text-accent-600 dark:text-gray-300" size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-sm font-medium text-accent-900 dark:text-gray-100 truncate">
                        {item.title}
                      </h4>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${item.color}`}>
                        {item.type}
                      </span>
                    </div>
                    <p className="text-sm text-accent-600 dark:text-gray-400 mb-2 line-clamp-2">{item.description}</p>
                    <div className="flex items-center text-xs text-accent-500 dark:text-gray-500">
                      <Calendar size={12} className="ml-1" />
                      {formatArabicDate(item.date, { format: 'medium' })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* News Modal */}
        {showNewsModal && selectedNews && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black bg-opacity-50" onClick={closeNewsModal} />
            <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-accent-200 dark:border-gray-700 w-full max-w-2xl">
              <div className="flex items-start justify-between p-6 border-b border-accent-200 dark:border-gray-700">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-accent-100 dark:bg-gray-700 rounded-lg flex items-center justify-center">
                    {selectedNews.icon && <selectedNews.icon className="text-accent-600 dark:text-gray-300" size={18} />}
                  </div>
                  <div>
                    <h4 className="text-lg font-semibold text-accent-900 dark:text-gray-100">{selectedNews.title}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${selectedNews.color}`}>{selectedNews.type}</span>
                      <span className="text-xs text-accent-500 dark:text-gray-400 flex items-center">
                        <Calendar size={12} className="ml-1" />
                        {formatArabicDate(selectedNews.date, { format: 'medium' })}
                      </span>
                    </div>
                  </div>
                </div>
                <button onClick={closeNewsModal} className="p-2 rounded hover:bg-accent-50 dark:hover:bg-gray-700">
                  <X size={18} className="text-accent-600 dark:text-gray-300" />
                </button>
              </div>
              <div className="p-6">
                <p className="text-accent-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {selectedNews.description || selectedNews.content}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
