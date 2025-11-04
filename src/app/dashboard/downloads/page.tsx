'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { useUserCredits } from '@/contexts/UserCreditsContext';
import { useUserSitePermissions } from '@/contexts/UserSitePermissionsContext';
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
  CreditCard,
  Calendar,
  Crown,
} from 'lucide-react';
import {
  parseStockUrl,
  downloadFile,
  StockInfo,
} from '@/services/stockApi';
import AdvancedUrlInput from '@/components/downloads/AdvancedUrlInput';
import { parseStockUrlAdvanced, type ParsedUrl as AdvancedParsedUrl } from '@/lib/urlUtils';
import { getProviderCreditCost } from '@/config/providerCredits';
import { usePricing } from '@/hooks/usePricing';
import SitePermissionsAnalytics from '@/components/analytics/SitePermissionsAnalytics';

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
    | 'error'
    | 'cancelled'
    | 'refunded';
  info?: StockInfo['data'];
  taskId?: string;
  error?: string;
  downloadLink?: string;
  startTime?: number; // Track when download started for cancel timing
  creditsRefunded?: number; // Track refunded credits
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
  
  // State for available user plans and selected plan
  const [availableCredits, setAvailableCredits] = useState<{
    manualCredits: number;
    activeSubscriptions: Array<{
      id: string;
      type: 'TIME_BASED' | 'CREDIT_BASED';
      creditsTotal: number;
      creditsUsed: number;
      creditsRemaining: number;
      planName: string;
      endDate: string | null;
    }>;
  }>({ manualCredits: 0, activeSubscriptions: [] });
  const [selectedPlanSource, setSelectedPlanSource] = useState<'manual' | string>('manual'); // 'manual' or subscription ID
  const [userHasManuallySelectedPlan, setUserHasManuallySelectedPlan] = useState(false); // Track if user manually selected a plan

  // Core state declarations - must be declared before useEffect hooks that use them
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
  const [totalCost, setTotalCost] = useState(0);
  
  // Security-related state
  const [securityAssessment, setSecurityAssessment] = useState<{
    requiresCaptcha: boolean;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    reasons: string[];
  } | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [securityScore, setSecurityScore] = useState<number>(0);
  
  // Timer state for cancel functionality
  const [cancelTimers, setCancelTimers] = useState<Record<string, number>>({});

  // Fetch detailed credit information
  const fetchDetailedCredits = async () => {
    if (!session?.user) return;
    
    try {
      const response = await fetch('/api/user/credits');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setAvailableCredits({
            manualCredits: data.data.manualCredits || 0,
            activeSubscriptions: data.data.activeSubscriptions || []
          });
          
          // Auto-select the best available plan source only if user hasn't manually selected one
          if (!userHasManuallySelectedPlan) {
            console.log('🤖 Auto-selecting best plan source (user has not manually selected)');
            if (data.data.activeSubscriptions?.length > 0) {
              // Find the subscription with the most remaining credits
              const bestSub = data.data.activeSubscriptions
                .filter((sub: any) => sub.creditsRemaining > 0)
                .sort((a: any, b: any) => b.creditsRemaining - a.creditsRemaining)[0];
              
              if (bestSub) {
                console.log('🎯 Auto-selected subscription:', bestSub.planName, bestSub.id);
                setSelectedPlanSource(bestSub.id);
              } else if (data.data.manualCredits > 0) {
                console.log('🎯 Auto-selected manual credits');
                setSelectedPlanSource('manual');
              }
            } else if (data.data.manualCredits > 0) {
              console.log('🎯 Auto-selected manual credits (no subscriptions available)');
              setSelectedPlanSource('manual');
            }
          } else {
            console.log('👤 User has manually selected plan, preserving choice:', selectedPlanSource);
          }
        }
      }
    } catch (error) {
      console.error('Error fetching detailed credits:', error);
    }
  };
  
  // Debug logging for credit system
  useEffect(() => {
    console.log('🔍 Downloads page - Credit system state:', {
      credits,
      creditsLoading,
      creditsError,
      session: !!session,
      availableCredits,
      selectedPlanSource
    });
  }, [
    credits,
    creditsLoading,
    creditsError,
    session,
    availableCredits,
    selectedPlanSource
  ]);
  
  // Fetch detailed credits when session is available
  useEffect(() => {
    if (session?.user) {
      fetchDetailedCredits();
    }
  }, [session]);

  // Manage cancel timers for downloading items
  useEffect(() => {
    const interval = setInterval(() => {
      setCancelTimers(prev => {
        const newTimers = { ...prev };
        let hasChanges = false;
        
        parsedUrls.forEach(urlData => {
          if (urlData.status === 'downloading' && urlData.startTime) {
            const elapsedTime = Date.now() - urlData.startTime;
            const minCancelTime = 120 * 1000; // 120 seconds
            const timeLeft = Math.max(0, minCancelTime - elapsedTime);
            
            if (timeLeft !== (newTimers[urlData.url] || 0)) {
              newTimers[urlData.url] = timeLeft;
              hasChanges = true;
            }
          } else {
            if (newTimers[urlData.url]) {
              delete newTimers[urlData.url];
              hasChanges = true;
            }
          }
        });
        
        return hasChanges ? newTimers : prev;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [parsedUrls]);

  // Cancel download function
  const cancelDownload = async (urlData: ParsedUrl) => {
    if (!urlData.taskId) {
      console.error('No taskId found for cancellation');
      return;
    }

    try {
      const response = await fetch('/api/stock/cancel', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          taskId: urlData.taskId
        }),
      });

      const result = await response.json();

      if (result.success) {
        // Update the download status to cancelled
        setParsedUrls(prev => {
          const newUrls = [...prev];
          const targetIndex = newUrls.findIndex(u => u.url === urlData.url);
          if (targetIndex !== -1) {
            newUrls[targetIndex] = {
              ...newUrls[targetIndex],
              status: 'cancelled',
              creditsRefunded: result.data?.creditsRefunded || 0,
              error: undefined
            };
          }
          return newUrls;
        });

        // Refresh credits after successful cancellation
        refreshCredits();
        fetchDetailedCredits();
        
        console.log('Download cancelled successfully:', result.message);
      } else {
        console.error('Cancel failed:', result.message);
        alert('فشل في إلغاء التحميل: ' + result.message);
      }
    } catch (error) {
      console.error('Cancel request error:', error);
      alert('خطأ في إلغاء التحميل');
    }
  };
  
  // Use the UserSitePermissions context instead of local state
  const {
    enabledSites,
    loading: isLoadingSites,
    error: sitesError,
    refreshSites,
    isRefreshing,
    stats: siteStats
  } = useUserSitePermissions();
  
  
  // Collapsible sites state
  const [sitesExpanded, setSitesExpanded] = useState(false);
  
  // State for actual provider sites count
  const [providerSitesCount, setProviderSitesCount] = useState<number | null>(null);
  const [isLoadingProviderCount, setIsLoadingProviderCount] = useState(false);

  // State to hold actual provider sites data
  const [providerSites, setProviderSites] = useState<any>({});
  
  // Use the pricing hook for real-time database pricing
  const { 
    pricing, 
    loading: pricingLoading, 
    error: pricingError, 
    refreshPricing, 
    getSiteCredits 
  } = usePricing();
  
  // Use ONLY the curated supportedSites.ts file - ignore external API to prevent upload sites
  const fetchProviderSitesData = async () => {
    if (!session?.user) return;
    
    setIsLoadingProviderCount(true);
    try {
      console.log('🔒 Downloads Dashboard: Using ONLY curated supportedSites.ts (40 legitimate design sites)');
      
      // Import and use ONLY the curated supportedSites.ts - no external API calls
      const { supportedSites } = await import('@/data/supportedSites');
      const sitesData: any = {};
      
      supportedSites.filter(site => site.status === 'online').forEach((site) => {
        sitesData[site.id] = {
          active: true,
          cost: getSiteCredits(site.id) || 1, // Use database pricing if available
          domain: site.domain,
          name: site.name
        };
      });
      
      setProviderSites(sitesData);
      setProviderSitesCount(Object.keys(sitesData).length);
      
      console.log('✅ Downloads Dashboard: Loaded ' + Object.keys(sitesData).length + ' legitimate design sites only');
      
    } catch (error) {
      console.error('Error loading curated sites:', error);
      
      // Even on error, use supportedSites as fallback (never external API)
      try {
        const { supportedSites } = await import('@/data/supportedSites');
        const sitesData: any = {};
        
        supportedSites.filter(site => site.status === 'online').forEach((site) => {
          sitesData[site.id] = {
            active: true,
            cost: 1, // Default cost
            domain: site.domain,
            name: site.name
          };
        });
        
        setProviderSites(sitesData);
        setProviderSitesCount(Object.keys(sitesData).length);
        
      } catch (fallbackError) {
        console.error('Failed to load supportedSites fallback:', fallbackError);
        setProviderSites({});
        setProviderSitesCount(0);
      }
    } finally {
      setIsLoadingProviderCount(false);
    }
  };

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) router.push('/login');
  }, [session, status, router]);

  // Fetch provider sites data when component mounts
  useEffect(() => {
    if (session?.user) {
      fetchProviderSitesData();
    }
  }, [session?.user]);

  // Use actual provider sites data instead of hardcoded data
  const supportedSites = providerSites || {};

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

  // Helper function to get user-facing cost using database pricing
  const getUserFacingCost = (provider: string | null): number => {
    if (!provider) return 1; // Default cost
    
    // Use database pricing first, fallback to static config if needed
    return getSiteCredits(provider);
  };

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
  
  // Helper function to get available credits from selected plan source
  const getAvailableCreditsFromSource = (): number => {
    if (selectedPlanSource === 'manual') {
      return availableCredits.manualCredits;
    }
    
    const subscription = availableCredits.activeSubscriptions.find(sub => sub.id === selectedPlanSource);
    return subscription ? subscription.creditsRemaining : 0;
  };
  
  // Helper function to get plan source display name
  const getPlanSourceDisplayName = (sourceId: string): string => {
    if (sourceId === 'manual') {
      return 'الأرصدة اليدوية (' + availableCredits.manualCredits + ' متاح)';
    }
    
    const subscription = availableCredits.activeSubscriptions.find(sub => sub.id === sourceId);
    if (subscription) {
      const typeLabel = subscription.type === 'TIME_BASED' ? 'شهري' : 'اعتمادي';
      return subscription.planName + ' - ' + typeLabel + ' (' + subscription.creditsRemaining + ' متاح)';
    }
    
    return 'غير معروف';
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
      
      // De-duplicate URLs based on URL string
      const uniqueUrls = converted.filter((url, index, self) => 
        index === self.findIndex(u => u.url === url.url)
      );
      
      setParsedUrls(uniqueUrls);
    } else {
      // Fallback to original parsing for compatibility
      const parseUrlsFromText = (text: string): ParsedUrl[] => {
        if (!text.trim()) return [];

        const urls = text
          .split('\n')
          .map((url) => url.trim())
          .filter((url) => url.length > 0)
          .slice(0, 50);

        // De-duplicate URLs
        const uniqueUrls = Array.from(new Set(urls));

        return uniqueUrls.map((url) => {
          const parsed = parseStockUrl(url);
          return {
            url,
            ...parsed,
            status: 'pending' as const,
          };
        });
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
        
        const response = await fetch('/api/stock/info?' + params);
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

    // Check if user has enough credits from selected plan source
    const availableFromSource = getAvailableCreditsFromSource();
    if (totalCost > availableFromSource) {
      const message = 'رصيد النقاط غير كافي في المصدر المختار (' + getPlanSourceDisplayName(selectedPlanSource) + '). متاح: ' + availableFromSource + ', مطلوب: ' + totalCost;
      alert(message);
      return;
    }
    
    // Security validation
    if (securityAssessment?.requiresCaptcha && !captchaToken) {
      alert('يرجى إكمال التحقق الأمني قبل المتابعة');
      return;
    }

    setShowPreviewModal(false);
    setIsLoading(true);

    // Update URLs with downloading status and start time
    const downloadingUrls = parsedUrls.map((url) => {
      const previewUrl = validPreviewUrls.find((p) => p.url === url.url);
      if (previewUrl && previewUrl.info) {
        return {
          ...url,
          status: 'downloading' as const,
          info: previewUrl.info,
          startTime: Date.now(), // Track when download started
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
          
          // Use the new downloadFile function with selected plan source
          const downloadResponse = await downloadFile(
            urlData.url,
            urlData.site,
            urlData.id,
            selectedPlanSource === 'manual' ? 'credit' : 'monthly',
            selectedPlanSource === 'manual' ? undefined : selectedPlanSource,
            captchaToken || undefined
          );

          // Always capture taskId for potential cancellation, regardless of immediate success
          if (downloadResponse.data?.taskId) {
            setParsedUrls((prevUrls) => {
              const newUrls = [...prevUrls];
              newUrls[i] = {
                ...newUrls[i],
                taskId: downloadResponse.data.taskId,
              };
              return newUrls;
            });
          }
          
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

            // Refresh credits and detailed credit info after successful download
            refreshCredits();
            fetchDetailedCredits();
          } else if (downloadResponse.data?.taskId && !downloadResponse.data?.downloadUrl) {
            // Download is still in progress, keep it as downloading status with taskId for cancellation
            console.log('Download in progress with taskId:', downloadResponse.data.taskId);
            // The status remains 'downloading' and we have the taskId for potential cancellation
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
      case 'cancelled':
        return <X className="text-orange-500" size={16} />;
      case 'refunded':
        return <RefreshCw className="text-purple-500" size={16} />;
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
      case 'cancelled':
        return 'ملغي';
      case 'refunded':
        return 'مرتد';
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

        {/* Site Permissions Analytics - Only show if there's data */}
        {/* Removed to save space - no data available */}

        {/* Supported Sites - Collapsible Design */}
        <div className="rounded-xl border border-accent-200 dark:border-gray-700 bg-gradient-to-br from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-4 shadow-md transition-all duration-300">
          <div 
            className="mb-3 flex items-center justify-between cursor-pointer"
            onClick={() => setSitesExpanded(!sitesExpanded)}
          >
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
                        {Object.keys(supportedSites).length || 0} من {providerSitesCount || Object.keys(supportedSites).length} متاح
                      </span>
                )}
              </span>
              <button className="rounded-full p-2 hover:bg-primary-100 dark:hover:bg-primary-900 transition-colors">
                <ChevronRight 
                  size={20} 
                  className={'transform transition-transform duration-300 text-accent-600 dark:text-gray-400 ' + (sitesExpanded ? 'rotate-90' : '')}
                />
              </button>
            </div>
          </div>

          {sitesExpanded && (
            <>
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
                    onClick={refreshSites}
                    className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-red-500 px-6 py-3 text-sm font-medium text-white transition-all duration-200 hover:bg-red-600 hover:shadow-lg"
                  >
                    <RefreshCw size={16} />
                    <span>إعادة المحاولة</span>
                  </button>
                </div>
              ) : Object.keys(supportedSites).length > 0 ? (
                <div className="space-y-6">
                  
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
                              <div className={'relative w-32 cursor-pointer rounded-xl border border-transparent p-3 transition-all duration-300 ' + (isActive ? 'border-primary-200 dark:border-primary-700 bg-white dark:bg-gray-800 hover:border-primary-400 dark:hover:border-primary-500' : 'border-gray-300 dark:border-gray-600 bg-gray-100 dark:bg-gray-700 opacity-75')}>
                                {/* Enhanced status indicator with glow effect */}
                                <div className="absolute right-2 top-2">
                                  <div
                                    className={'h-2 w-2 rounded-full transition-all duration-300 ' + (isActive ? 'bg-green-400 shadow-lg shadow-green-400/50 animate-pulse' : 'bg-red-400 shadow-lg shadow-red-400/50')}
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
                                      className={'h-full w-full ' + getSiteColor(siteName) + ' flex items-center justify-center rounded-xl text-xl text-white shadow-inner'}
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
                                          fallback.className = 'fallback-emoji w-full h-full ' + getSiteColor(siteName) + ' rounded-xl flex items-center justify-center text-white text-xl shadow-inner';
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
                                  <div className={'inline-flex items-center space-x-1 space-x-reverse rounded-full px-2 py-1 text-xs font-bold shadow-sm transition-all duration-300 group-hover:shadow-md ' + (!isActive ? 'bg-gray-400 text-gray-200 dark:bg-gray-600 dark:text-gray-400' : cost <= 2 ? 'bg-gradient-to-r from-green-500 to-green-600 group-hover:from-green-600 group-hover:to-green-700 text-white' : cost <= 5 ? 'bg-gradient-to-r from-blue-500 to-blue-600 group-hover:from-blue-600 group-hover:to-blue-700 text-white' : cost <= 10 ? 'bg-gradient-to-r from-orange-500 to-orange-600 group-hover:from-orange-600 group-hover:to-orange-700 text-white' : 'bg-gradient-to-r from-red-500 to-red-600 group-hover:from-red-600 group-hover:to-red-700 text-white')}>
                                    <Zap size={12} className={!isActive ? '' : 'animate-pulse'} />
                                    <span>{cost} نقطة</span>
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
            </>
          )}
        </div>

        {/* Compact Plan Source Selector */}
        {(availableCredits.manualCredits > 0 || availableCredits.activeSubscriptions.length > 0) && (
          <div className="rounded-xl border border-accent-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 shadow-md">
            <div className="mb-4 flex items-center space-x-3 space-x-reverse">
              <div className="rounded-lg bg-primary-100 dark:bg-primary-900 p-2">
                <CreditCard className="h-5 w-5 text-primary-600 dark:text-primary-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-accent-900 dark:text-gray-100">
                  اختر مصدر النقاط للتحميل
                </h3>
                <p className="text-sm text-accent-600 dark:text-gray-400">
                  حدد الاشتراك أو الرصيد الذي تريد استخدامه
                </p>
              </div>
            </div>
            
            {/* Compact Radio Button List */}
            <div className="space-y-3">
              {/* Manual Credits Option */}
              {availableCredits.manualCredits > 0 && (
                <label
                  className={'group flex cursor-pointer items-center space-x-4 space-x-reverse rounded-lg border-2 p-4 transition-all duration-200 hover:bg-accent-50 dark:hover:bg-gray-700 ' +
                    (selectedPlanSource === 'manual'
                      ? 'border-amber-400 bg-amber-50 dark:bg-amber-900/20 dark:border-amber-600'
                      : 'border-gray-200 dark:border-gray-600')}
                  onClick={() => {
                    console.log('👤 User manually selected plan source: manual');
                    setSelectedPlanSource('manual');
                    setUserHasManuallySelectedPlan(true);
                  }}
                >
                  <input
                    type="radio"
                    name="planSource"
                    value="manual"
                    checked={selectedPlanSource === 'manual'}
                    onChange={() => {}}
                    className="h-4 w-4 text-amber-600 border-gray-300 focus:ring-amber-500 focus:ring-2"
                  />
                  
                  <div className="flex items-center space-x-3 space-x-reverse flex-1">
                    <div className={'rounded-lg p-2 ' + (selectedPlanSource === 'manual' ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-gray-100 dark:bg-gray-700')}>
                      <Zap className={'h-5 w-5 ' + (selectedPlanSource === 'manual' ? 'text-amber-600 dark:text-amber-400' : 'text-gray-500 dark:text-gray-400')} />
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <span className="font-semibold text-accent-900 dark:text-gray-100">الأرصدة اليدوية</span>
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
                          <Crown className="w-3 h-3 ml-1" />
                          دائم
                        </span>
                      </div>
                      <p className="text-sm text-accent-600 dark:text-gray-400">
                        أرصدة مضافة من المدير أو الشراء المباشر
                      </p>
                    </div>
                    
                    <div className="text-right">
                      <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
                        {availableCredits.manualCredits.toLocaleString()}
                      </div>
                      <div className="text-xs text-accent-500 dark:text-gray-400">نقطة متاحة</div>
                    </div>
                  </div>
                </label>
              )}
              
              {/* Subscription Options */}
              {availableCredits.activeSubscriptions.map((subscription) => {
                const isSelected = selectedPlanSource === subscription.id;
                const isTimeBase = subscription.type === 'TIME_BASED';
                const hasCredits = subscription.creditsRemaining > 0;
                const usagePercentage = Math.min(100, ((subscription.creditsUsed || 0) / subscription.creditsTotal) * 100);
                
                return (
                  <label
                    key={subscription.id}
                    className={'group flex cursor-pointer items-center space-x-4 space-x-reverse rounded-lg border-2 p-4 transition-all duration-200 ' +
                      (!hasCredits ? 'opacity-60 cursor-not-allowed border-gray-200 dark:border-gray-600' :
                       isSelected ? 
                         (isTimeBase ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-600' : 'border-emerald-400 bg-emerald-50 dark:bg-emerald-900/20 dark:border-emerald-600') :
                         'border-gray-200 dark:border-gray-600 hover:bg-accent-50 dark:hover:bg-gray-700')}
                    onClick={() => {
                      if (hasCredits) {
                        console.log('👤 User manually selected subscription:', subscription.id);
                        setSelectedPlanSource(subscription.id);
                        setUserHasManuallySelectedPlan(true);
                      }
                    }}
                  >
                    <input
                      type="radio"
                      name="planSource"
                      value={subscription.id}
                      checked={isSelected}
                      onChange={() => {}}
                      disabled={!hasCredits}
                      className={`h-4 w-4 border-gray-300 focus:ring-2 ` + 
                        (isTimeBase ? 'text-blue-600 focus:ring-blue-500' : 'text-emerald-600 focus:ring-emerald-500')}
                    />
                    
                    <div className="flex items-center space-x-3 space-x-reverse flex-1">
                      <div className={'rounded-lg p-2 ' + 
                        (!hasCredits ? 'bg-gray-100 dark:bg-gray-700' :
                         isSelected ? 
                           (isTimeBase ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-emerald-100 dark:bg-emerald-900/30') :
                           'bg-gray-100 dark:bg-gray-700')}>
                        {isTimeBase ? (
                          <Calendar className={'h-5 w-5 ' + 
                            (!hasCredits ? 'text-gray-500 dark:text-gray-400' :
                             isSelected ? 
                               (isTimeBase ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400') :
                               'text-gray-500 dark:text-gray-400')} />
                        ) : (
                          <Crown className={'h-5 w-5 ' + 
                            (!hasCredits ? 'text-gray-500 dark:text-gray-400' :
                             isSelected ? 
                               'text-emerald-600 dark:text-emerald-400' :
                               'text-gray-500 dark:text-gray-400')} />
                        )}
                      </div>
                      
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 space-x-reverse mb-1">
                          <span className="font-semibold text-accent-900 dark:text-gray-100">
                            {subscription.planName}
                          </span>
                          <div className="flex items-center space-x-1 space-x-reverse">
                            <span className={'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ' +
                              (isTimeBase ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300')}>
                              {isTimeBase ? 'شهري' : 'اعتمادي'}
                            </span>
                            {!hasCredits && (
                              <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300">
                                منتهي
                              </span>
                            )}
                          </div>
                        </div>
                        
                        {/* Usage Bar */}
                        <div className="mb-2">
                          <div className="flex justify-between text-xs text-accent-600 dark:text-gray-400 mb-1">
                            <span>الاستخدام: {usagePercentage.toFixed(0)}%</span>
                            {subscription.endDate && isTimeBase && (
                              <span>ينتهي: {new Date(subscription.endDate).toLocaleDateString('ar-SA')}</span>
                            )}
                          </div>
                          <div className="h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                            <div 
                              className={'h-full rounded-full transition-all duration-300 ' +
                                (isTimeBase ? 'bg-blue-500' : 'bg-emerald-500')}
                              style={{ width: usagePercentage + '%' }}
                            ></div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className={'text-xl font-bold ' + 
                          (!hasCredits ? 'text-gray-400 dark:text-gray-500' :
                           isTimeBase ? 'text-blue-600 dark:text-blue-400' : 'text-emerald-600 dark:text-emerald-400')}>
                          {subscription.creditsRemaining.toLocaleString()}
                        </div>
                        <div className="text-xs text-accent-500 dark:text-gray-400">
                          من {subscription.creditsTotal.toLocaleString()} نقطة
                        </div>
                      </div>
                    </div>
                  </label>
                );
              })}
              
              {/* No Credits Warning */}
              {availableCredits.manualCredits === 0 && 
               availableCredits.activeSubscriptions.every(sub => sub.creditsRemaining === 0) && (
                <div className="rounded-lg border-2 border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 p-4">
                  <div className="flex items-center space-x-3 space-x-reverse">
                    <div className="rounded-lg bg-red-100 dark:bg-red-900/30 p-2">
                      <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-red-800 dark:text-red-300 mb-1">
                        لا توجد أرصدة متاحة
                      </h4>
                      <p className="text-sm text-red-600 dark:text-red-400">
                        يرجى شراء اعتمادات أو تجديد الاشتراك لبدء تحميل الملفات
                      </p>
                    </div>
                    <div className="flex space-x-2 space-x-reverse">
                      <button className="inline-flex items-center space-x-1 space-x-reverse rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors duration-200">
                        <CreditCard className="w-4 h-4" />
                        <span>شراء نقاط</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
            {/* Current Selection Summary */}
            {(availableCredits.manualCredits > 0 || availableCredits.activeSubscriptions.length > 0) && (
              <div className="mt-4 pt-4 border-t border-accent-200 dark:border-gray-600">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-accent-600 dark:text-gray-400">
                    المصدر المختار: <span className="font-semibold text-accent-900 dark:text-gray-100">{getPlanSourceDisplayName(selectedPlanSource).split(' (')[0]}</span>
                  </span>
                  <div className="flex items-center space-x-1 space-x-reverse text-primary-600 dark:text-primary-400 font-semibold">
                    <Zap className="w-4 h-4" />
                    <span>{getAvailableCreditsFromSource().toLocaleString()} نقطة متاحة</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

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
                    const uniqueLines = Array.from(new Set(lines.map(line => line.trim()))).filter(line => line);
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
                                // Open image in new tab instead of modal
                                if (urlData.info?.image) {
                                  window.open(urlData.info.image, '_blank', 'noopener,noreferrer');
                                }
                              }}
                              className="rounded-lg bg-accent-100 dark:bg-gray-700 p-2 text-accent-600 dark:text-gray-400 hover:bg-accent-200 dark:hover:bg-gray-600 transition-colors duration-200"
                              title="فتح الصورة في تبويب جديد"
                            >
                              <ExternalLink size={14} />
                            </button>
                          )}
                          
                          {urlData.status === 'downloading' && urlData.taskId && (() => {
                            const timeLeft = cancelTimers[urlData.url] || 0;
                            const canCancel = timeLeft === 0;
                            const secondsLeft = Math.ceil(timeLeft / 1000);
                            
                            return (
                              <button
                                onClick={() => canCancel && cancelDownload(urlData)}
                                disabled={!canCancel}
                                className={`flex items-center space-x-1 space-x-reverse rounded-lg px-2 py-1 text-xs font-medium transition-all duration-200 ${
                                  canCancel 
                                    ? 'bg-red-500 text-white hover:bg-red-600 cursor-pointer' 
                                    : 'bg-gray-400 text-gray-200 cursor-not-allowed'
                                }`}
                                title={canCancel ? 'إلغاء التحميل' : `يمكن الإلغاء بعد ${secondsLeft} ثانية`}
                              >
                                <X size={12} />
                                <span>{canCancel ? 'إلغاء' : `${secondsLeft}s`}</span>
                              </button>
                            );
                          })()}
                          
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
                                      newUrls[targetIndex] = { ...newUrls[targetIndex], status: 'downloading', error: undefined, startTime: Date.now() };
                                    }
                                    return newUrls;
                                  });
                                  
                                  try {
                                    const downloadResponse = await downloadFile(
                                      urlData.url, 
                                      urlData.site, 
                                      urlData.id, 
                                      selectedPlanSource === 'manual' ? 'credit' : 'monthly',
                                      selectedPlanSource === 'manual' ? undefined : selectedPlanSource
                                    );
                                    
                                    setParsedUrls(prev => {
                                      const newUrls = [...prev];
                                      const targetIndex = newUrls.findIndex(u => u.url === urlData.url);
                                      if (targetIndex !== -1) {
                                        if (downloadResponse.success && downloadResponse.data?.downloadUrl) {
                                          newUrls[targetIndex] = {
                                            ...newUrls[targetIndex],
                                            status: 'completed',
                                            downloadLink: downloadResponse.data.downloadUrl,
                                            error: undefined,
                                            taskId: downloadResponse.data?.taskId
                                          };
                                          refreshCredits();
                                          fetchDetailedCredits();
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
                          
                          {(urlData.status === 'cancelled' || urlData.status === 'refunded') && urlData.creditsRefunded && (
                            <div className="text-xs text-center">
                              <div className="text-green-600 dark:text-green-400 font-medium">
                                {urlData.creditsRefunded} نقطة مرتدة
                              </div>
                            </div>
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

        {/* Modern Preview Modal */}
        {showPreviewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-3xl bg-white dark:bg-gray-800 shadow-2xl">
              {/* Simple Header */}
              <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 dark:bg-primary-900">
                    <Eye className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                      معاينة الملفات قبل التحميل
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      تأكد من الملفات والتكاليف قبل البدء
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowPreviewModal(false)}
                  className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-700 dark:hover:text-gray-300"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="max-h-[calc(90vh-180px)] overflow-y-auto">
                {/* File Preview Section */}
                <div className="p-6">
                  <div className="space-y-4">
                    {previewUrls.map((urlData, index) => (
                      <div
                        key={index}
                        className={`flex items-center gap-4 rounded-2xl border p-4 ${
                          urlData.status === 'error'
                            ? 'border-red-200 bg-red-50 dark:border-red-700 dark:bg-red-900/20'
                            : 'border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800'
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-xl">
                          {urlData.info?.image ? (
                            <img
                              src={urlData.info.image}
                              alt={urlData.info.title}
                              className="h-full w-full object-cover cursor-pointer"
                              onClick={() => {
                                // Open image in new tab instead of modal
                                if (urlData.info?.image) {
                                  window.open(urlData.info.image, '_blank', 'noopener,noreferrer');
                                }
                              }}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-gray-100 dark:bg-gray-700">
                              <FileImage className="h-6 w-6 text-gray-400" />
                            </div>
                          )}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <h4 className="text-sm font-semibold text-gray-900 dark:text-white line-clamp-2">
                            {urlData.info?.title || 'غير معروف'}
                          </h4>
                          <div className="mt-1 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                            <span>{urlData.info?.source || urlData.site}</span>
                            {urlData.info?.ext && <span>{urlData.info.ext.toUpperCase()}</span>}
                            <span className="font-medium text-primary-600">{getUserFacingCost(urlData.site)} نقطة</span>
                          </div>
                          {urlData.error && (
                            <div className="mt-2 flex items-center gap-1 text-xs text-red-600 dark:text-red-400">
                              <AlertCircle size={12} />
                              <span>{urlData.error}</span>
                            </div>
                          )}
                        </div>

                        {/* Status */}
                        <div className="flex-shrink-0">
                          {urlData.status === 'error' ? (
                            <div className="flex items-center gap-1 rounded-full bg-red-100 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-400">
                              <AlertCircle size={12} />
                              خطأ
                            </div>
                          ) : (
                            <div className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">
                              <CheckCircle size={12} />
                              جاهز
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Cost Summary */}
                  <div className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-700 dark:bg-gray-800">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-lg font-bold text-green-600 dark:text-green-400">
                          {previewUrls.filter(u => u.status === 'preview').length}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">جاهز للتحميل</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-primary-600 dark:text-primary-400">
                          {totalCost}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">إجمالي النقاط</div>
                      </div>
                      <div>
                        <div className={`text-lg font-bold ${
                          totalCost <= getAvailableCreditsFromSource() ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                        }`}>
                          {getAvailableCreditsFromSource() - totalCost}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">رصيد المصدر المختار</div>
                      </div>
                    </div>
                    
                    {totalCost > getAvailableCreditsFromSource() && (
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center gap-2 rounded-lg bg-red-100 p-2 dark:bg-red-900/30">
                          <AlertCircle className="h-4 w-4 text-red-500 flex-shrink-0" />
                          <span className="text-xs text-red-600 dark:text-red-400">
                            رصيد غير كافي في {getPlanSourceDisplayName(selectedPlanSource)} - تحتاج إلى {totalCost - getAvailableCreditsFromSource()} نقطة إضافية
                          </span>
                        </div>
                        
                        {/* Show alternative sources if available */}
                        {(() => {
                          const alternativeSources = [];
                          if (selectedPlanSource !== 'manual' && availableCredits.manualCredits >= totalCost) {
                            alternativeSources.push({ id: 'manual', name: 'الأرصدة اليدوية (' + availableCredits.manualCredits + ' متاح)' });
                          }
                          availableCredits.activeSubscriptions.forEach(sub => {
                            if (sub.id !== selectedPlanSource && sub.creditsRemaining >= totalCost) {
                              const typeLabel = sub.type === 'TIME_BASED' ? 'شهري' : 'اعتمادي';
                              alternativeSources.push({ 
                                id: sub.id, 
                                name: sub.planName + ' - ' + typeLabel + ' (' + sub.creditsRemaining + ' متاح)' 
                              });
                            }
                          });
                          
                          if (alternativeSources.length > 0) {
                            return (
                              <div className="rounded-lg bg-blue-50 p-2 dark:bg-blue-900/30">
                                <p className="text-xs text-blue-700 dark:text-blue-300 mb-1 font-medium">
                                  💡 يمكنك استخدام مصدر آخر:
                                </p>
                                <div className="space-y-1">
                                  {alternativeSources.map(source => (
                                    <button
                                      key={source.id}
                                      onClick={() => {
                                        console.log('👤 User manually switched to alternative plan:', source.id);
                                        setSelectedPlanSource(source.id);
                                        setUserHasManuallySelectedPlan(true);
                                      }}
                                      className="block w-full text-right text-xs text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline"
                                    >
                                      {source.name}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Simple Actions Footer */}
              <div className="border-t border-gray-200 bg-gray-50 p-6 dark:border-gray-700 dark:bg-gray-800">
                <div className="flex justify-end gap-3">
                  <button
                    onClick={() => setShowPreviewModal(false)}
                    className="rounded-lg border border-gray-300 px-6 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                  >
                    إلغاء
                  </button>
                  
                  <button
                    onClick={confirmDownloads}
                    disabled={
                      totalCost > getAvailableCreditsFromSource() ||
                      previewUrls.every((u) => u.status === 'error') ||
                      (securityAssessment?.requiresCaptcha && !captchaToken)
                    }
                    className={`flex items-center gap-2 rounded-lg px-6 py-2 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      totalCost > getAvailableCreditsFromSource()
                        ? 'bg-red-500 hover:bg-red-600'
                        : 'bg-primary-600 hover:bg-secondary-900'
                    }`}
                  >
                    {totalCost > getAvailableCreditsFromSource() ? (
                      <>
                        <AlertCircle size={16} />
                        رصيد غير كافي
                      </>
                    ) : securityAssessment?.requiresCaptcha && !captchaToken ? (
                      <>
                        <Shield size={16} />
                        يرجى إكمال التحقق الأمني
                      </>
                    ) : (
                      <>
                        <Download size={16} />
                        بدء التحميل من {getPlanSourceDisplayName(selectedPlanSource).split(' (')[0]} ({previewUrls.filter((u) => u.status === 'preview').length} ملف)
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
