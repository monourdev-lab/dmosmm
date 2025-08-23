'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { useUserCredits } from '@/contexts/UserCreditsContext';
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
} from 'lucide-react';
import {
  parseStockUrl,
  downloadFile,
  StockInfo,
} from '@/services/stockApi';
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
    creditPlanCredits,
    monthlyPlanCredits,
    refreshCredits,
    loading: creditsLoading,
    error: creditsError,
  } = useUserCredits();

  // Debug logging for credit system
  useEffect(() => {
    console.log('🔍 Downloads page - Credit system state:', {
      credits,
      creditPlanCredits,
      monthlyPlanCredits,
      creditsLoading,
      creditsError,
      session: !!session,
    });
  }, [
    credits,
    creditPlanCredits,
    monthlyPlanCredits,
    creditsLoading,
    creditsError,
    session,
  ]);
  const [urlsText, setUrlsText] = useState('');
  const [parsedUrls, setParsedUrls] = useState<ParsedUrl[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewUrls, setPreviewUrls] = useState<ParsedUrl[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<'credit' | 'monthly'>(
    'credit'
  );

  // Auto-select plan based on what user has available
  useEffect(() => {
    if (
      creditPlanCredits &&
      creditPlanCredits > 0 &&
      (!monthlyPlanCredits || monthlyPlanCredits === 0)
    ) {
      setSelectedPlan('credit');
    } else if (
      monthlyPlanCredits &&
      monthlyPlanCredits > 0 &&
      (!creditPlanCredits || creditPlanCredits === 0)
    ) {
      setSelectedPlan('monthly');
    } else if (monthlyPlanCredits && monthlyPlanCredits > 0) {
      // If both are available, default to monthly
      setSelectedPlan('monthly');
    }
  }, [creditPlanCredits, monthlyPlanCredits]);
  const [totalCost, setTotalCost] = useState(0);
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

  // Parse URLs from textarea
  const parseUrlsFromText = (text: string): ParsedUrl[] => {
    if (!text.trim()) return [];

    const urls = text
      .split('\n')
      .map((url) => url.trim())
      .filter((url) => url.length > 0)
      .slice(0, 10); // Max 10 URLs

    return urls.map((url) => ({
      url,
      ...parseStockUrl(url),
      status: 'pending' as const,
    }));
  };

  // Handle textarea change
  const handleUrlsTextChange = (text: string) => {
    setUrlsText(text);
    const parsed = parseUrlsFromText(text);
    setParsedUrls(parsed);
  };

  // Preview stock information before download
  const previewStocks = async () => {
    const validUrls = parsedUrls.filter((u) => u.url && u.site && u.id);

    if (validUrls.length === 0) {
      alert('يرجى إدخال روابط صحيحة للملفات');
      return;
    }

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
            error: info.message || info.data || 'فشل في جلب معلومات الملف',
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

  // Confirm and start downloads
  const confirmDownloads = async () => {
    const validPreviewUrls = previewUrls.filter(
      (u) => u.status === 'preview' && u.info
    );

    // Get the selected plan's balance
    const selectedBalance =
      selectedPlan === 'credit' ? creditPlanCredits : monthlyPlanCredits;

    if (totalCost > (selectedBalance || 0)) {
      alert('رصيد الباقة المختارة غير كافي لإتمام هذه التحميلات');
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
          // Use the new downloadFile function that handles everything
          const downloadResponse = await downloadFile(
            urlData.url,
            urlData.site,
            urlData.id,
            selectedPlan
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
            <h1 className="text-2xl font-bold text-accent-900">
              تحميل الملفات الأصلية
            </h1>
            <p className="mt-1 text-accent-600">
              أدخل روابط الملفات المراد تحميلها من المواقع المدعومة (حتى 10
              روابط)
            </p>
          </div>

<div className="mt-4 flex items-center space-x-2 space-x-reverse lg:mt-0">
            <div className="rounded-lg bg-primary-50 px-3 py-2">
              <span className="text-sm text-primary-700">النقاط المتاحة: </span>
              <span className="font-bold text-primary-900">
                {(selectedPlan === 'credit' ? (creditPlanCredits ?? 0) : (monthlyPlanCredits ?? 0)).toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        {/* Supported Sites - Clean Horizontal Scroll */}
        <div className="rounded-lg border border-accent-200 bg-white p-4 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-accent-900">
              المواقع المدعومة
            </h3>
            <span className="rounded-full bg-primary-100 px-3 py-1 text-sm font-medium text-primary-700">
              {isLoadingSites ? (
                <span className="flex items-center">
                  <Clock className="ml-1 animate-spin" size={14} />
                  جاري التحميل...
                </span>
              ) : (
                `${Object.keys(supportedSites).length || 0} موقع متاح`
              )}
            </span>
          </div>

          {isLoadingSites ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-b-2 border-primary-600"></div>
            </div>
          ) : sitesError ? (
            <div className="py-8 text-center text-red-500">
              <AlertCircle size={48} className="mx-auto mb-2 opacity-50" />
              <p className="mb-2">خطأ في تحميل المواقع المدعومة</p>
              <p className="text-sm text-accent-600">{sitesError}</p>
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
                className="mt-3 rounded-lg bg-primary-500 px-4 py-2 text-sm text-white hover:bg-primary-600"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : Object.keys(supportedSites).length > 0 ? (
            <div className="relative">
              {/* Horizontal scrollable container */}
              <div
                className="scrollbar-hide flex space-x-4 space-x-reverse overflow-x-auto pb-2"
                style={
                  {
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  } as React.CSSProperties
                }
              >
                {Object.entries(supportedSites).map(
                  ([siteName, siteData]: [string, any], index) => {
                    // Get the actual user-facing cost from provider credits configuration
                    const getCost = () => {
                      if (
                        siteData?.cost &&
                        siteData.cost !== '?' &&
                        siteData.cost !== 'متغير' &&
                        typeof siteData.cost === 'number'
                      ) {
                        return siteData.cost;
                      }
                      // Use the actual provider credits configuration
                      return getUserFacingCost(siteName);
                    };

                    return (
                      <div key={index} className="group flex-shrink-0">
                        <div className="relative w-32 cursor-pointer rounded-xl border border-accent-200 bg-white p-4 transition-all duration-200 hover:border-primary-300 hover:shadow-lg">
                          {/* Status indicator */}
                          <div className="absolute right-2 top-2">
                            <div
                              className={`h-2 w-2 rounded-full ${siteData?.active !== false ? 'bg-green-400' : 'bg-red-400'}`}
                            ></div>
                          </div>

                          {/* Site Icon */}
                          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-lg border border-accent-200 bg-white shadow-sm transition-all duration-200 group-hover:scale-105 group-hover:shadow-md">
                            {isEmojiIcon(getSourceIcon(siteName)) ? (
                              <div
                                className={`h-full w-full ${getSiteColor(siteName)} flex items-center justify-center rounded-lg text-lg text-white`}
                              >
                                {getSourceIcon(siteName)}
                              </div>
                            ) : (
                              <img
                                src={getSourceIcon(siteName)}
                                alt={siteName}
                                className="h-10 w-10 object-contain"
                                onError={(e) => {
                                  // Fallback to emoji on error
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  const parent = target.parentElement;
                                  if (
                                    parent &&
                                    !parent.querySelector('.fallback-emoji')
                                  ) {
                                    const fallback =
                                      document.createElement('div');
                                    fallback.className = `fallback-emoji w-full h-full ${getSiteColor(siteName)} rounded-lg flex items-center justify-center text-white text-lg`;
                                    fallback.textContent = '🖼️';
                                    parent.appendChild(fallback);
                                  }
                                }}
                              />
                            )}
                          </div>

                          {/* Site Name */}
                          <h4
                            className="mb-2 text-center text-sm font-semibold leading-tight text-accent-900"
                            title={siteName}
                          >
                            {siteName.length > 10
                              ? siteName.substring(0, 10) + '...'
                              : siteName}
                          </h4>

                          {/* Price */}
                          <div className="text-center">
                            <div className="rounded-full bg-primary-500 px-3 py-1 text-xs font-bold text-white">
                              {getCost()} نقطة
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }
                )}
              </div>

              {/* Scroll indicators */}
              <div className="mt-3 flex justify-center">
                <div className="flex space-x-1 space-x-reverse">
                  <div className="h-2 w-2 rounded-full bg-primary-300"></div>
                  <div className="h-2 w-6 rounded-full bg-primary-500"></div>
                  <div className="h-2 w-2 rounded-full bg-primary-300"></div>
                </div>
              </div>

              {/* Price range summary */}
              <div className="mt-4 rounded-lg bg-accent-50 p-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-accent-700">نطاق الأسعار:</span>
                  <span className="font-semibold text-primary-700">
                    من 1 إلى 15 نقطة
                  </span>
                </div>
                <div className="mt-1 text-center text-xs text-accent-500">
                  اسحب يميناً ويساراً لرؤية جميع المواقع
                </div>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center text-accent-500">
              <FileImage size={48} className="mx-auto mb-2 opacity-50" />
              <p>لا توجد مواقع متاحة حالياً</p>
            </div>
          )}
        </div>

        {/* Plan Selector - Only show if user has both plans */}
        {(creditPlanCredits && creditPlanCredits > 0 && monthlyPlanCredits && monthlyPlanCredits > 0) ? (
            <div className="rounded-lg border border-accent-200 bg-white p-4 shadow-sm">
              <div className="mb-3">
                <h3 className="mb-2 text-lg font-semibold text-accent-900">
                  اختر الباقة للتحميل
                </h3>
                <p className="text-sm text-accent-600">
                  لديك باقتان متاحتان، اختر الباقة التي تريد استخدامها للتحميل
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div
                  className={`cursor-pointer rounded-lg border-2 p-4 transition-all duration-200 ${
                    selectedPlan === 'credit'
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-accent-200 bg-white hover:border-accent-300'
                  }`}
                  onClick={() => setSelectedPlan('credit')}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="font-semibold text-accent-900">
                      باقة النقاط
                    </h4>
                    <div
                      className={`h-4 w-4 rounded-full border-2 ${
                        selectedPlan === 'credit'
                          ? 'border-primary-500 bg-primary-500'
                          : 'border-accent-300'
                      }`}
                    >
                      {selectedPlan === 'credit' && (
                        <div className="m-0.5 h-2 w-2 rounded-full bg-white"></div>
                      )}
                    </div>
                  </div>
                  <div className="mb-1 text-2xl font-bold text-primary-700">
                    {creditPlanCredits?.toLocaleString() || 0} نقطة
                  </div>
                  <div className="text-sm text-accent-600">متاحة للاستخدام</div>
                </div>

                <div
                  className={`cursor-pointer rounded-lg border-2 p-4 transition-all duration-200 ${
                    selectedPlan === 'monthly'
                      ? 'border-primary-500 bg-primary-50'
                      : 'border-accent-200 bg-white hover:border-accent-300'
                  }`}
                  onClick={() => setSelectedPlan('monthly')}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <h4 className="font-semibold text-accent-900">
                      الاشتراك الشهري
                    </h4>
                    <div
                      className={`h-4 w-4 rounded-full border-2 ${
                        selectedPlan === 'monthly'
                          ? 'border-primary-500 bg-primary-500'
                          : 'border-accent-300'
                      }`}
                    >
                      {selectedPlan === 'monthly' && (
                        <div className="m-0.5 h-2 w-2 rounded-full bg-white"></div>
                      )}
                    </div>
                  </div>
                  <div className="mb-1 text-2xl font-bold text-primary-700">
                    {monthlyPlanCredits?.toLocaleString() || 0} نقطة
                  </div>
                  <div className="text-sm text-accent-600">متاحة للاستخدام</div>
                </div>
              </div>
            </div>
          ) : null}

        {/* URL Input Section */}
        <div className="rounded-lg border border-accent-200 bg-white p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="mb-2 text-lg font-semibold text-accent-900">
              روابط الملفات
            </h3>
            <p className="text-sm text-accent-600">
              أدخل روابط الملفات (كل رابط في سطر منفصل، حد أقصى 10 روابط)
            </p>
          </div>

          <div className="space-y-4">
            {/* Large Textarea for URLs */}
            <div>
              <textarea
                value={urlsText}
                onChange={(e) => handleUrlsTextChange(e.target.value)}
                placeholder={`أدخل روابط الملفات هنا، كل رابط في سطر منفصل:

https://www.shutterstock.com/image-photo/...
https://stock.adobe.com/...
https://www.istockphoto.com/...`}
                className="h-48 w-full resize-none rounded-lg border border-accent-300 px-4 py-3 font-mono text-sm focus:border-primary-500 focus:ring-2 focus:ring-primary-500"
                dir="ltr"
              />
            </div>

            {/* URL Detection Results */}
            {parsedUrls.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-accent-900">
                  الروابط المُتعرف عليها:
                </h4>
                <div className="max-h-40 overflow-y-auto rounded-lg bg-accent-50 p-3">
                  {parsedUrls.map((urlData, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between py-1 text-xs"
                    >
                      <div className="flex-1 truncate">
                        <span className="text-accent-700">{index + 1}. </span>
                        {urlData.site && urlData.id ? (
                          <span className="text-green-600">
                            {urlData.site} - ID: {urlData.id}
                          </span>
                        ) : (
                          <span className="text-red-600">رابط غير مدعوم</span>
                        )}
                      </div>
                      <div className="mr-2">
                        {getStatusIcon(urlData.status)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Action buttons */}
          <div className="mt-6 flex justify-center">
            <button
              onClick={previewStocks}
              disabled={
                isLoading || !parsedUrls.some((u) => u.url && u.site && u.id)
              }
              className="flex items-center space-x-2 space-x-reverse rounded-lg bg-primary-500 px-6 py-3 font-medium text-white hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Clock className="animate-spin" size={20} />
                  <span>جاري المعاينة...</span>
                </>
              ) : (
                <>
                  <Eye size={20} />
                  <span>
                    معاينة قبل التحميل (
                    {parsedUrls.filter((u) => u.site && u.id).length})
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Results section - only show after downloads start */}
        {parsedUrls.some((u) => u.status !== 'pending') && (
          <div className="rounded-lg border border-accent-200 bg-white p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-accent-900">
              نتائج البحث (
              {parsedUrls.filter((u) => u.status !== 'pending').length})
            </h3>

            <div className="space-y-4">
              {parsedUrls
                .filter((u) => u.status !== 'pending')
                .map((urlData, index) => (
                  <div
                    key={index}
                    className="flex items-center space-x-4 space-x-reverse rounded-lg border border-accent-200 p-4"
                  >
                    {/* Thumbnail */}
                    <div className="flex h-16 w-20 flex-shrink-0 items-center justify-center rounded-lg bg-accent-100">
                      {urlData.info?.image ? (
                        <img
                          src={urlData.info.image}
                          alt={urlData.info.title}
                          className="h-full w-full rounded-lg object-cover"
                        />
                      ) : (
                        <FileImage className="text-accent-400" size={24} />
                      )}
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate font-medium text-accent-900">
                        {urlData.info?.title || 'جاري التحميل...'}
                      </h4>
                      <div className="mt-1 flex items-center space-x-4 space-x-reverse text-sm text-accent-600">
                        <span>{urlData.info?.source || urlData.site}</span>
                        {urlData.info?.ext && <span>{urlData.info.ext}</span>}
                        {urlData.site && (
                          <span>{getUserFacingCost(urlData.site)} نقطة</span>
                        )}
                      </div>
                      {urlData.error && (
                        <div className="mt-1 text-xs text-red-600">
                          {urlData.error}
                        </div>
                      )}
                    </div>

                    {/* Status & Actions */}
                    <div className="flex flex-shrink-0 items-center space-x-2 space-x-reverse">
                      {getStatusIcon(urlData.status)}
                      <span className="text-sm text-accent-600">
                        {getStatusText(urlData.status)}
                      </span>

                      {urlData.downloadLink && (
                        <a
                          href={urlData.downloadLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white hover:bg-green-600"
                        >
                          تحميل
                        </a>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Preview Modal */}
        {showPreviewModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
            <div className="max-h-[80vh] w-full max-w-4xl overflow-y-auto rounded-lg bg-white">
              <div className="flex items-center justify-between border-b border-accent-200 p-6">
                <h3 className="text-lg font-semibold text-accent-900">
                  معاينة الملفات قبل التحميل
                </h3>
                <button
                  onClick={() => setShowPreviewModal(false)}
                  className="rounded-lg p-2 text-accent-600 hover:bg-accent-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6">
                <div className="mb-6 space-y-4">
                  {previewUrls.map((urlData, index) => (
                    <div
                      key={index}
                      className="flex items-center space-x-4 space-x-reverse rounded-lg border border-accent-200 p-4"
                    >
                      {/* Thumbnail */}
                      <div className="flex h-20 w-24 flex-shrink-0 items-center justify-center rounded-lg bg-accent-100">
                        {urlData.info?.image ? (
                          <img
                            src={urlData.info.image}
                            alt={urlData.info.title}
                            className="h-full w-full rounded-lg object-cover"
                          />
                        ) : (
                          <FileImage className="text-accent-400" size={32} />
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1">
                        <h4 className="mb-2 font-medium text-accent-900">
                          {urlData.info?.title || 'غير معروف'}
                        </h4>
                        <div className="grid grid-cols-2 gap-2 text-sm text-accent-600">
                          <div>
                            المصدر: {urlData.info?.source || urlData.site}
                          </div>
                          <div>
                            التكلفة: {getUserFacingCost(urlData.site)} نقطة
                          </div>
                          <div>الصيغة: {urlData.info?.ext || 'غير معروف'}</div>
                          <div>
                            الحجم: {urlData.info?.sizeInBytes || 'غير معروف'}
                          </div>
                        </div>
                        {urlData.info?.author && (
                          <div className="mt-2 text-sm text-accent-500">
                            المؤلف: {urlData.info.author}
                          </div>
                        )}
                      </div>

                      {/* Status */}
                      <div className="flex items-center space-x-2 space-x-reverse">
                        {urlData.status === 'error' ? (
                          <>
                            <AlertCircle className="text-red-500" size={16} />
                            <span className="text-sm text-red-600">خطأ</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle className="text-green-500" size={16} />
                            <span className="text-sm text-green-600">جاهز</span>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Cost Summary */}
                <div className="mb-6 rounded-lg bg-primary-50 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-accent-700">إجمالي التكلفة:</span>
                      <span className="mr-2 font-bold text-primary-700">
                        {totalCost} نقطة
                      </span>
                    </div>
                    <div>
                      <span className="text-accent-700">
                        {selectedPlan === 'credit'
                          ? 'باقة النقاط:'
                          : 'الاشتراك الشهري:'}
                      </span>
                      <span className="mr-2 font-bold text-primary-700">
                        {(selectedPlan === 'credit'
                          ? creditPlanCredits
                          : monthlyPlanCredits
                        )?.toLocaleString() || 0}{' '}
                        نقطة
                      </span>
                    </div>
                  </div>
                  {totalCost >
                    ((selectedPlan === 'credit'
                      ? creditPlanCredits
                      : monthlyPlanCredits) || 0) && (
                    <div className="mt-2 text-sm text-red-600">
                      تحتاج إلى{' '}
                      {totalCost -
                        ((selectedPlan === 'credit'
                          ? creditPlanCredits
                          : monthlyPlanCredits) || 0)}{' '}
                      نقطة إضافية لإتمام التحميل
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex justify-center space-x-3 space-x-reverse">
                  <button
                    onClick={() => setShowPreviewModal(false)}
                    className="rounded-lg border border-accent-300 px-6 py-2 text-accent-700 hover:bg-accent-50"
                  >
                    إلغاء
                  </button>
                  <button
                    onClick={confirmDownloads}
                    disabled={
                      totalCost >
                        ((selectedPlan === 'credit'
                          ? creditPlanCredits
                          : monthlyPlanCredits) || 0) ||
                      previewUrls.every((u) => u.status === 'error')
                    }
                    className="rounded-lg bg-primary-500 px-6 py-2 text-white hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    تأكيد التحميل (
                    {previewUrls.filter((u) => u.status === 'preview').length}{' '}
                    ملف)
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
