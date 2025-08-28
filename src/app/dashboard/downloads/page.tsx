'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { useUserCredits } from '@/contexts/UserCreditsContext';
import CaptchaWrapper from '@/components/security/CaptchaWrapper';
import {
  Download,
  Eye,
  ExternalLink,
  FileImage,
  Trash2,
  Plus,
  AlertCircle,
  CheckCircle,
  Clock,
  X,
  Search,
  Filter,
  Grid3X3,
  List,
  Star,
  TrendingUp,
  Zap,
  Globe,
  Image as ImageIcon,
  Video,
  Music,
  Palette,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Copy,
  RefreshCw,
  History,
  Shield,
} from 'lucide-react';
import {
  parseStockUrl,
  downloadFile,
  StockInfo,
} from '@/services/stockApi';
import AdvancedUrlInput from '@/components/downloads/AdvancedUrlInput';
import { parseStockUrlAdvanced, type ParsedUrl as AdvancedParsedUrl } from '@/lib/urlUtils';
import { getProviderCreditCost } from '@/config/providerCredits';

interface ParsedUrl {
  url: string;
  site: string | null;
  id: string | null;
  status:
    | 'pending'
    | 'loading'
    | 'preview'
    | 'downloading'
    | 'completed'
    | 'error';
  info?: StockInfo['data'];
  taskId?: string;
  error?: string;
  downloadLink?: string;
}

export default function DownloadsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const {
    credits,
    refreshCredits,
    loading: creditsLoading,
    error: creditsError,
  } = useUserCredits();

  // Debug logging for credit system
  useEffect(() => {
    console.log('🔍 Downloads page - Credit system state:', {
      credits,
      creditsLoading,
      creditsError,
      session: !!session,
    });
  }, [
    credits,
    creditsLoading,
    creditsError,
    session,
  ]);
  const [urlsText, setUrlsText] = useState('');
  const [parsedUrls, setParsedUrls] = useState<ParsedUrl[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<ParsedUrl[]>([]);
  
  // Enhanced queue system state
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [queueName, setQueueName] = useState('');
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [processingQueue, setProcessingQueue] = useState(false);
  // Remove plan selection - unified credit system
  // const [selectedPlan, setSelectedPlan] = useState<'credit' | 'monthly'>('credit');
  const [totalCost, setTotalCost] = useState(0);
  
  // Security-related state
  const [securityAssessment, setSecurityAssessment] = useState<{
    requiresCaptcha: boolean;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    reasons: string[];
  } | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [securityScore, setSecurityScore] = useState<number>(0);
  const [supportedSites, setSupportedSites] = useState<any>({});
  const [isLoadingSites, setIsLoadingSites] = useState(false);
  const [sitesError, setSitesError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) router.push('/login');
  }, [session, status, router]);

  // Load supported sites on mount
  useEffect(() => {
    const loadUserData = async () => {
      try {
        // Load supported sites
        console.log('🔄 Starting to load supported sites...');
        setIsLoadingSites(true);
        setSitesError(null);

        const response = await fetch('/api/stock/sites');
        const sitesResponse = response.ok ? await response.json() : null;
        console.log(
          '✅ Downloads page - getSupportedSites response:',
          sitesResponse
        );
        console.log('📊 Downloads page - response type:', typeof sitesResponse);
        console.log(
          '🔑 Downloads page - response keys count:',
          sitesResponse ? Object.keys(sitesResponse).length : 'null'
        );

        if (sitesResponse && typeof sitesResponse === 'object') {
          // Filter out the notificationChannel if it exists
          const { notificationChannel, ...sites } = sitesResponse;
          console.log('🏠 Filtered sites:', Object.keys(sites).length, 'sites');
          setSupportedSites(sites);
          setSitesError(null);
        } else {
          console.warn('⚠️ Invalid sites response:', sitesResponse);
          setSitesError('استجابة غير صحيحة من الخادم');
        }
      } catch (error) {
        console.error('❌ Error loading supported sites:', error);
        setSitesError(
          error instanceof Error
            ? error.message
            : 'خطأ في تحميل المواقع المدعومة'
        );
        // Set empty object to show the empty state
        setSupportedSites({});
      } finally {
        setIsLoadingSites(false);
      }
    };

    if (session) {
      loadUserData();
    }
  }, [session]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  // Source icons mapping - same as files page
  const getSourceIcon = (source: string): string => {
    const iconMap: Record<string, string> = {
      // Stock Photo Sites
      shutterstock: '/icons/shutterstock.png',
      adobestock: '/icons/adobestock.png',
      'adobe stock': '/icons/adobestock.png',
      adobe: '/icons/adobestock.png',
      freepik: '/icons/freepik.png',
      vfreepik: '/icons/vfreepik.png',
      istockphoto: '/icons/istockphoto.png',
      istock: '/icons/istockphoto.png',
      depositphotos: '/icons/depositphotos.png',
      dreamstime: '/icons/dreamstime.png',
      vectorstock: '/icons/vectorstock.png',
      vecteezy: '/icons/vecteezy.png',
      envato: '/icons/envato.png',
      rawpixel: '/icons/rawpixel.png',
      yellowimages: '/icons/yellowimages.png',
      alamy: '/icons/alamy.png',

      // Design Resources
      creativefabrica: '/icons/creativefabrica.png',
      'creative fabrica': '/icons/creativefabrica.png',
      flaticon: '/icons/flaticon.png',
      iconscout: '/icons/iconscout.png',
      ui8: '/icons/ui8.png',
      uihut: '/icons/uihut.png',
      craftwork: '/icons/craftwork.png',
      deeezy: '/icons/deeezy.png',
      designi: '/icons/designi.png',
      pixeden: '/icons/pixeden.png',
      pixelbuddha: '/icons/pixelbuddha.png',
      pixelsquid: '/icons/pixelsquid.png',
      mockupcloud: '/icons/mockupcloud.png',

      // Video/Audio
      artgrid: '/icons/artgrid_HD.png',
      artlist: '/icons/artlist_footage.png',
      motionarray: '/icons/motionarray.png',
      motionelements: '/icons/motionelements.png',
      storyblocks: '/icons/storyblocks.png',
      footagecrate: '/icons/footagecrate.png',
      epidemicsound: '/icons/epidemicsound.png',
      soundstripe: '/icons/soundstripe.png',

      // Video variants
      vshutter: '/icons/vshutter.png',
      vshutter4k: '/icons/vshutter4k.png',
      mshutter: '/icons/mshutter.png',

      // Free sites (keep some emojis for now if no icon available)
      pixabay: '🆓',
      unsplash: '📷',
      pexels: '📷',
      canva: '🎨',
      'getty images': '📸',
      getty: '📸',
      pond5: '🎬',
      '500px': '📸',
      '123rf': '🎯',
    };

    return iconMap[source.toLowerCase()] || '/icons/default.svg';
  };

  // Helper function to check if icon is an emoji or image path
  const isEmojiIcon = (iconPath: string): boolean => {
    return !iconPath.startsWith('/icons/');
  };

  // Helper function to get site color
  const getSiteColor = (siteName: string): string => {
    const colorMap: { [key: string]: string } = {
      shutterstock: 'bg-red-500',
      'adobe stock': 'bg-purple-500',
      adobe: 'bg-purple-500',
      istock: 'bg-blue-500',
      istockphoto: 'bg-blue-500',
      freepik: 'bg-green-500',
      depositphotos: 'bg-orange-500',
      dreamstime: 'bg-pink-500',
      '123rf': 'bg-indigo-500',
      vectorstock: 'bg-yellow-500',
      'getty images': 'bg-gray-700',
      getty: 'bg-gray-700',
      alamy: 'bg-blue-600',
      pond5: 'bg-teal-500',
      storyblocks: 'bg-purple-600',
      envato: 'bg-green-600',
      pixabay: 'bg-emerald-500',
      unsplash: 'bg-gray-800',
      pexels: 'bg-teal-600',
      canva: 'bg-indigo-600',
      flaticon: 'bg-orange-600',
      vecteezy: 'bg-red-400',
      '500px': 'bg-blue-400',
    };
    const lowerName = siteName.toLowerCase();
    return colorMap[lowerName] || 'bg-accent-500';
  };

  // Helper function to get user-facing cost (not the internal API cost)
  const getUserFacingCost = (provider: string | null): number => {
    if (!provider) return 1; // Default cost
    return getProviderCreditCost(provider);
  };

  // Enhanced URL parsing with advanced features
  const handleAdvancedUrlsChange = (text: string, advancedParsed?: AdvancedParsedUrl[]) => {
    setUrlsText(text);
    
    if (advancedParsed) {
      // Convert advanced parsed URLs to the format expected by the existing code
      const converted: ParsedUrl[] = advancedParsed.map(advanced => ({
        url: advanced.url,
        site: advanced.site,
        id: advanced.id,
        status: advanced.status,
        info: advanced.info,
        taskId: advanced.taskId,
        error: advanced.error,
        downloadLink: advanced.downloadLink
      }));
      setParsedUrls(converted);
    } else {
      // Fallback to original parsing for compatibility
      const parseUrlsFromText = (text: string): ParsedUrl[] => {
        if (!text.trim()) return [];

        const urls = text
          .split('\n')
          .map((url) => url.trim())
          .filter((url) => url.length > 0)
          .slice(0, 50);

        return urls.map((url) => ({
          url,
          ...parseStockUrl(url),
          status: 'pending' as const,
        }));
      };
      
      const parsed = parseUrlsFromText(text);
      setParsedUrls(parsed);
    }
  };

  // Handle advanced parsed URLs
  const handleParsedUrlsChange = (advancedParsed: AdvancedParsedUrl[]) => {
    const converted: ParsedUrl[] = advancedParsed.map(advanced => ({
      url: advanced.url,
      site: advanced.site,
      id: advanced.id,
      status: advanced.status,
      info: advanced.info,
      taskId: advanced.taskId,
      error: advanced.error,
      downloadLink: advanced.downloadLink
    }));
    setParsedUrls(converted);
  };

  // Security assessment for downloads
  const performSecurityAssessment = async () => {
    try {
      const response = await fetch('/api/security/assess-risk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          urls: parsedUrls.map(u => u.url),
          userAgent: navigator.userAgent,
          timestamp: Date.now()
        }),
      });

      if (response.ok) {
        const assessment = await response.json();
        setSecurityAssessment(assessment);
        setSecurityScore(assessment.securityScore || 0);
        
        // If high risk, require CAPTCHA
        if (assessment.riskLevel === 'HIGH' || assessment.riskLevel === 'CRITICAL') {
          setSecurityAssessment(prev => prev ? { ...prev, requiresCaptcha: true } : null);
        }
      }
    } catch (error) {
      console.error('Security assessment failed:', error);
      // Default to medium risk if assessment fails
      setSecurityAssessment({
        requiresCaptcha: true,
        riskLevel: 'MEDIUM',
        reasons: ['Security assessment unavailable']
      });
    }
  };
  
  // Preview stock information before download
  const previewStocks = async () => {
    const validUrls = parsedUrls.filter((u) => u.url && u.site && u.id);

    if (validUrls.length === 0) {
      alert('يرجى إدخال روابط صحيحة للملفات');
      return;
    }
    
    // Perform security assessment before preview
    await performSecurityAssessment();

    setIsLoading(true);
    const previewData: ParsedUrl[] = [];
    let cost = 0;

    for (const urlData of validUrls) {
      try {
        console.log('Getting stock info for:', urlData.site, urlData.id);
        
        // Build API URL with parameters
        const params = new URLSearchParams({
          site: urlData.site!,
          id: urlData.id!,
        });
        if (urlData.url) {
          params.append('url', urlData.url);
        }
        
        const response = await fetch(`/api/stock/info?${params}`);
        const info = response.ok ? await response.json() : { success: false, message: 'Failed to fetch stock info' };
        
        console.log('Stock info response:', info);

        if (info.success && info.data) {
          // Use user-facing cost instead of API cost
          const userFacingCost = getUserFacingCost(urlData.site);
          previewData.push({
            ...urlData,
            status: 'preview',
            info: {
              ...info.data,
              cost: userFacingCost, // Override API cost with user-facing cost
            },
          });
          cost += userFacingCost;
        } else {
          console.log('Stock info error:', info);
          previewData.push({
            ...urlData,
            status: 'error',
            error: info.message || (typeof info.data === 'string' ? info.data : JSON.stringify(info.data)) || 'فشل في جلب معلومات الملف',
          });
        }
      } catch (error: any) {
        console.error('Stock info error:', error);
        previewData.push({
          ...urlData,
          status: 'error',
          error: 'خطأ في الاتصال بالخادم: ' + (error?.message || 'مجهول'),
        });
      }
    }

    setPreviewUrls(previewData);
    setTotalCost(cost);
    setIsLoading(false);
    setShowPreviewModal(true);
  };

  // Handle CAPTCHA verification
  const handleCaptchaVerify = (token: string, score?: number) => {
    setCaptchaToken(token);
    console.log('CAPTCHA verified with score:', score);
  };

  const handleCaptchaError = (error: string) => {
    console.error('CAPTCHA error:', error);
    setCaptchaToken(null);
  };
  
  // Confirm and start downloads
  const confirmDownloads = async () => {
    const validPreviewUrls = previewUrls.filter(
      (u) => u.status === 'preview' && u.info
    );

    // Check if user has enough credits
    if (totalCost > (credits || 0)) {
      alert('رصيد النقاط غير كافي لإتمام هذه التحميلات');
      return;
    }
    
    // Security validation
    if (securityAssessment?.requiresCaptcha && !captchaToken) {
      alert('يرجى إكمال التحقق الأمني قبل المتابعة');
      return;
    }

    setShowPreviewModal(false);
    setIsLoading(true);

    // Update URLs with downloading status
    const downloadingUrls = parsedUrls.map((url) => {
      const previewUrl = validPreviewUrls.find((p) => p.url === url.url);
      if (previewUrl && previewUrl.info) {
        return {
          ...url,
          status: 'downloading' as const,
          info: previewUrl.info,
        };
      }
      return url;
    });
    setParsedUrls(downloadingUrls);

    // Start download process for each valid URL using the local API
    for (let i = 0; i < downloadingUrls.length; i++) {
      const urlData = downloadingUrls[i];
      if (urlData.status === 'downloading' && urlData.site && urlData.id) {
        try {
          // Enhanced download with security token
          const downloadHeaders: HeadersInit = {
            'Content-Type': 'application/json',
          };
          
          // Add security token if available
          if (captchaToken) {
            downloadHeaders['X-Captcha-Token'] = captchaToken;
          }
          
          // Use the new downloadFile function that handles everything
          const downloadResponse = await downloadFile(
            urlData.url,
            urlData.site,
            urlData.id,
            'credit' // Use unified credit system
          );

          if (downloadResponse.success && downloadResponse.data?.downloadUrl) {
            // Update URL with completed status and download link
            setParsedUrls((prevUrls) => {
              const newUrls = [...prevUrls];
              newUrls[i] = {
                ...newUrls[i],
                status: 'completed',
                downloadLink: downloadResponse.data.downloadUrl,
              };
              return newUrls;
            });

            // Refresh credits after successful download
            refreshCredits();
          } else {
            // Handle download failure
            setParsedUrls((prevUrls) => {
              const newUrls = [...prevUrls];
              newUrls[i] = {
                ...newUrls[i],
                status: 'error',
                error: downloadResponse.message || 'فشل في تحميل الملف',
              };
              return newUrls;
            });
          }
        } catch (error) {
          // Handle network/API error
          setParsedUrls((prevUrls) => {
            const newUrls = [...prevUrls];
            newUrls[i] = {
              ...newUrls[i],
              status: 'error',
              error: 'خطأ في الشبكة',
            };
            return newUrls;
          });
        }
      }
    }

    setIsLoading(false);
  };

  const getStatusIcon = (status: ParsedUrl['status']) => {
    switch (status) {
      case 'pending':
        return null;
      case 'loading':
        return <Clock className="animate-spin text-yellow-500" size={16} />;
      case 'preview':
        return <Eye className="text-blue-500" size={16} />;
      case 'downloading':
        return <Download className="animate-pulse text-blue-500" size={16} />;
      case 'completed':
        return <CheckCircle className="text-green-500" size={16} />;
      case 'error':
        return <AlertCircle className="text-red-500" size={16} />;
      default:
        return null;
    }
  };

  const getStatusText = (status: ParsedUrl['status']) => {
    switch (status) {
      case 'pending':
        return 'في الانتظار';
      case 'loading':
        return 'جاري التحميل...';
      case 'preview':
        return 'جاهز للمعاينة';
      case 'downloading':
        return 'جاري التحميل...';
      case 'completed':
        return 'مكتمل';
      case 'error':
        return 'خطأ';
      default:
        return '';
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-accent-900 dark:text-gray-100">
              تحميل الملفات الأصلية
            </h1>
            <p className="mt-1 text-accent-600 dark:text-gray-400">
              أدخل روابط الملفات المراد تحميلها من المواقع المدعومة (حتى 50
              رابط مع نظام الطوابير الذكي)
            </p>
          </div>

<div className="mt-4 flex items-center space-x-2 space-x-reverse lg:mt-0">
            <div className="rounded-lg bg-primary-50 dark:bg-primary-900/20 px-3 py-2">
              <span className="text-sm text-primary-700 dark:text-primary-300">النقاط المتاحة: </span>
              <span className="font-bold text-primary-900 dark:text-primary-200">
                {(credits ?? 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Supported Sites - Compact Design */}
        <div className="rounded-xl border border-accent-200 dark:border-gray-700 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-4 shadow-md transition-all duration-300 hover:shadow-lg">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className="rounded-lg bg-primary-100 dark:bg-primary-900 p-2">
                <Globe className="h-6 w-6 text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-accent-900 dark:text-gray-100">
                  المواقع المدعومة
                </h3>
                <p className="text-xs text-accent-600 dark:text-gray-400">
                  مواقع الصور والفيديوهات المدعومة
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2 space-x-reverse">
              <span className="rounded-full bg-gradient-to-r from-primary-500 to-primary-600 px-3 py-1 text-xs font-bold text-white shadow-sm">
                {isLoadingSites ? (
                  <span className="flex items-center">
                    <RefreshCw className="ml-1 animate-spin" size={14} />
                    جاري التحميل...
                  </span>
                ) : (
                  <span className="flex items-center">
                    <Star className="ml-1" size={14} />
                    {Object.keys(supportedSites).length || 0} موقع متاح
                  </span>
                )}
              </span>
            </div>
          </div>

          {isLoadingSites ? (
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="mx-auto mb-4 h-12 w-12 animate-pulse rounded-full bg-gradient-to-r from-primary-400 to-primary-600"></div>
                <div className="h-2 w-32 animate-pulse rounded-full bg-primary-200 dark:bg-primary-800"></div>
              </div>
            </div>
          ) : sitesError ? (
            <div className="rounded-xl bg-red-50 dark:bg-red-900/20 p-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/40">
                <AlertCircle size={32} className="text-red-500" />
              </div>
              <h4 className="mb-2 text-lg font-semibold text-red-700 dark:text-red-400">
                خطأ في تحميل المواقع المدعومة
              </h4>
              <p className="mb-4 text-sm text-red-600 dark:text-red-300">{sitesError}</p>
              <button
                onClick={() => {
                  if (session) {
                    const loadUserData = async () => {
                      try {
                        console.log('🔄 Retrying to load supported sites...');
                        setIsLoadingSites(true);
                        setSitesError(null);

                        const response = await fetch('/api/stock/sites');
                        const sitesResponse = response.ok ? await response.json() : null;
                        console.log(
                          '✅ Downloads page - getSupportedSites response:',
                          sitesResponse
                        );

                        if (
                          sitesResponse &&
                          typeof sitesResponse === 'object'
                        ) {
                          const { notificationChannel, ...sites } =
                            sitesResponse;
                          setSupportedSites(sites);
                          setSitesError(null);
                        } else {
                          setSitesError('استجابة غير صحيحة من الخادم');
                        }
                      } catch (error) {
                        console.error(
                          '❌ Error retrying supported sites:',
                          error
                        );
                        setSitesError(
                          error instanceof Error
                            ? error.message
                            : 'خطأ في تحميل المواقع المدعومة'
                        );
                        setSupportedSites({});
                      } finally {
                        setIsLoadingSites(false);
                      }
                    };
                    loadUserData();
                  }
                }}
                className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-red-500 px-6 py-3 text-sm font-medium text-white transition-all duration-200 hover:bg-red-600 hover:shadow-lg"
              >
                <RefreshCw size={16} />
                <span>إعادة المحاولة</span>
              </button>
            </div>
          ) : Object.keys(supportedSites).length > 0 ? (
            <div className="space-y-6">
              {/* Debug information */}
              <div className="mb-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3">
                <div className="text-sm text-blue-700 dark:text-blue-300">
                  <strong>تشخيص النظام:</strong> تم تحميل {Object.keys(supportedSites).length} موقع من الخادم الرئيسي
                  {supportedSites.freepik && (
                    <span className="mr-2 inline-flex items-center rounded-full bg-green-100 dark:bg-green-900 px-2 py-1 text-xs font-medium text-green-800 dark:text-green-200">
                      ✓ Freepik متاح ({supportedSites.freepik.price} كريديت)
                    </span>
                  )}
                </div>
              </div>
              
              {/* Enhanced horizontal scroll with better controls */}
              <div className="relative">
                <div
                  id="sites-container"
                  className="scrollbar-hide flex space-x-2 space-x-reverse overflow-x-auto pb-3"
                  style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                >
                  {Object.entries(supportedSites).map(
                    ([siteName, siteData]: [string, any], index) => {
                      const getCost = () => {
                        if (
                          siteData?.cost &&
                          siteData.cost !== '?' &&
                          siteData.cost !== 'متغير' &&
                          typeof siteData.cost === 'number'
                        ) {
                          return siteData.cost;
                        }
                        return getUserFacingCost(siteName);
                      };

                      const cost = getCost();
                      const isActive = siteData?.active !== false;

                      return (
                        <div key={index} className="group flex-shrink-0">
                          <div className={`relative w-32 cursor-pointer rounded-xl border border-transparent p-3 transition-all duration-300 transform hover:scale-105 ${
                            isActive 
                              ? 'border-primary-200 dark:border-primary-700 bg-white dark:bg-gray-800 hover:border-primary-400 dark:hover:border-primary-500 hover:shadow-2xl dark:hover:shadow-primary-500/10' 
                              : 'border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 opacity-75'
                          }`}>
                            {/* Enhanced status indicator with glow effect */}
                            <div className="absolute right-2 top-2">
                              <div
                                className={`h-2 w-2 rounded-full transition-all duration-300 ${
                                  isActive 
                                    ? 'bg-green-400 shadow-lg shadow-green-400/50 animate-pulse' 
                                    : 'bg-red-400 shadow-lg shadow-red-400/50'
                                }`}
                              ></div>
                            </div>

                            {/* Category badge */}
                            <div className="absolute left-1 top-1">
                              <div className="rounded-full bg-accent-100 dark:bg-accent-800 px-1.5 py-0.5">
                                {siteName.includes('video') || siteName.includes('footage') ? (
                                  <Video size={10} className="text-accent-600 dark:text-accent-400" />
                                ) : siteName.includes('audio') || siteName.includes('sound') ? (
                                  <Music size={10} className="text-accent-600 dark:text-accent-400" />
                                ) : (
                                  <ImageIcon size={10} className="text-accent-600 dark:text-accent-400" />
                                )}
                              </div>
                            </div>

                            {/* Enhanced Site Icon with better presentation */}
                            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-accent-50 to-accent-100 dark:from-gray-600 dark:to-gray-700 shadow-md transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg">
                              {isEmojiIcon(getSourceIcon(siteName)) ? (
                                <div
                                  className={`h-full w-full ${getSiteColor(siteName)} flex items-center justify-center rounded-xl text-xl text-white shadow-inner`}
                                >
                                  {getSourceIcon(siteName)}
                                </div>
                              ) : (
                                <img
                                  src={getSourceIcon(siteName)}
                                  alt={siteName}
                                  className="h-10 w-10 object-contain transition-transform duration-300 group-hover:scale-110"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                    const parent = target.parentElement;
                                    if (
                                      parent &&
                                      !parent.querySelector('.fallback-emoji')
                                    ) {
                                      const fallback = document.createElement('div');
                                      fallback.className = `fallback-emoji w-full h-full ${getSiteColor(siteName)} rounded-xl flex items-center justify-center text-white text-xl shadow-inner`;
                                      fallback.textContent = '🖼️';
                                      parent.appendChild(fallback);
                                    }
                                  }}
                                />
                              )}
                            </div>

                            {/* Enhanced Site Name with better typography */}
                            <h4
                              className="mb-2 text-center text-xs font-bold leading-tight text-accent-900 dark:text-gray-100 transition-colors duration-300"
                              title={siteName}
                            >
                              {siteName.length > 12
                                ? siteName.substring(0, 12) + '...'
                                : siteName}
                            </h4>

                            {/* Enhanced Price with gradient and animation */}
                            <div className="text-center">
                              <div className={`inline-flex items-center space-x-1 space-x-reverse rounded-full px-2 py-1 text-xs font-bold text-white shadow-sm transition-all duration-300 group-hover:shadow-md ${
                                cost <= 2 
                                  ? 'bg-gradient-to-r from-green-500 to-green-600 group-hover:from-green-600 group-hover:to-green-700' 
                                  : cost <= 5 
                                  ? 'bg-gradient-to-r from-blue-500 to-blue-600 group-hover:from-blue-600 group-hover:to-blue-700'
                                  : cost <= 10
                                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 group-hover:from-orange-600 group-hover:to-orange-700'
                                  : 'bg-gradient-to-r from-red-500 to-red-600 group-hover:from-red-600 group-hover:to-red-700'
                              }`}>
                                <Zap size={12} className="animate-pulse" />
                                <span>{cost} نقطة</span>
                              </div>
                            </div>

                            {/* Hover overlay with more info */}
                            <div className="absolute inset-0 rounded-2xl bg-primary-600/0 transition-all duration-300 group-hover:bg-primary-600/5">
                              <div className="flex h-full items-end justify-center opacity-0 transition-all duration-300 group-hover:opacity-100">
                                <div className="mb-2 rounded-full bg-black/70 px-3 py-1 text-xs text-white">
                                  {isActive ? 'متاح الآن' : 'غير متاح'}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>

                {/* Enhanced scroll navigation */}
                <div className="mt-2 flex items-center justify-center space-x-3 space-x-reverse">
                  <button
                    onClick={() => {
                      const container = document.getElementById('sites-container');
                      if (container) {
                        container.scrollBy({ left: -200, behavior: 'smooth' });
                      }
                    }}
                    className="rounded-full bg-white dark:bg-gray-700 p-1.5 shadow-md transition-all duration-200 hover:bg-primary-50 dark:hover:bg-gray-600 hover:shadow-lg"
                  >
                    <ChevronLeft size={16} className="text-accent-600 dark:text-gray-400" />
                  </button>
                  
                  <div className="flex space-x-2 space-x-reverse">
                    <div className="h-2 w-2 rounded-full bg-primary-300 transition-all duration-300"></div>
                    <div className="h-2 w-8 rounded-full bg-primary-500 transition-all duration-300"></div>
                    <div className="h-2 w-2 rounded-full bg-primary-300 transition-all duration-300"></div>
                  </div>
                  
                  <button
                    onClick={() => {
                      const container = document.getElementById('sites-container');
                      if (container) {
                        container.scrollBy({ left: 200, behavior: 'smooth' });
                      }
                    }}
                    className="rounded-full bg-white dark:bg-gray-700 p-1.5 shadow-md transition-all duration-200 hover:bg-primary-50 dark:hover:bg-gray-600 hover:shadow-lg"
                  >
                    <ChevronRight size={16} className="text-accent-600 dark:text-gray-400" />
                  </button>
                </div>
              </div>

              {/* Enhanced stats section */}
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-2 text-center">
                  <div className="flex items-center justify-center space-x-2 space-x-reverse">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <span className="text-xs font-semibold text-green-800 dark:text-green-400">
                      نطاق الأسعار
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-bold text-green-900 dark:text-green-300">
                    1-15 نقطة
                  </p>
                </div>
                
                <div className="rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-2 text-center">
                  <div className="flex items-center justify-center space-x-2 space-x-reverse">
                    <Palette className="h-4 w-4 text-blue-600" />
                    <span className="text-xs font-semibold text-blue-800 dark:text-blue-400">
                      أنواع المحتوى
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-bold text-blue-900 dark:text-blue-300">
                    صور • فيديو • صوت
                  </p>
                </div>
                
                <div className="rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-2 text-center">
                  <div className="flex items-center justify-center space-x-2 space-x-reverse">
                    <Zap className="h-4 w-4 text-purple-600" />
                    <span className="text-xs font-semibold text-purple-800 dark:text-purple-400">
                      التحميل السريع
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm font-bold text-purple-900 dark:text-purple-300">
                    فوري
                  </p>
                </div>
              </div>

              {/* Quick tip */}
              <div className="rounded-lg bg-gradient-to-r from-primary-50 to-primary-100 dark:from-primary-900/20 dark:to-primary-800/20 p-2">
                <div className="flex items-start space-x-2 space-x-reverse">
                  <div className="rounded-md bg-primary-500 p-1.5">
                    <Search className="h-3 w-3 text-white" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-primary-800 dark:text-primary-300">
                      💡 نصيحة: اسحب أفقياً لاستكشاف جميع المواقع المتاحة
                    </p>
                    <p className="mt-0.5 text-xs text-primary-600 dark:text-primary-400">
                      يمكنك تحميل حتى 50 ملف في المرة الواحدة مع نظام الطوابير الذكي والمعالجة التلقائية
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-accent-50 dark:bg-gray-700 py-16 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-accent-100 dark:bg-gray-600">
                <FileImage size={32} className="text-accent-400 dark:text-gray-300" />
              </div>
              <h4 className="mb-2 text-lg font-semibold text-accent-700 dark:text-gray-300">
                لا توجد مواقع متاحة حالياً
              </h4>
              <p className="text-sm text-accent-500 dark:text-gray-400">
                يرجى المحاولة مرة أخرى لاحقاً
              </p>
            </div>
          )}
        </div>

        {/* Plan Selector removed - unified credit system now */}

        {/* Advanced URL Input Section with All Enhanced Features */}
        <div className="rounded-xl border border-accent-200 dark:border-gray-700 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-6 shadow-lg transition-all duration-300">
          <div className="mb-6">
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className="rounded-lg bg-blue-100 dark:bg-blue-900 p-2">
                <Download className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-accent-900 dark:text-gray-100">
                  إدخال روابط الملفات المتقدم
                </h3>
                <p className="text-sm text-accent-600 dark:text-gray-400">
                  🔗 سحب وإسقاط • 📊 استيراد مجمع • 🤖 اقتراحات ذكية • 🔍 تحليل تلقائي • 📋 مراقبة الحافظة
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Advanced URL Input Component */}
            <AdvancedUrlInput
              value={urlsText}
              onChange={handleAdvancedUrlsChange}
              onParsedUrlsChange={handleParsedUrlsChange}
              maxUrls={50}
              placeholder="أدخل روابط الملفات هنا، كل رابط في سطر منفصل..."
              disabled={isLoading}
            />

            {/* Advanced URL Analysis Results - now handled by the AdvancedUrlInput component */}
            {/* The URL detection results are now integrated into the AdvancedUrlInput component above */}
            
            {/* Quick Actions */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 space-x-reverse">
                <button
                  onClick={() => {
                    const sampleUrls = [
                      'https://www.shutterstock.com/image-photo/beautiful-sunset-landscape-123456789',
                      'https://stock.adobe.com/photo/mountain-view-nature-987654321',
                      'https://www.istockphoto.com/photo/modern-city-skyline-gm456789123'
                    ].join('\n');
                    setUrlsText(sampleUrls);
                    handleAdvancedUrlsChange(sampleUrls);
                  }}
                  className="inline-flex items-center space-x-1 space-x-reverse rounded-lg bg-accent-100 dark:bg-gray-700 px-3 py-2 text-xs font-medium text-accent-700 dark:text-gray-300 hover:bg-accent-200 dark:hover:bg-gray-600 transition-colors duration-200"
                >
                  <Zap size={12} />
                  <span>تجربة روابط تجريبية</span>
                </button>
                
                <button
                  onClick={() => {
                    const lines = urlsText.split('\n');
                    const uniqueLines = [...new Set(lines.map(line => line.trim()))].filter(line => line);
                    const cleanText = uniqueLines.join('\n');
                    setUrlsText(cleanText);
                    handleAdvancedUrlsChange(cleanText);
                  }}
                  className="inline-flex items-center space-x-1 space-x-reverse rounded-lg bg-accent-100 dark:bg-gray-700 px-3 py-2 text-xs font-medium text-accent-700 dark:text-gray-300 hover:bg-accent-200 dark:hover:bg-gray-600 transition-colors duration-200"
                >
                  <RefreshCw size={12} />
                  <span>تنظيف وإزالة المكرر</span>
                </button>
                
                {/* Security Score Display */}
                {securityScore > 0 && (
                  <div className={`inline-flex items-center space-x-2 space-x-reverse rounded-lg px-3 py-2 text-xs font-medium ${
                    securityScore >= 80 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' :
                    securityScore >= 60 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' :
                    securityScore >= 40 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400' :
                    'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  }`}>
                    <Shield size={12} />
                    <span>نقاط الأمان: {securityScore}/100</span>
                  </div>
                )}
              </div>
              
              {/* Enhanced Preview Button */}
              <button
                onClick={previewStocks}
                disabled={
                  isLoading || !parsedUrls.some((u) => u.url && u.site && u.id)
                }
                className={`relative overflow-hidden rounded-xl px-8 py-4 font-bold text-white transition-all duration-300 transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:transform-none ${
                  isLoading
                    ? 'bg-gradient-to-r from-yellow-500 to-orange-500'
                    : 'bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 shadow-lg hover:shadow-xl'
                }`}
              >
                <div className="relative z-10 flex items-center space-x-2 space-x-reverse">
                  {isLoading ? (
                    <>
                      <RefreshCw className="animate-spin" size={20} />
                      <span>جاري التحليل والمعاينة...</span>
                    </>
                  ) : (
                    <>
                      <Eye size={20} />
                      <span>
                        معاينة الملفات ({parsedUrls.filter((u) => u.site && u.id).length})
                      </span>
                      <TrendingUp size={16} className="animate-pulse" />
                    </>
                  )}
                </div>
                
                {/* Animated background for loading state */}
                {isLoading && (
                  <div className="absolute inset-0 bg-gradient-to-r from-primary-400 via-blue-500 to-purple-500 opacity-50 animate-pulse"></div>
                )}
              </button>
            </div>
            
            {/* Smart help section */}
            {parsedUrls.length === 0 && (
              <div className="rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-4">
                <div className="flex items-start space-x-3 space-x-reverse">
                  <div className="rounded-lg bg-blue-500 p-2">
                    <Search className="h-4 w-4 text-white" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-semibold text-blue-800 dark:text-blue-300 mb-2">
                      كيفية الحصول على الروابط الصحيحة:
                    </h4>
                    <div className="space-y-2 text-xs text-blue-700 dark:text-blue-400">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <div className="w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-[10px]">1</div>
                        <span>اذهب إلى موقع الصور (مثل Shutterstock أو Adobe Stock)</span>
                      </div>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <div className="w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-[10px]">2</div>
                        <span>ابحث عن الصورة أو الفيديو المطلوب</span>
                      </div>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <div className="w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-[10px]">3</div>
                        <span>انسخ رابط الصفحة من شريط العنوان والصقه هنا</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {/* Security Assessment and CAPTCHA */}
            {securityAssessment && (
              <div className="mt-6">
                <CaptchaWrapper
                  siteKey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY || 'test-key'}
                  provider="recaptcha"
                  action="download"
                  threshold={0.5}
                  size="invisible"
                  theme="light"
                  onVerify={handleCaptchaVerify}
                  onError={handleCaptchaError}
                  required={securityAssessment.requiresCaptcha}
                  riskAssessment={securityAssessment}
                />
              </div>
            )}
          </div>
        </div>

        {/* Enhanced Results Section with Premium Design */}
        {parsedUrls.some((u) => u.status !== 'pending') && (
          <div className="rounded-xl border border-accent-200 dark:border-gray-700 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-6 shadow-lg transition-all duration-300">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center space-x-3 space-x-reverse">
                <div className="rounded-lg bg-green-100 dark:bg-green-900 p-2">
                  <History className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-accent-900 dark:text-gray-100">
                    نتائج التحميل
                  </h3>
                  <p className="text-sm text-accent-600 dark:text-gray-400">
                    حالة وتقدم عمليات التحميل
                  </p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2 space-x-reverse">
                <span className="rounded-full bg-gradient-to-r from-green-500 to-green-600 px-4 py-2 text-sm font-bold text-white shadow-lg">
                  {parsedUrls.filter((u) => u.status !== 'pending').length} عنصر
                </span>
                {parsedUrls.filter(u => u.status === 'completed').length > 0 && (
                  <button
                    onClick={() => {
                      const completedUrls = parsedUrls.filter(u => u.downloadLink);
                      completedUrls.forEach(url => {
                        if (url.downloadLink) {
                          const link = document.createElement('a');
                          link.href = url.downloadLink;
                          link.target = '_blank';
                          link.click();
                        }
                      });
                    }}
                    className="inline-flex items-center space-x-1 space-x-reverse rounded-lg bg-blue-500 px-3 py-2 text-xs font-medium text-white hover:bg-blue-600 transition-colors duration-200"
                  >
                    <Download size={12} />
                    <span>تحميل الكل ({parsedUrls.filter(u => u.status === 'completed').length})</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {parsedUrls
                .filter((u) => u.status !== 'pending')
                .map((urlData, index) => (
                  <div
                    key={index}
                    className={`group relative overflow-hidden rounded-xl border-2 p-4 transition-all duration-300 hover:shadow-lg ${
                      urlData.status === 'completed'
                        ? 'border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20 hover:border-green-300 dark:hover:border-green-600'
                        : urlData.status === 'error'
                        ? 'border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 hover:border-red-300 dark:hover:border-red-600'
                        : urlData.status === 'downloading'
                        ? 'border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-600'
                        : 'border-accent-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-accent-300 dark:hover:border-gray-500'
                    }`}
                  >
                    {/* Background progress indicator for downloading */}
                    {urlData.status === 'downloading' && (
                      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 via-blue-500/5 to-transparent animate-pulse"></div>
                    )}
                    
                    <div className="relative flex items-center space-x-4 space-x-reverse">
                      {/* Enhanced Thumbnail */}
                      <div className="relative flex h-20 w-24 flex-shrink-0 items-center justify-center rounded-xl overflow-hidden shadow-lg">
                        {urlData.info?.image ? (
                          <>
                            <img
                              src={urlData.info.image}
                              alt={urlData.info.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                            {/* Overlay for completed downloads */}
                            {urlData.status === 'completed' && (
                              <div className="absolute inset-0 bg-green-500/20 flex items-center justify-center">
                                <CheckCircle className="text-green-600" size={24} />
                              </div>
                            )}
                          </>
                        ) : (
                          <div className={`h-full w-full flex items-center justify-center ${
                            urlData.status === 'error' ? 'bg-red-100 dark:bg-red-900/30' : 'bg-accent-100 dark:bg-gray-600'
                          }`}>
                            <FileImage className="text-accent-400 dark:text-gray-300" size={32} />
                          </div>
                        )}
                      </div>

                      {/* Enhanced Content */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-2 line-clamp-2">
                              {urlData.info?.title || 'جاري التحميل...'}
                            </h4>
                            
                            <div className="grid grid-cols-2 gap-3 text-sm">
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                <span className="text-accent-600 dark:text-gray-400">
                                  {urlData.info?.source || urlData.site}
                                </span>
                              </div>
                              
                              {urlData.info?.ext && (
                                <div className="flex items-center space-x-2 space-x-reverse">
                                  <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                                  <span className="text-accent-600 dark:text-gray-400">
                                    {urlData.info.ext.toUpperCase()}
                                  </span>
                                </div>
                              )}
                              
                              {urlData.site && (
                                <div className="flex items-center space-x-2 space-x-reverse">
                                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                  <span className="text-accent-600 dark:text-gray-400">
                                    {getUserFacingCost(urlData.site)} نقطة
                                  </span>
                                </div>
                              )}
                              
                              {urlData.info?.sizeInBytes && (
                                <div className="flex items-center space-x-2 space-x-reverse">
                                  <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                                  <span className="text-accent-600 dark:text-gray-400">
                                    {urlData.info.sizeInBytes}
                                  </span>
                                </div>
                              )}
                            </div>
                            
                            {urlData.error && (
                              <div className="mt-3 rounded-lg bg-red-100 dark:bg-red-900/30 p-2">
                                <div className="flex items-center space-x-2 space-x-reverse">
                                  <AlertCircle size={14} className="text-red-500 flex-shrink-0" />
                                  <span className="text-xs text-red-600 dark:text-red-400">
                                    {urlData.error}
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Enhanced Status & Actions */}
                      <div className="flex flex-col items-center space-y-3">
                        {/* Status with enhanced design */}
                        <div className={`flex items-center space-x-2 space-x-reverse rounded-full px-3 py-1.5 text-sm font-medium ${
                          urlData.status === 'completed'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                            : urlData.status === 'error'
                            ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                            : urlData.status === 'downloading'
                            ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                            : 'bg-accent-100 dark:bg-gray-700 text-accent-700 dark:text-gray-300'
                        }`}>
                          {getStatusIcon(urlData.status)}
                          <span>{getStatusText(urlData.status)}</span>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex space-x-2 space-x-reverse">
                          {urlData.downloadLink && (
                            <a
                              href={urlData.downloadLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center space-x-1 space-x-reverse rounded-lg bg-gradient-to-r from-green-500 to-green-600 px-4 py-2 text-sm font-bold text-white shadow-lg transition-all duration-200 hover:from-green-600 hover:to-green-700 hover:shadow-xl transform hover:scale-105"
                            >
                              <Download size={14} />
                              <span>تحميل</span>
                            </a>
                          )}
                          
                          {urlData.info?.image && (
                            <button
                              onClick={() => {
                                const modal = document.createElement('div');
                                modal.className = 'fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4';
                                modal.innerHTML = `
                                  <div class="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-xl">
                                    <img src="${urlData.info?.image}" alt="${urlData.info?.title}" class="w-full h-full object-contain" />
                                    <button class="absolute top-4 right-4 rounded-full bg-black/50 p-2 text-white hover:bg-black/70 transition-colors" onclick="this.parentElement.parentElement.remove()">
                                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                        <line x1="18" y1="6" x2="6" y2="18"></line>
                                        <line x1="6" y1="6" x2="18" y2="18"></line>
                                      </svg>
                                    </button>
                                  </div>
                                `;
                                document.body.appendChild(modal);
                              }}
                              className="rounded-lg bg-accent-100 dark:bg-gray-700 p-2 text-accent-600 dark:text-gray-400 hover:bg-accent-200 dark:hover:bg-gray-600 transition-colors duration-200"
                              title="عرض بحجم كامل"
                            >
                              <Maximize2 size={14} />
                            </button>
                          )}
                          
                          {urlData.status === 'error' && (
                            <button
                              onClick={() => {
                                // Retry individual download
                                const retryDownload = async () => {
                                  if (!urlData.site || !urlData.id) return;
                                  
                                  setParsedUrls(prev => {
                                    const newUrls = [...prev];
                                    const targetIndex = newUrls.findIndex(u => u.url === urlData.url);
                                    if (targetIndex !== -1) {
                                      newUrls[targetIndex] = { ...newUrls[targetIndex], status: 'downloading', error: undefined };
                                    }
                                    return newUrls;
                                  });
                                  
                                  try {
                                    const downloadResponse = await downloadFile(urlData.url, urlData.site, urlData.id, 'credit');
                                    
                                    setParsedUrls(prev => {
                                      const newUrls = [...prev];
                                      const targetIndex = newUrls.findIndex(u => u.url === urlData.url);
                                      if (targetIndex !== -1) {
                                        if (downloadResponse.success && downloadResponse.data?.downloadUrl) {
                                          newUrls[targetIndex] = {
                                            ...newUrls[targetIndex],
                                            status: 'completed',
                                            downloadLink: downloadResponse.data.downloadUrl,
                                            error: undefined
                                          };
                                          refreshCredits();
                                        } else {
                                          newUrls[targetIndex] = {
                                            ...newUrls[targetIndex],
                                            status: 'error',
                                            error: downloadResponse.message || 'فشل في تحميل الملف'
                                          };
                                        }
                                      }
                                      return newUrls;
                                    });
                                  } catch (error) {
                                    setParsedUrls(prev => {
                                      const newUrls = [...prev];
                                      const targetIndex = newUrls.findIndex(u => u.url === urlData.url);
                                      if (targetIndex !== -1) {
                                        newUrls[targetIndex] = {
                                          ...newUrls[targetIndex],
                                          status: 'error',
                                          error: 'خطأ في الشبكة'
                                        };
                                      }
                                      return newUrls;
                                    });
                                  }
                                };
                                retryDownload();
                              }}
                              className="rounded-lg bg-orange-500 p-2 text-white hover:bg-orange-600 transition-colors duration-200"
                              title="إعادة المحاولة"
                            >
                              <RefreshCw size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Progress bar for downloading status */}
                    {urlData.status === 'downloading' && (
                      <div className="mt-3">
                        <div className="h-1 w-full rounded-full bg-blue-200 dark:bg-blue-800">
                          <div className="h-1 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 animate-pulse" style={{width: '60%'}}></div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
            </div>
            
            {/* Overall download progress summary */}
            <div className="mt-6 rounded-xl bg-gradient-to-r from-accent-50 to-accent-100 dark:from-gray-700 dark:to-gray-800 p-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="text-center">
                  <div className="text-lg font-bold text-green-600 dark:text-green-400">
                    {parsedUrls.filter(u => u.status === 'completed').length}
                  </div>
                  <div className="text-xs text-green-700 dark:text-green-300">
                    مكتمل
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                    {parsedUrls.filter(u => u.status === 'downloading').length}
                  </div>
                  <div className="text-xs text-blue-700 dark:text-blue-300">
                    جاري التحميل
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="text-lg font-bold text-red-600 dark:text-red-400">
                    {parsedUrls.filter(u => u.status === 'error').length}
                  </div>
                  <div className="text-xs text-red-700 dark:text-red-300">
                    خطأ
                  </div>
                </div>
                
                <div className="text-center">
                  <div className="text-lg font-bold text-accent-600 dark:text-gray-400">
                    {parsedUrls.filter(u => u.status === 'preview').length}
                  </div>
                  <div className="text-xs text-accent-700 dark:text-gray-300">
                    في الانتظار
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Enhanced Premium Preview Modal */}
        {showPreviewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="max-h-[85vh] w-full max-w-5xl overflow-hidden rounded-2xl bg-white dark:bg-gray-800 shadow-2xl transition-all duration-300">
              {/* Enhanced Header */}
              <div className="flex items-center justify-between border-b border-accent-200 dark:border-gray-600 bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-900/20 dark:to-blue-900/20 p-6">
                <div className="flex items-center space-x-3 space-x-reverse">
                  <div className="rounded-lg bg-primary-500 p-2">
                    <Eye className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-accent-900 dark:text-gray-100">
                      معاينة الملفات قبل التحميل
                    </h3>
                    <p className="text-sm text-accent-600 dark:text-gray-400">
                      تأكد من الملفات والتكاليف قبل البدء
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowPreviewModal(false)}
                  className="rounded-full bg-white dark:bg-gray-700 p-2 text-accent-600 dark:text-gray-400 shadow-lg hover:bg-accent-50 dark:hover:bg-gray-600 transition-all duration-200 hover:scale-110"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="max-h-[calc(85vh-140px)] overflow-y-auto p-6">
                {/* Enhanced File Grid */}
                <div className="mb-6 grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
                  {previewUrls.map((urlData, index) => (
                    <div
                      key={index}
                      className={`group relative overflow-hidden rounded-xl border-2 p-4 transition-all duration-300 hover:shadow-xl ${
                        urlData.status === 'error'
                          ? 'border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20'
                          : 'border-green-200 dark:border-green-700 bg-white dark:bg-gray-700 hover:border-green-300 dark:hover:border-green-600'
                      }`}
                    >
                      <div className="flex items-start space-x-4 space-x-reverse">
                        {/* Enhanced Thumbnail */}
                        <div className="relative flex h-24 w-32 flex-shrink-0 items-center justify-center rounded-xl overflow-hidden shadow-lg">
                          {urlData.info?.image ? (
                            <>
                              <img
                                src={urlData.info.image}
                                alt={urlData.info.title}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                              <button
                                onClick={() => {
                                  const modal = document.createElement('div');
                                  modal.className = 'fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4';
                                  modal.innerHTML = `
                                    <div class="relative max-w-6xl max-h-[95vh] overflow-hidden rounded-2xl shadow-2xl">
                                      <img src="${urlData.info?.image}" alt="${urlData.info?.title}" class="w-full h-full object-contain" />
                                      <div class="absolute top-4 right-4 flex space-x-2">
                                        <button class="rounded-full bg-black/50 p-3 text-white hover:bg-black/70 transition-colors" onclick="this.parentElement.parentElement.parentElement.remove()">
                                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <line x1="18" y1="6" x2="6" y2="18"></line>
                                            <line x1="6" y1="6" x2="18" y2="18"></line>
                                          </svg>
                                        </button>
                                      </div>
                                      <div class="absolute bottom-4 left-4 right-4 bg-black/70 rounded-xl p-4 text-white">
                                        <h4 class="font-bold mb-1">${urlData.info?.title || 'غير معروف'}</h4>
                                        <p class="text-sm opacity-90">${urlData.info?.source || urlData.site} • ${urlData.info?.ext || 'N/A'}</p>
                                      </div>
                                    </div>
                                  `;
                                  document.body.appendChild(modal);
                                }}
                                className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
                              >
                                <Maximize2 className="text-white" size={20} />
                              </button>
                            </>
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-accent-100 dark:bg-gray-600">
                              <FileImage className="text-accent-400 dark:text-gray-300" size={40} />
                            </div>
                          )}
                        </div>

                        {/* Enhanced Info */}
                        <div className="flex-1 min-w-0">
                          <div className="mb-3">
                            <h4 className="font-bold text-accent-900 dark:text-gray-100 line-clamp-2 leading-tight">
                              {urlData.info?.title || 'غير معروف'}
                            </h4>
                            {urlData.info?.author && (
                              <p className="text-sm text-accent-500 dark:text-gray-400 mt-1">
                                بواسطة: {urlData.info.author}
                              </p>
                            )}
                          </div>
                          
                          <div className="grid grid-cols-2 gap-3 text-sm">
                            <div className="flex items-center space-x-2 space-x-reverse">
                              <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                              <span className="text-accent-600 dark:text-gray-400">
                                {urlData.info?.source || urlData.site}
                              </span>
                            </div>
                            
                            <div className="flex items-center space-x-2 space-x-reverse">
                              <div className="w-2 h-2 rounded-full bg-green-500"></div>
                              <span className="font-semibold text-green-600 dark:text-green-400">
                                {getUserFacingCost(urlData.site)} نقطة
                              </span>
                            </div>
                            
                            {urlData.info?.ext && (
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                                <span className="text-accent-600 dark:text-gray-400">
                                  {urlData.info.ext.toUpperCase()}
                                </span>
                              </div>
                            )}
                            
                            {urlData.info?.sizeInBytes && (
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                                <span className="text-accent-600 dark:text-gray-400">
                                  {urlData.info.sizeInBytes}
                                </span>
                              </div>
                            )}
                          </div>
                          
                          {urlData.error && (
                            <div className="mt-3 rounded-lg bg-red-100 dark:bg-red-900/30 p-2">
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <AlertCircle size={14} className="text-red-500 flex-shrink-0" />
                                <span className="text-xs text-red-600 dark:text-red-400">
                                  {urlData.error}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Status Badge */}
                        <div className="flex-shrink-0">
                          <div className={`flex items-center space-x-2 space-x-reverse rounded-full px-3 py-1.5 text-sm font-medium ${
                            urlData.status === 'error'
                              ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                              : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                          }`}>
                            {urlData.status === 'error' ? (
                              <>
                                <AlertCircle size={16} />
                                <span>خطأ</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle size={16} />
                                <span>جاهز</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Enhanced Cost Summary */}
                <div className="mb-6 rounded-xl bg-gradient-to-r from-primary-50 to-blue-50 dark:from-primary-900/20 dark:to-blue-900/20 p-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="text-center sm:text-right">
                      <div className="flex items-center justify-center sm:justify-start space-x-2 space-x-reverse">
                        <Zap className="h-5 w-5 text-primary-600" />
                        <span className="text-lg font-semibold text-accent-700 dark:text-gray-300">
                          إجمالي التكلفة
                        </span>
                      </div>
                      <div className="mt-1 text-2xl font-bold text-primary-700 dark:text-primary-300">
                        {totalCost} نقطة
                      </div>
                    </div>
                    
                    <div className="text-center sm:text-left">
                      <div className="flex items-center justify-center sm:justify-start space-x-2 space-x-reverse">
                        <Star className="h-5 w-5 text-green-600" />
                        <span className="text-lg font-semibold text-accent-700 dark:text-gray-300">
                          النقاط المتاحة
                        </span>
                      </div>
                      <div className="mt-1 text-2xl font-bold text-green-700 dark:text-green-300">
                        {credits?.toLocaleString() || 0} نقطة
                      </div>
                    </div>
                  </div>
                  
                  {/* Credit Status Indicator */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-accent-600 dark:text-gray-400">رصيد النقاط</span>
                      <span className={`font-medium ${
                        totalCost <= (credits || 0) ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {((credits || 0) - totalCost).toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-accent-200 dark:bg-gray-600 overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-500 ${
                          totalCost <= (credits || 0) 
                            ? 'bg-gradient-to-r from-green-500 to-green-600' 
                            : 'bg-gradient-to-r from-red-500 to-red-600'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(10, ((credits || 0) - totalCost) / (credits || 1) * 100))}%`
                        }}
                      ></div>
                    </div>
                  </div>
                  
                  {totalCost > (credits || 0) && (
                    <div className="mt-4 rounded-lg bg-red-100 dark:bg-red-900/30 p-3">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-red-700 dark:text-red-400">
                            رصيد غير كافي
                          </p>
                          <p className="text-xs text-red-600 dark:text-red-300">
                            تحتاج إلى {totalCost - (credits || 0)} نقطة إضافية لإتمام هذه التحميلات
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Quick Stats */}
                <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div className="rounded-lg bg-green-50 dark:bg-green-900/20 p-3 text-center">
                    <div className="text-xl font-bold text-green-600 dark:text-green-400">
                      {previewUrls.filter(u => u.status === 'preview').length}
                    </div>
                    <div className="text-xs text-green-700 dark:text-green-300">
                      جاهز للتحميل
                    </div>
                  </div>
                  
                  <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-center">
                    <div className="text-xl font-bold text-red-600 dark:text-red-400">
                      {previewUrls.filter(u => u.status === 'error').length}
                    </div>
                    <div className="text-xs text-red-700 dark:text-red-300">
                      به أخطاء
                    </div>
                  </div>
                  
                  <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3 text-center">
                    <div className="text-xl font-bold text-blue-600 dark:text-blue-400">
                      {totalCost}
                    </div>
                    <div className="text-xs text-blue-700 dark:text-blue-300">
                      إجمالي النقاط
                    </div>
                  </div>
                  
                  <div className="rounded-lg bg-purple-50 dark:bg-purple-900/20 p-3 text-center">
                    <div className="text-xl font-bold text-purple-600 dark:text-purple-400">
                      {Math.round((previewUrls.filter(u => u.status === 'preview').length / Math.max(1, previewUrls.length)) * 100)}%
                    </div>
                    <div className="text-xs text-purple-700 dark:text-purple-300">
                      معدل النجاح
                    </div>
                  </div>
                </div>
              </div>

              {/* Enhanced Actions Footer */}
              <div className="border-t border-accent-200 dark:border-gray-600 bg-gradient-to-r from-accent-50 to-accent-100 dark:from-gray-700 dark:to-gray-800 p-6">
                <div className="flex justify-center space-x-4 space-x-reverse">
                  <button
                    onClick={() => setShowPreviewModal(false)}
                    className="inline-flex items-center space-x-2 space-x-reverse rounded-xl border-2 border-accent-300 dark:border-gray-600 px-8 py-3 font-medium text-accent-700 dark:text-gray-300 transition-all duration-200 hover:bg-white dark:hover:bg-gray-700 hover:shadow-lg"
                  >
                    <X size={18} />
                    <span>إلغاء</span>
                  </button>
                  
                  <button
                    onClick={confirmDownloads}
                    disabled={
                      totalCost > (credits || 0) ||
                      previewUrls.every((u) => u.status === 'error') ||
                      (securityAssessment?.requiresCaptcha && !captchaToken)
                    }
                    className={`relative overflow-hidden rounded-xl px-8 py-3 font-bold text-white transition-all duration-300 transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:transform-none ${
                      totalCost > (credits || 0)
                        ? 'bg-gradient-to-r from-red-500 to-red-600'
                        : 'bg-gradient-to-r from-primary-500 to-primary-600 hover:from-primary-600 hover:to-primary-700 shadow-lg hover:shadow-xl'
                    }`}
                  >
                    <div className="relative z-10 flex items-center space-x-2 space-x-reverse">
                      {totalCost > (credits || 0) ? (
                        <>
                          <AlertCircle size={18} />
                          <span>رصيد غير كافي</span>
                        </>
                      ) : securityAssessment?.requiresCaptcha && !captchaToken ? (
                        <>
                          <Shield size={18} />
                          <span>يرجى إكمال التحقق الأمني</span>
                        </>
                      ) : (
                        <>
                          <Download size={18} />
                          <span>
                            بدء التحميل ({previewUrls.filter((u) => u.status === 'preview').length} ملف)
                          </span>
                          <TrendingUp size={16} className="animate-bounce" />
                        </>
                      )}
                    </div>
                  </button>
                </div>
                
                {/* Additional info */}
                <div className="mt-4 text-center">
                  <p className="text-xs text-accent-500 dark:text-gray-400">
                    🔒 جميع التحميلات مشفرة وآمنة • جودة عالية مضمونة • تحميل فوري
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
