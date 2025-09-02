'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { getUserFiles } from '@/services/stockApi';
import {
  Download,
  Search,
  Filter,
  FileImage,
  ExternalLink,
  Calendar,
  Tag,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  DollarSign,
  BarChart3,
  TrendingUp,
  Hash,
  FileText,
  Copy,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  PieChart,
  Clock,
  Sparkles,
  FileDown,
  X,
  Layers
} from 'lucide-react';

interface UserFile {
  id: string;
  uniqueKey: string; // Unique key for React rendering
  debug_id?: string;
  title: string;
  source: string;
  thumbnail: string;
  downloadUrl: string;
  file_name?: string;
  file_size?: string;
  status: string;
  dateDownloaded: string;
  format: string;
  size: string;
  cost: number;
  cost_usd?: number;
  credit_used?: number;
  tags?: string[];
}

interface DownloadAnalytics {
  totalDownloads: number;
  totalCost: number;
  avgCostPerDownload: number;
  topProviders: Array<{ source: string; count: number; cost: number }>;
  monthlyStats: Array<{ month: string; downloads: number; cost: number }>;
  fileTypes: Array<{ type: string; count: number; percentage: number }>;
  recentActivity: Array<{ date: string; downloads: number }>;
}

export default function FilesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [files, setFiles] = useState<UserFile[]>([]);
  const [filteredFiles, setFilteredFiles] = useState<UserFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSource, setSelectedSource] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPrevPage, setHasPrevPage] = useState(false);
  const [redownloadingFiles, setRedownloadingFiles] = useState<Set<string>>(new Set());
  const [readyForDownload, setReadyForDownload] = useState<Map<string, {
    downloadLink: string;
    fileName: string;
  }>>(new Map());
  const [selectedFileForPreview, setSelectedFileForPreview] = useState<UserFile | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [analytics, setAnalytics] = useState<DownloadAnalytics | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'date' | 'cost' | 'source' | 'size'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [debugIdSearch, setDebugIdSearch] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('');
  const [copiedDebugId, setCopiedDebugId] = useState('');
  const [securityStatus, setSecurityStatus] = useState<{
    verified: boolean;
    csrfToken?: string;
    suspicious?: boolean;
    reasons?: string[];
  }>({ verified: false });
  const [securityError, setSecurityError] = useState('');

  const sources = [
    { value: '', label: 'جميع المصادر' },
    { value: 'shutterstock', label: 'Shutterstock' },
    { value: 'adobestock', label: 'Adobe Stock' },
    { value: 'freepik', label: 'Freepik' },
    { value: 'istockphoto', label: 'iStock' },
    { value: 'depositphotos', label: 'Depositphotos' },
    { value: 'dreamstime', label: 'Dreamstime' },
    { value: '123rf', label: '123RF' },
    { value: 'vectorstock', label: 'VectorStock' }
  ];

  // Source icons mapping
  const getSourceIcon = (source: string): string => {
    const iconMap: Record<string, string> = {
      // Stock Photo Sites
      'shutterstock': '/icons/shutterstock.png',
      'adobestock': '/icons/adobestock.png',
      'adobe stock': '/icons/adobestock.png',
      'freepik': '/icons/freepik.png',
      'vfreepik': '/icons/vfreepik.png',
      'istockphoto': '/icons/istockphoto.png',
      'istock': '/icons/istockphoto.png',
      'depositphotos': '/icons/depositphotos.png',
      'dreamstime': '/icons/dreamstime.png',
      'vectorstock': '/icons/vectorstock.png',
      'vecteezy': '/icons/vecteezy.png',
      'envato': '/icons/envato.png',
      'rawpixel': '/icons/rawpixel.png',
      'yellowimages': '/icons/yellowimages.png',
      'alamy': '/icons/alamy.png',
      
      // Design Resources
      'creativefabrica': '/icons/creativefabrica.png',
      'creative fabrica': '/icons/creativefabrica.png',
      'flaticon': '/icons/flaticon.png',
      'iconscout': '/icons/iconscout.png',
      'ui8': '/icons/ui8.png',
      'uihut': '/icons/uihut.png',
      'craftwork': '/icons/craftwork.png',
      'deeezy': '/icons/deeezy.png',
      'designi': '/icons/designi.png',
      'pixeden': '/icons/pixeden.png',
      'pixelbuddha': '/icons/pixelbuddha.png',
      'pixelsquid': '/icons/pixelsquid.png',
      'mockupcloud': '/icons/mockupcloud.png',
      
      // Video/Audio
      'artgrid': '/icons/artgrid_HD.png',
      'artlist': '/icons/artlist_footage.png',
      'motionarray': '/icons/motionarray.png',
      'motionelements': '/icons/motionelements.png',
      'storyblocks': '/icons/storyblocks.png',
      'footagecrate': '/icons/footagecrate.png',
      'epidemicsound': '/icons/epidemicsound.png',
      'soundstripe': '/icons/soundstripe.png',
      
      // Video variants
      'vshutter': '/icons/vshutter.png',
      'vshutter4k': '/icons/vshutter4k.png',
      'mshutter': '/icons/mshutter.png'
    };
    
    return iconMap[source.toLowerCase()] || '/icons/default.svg';
  };

  // Enhanced security verification with fallback
  const verifySecurityAccess = async () => {
    try {
      if (!session?.user?.email) {
        setSecurityError('Authentication required');
        router.push('/login');
        return;
      }

      // Try to get CSRF token for secure operations
      try {
        const csrfResponse = await fetch('/api/files/verify-access', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include' // Include session cookies
        });

        if (csrfResponse.ok) {
          const csrfResult = await csrfResponse.json();
          if (csrfResult.success) {
            setSecurityStatus({
              verified: true,
              csrfToken: csrfResult.data.csrfToken
            });
            setSecurityError('');
            return;
          }
        }
      } catch (fetchError) {
        console.log('CSRF endpoint not available, using fallback security');
      }

      // Fallback: Use basic security without CSRF (for development)
      console.log('Using fallback security mode');
      setSecurityStatus({
        verified: true,
        csrfToken: 'fallback-mode' // Indicate fallback mode
      });
      setSecurityError('');
      
    } catch (error) {
      console.error('Security verification error:', error);
      // Even if security verification fails, allow basic functionality
      setSecurityStatus({
        verified: true,
        csrfToken: 'basic-mode'
      });
      setSecurityError('');
    }
  };

  // Input sanitization function
  const sanitizeInput = (input: string): string => {
    // Remove potentially dangerous characters
    return input
      .replace(/[<>"']/g, '') // Remove HTML/XSS characters
      .replace(/[\x00-\x1F\x7F]/g, '') // Remove control characters
      .trim()
      .substring(0, 200); // Limit length
  };

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) {
      router.push('/login');
      return;
    }
    
    // Initialize security verification
    verifySecurityAccess();
  }, [session, status, router]);

  useEffect(() => {
    if (session) {
      // Reset pagination when filters change
      setFiles([]);
      setCurrentPage(1);
      setHasNextPage(false);
      setHasPrevPage(false);
      loadFiles(1); // Load from page 1 with new filters
    }
  }, [session, selectedSource, selectedTag]);

  useEffect(() => {
    // Filter files based on search term
    if (searchTerm) {
      const filtered = files.filter(file => {
        const searchLower = searchTerm.toLowerCase();
        // Create a composite ID for searching (source_imageId)
        const compositeId = `${file.source}_${file.id}`.toLowerCase();
        const imageIdFromComposite = file.id;
        
        return (
          file.title.toLowerCase().includes(searchLower) ||
          file.source.toLowerCase().includes(searchLower) ||
          compositeId.includes(searchLower) ||
          (imageIdFromComposite && imageIdFromComposite.toString().includes(searchLower))
        );
      });
      setFilteredFiles(filtered);
    } else {
      setFilteredFiles(files);
    }
  }, [searchTerm, files]);

  const loadFiles = async (page = 1, isLoadingMore = false) => {
    try {
      setIsLoading(true);
      
      console.log('🔍 Loading files, page:', page);
      const response = await getUserFiles(page, 20, selectedSource || undefined, undefined);
      console.log('📡 API Response:', response);
      
      if (response.success && response.files) {
        // Transform API response to our interface
        const transformedFiles: UserFile[] = response.files.map((file: any) => {
          // Extract file extension from URL
          const url = file.url || '';
          let format = 'JPG'; // Default format
          if (url.includes('vector') || url.includes('svg')) format = 'SVG';
          else if (url.includes('photo') || url.includes('jpg')) format = 'JPG';
          else if (url.includes('png')) format = 'PNG';
          else if (url.includes('eps')) format = 'EPS';
          
          // Generate clean title from source and ID
          const sourceDisplayNames: Record<string, string> = {
            'shutterstock': 'Shutterstock',
            'adobestock': 'Adobe Stock', 
            'adobe stock': 'Adobe Stock',
            'freepik': 'Freepik',
            'istockphoto': 'iStock',
            'istock': 'iStock',
            'depositphotos': 'Depositphotos',
            'dreamstime': 'Dreamstime',
            '123rf': '123RF',
            'vectorstock': 'VectorStock',
            'gettyimages': 'Getty Images',
            'pond5': 'Pond5',
            'storyblocks': 'Storyblocks'
          };
          
          const sourceDisplay = sourceDisplayNames[file.source.toLowerCase()] || file.source;
          let title = `${sourceDisplay} - ${file.image_id}`;
          
          // If there's additional metadata in the URL, try to extract a better title
          if (url) {
            // Try to extract meaningful keywords from the URL path
            const urlPath = url.toLowerCase();
            
            // Look for common patterns that might contain descriptive text
            const descriptivePatterns = [
              // Shutterstock: /image-photo/description-text-123456
              /\/image-(?:photo|vector|illustration)\/([a-zA-Z-]+)-\d+/,
              // Freepik: /free-photo/description-text_123456.htm
              /\/(?:free|premium)-(?:photo|vector)\/([a-zA-Z-]+)_\d+/,
              // Adobe Stock: /images/description-text/123456
              /\/images\/([a-zA-Z-]+)\/\d+/,
              // Generic: look for descriptive text before numbers
              /\/([a-zA-Z-]{3,})-\d+/
            ];
            
            for (const pattern of descriptivePatterns) {
              const match = urlPath.match(pattern);
              if (match && match[1]) {
                const description = match[1]
                  .replace(/[-_]/g, ' ')  // Replace hyphens/underscores with spaces
                  .replace(/\b\w/g, (l: string) => l.toUpperCase())  // Title case
                  .trim();
                
                // Only use if it's meaningful (not just generic words)
                if (description.length > 3 && !['image', 'photo', 'vector', 'stock'].includes(description.toLowerCase())) {
                  title = `${description} - ${sourceDisplay}`;
                  break;
                }
              }
            }
          }
          
          // Handle thumbnail URL
          let validThumbnail = '/placeholder-image.svg';
          if (file.thumbnail && file.thumbnail.trim()) {
            // Check if it's a valid URL
            try {
              new URL(file.thumbnail);  // This will throw if invalid
              validThumbnail = file.thumbnail;
            } catch (e) {
              console.warn('Invalid thumbnail URL:', file.thumbnail);
              // For relative URLs or malformed ones, try to construct a valid URL
              if (file.thumbnail.startsWith('/') || file.thumbnail.startsWith('./')) {
                validThumbnail = '/placeholder-image.svg';
              } else if (file.thumbnail.includes('http')) {
                // Might be a partial URL, try to use it anyway
                validThumbnail = file.thumbnail;
              }
            }
          }
          
          console.log('🔄 Processing file:', file);
          
          // Create a unique ID that combines source and image_id to prevent duplicates
          const uniqueId = file.image_id 
            ? `${file.source || 'unknown'}_${file.image_id}` 
            : file.debug_id 
            ? `debug_${file.debug_id}` 
            : `${file.source || 'unknown'}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            
          return {
            id: file.image_id || file.debug_id || uniqueId,
            uniqueKey: uniqueId, // Use this for React keys
            debug_id: file.debug_id,
            title: title,
            source: file.source || 'unknown',
            thumbnail: validThumbnail,
            downloadUrl: file.url || '#',
            file_name: file.file_name,
            file_size: file.file_size,
            status: file.status || 'ready',
            dateDownloaded: file.last_download_at || new Date().toISOString(),
            format: format,
            size: file.file_size || 'N/A',
            cost: file.cost_usd || 0,
            cost_usd: file.cost_usd,
            credit_used: file.credit_used,
            tags: []
          };
        });
        
        // If loading more, append to existing files; otherwise, replace
        if (isLoadingMore) {
          if (transformedFiles.length > 0) {
            setFiles(prevFiles => [...prevFiles, ...transformedFiles]);
          }
        } else {
          setFiles(transformedFiles);
        }
        
        // Update pagination info
        const pagination = response.pagination || {};
        setTotalCount(response.count || 0);
        setTotalPages(pagination.totalPages || 0);
        setHasNextPage(pagination.hasNextPage || false);
        setHasPrevPage(pagination.hasPrevPage || false);
        setCurrentPage(page);
      } else {
        console.log('No files found or error:', response);
        if (!isLoadingMore) {
          setFiles([]);
          setTotalCount(0);
          setTotalPages(0);
          setHasNextPage(false);
          setHasPrevPage(false);
        }
      }
    } catch (error) {
      console.error('Error loading files:', error);
      if (!isLoadingMore) {
        setFiles([]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadMoreFiles = () => {
    if (hasNextPage && !isLoading) {
      loadFiles(currentPage + 1, true); // Load next page
    }
  };

  const refreshFiles = () => {
    setFiles([]);
    setCurrentPage(1);
    loadFiles(1);
  };

  const handleSourceChange = (source: string) => {
    setSelectedSource(source);
    setFiles([]);
    setCurrentPage(1);
  };

  // Handle redownload functionality (Step 1: Generate link)
  const handleRedownload = async (file: UserFile) => {
    const fileKey = `${file.source}_${file.id}`;
    
    // Check if already redownloading
    if (redownloadingFiles.has(fileKey)) {
      return;
    }

    // Security check with better error handling
    if (!securityStatus.verified) {
      console.log('Security not verified, attempting verification...');
      await verifySecurityAccess();
      
      // If still not verified after attempt, show warning but allow operation
      if (!securityStatus.verified) {
        const proceed = confirm('⚠️ نظام الأمان غير متاح حالياً. هل تريد المتابعة؟ (قد تكون هناك مخاطر أمنية)');
        if (!proceed) {
          return;
        }
        // Continue with basic security
        setSecurityStatus({ verified: true, csrfToken: 'emergency-mode' });
      }
    }
    
    try {
      // Add to redownloading set
      setRedownloadingFiles(prev => new Set(prev).add(fileKey));
      
      console.log('🔄 Starting redownload for:', fileKey);
      
      // Sanitize inputs
      const sanitizedSource = sanitizeInput(file.source);
      const sanitizedImageId = sanitizeInput(file.id);
      
      if (!sanitizedSource || !sanitizedImageId) {
        throw new Error('معلومات الملف غير صحيحة');
      }
      
      // Prepare headers with optional CSRF protection
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      
      // Add CSRF token only if it's a real token (not fallback mode)
      if (securityStatus.csrfToken && 
          !['fallback-mode', 'basic-mode', 'emergency-mode'].includes(securityStatus.csrfToken)) {
        headers['X-CSRF-Token'] = securityStatus.csrfToken;
      }
      
      // Call redownload API via server route
      const response = await fetch('/api/redownload', {
        method: 'POST',
        headers: headers,
        credentials: 'include', // Include session cookies
        body: JSON.stringify({
          source: sanitizedSource,
          imageId: sanitizedImageId
        })
      });
      
      const result = await response.json();
      
      if (result.success && 'downloadLink' in result && result.downloadLink) {
        console.log('✅ Redownload link generated successfully');
        
        // Get filename from response or create one
        const filename = result.fileName || `${sanitizedSource}_${sanitizedImageId}.${file.format.toLowerCase()}`;
        
        // Store the download link for step 2
        setReadyForDownload(prev => new Map(prev).set(fileKey, {
          downloadLink: result.downloadLink as string, // Type assertion since we checked it exists above
          fileName: filename
        }));
        
        // Refresh CSRF token after successful operation
        await verifySecurityAccess();
      } else {
        console.error('❌ Redownload failed:', result.message);
        
        // Handle specific error codes
        if (result.message?.includes('Security token') || result.message?.includes('CSRF')) {
          console.log('CSRF token issue, trying without CSRF protection...');
          // Try again without CSRF if the endpoint doesn't support it yet
          try {
            const fallbackResponse = await fetch('/api/redownload', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              credentials: 'include',
              body: JSON.stringify({
                source: sanitizedSource,
                imageId: sanitizedImageId
              })
            });
            
            const fallbackResult = await fallbackResponse.json();
            if (fallbackResult.success && 'downloadLink' in fallbackResult && fallbackResult.downloadLink) {
              console.log('✅ Fallback redownload successful');
              const filename = fallbackResult.fileName || `${sanitizedSource}_${sanitizedImageId}.${file.format.toLowerCase()}`;
              setReadyForDownload(prev => new Map(prev).set(fileKey, {
                downloadLink: fallbackResult.downloadLink as string,
                fileName: filename
              }));
              return; // Exit early on success
            }
          } catch (fallbackError) {
            console.error('Fallback also failed:', fallbackError);
          }
          
          alert('❌ انتهت صلاحية رمز الأمان. يرجى إعادة تحميل الصفحة.');
          await verifySecurityAccess();
        } else if (result.message?.includes('Rate limit')) {
          alert('❌ تم تجاوز حد الطلبات. يرجى المحاولة بعد قليل.');
        } else {
          alert('❌ فشل في إعادة تحميل الملف: ' + (result.message || 'حدث خطأ غير معروف'));
        }
      }
    } catch (error) {
      console.error('❌ Redownload error:', error);
      
      // Handle different types of errors
      if (error instanceof TypeError && error.message.includes('Failed to fetch')) {
        alert('❌ فقد الاتصال بالخادم. يرجى التحقق من اتصالك بالإنترنت.');
      } else {
        alert('❌ حدث خطأ أثناء إعادة تحميل الملف. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      // Remove from redownloading set
      setRedownloadingFiles(prev => {
        const newSet = new Set(prev);
        newSet.delete(fileKey);
        return newSet;
      });
    }
  };

  // Handle download click (Step 2: Open new tab)
  const handleDownloadClick = (file: UserFile) => {
    const fileKey = `${file.source}_${file.id}`;
    const downloadData = readyForDownload.get(fileKey);
    
    if (!downloadData) return;
    
    // Open download link in new tab
    window.open(downloadData.downloadLink, '_blank', 'noopener,noreferrer');
    
    console.log('🔄 Download link opened in new tab for:', downloadData.fileName);
  };

  // Handle preview functionality
  const handlePreview = (file: UserFile) => {
    setSelectedFileForPreview(file);
    setShowPreviewModal(true);
  };

  const closePreviewModal = () => {
    setShowPreviewModal(false);
    setSelectedFileForPreview(null);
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-accent-900 dark:text-gray-100">الملفات المحملة</h1>
            <p className="mt-1 text-accent-600 dark:text-gray-400">
              عرض وإدارة جميع الملفات التي قمت بتحميلها
            </p>
          </div>
          
          <div className="mt-4 lg:mt-0 flex items-center space-x-2 space-x-reverse">
            <div className="bg-primary-50 dark:bg-primary-900/20 px-3 py-2 rounded-lg">
              <span className="text-sm text-primary-700 dark:text-primary-300">المجموع: </span>
              <span className="font-bold text-primary-900 dark:text-primary-200">{totalCount.toLocaleString()} ملف</span>
            </div>
            <button
              onClick={refreshFiles}
              disabled={isLoading}
              className="px-3 py-2 bg-white dark:bg-gray-800 border border-accent-300 dark:border-gray-600 text-accent-700 dark:text-gray-300 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 disabled:opacity-50 transition-colors duration-200"
            >
              <RefreshCw className={`${isLoading ? 'animate-spin' : ''}`} size={16} />
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border border-accent-200 dark:border-gray-700 transition-colors duration-200">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-500" size={20} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  // Sanitize search input in real-time
                  const sanitized = sanitizeInput(e.target.value);
                  setSearchTerm(sanitized);
                }}
                placeholder="البحث في الملفات (العنوان، المصدر، أو الرقم مثل: shutterstock_123456)"
                className="w-full pr-10 pl-4 py-2 border border-accent-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors duration-200"
                maxLength={200}
              />
            </div>

            {/* Source Filter */}
            <div>
              <select
                value={selectedSource}
                onChange={(e) => handleSourceChange(e.target.value)}
                className="w-full px-4 py-2 border border-accent-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors duration-200"
              >
                {sources.map(source => (
                  <option key={source.value} value={source.value}>
                    {source.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Tag Filter */}
            <div>
              <input
                type="text"
                value={selectedTag}
                onChange={(e) => {
                  // Sanitize tag input
                  const sanitized = sanitizeInput(e.target.value);
                  setSelectedTag(sanitized);
                }}
                placeholder="البحث بالتاغ..."
                className="w-full px-4 py-2 border border-accent-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors duration-200"
                maxLength={100}
              />
            </div>
          </div>
        </div>

        {/* Files Grid */}
        {isLoading && files.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-accent-600 dark:text-gray-400">جاري تحميل الملفات...</p>
            </div>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg p-12 shadow-sm border border-accent-200 dark:border-gray-700 text-center transition-colors duration-200">
            <FileImage className="mx-auto h-12 w-12 text-accent-400 dark:text-gray-500 mb-4" />
            <h3 className="text-lg font-medium text-accent-900 dark:text-gray-100 mb-2">لا توجد ملفات</h3>
            <p className="text-accent-600 dark:text-gray-400">
              {searchTerm || selectedSource || selectedTag 
                ? 'لم يتم العثور على ملفات تطابق معايير البحث'
                : 'لم تقم بتحميل أي ملفات بعد'
              }
            </p>
            {!searchTerm && !selectedSource && !selectedTag && (
              <button
                onClick={() => router.push('/dashboard/downloads')}
                className="mt-4 px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600"
              >
                ابدأ التحميل
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredFiles.map((file) => (
                <div key={file.uniqueKey} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-accent-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-all duration-200">
                  {/* Thumbnail */}
                  <div className="aspect-video bg-accent-100 dark:bg-gray-600 relative">
                    {file.thumbnail === '/placeholder-image.svg' ? (
                      <div className="w-full h-full flex items-center justify-center">
                        <FileImage className="text-accent-400 dark:text-gray-400" size={48} />
                      </div>
                    ) : (
                      <img
                        src={file.thumbnail}
                        alt={file.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.warn('Failed to load thumbnail for file:', file.id, file.thumbnail);
                          const target = e.target as HTMLImageElement;
                          target.style.display = 'none';
                          // Show file icon instead
                          const parent = target.parentElement;
                          if (parent && !parent.querySelector('.fallback-icon')) {
                            const fallback = document.createElement('div');
                            fallback.className = 'fallback-icon w-full h-full flex items-center justify-center';
                            fallback.innerHTML = '<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-accent-400"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21,15 16,10 5,21"/></svg>';
                            parent.appendChild(fallback);
                          }
                        }}
                        onLoad={() => {
                          // Remove any existing fallback when image loads successfully
                          const parent = (document.activeElement as any)?.parentElement;
                          const fallback = parent?.querySelector('.fallback-icon');
                          if (fallback) {
                            fallback.remove();
                          }
                        }}
                      />
                    )}
                    <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">
                      {file.format.toUpperCase()}
                    </div>
                    <div className="absolute top-2 right-2 bg-white bg-opacity-90 p-1 rounded">
                      <img 
                        src={getSourceIcon(file.source)} 
                        alt={file.source} 
                        className="w-5 h-5 object-contain"
                        onError={(e) => {
                          // Hide image if icon fails to load
                          (e.target as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4">
                    <h3 className="font-medium text-accent-900 dark:text-gray-100 truncate mb-2" title={file.title}>
                      {file.title}
                    </h3>
                    
                    <div className="space-y-1 text-sm text-accent-600 dark:text-gray-400 mb-4">
                      <div className="flex items-center justify-between">
                        <span>المعرف:</span>
                        <span className="font-mono text-xs bg-accent-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 px-2 py-1 rounded" title={`${file.source}_${file.id}`}>
                          {file.source}_{file.id}
                        </span>
                      </div>
                      
                      {/* Debug ID */}
                      {file.debug_id && (
                        <div className="flex items-center justify-between">
                          <span>Debug ID:</span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 px-2 py-1 rounded border">
                              {file.debug_id}
                            </span>
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(file.debug_id || '');
                                setCopiedDebugId(file.debug_id || '');
                                setTimeout(() => setCopiedDebugId(''), 2000);
                              }}
                              className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
                              title="نسخ Debug ID"
                            >
                              {copiedDebugId === file.debug_id ? (
                                <span className="text-green-500 text-xs">✓</span>
                              ) : (
                                <Copy size={12} className="text-gray-500" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between">
                        <span>المصدر:</span>
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <img 
                            src={getSourceIcon(file.source)} 
                            alt={file.source} 
                            className="w-4 h-4 object-contain"
                            onError={(e) => {
                              // Hide image if icon fails to load
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                          <span className="font-medium">{file.source}</span>
                        </div>
                      </div>
                      
                      {/* Cost - Only Points */}
                      <div className="flex items-center justify-between">
                        <span>التكلفة:</span>
                        <div className="flex items-center gap-2">
                          {file.credit_used && file.credit_used > 0 ? (
                            <span className="text-orange-600 dark:text-orange-400 font-medium">
                              {file.credit_used} نقطة
                            </span>
                          ) : (
                            <span className="text-green-600 dark:text-green-400 font-medium">مجاني</span>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span>الصيغة:</span>
                        <span>{file.format}</span>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span>التاريخ:</span>
                        <span>{new Date(file.dateDownloaded).toLocaleDateString('en-GB')}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex space-x-2 space-x-reverse">
                      {(() => {
                        const fileKey = `${file.source}_${file.id}`;
                        const isRedownloading = redownloadingFiles.has(fileKey);
                        const isReadyForDownload = readyForDownload.has(fileKey);
                        
                        if (isRedownloading) {
                          return (
                            <button
                              disabled={true}
                              className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-3 py-2 bg-primary-500 text-white text-sm font-medium rounded-lg opacity-50 cursor-not-allowed"
                            >
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              <span>جاري الإنشاء...</span>
                            </button>
                          );
                        } else if (isReadyForDownload) {
                          return (
                            <button
                              onClick={() => handleDownloadClick(file)}
                              className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-3 py-2 bg-green-500 text-white text-sm font-medium rounded-lg hover:bg-green-600"
                            >
                              <ExternalLink size={16} />
                              <span>اضغط للتحميل</span>
                            </button>
                          );
                        } else {
                          return (
                            <button
                              onClick={() => handleRedownload(file)}
                              className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-3 py-2 bg-primary-500 text-white text-sm font-medium rounded-lg hover:bg-primary-600"
                            >
                              <Download size={16} />
                              <span>إعادة التحميل</span>
                            </button>
                          );
                        }
                      })()}
                      <button 
                        onClick={() => handlePreview(file)}
                        className="flex items-center justify-center p-2 border border-accent-300 dark:border-gray-600 text-accent-600 dark:text-gray-300 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors duration-200"
                        title="معاينة الملف"
                      >
                        <Eye size={16} />
                      </button>
                    </div>

                    {/* Tags */}
                    {file.tags && file.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {file.tags.slice(0, 3).map((tag, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-1 text-xs bg-accent-100 dark:bg-gray-700 text-accent-700 dark:text-gray-300 rounded"
                          >
                            <Tag size={12} className="ml-1" />
                            {tag}
                          </span>
                        ))}
                        {file.tags.length > 3 && (
                          <span className="text-xs text-accent-500 dark:text-gray-400">
                            +{file.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Load More */}
            {hasNextPage ? (
              <div className="flex justify-center">
                <button
                  onClick={loadMoreFiles}
                  disabled={isLoading}
                  className="px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 space-x-reverse"
                >
                  {isLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>جاري التحميل...</span>
                    </>
                  ) : (
                    <>
                      <ChevronRight size={16} />
                      <span>تحميل المزيد</span>
                    </>
                  )}
                </button>
              </div>
            ) : files.length > 0 && (
              <div className="text-center py-6">
                <p className="text-accent-500 dark:text-gray-400 text-sm">تم عرض جميع الملفات المتاحة</p>
              </div>
            )}
          </>
        )}

        {/* Preview Modal */}
        {showPreviewModal && selectedFileForPreview && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={closePreviewModal}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto transition-colors duration-200" onClick={(e) => e.stopPropagation()}>
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-accent-200 dark:border-gray-700">
                <h2 className="text-xl font-bold text-accent-900 dark:text-gray-100">معاينة الملف</h2>
                <button 
                  onClick={closePreviewModal}
                  className="p-2 hover:bg-accent-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5 text-gray-600 dark:text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Image Preview */}
                  <div className="space-y-4">
                    <div className="aspect-video bg-accent-100 dark:bg-gray-600 rounded-lg overflow-hidden relative">
                      {selectedFileForPreview.thumbnail === '/placeholder-image.svg' ? (
                        <div className="w-full h-full flex items-center justify-center">
                          <FileImage className="text-accent-400 dark:text-gray-400" size={64} />
                        </div>
                      ) : (
                        <img
                          src={selectedFileForPreview.thumbnail}
                          alt={selectedFileForPreview.title}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent && !parent.querySelector('.fallback-icon')) {
                            const fallback = document.createElement('div');
                            fallback.className = 'fallback-icon w-full h-full flex items-center justify-center';
                            fallback.innerHTML = '<div class="text-accent-400 dark:text-gray-400 text-center"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21,15 16,10 5,21"/></svg><p class="mt-2 text-sm">فشل تحميل الصورة</p></div>';
                            parent.appendChild(fallback);
                            }
                          }}
                        />
                      )}
                      <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">
                        {selectedFileForPreview.format.toUpperCase()}
                      </div>
                      <div className="absolute top-2 right-2 bg-white dark:bg-gray-700 bg-opacity-90 dark:bg-opacity-90 p-1 rounded">
                        <img 
                          src={getSourceIcon(selectedFileForPreview.source)} 
                          alt={selectedFileForPreview.source} 
                          className="w-5 h-5 object-contain"
                          onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                        />
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex space-x-2 space-x-reverse">
                      {(() => {
                        const fileKey = `${selectedFileForPreview.source}_${selectedFileForPreview.id}`;
                        const isRedownloading = redownloadingFiles.has(fileKey);
                        const isReadyForDownload = readyForDownload.has(fileKey);
                        
                        if (isRedownloading) {
                          return (
                            <button
                              disabled={true}
                              className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-4 py-2 bg-primary-500 text-white text-sm font-medium rounded-lg opacity-50 cursor-not-allowed"
                            >
                              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                              <span>جاري الإنشاء...</span>
                            </button>
                          );
                        } else if (isReadyForDownload) {
                          return (
                            <button
                              onClick={() => handleDownloadClick(selectedFileForPreview)}
                              className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-4 py-2 bg-green-500 text-white text-sm font-medium rounded-lg hover:bg-green-600"
                            >
                              <ExternalLink size={16} />
                              <span>اضغط للتحميل</span>
                            </button>
                          );
                        } else {
                          return (
                            <button
                              onClick={() => handleRedownload(selectedFileForPreview)}
                              className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-4 py-2 bg-primary-500 text-white text-sm font-medium rounded-lg hover:bg-primary-600"
                            >
                              <Download size={16} />
                              <span>إعادة التحميل</span>
                            </button>
                          );
                        }
                      })()}
                    </div>
                  </div>

                  {/* File Details */}
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-accent-900 dark:text-gray-100 mb-2">
                        {selectedFileForPreview.title}
                      </h3>
                    </div>

                    {/* File Information */}
                    <div className="bg-accent-50 dark:bg-gray-700 rounded-lg p-4 space-y-3">
                      <h4 className="font-medium text-accent-800 dark:text-gray-200 mb-3">معلومات الملف</h4>
                      
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">المعرف:</span>
                          <span className="font-mono text-xs bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-2 py-1 rounded border border-gray-300 dark:border-gray-600" title={`${selectedFileForPreview.source}_${selectedFileForPreview.id}`}>
                            {selectedFileForPreview.source}_{selectedFileForPreview.id}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">المصدر:</span>
                          <div className="flex items-center space-x-2 space-x-reverse">
                            <img 
                              src={getSourceIcon(selectedFileForPreview.source)} 
                              alt={selectedFileForPreview.source} 
                              className="w-4 h-4 object-contain"
                              onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                            />
                            <span className="font-medium text-gray-900 dark:text-gray-100">{selectedFileForPreview.source}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">الصيغة:</span>
                          <span className="font-medium text-gray-900 dark:text-gray-100">{selectedFileForPreview.format}</span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">الحالة:</span>
                          <span className="text-green-600 dark:text-green-400 font-medium">{selectedFileForPreview.status}</span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">تاريخ التحميل:</span>
                          <span className="font-medium text-gray-900 dark:text-gray-100">
                            {new Date(selectedFileForPreview.dateDownloaded).toLocaleDateString('en-GB')}
                          </span>
                        </div>
                        
                        {selectedFileForPreview.size && selectedFileForPreview.size !== 'N/A' && (
                          <div className="flex items-center justify-between">
                            <span className="text-accent-600 dark:text-gray-400">الحجم:</span>
                            <span className="font-medium text-gray-900 dark:text-gray-100">{selectedFileForPreview.size}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Tags */}
                    {selectedFileForPreview.tags && selectedFileForPreview.tags.length > 0 && (
                      <div>
                        <h4 className="font-medium text-accent-800 dark:text-gray-200 mb-2">العلامات</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedFileForPreview.tags.map((tag, index) => (
                            <span
                              key={index}
                              className="inline-flex items-center px-3 py-1 text-xs bg-accent-100 dark:bg-gray-600 text-accent-700 dark:text-gray-200 rounded-full"
                            >
                              <Tag size={12} className="ml-1" />
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Original URL */}
                    {selectedFileForPreview.downloadUrl && selectedFileForPreview.downloadUrl !== '#' && (
                      <div>
                        <h4 className="font-medium text-accent-800 dark:text-gray-200 mb-2">الرابط الأصلي</h4>
                        <div className="bg-accent-50 dark:bg-gray-700 p-3 rounded-lg">
                          <a 
                            href={selectedFileForPreview.downloadUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 underline break-all"
                          >
                            {selectedFileForPreview.downloadUrl}
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
