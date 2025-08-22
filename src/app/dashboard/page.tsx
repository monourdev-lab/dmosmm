'use client';

console.log('🚨 DASHBOARD FILE LOADING - This should appear if the file is being imported at all');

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
import { getSupportedSites } from '@/services/stockApi';
import { formatArabicDate } from '@/lib/dateUtils';
import SiteLogo from '@/components/ui/SiteLogo';
import AnnouncementBanner from '@/components/AnnouncementBanner';

export default function DashboardPage() {
  console.log('💫 DashboardPage component mounted/rendered!');
  const { data: session, status } = useSession();
  const router = useRouter();
  const { credits } = useUserCredits();
  const [supportedSites, setSupportedSites] = useState<any>({});
  const [userStats, setUserStats] = useState<any>(null);
  const [newsItems, setNewsItems] = useState<any[]>([]);
  const [isLoadingSites, setIsLoadingSites] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingNews, setIsLoadingNews] = useState(true);
  
  console.log('🔍 Dashboard state:', { 
    supportedSitesCount: Object.keys(supportedSites).length,
    sessionStatus: status,
    hasSession: !!session,
    isLoading: isLoadingSites
  });
  
  // TEMPORARY: Force load supported sites on component mount for debugging
  useEffect(() => {
    console.log('💥 FORCE: Loading supported sites on component mount...');
    loadSupportedSites();
  }, []); // Empty dependency array means this runs only once on mount

  useEffect(() => {
    if (status === 'loading') return; // Still loading
    if (!session) router.push('/login');
  }, [session, status, router]);

  useEffect(() => {
    console.log('🔍 useEffect triggered - Session status:', { session: !!session, status });
    if (session) {
      console.log('✅ Session exists, loading data...');
      loadSupportedSites();
      loadUserStats();
      loadNews();
    } else {
      console.log('❌ No session found - this might be the issue!');
      // Let's try loading supported sites anyway to test if session is required
      console.log('🧪 Testing API call without session...');
      loadSupportedSites();
    }
  }, [session]);

  const loadSupportedSites = async () => {
    console.log('🔄 Starting loadSupportedSites...');
    try {
      setIsLoadingSites(true);
      console.log('📡 Calling getSupportedSites API...');
      const response = await getSupportedSites();
      console.log('📥 API Response received:', response);
      console.log('📥 Response type:', typeof response);
      console.log('📥 Response keys:', response ? Object.keys(response) : 'null');
      
      if (response && typeof response === 'object') {
        console.log('✅ Setting supported sites state...');
        console.log('✅ Response structure:', response);
        console.log('✅ Response entries:', Object.entries(response));
        
        setSupportedSites(response);
        
        const filteredCount = Object.entries(response).filter(([key]) => key !== 'notificationChannel').length;
        console.log('📊 Filtered sites count:', filteredCount);
        console.log('📊 All keys:', Object.keys(response));
        console.log('📊 Sample sites:', Object.entries(response).slice(0, 3));
        
        // Force a re-render to make sure the state is updated
        setTimeout(() => {
          console.log('🔄 Checking state after update:', supportedSites);
          console.log('🔄 Current count in state:', Object.keys(supportedSites).length);
        }, 100);
      } else {
        console.warn('⚠️ Invalid response format:', response);
        console.warn('⚠️ Response type:', typeof response);
        console.warn('⚠️ Response value:', response);
      }
    } catch (error) {
      console.error('❌ Error loading supported sites:', error);
      console.error('❌ Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        name: error instanceof Error ? error.name : 'Unknown'
      });
    } finally {
      setIsLoadingSites(false);
      console.log('🏁 loadSupportedSites completed');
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
      console.error('Error loading user stats:', error);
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
            icon: getIconComponent(item.icon)
          }));
          setNewsItems(newsWithIcons);
        }
      }
    } catch (error) {
      console.error('Error loading news:', error);
    } finally {
      setIsLoadingNews(false);
    }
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

  // Build stats array from real data
  const stats = userStats ? [
    {
      title: 'إجمالي التحميلات',
      value: userStats.totalDownloads.toString(),
      change: '',
      icon: Download,
      color: 'bg-blue-500'
    },
    {
      title: 'النقاط المكتسبة',
      value: userStats.earnedCredits.toLocaleString(),
      change: '',
      icon: Star,
      color: 'bg-green-500'
    },
    {
      title: 'الملفات المحفوظة',
      value: userStats.savedFiles.toString(),
      change: '',
      icon: TrendingUp,
      color: 'bg-purple-500'
    },
    {
      title: 'آخر نشاط',
      value: userStats.lastActivity,
      change: '',
      icon: Clock,
      color: 'bg-orange-500'
    }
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
            <div className="text-left">
              <div className="text-3xl font-bold">{(credits || 0).toLocaleString()}</div>
              <div className="text-primary-200 text-sm">النقاط المتاحة</div>
            </div>
          </div>
        </div>

        {/* Announcements */}
        <AnnouncementBanner className="mb-6" maxAnnouncements={2} />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-white rounded-lg p-6 shadow-sm border border-accent-200">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 ${stat.color} rounded-lg flex items-center justify-center`}>
                    <Icon className="text-white" size={20} />
                  </div>
                  {stat.change && (
                    <span className="text-green-600 text-sm font-medium">{stat.change}</span>
                  )}
                </div>
                <div className="text-2xl font-bold text-accent-900 mb-1">{stat.value}</div>
                <div className="text-sm text-accent-600">{stat.title}</div>
              </div>
            );
          })}
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-accent-200">
          <h3 className="text-lg font-semibold text-accent-900 mb-4">إجراءات سريعة</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickActions.map((action, index) => {
              const Icon = action.icon;
              return (
                <a
                  key={index}
                  href={action.href}
                  className="flex items-center p-4 rounded-lg border border-accent-200 hover:border-primary-300 hover:bg-primary-50 transition-all group"
                >
                  <div className={`w-12 h-12 ${action.color} rounded-lg flex items-center justify-center ml-4`}>
                    <Icon className="text-white" size={20} />
                  </div>
                  <div>
                    <div className="font-medium text-accent-900 group-hover:text-primary-600">
                      {action.name}
                    </div>
                    <div className="text-sm text-accent-600">{action.description}</div>
                  </div>
                </a>
              );
            })}
          </div>
        </div>

        {/* Supported Sites */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-accent-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-accent-900">المواقع المدعومة</h3>
              <p className="text-sm text-accent-600">
                {Object.entries(supportedSites).filter(([key]) => key !== 'notificationChannel').length} موقع متاح للتحميل
              </p>
            </div>
            <a 
              href="/dashboard/downloads" 
              className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center space-x-1 space-x-reverse"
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
                        ? 'border-green-200 bg-green-50' 
                        : 'border-gray-200 bg-gray-50'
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
                    <div className="text-xs font-medium text-accent-900 mb-1 truncate" title={name}>
                      {name}
                    </div>
                    
                    {/* Price */}
                    <div className={`text-xs font-bold ${
                      isActive ? 'text-green-600' : 'text-gray-500'
                    }`}>
                      {price} نقطة
                    </div>
                    
                    {/* Inactive Overlay */}
                    {!isActive && (
                      <div className="absolute inset-0 bg-gray-200 bg-opacity-50 rounded-lg flex items-center justify-center">
                        <span className="text-xs text-gray-600 font-medium">غير متاح</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* News & Updates */}
        <div className="bg-white rounded-lg p-6 shadow-sm border border-accent-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-accent-900">الأخبار والتحديثات</h3>
            <a 
              href="/dashboard/news" 
              className="text-primary-600 hover:text-primary-700 text-sm font-medium"
            >
              عرض الكل
            </a>
          </div>

          <div className="space-y-4">
            {newsItems.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="flex items-start space-x-4 space-x-reverse p-4 rounded-lg hover:bg-accent-50 transition-colors">
                  <div className="w-10 h-10 bg-accent-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Icon className="text-accent-600" size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-sm font-medium text-accent-900 truncate">
                        {item.title}
                      </h4>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${item.color}`}>
                        {item.type}
                      </span>
                    </div>
                    <p className="text-sm text-accent-600 mb-2">{item.description}</p>
                    <div className="flex items-center text-xs text-accent-500">
                      <Calendar size={12} className="ml-1" />
                      {formatArabicDate(item.date, { format: 'medium' })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
