'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { 
  Download,
  Search,
  Filter,
  FileImage,
  ExternalLink,
  Calendar,
  Tag,
  RefreshCw,
  Eye,
  DollarSign,
  BarChart3,
  TrendingUp,
  TrendingDown,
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
  Layers,
  Grid3X3,
  List,
  SortAsc,
  SortDesc,
  CheckCircle,
  AlertTriangle,
  Loader2,
  MapPin,
  Zap,
  Target
} from 'lucide-react';

interface UserFile {
  id: string;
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

export default function HistoryPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [files, setFiles] = useState<UserFile[]>([]);
  const [filteredFiles, setFilteredFiles] = useState<UserFile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [analytics, setAnalytics] = useState<DownloadAnalytics | null>(null);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'date' | 'cost' | 'source' | 'size'>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSource, setSelectedSource] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [debugIdSearch, setDebugIdSearch] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [hasPrevPage, setHasPrevPage] = useState(false);
  
  // UI State
  const [selectedFileForPreview, setSelectedFileForPreview] = useState<UserFile | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [redownloadingFiles, setRedownloadingFiles] = useState<Set<string>>(new Set());
  const [readyForDownload, setReadyForDownload] = useState<Map<string, {
    downloadLink: string;
    fileName: string;
  }>>(new Map());
  const [copiedDebugId, setCopiedDebugId] = useState('');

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

  const formats = [
    { value: '', label: 'جميع الصيغ' },
    { value: 'jpg', label: 'JPG' },
    { value: 'png', label: 'PNG' },
    { value: 'svg', label: 'SVG' },
    { value: 'eps', label: 'EPS' },
    { value: 'psd', label: 'PSD' },
    { value: 'ai', label: 'AI' },
    { value: 'zip', label: 'ZIP' }
  ];

  // Source icons mapping
  const getSourceIcon = (source: string): string => {
    const iconMap: Record<string, string> = {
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
    };
    
    return iconMap[source.toLowerCase()] || '/icons/default.svg';
  };

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) router.push('/login');
  }, [session, status, router]);

  useEffect(() => {
    if (session) {
      loadFiles(1);
      if (showAnalytics) {
        loadAnalytics();
      }
    }
  }, [session, selectedSource, selectedFormat, dateFrom, dateTo, debugIdSearch]);

  // Enhanced loadFiles function using the new API
  const loadFiles = async (page = 1, isLoadingMore = false) => {
    try {
      setIsLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        analytics: showAnalytics.toString()
      });

      if (selectedSource) params.append('source', selectedSource);
      if (dateFrom) params.append('dateFrom', dateFrom);
      if (dateTo) params.append('dateTo', dateTo);
      if (debugIdSearch) params.append('debugId', debugIdSearch);

      const response = await fetch(`/api/user/downloads?${params}`);
      const result = await response.json();
      
      if (result.success && result.files) {
        // Transform API response to our interface with enhanced fields
        const transformedFiles: UserFile[] = result.files.map((file: any) => {
          // Extract file extension from fileName or URL
          let format = 'UNKNOWN';
          if (file.file_name) {
            const ext = file.file_name.split('.').pop()?.toUpperCase();
            format = ext || 'UNKNOWN';
          } else {
            const url = file.url || '';
            if (url.includes('vector') || url.includes('svg')) format = 'SVG';
            else if (url.includes('photo') || url.includes('jpg')) format = 'JPG';
            else if (url.includes('png')) format = 'PNG';
            else if (url.includes('eps')) format = 'EPS';
            else if (url.includes('psd')) format = 'PSD';
            else if (url.includes('zip')) format = 'ZIP';
          }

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
            'vectorstock': 'VectorStock'
          };
          
          const sourceDisplay = sourceDisplayNames[file.source?.toLowerCase()] || file.source || 'Unknown';
          let title = file.file_name || `${sourceDisplay} - ${file.image_id}`;

          return {
            id: file.image_id,
            debug_id: file.debug_id,
            title: title,
            source: file.source || 'unknown',
            thumbnail: file.thumbnail || '/placeholder-image.svg',
            downloadUrl: file.url || '#',
            file_name: file.file_name,
            file_size: file.file_size,
            status: file.status || 'completed',
            dateDownloaded: file.last_download_at,
            format: format,
            size: file.file_size || 'N/A',
            cost: file.credit_used || 0,
            cost_usd: file.cost_usd,
            credit_used: file.credit_used
          };
        });
        
        // Apply client-side sorting
        const sortedFiles = [...transformedFiles].sort((a, b) => {
          let comparison = 0;
          switch (sortBy) {
            case 'date':
              comparison = new Date(a.dateDownloaded).getTime() - new Date(b.dateDownloaded).getTime();
              break;
            case 'cost':
              comparison = (a.cost_usd || 0) - (b.cost_usd || 0);
              break;
            case 'source':
              comparison = a.source.localeCompare(b.source);
              break;
            case 'size':
              // Simple size comparison (would need to parse actual sizes)
              comparison = (a.file_size || '0').localeCompare(b.file_size || '0');
              break;
          }
          return sortOrder === 'desc' ? -comparison : comparison;
        });
        
        // If loading more, append to existing files; otherwise, replace
        if (isLoadingMore) {
          if (sortedFiles.length > 0) {
            setFiles(prevFiles => [...prevFiles, ...sortedFiles]);
          }
        } else {
          setFiles(sortedFiles);
        }
        
        // Update pagination info
        const pagination = result.pagination || {};
        setTotalCount(result.count || 0);
        setTotalPages(pagination.totalPages || 0);
        setHasNextPage(pagination.hasNextPage || false);
        setHasPrevPage(pagination.hasPrevPage || false);
        setCurrentPage(page);

        // Set analytics if provided
        if (result.analytics) {
          setAnalytics(result.analytics);
        }
      }
    } catch (error) {
      console.error('Error loading files:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadAnalytics = async () => {
    try {
      const params = new URLSearchParams({
        page: '1',
        limit: '1',
        analytics: 'true'
      });

      const response = await fetch(`/api/user/downloads?${params}`);
      const result = await response.json();
      
      if (result.success && result.analytics) {
        setAnalytics(result.analytics);
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const copyDebugId = (debugId: string) => {
    navigator.clipboard.writeText(debugId);
    setCopiedDebugId(debugId);
    setTimeout(() => setCopiedDebugId(''), 2000);
  };

  const exportData = (format: 'csv' | 'json') => {
    const dataToExport = files.map(file => ({
      debug_id: file.debug_id || '',
      file_name: file.file_name || '',
      source: file.source,
      format: file.format,
      cost_usd: file.cost_usd || 0,
      credit_used: file.credit_used || 0,
      file_size: file.file_size || '',
      date_downloaded: file.dateDownloaded,
      status: file.status
    }));

    if (format === 'csv') {
      const csvContent = [
        'Debug ID,File Name,Source,Format,Cost USD,Credits Used,File Size,Date Downloaded,Status',
        ...dataToExport.map(item => 
          `"${item.debug_id}","${item.file_name}","${item.source}","${item.format}",${item.cost_usd},${item.credit_used},"${item.file_size}","${item.date_downloaded}","${item.status}"`
        )
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `download-history-${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } else {
      const jsonContent = JSON.stringify(dataToExport, null, 2);
      const blob = new Blob([jsonContent], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `download-history-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      window.URL.revokeObjectURL(url);
    }
  };

  const handleRedownload = async (file: UserFile) => {
    const fileKey = `${file.source}_${file.id}`;
    
    if (redownloadingFiles.has(fileKey)) return;
    
    try {
      setRedownloadingFiles(prev => new Set(prev).add(fileKey));
      
      const response = await fetch('/api/redownload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: file.source,
          imageId: file.id
        })
      });
      
      const result = await response.json();
      
      if (result.success && result.downloadLink) {
        const filename = result.fileName || file.file_name || `${file.source}_${file.id}.${file.format.toLowerCase()}`;
        
        setReadyForDownload(prev => new Map(prev).set(fileKey, {
          downloadLink: result.downloadLink,
          fileName: filename
        }));
      } else {
        alert('❌ فشل في إعادة تحميل الملف: ' + (result.message || 'حدث خطأ غير معروف'));
      }
    } catch (error) {
      console.error('❌ Redownload error:', error);
      alert('❌ حدث خطأ أثناء إعادة تحميل الملف');
    } finally {
      setRedownloadingFiles(prev => {
        const newSet = new Set(prev);
        newSet.delete(fileKey);
        return newSet;
      });
    }
  };

  const handleDownloadClick = (file: UserFile) => {
    const fileKey = `${file.source}_${file.id}`;
    const downloadData = readyForDownload.get(fileKey);
    
    if (!downloadData) return;
    
    window.open(downloadData.downloadLink, '_blank', 'noopener,noreferrer');
  };

  const handlePreview = (file: UserFile) => {
    setSelectedFileForPreview(file);
    setShowPreviewModal(true);
  };

  // Apply client-side filtering
  useEffect(() => {
    let filtered = [...files];

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase();
      filtered = filtered.filter(file => 
        file.title.toLowerCase().includes(searchLower) ||
        file.source.toLowerCase().includes(searchLower) ||
        file.debug_id?.toLowerCase().includes(searchLower) ||
        file.file_name?.toLowerCase().includes(searchLower)
      );
    }

    if (selectedFormat) {
      filtered = filtered.filter(file => 
        file.format.toLowerCase() === selectedFormat.toLowerCase()
      );
    }

    setFilteredFiles(filtered);
  }, [searchTerm, selectedFormat, files]);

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
        {/* Enhanced Header */}
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">📊 تاريخ التحميلات المحسن</h1>
              <p className="text-blue-100 mb-4">
                مراقبة شاملة لجميع تحميلاتك مع تتبع التكاليف والتحليلات المتقدمة
              </p>
              <div className="flex items-center space-x-4 space-x-reverse">
                <div className="flex items-center">
                  <FileDown className="w-4 h-4 mr-2" />
                  <span className="text-sm">{totalCount.toLocaleString()} ملف</span>
                </div>
                {analytics && (
                  <>
                    <div className="flex items-center">
                      <DollarSign className="w-4 h-4 mr-2" />
                      <span className="text-sm">${analytics.totalCost.toFixed(2)} إجمالي</span>
                    </div>
                    <div className="flex items-center">
                      <Target className="w-4 h-4 mr-2" />
                      <span className="text-sm">${analytics.avgCostPerDownload.toFixed(2)} متوسط</span>
                    </div>
                  </>
                )}
              </div>
            </div>
            
            <div className="mt-4 lg:mt-0 flex items-center space-x-3 space-x-reverse">
              <button
                onClick={() => {
                  setShowAnalytics(!showAnalytics);
                  if (!showAnalytics && !analytics) {
                    loadAnalytics();
                  }
                }}
                className="flex items-center space-x-2 space-x-reverse bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-lg transition-all"
              >
                <BarChart3 size={16} />
                <span>{showAnalytics ? 'إخفاء التحليلات' : 'عرض التحليلات'}</span>
              </button>
              <button
                onClick={() => loadFiles(1)}
                disabled={isLoading}
                className="flex items-center space-x-2 space-x-reverse bg-white bg-opacity-20 hover:bg-opacity-30 px-4 py-2 rounded-lg transition-all disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span>تحديث</span>
              </button>
            </div>
          </div>
        </div>

        {/* Analytics Dashboard */}
        {showAnalytics && analytics && (
          <div className="space-y-6">
            {/* Analytics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">إجمالي التحميلات</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {analytics.totalDownloads.toLocaleString()}
                    </p>
                  </div>
                  <div className="bg-blue-100 dark:bg-blue-900 p-3 rounded-lg">
                    <FileDown className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">إجمالي التكلفة</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      ${analytics.totalCost.toFixed(2)}
                    </p>
                  </div>
                  <div className="bg-green-100 dark:bg-green-900 p-3 rounded-lg">
                    <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">متوسط التكلفة</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      ${analytics.avgCostPerDownload.toFixed(2)}
                    </p>
                  </div>
                  <div className="bg-purple-100 dark:bg-purple-900 p-3 rounded-lg">
                    <Target className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">أنواع الملفات</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                      {analytics.fileTypes.length}
                    </p>
                  </div>
                  <div className="bg-orange-100 dark:bg-orange-900 p-3 rounded-lg">
                    <Layers className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                  </div>
                </div>
              </div>
            </div>

            {/* Provider and File Type Analysis */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Top Providers */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
                  <MapPin className="w-5 h-5 mr-2 text-blue-600" />
                  أفضل مقدمي الخدمة
                </h3>
                <div className="space-y-3">
                  {analytics.topProviders.slice(0, 5).map((provider, index) => (
                    <div key={provider.source} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                          <img 
                            src={getSourceIcon(provider.source)} 
                            alt={provider.source}
                            className="w-6 h-6 object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                        <span className="font-medium text-gray-900 dark:text-gray-100">{provider.source}</span>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-gray-900 dark:text-gray-100">{provider.count} ملف</div>
                        <div className="text-xs text-green-600 dark:text-green-400">${provider.cost.toFixed(2)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* File Types Distribution */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
                  <PieChart className="w-5 h-5 mr-2 text-purple-600" />
                  توزيع أنواع الملفات
                </h3>
                <div className="space-y-3">
                  {analytics.fileTypes.slice(0, 5).map((type, index) => (
                    <div key={type.type} className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className={`w-3 h-3 rounded-full ${
                          index % 4 === 0 ? 'bg-blue-500' :
                          index % 4 === 1 ? 'bg-green-500' :
                          index % 4 === 2 ? 'bg-purple-500' : 'bg-orange-500'
                        }`} />
                        <span className="text-sm text-gray-900 dark:text-gray-100 uppercase">{type.type}</span>
                      </div>
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-20 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                          <div 
                            className={`h-full rounded-full ${
                              index % 4 === 0 ? 'bg-blue-500' :
                              index % 4 === 1 ? 'bg-green-500' :
                              index % 4 === 2 ? 'bg-purple-500' : 'bg-orange-500'
                            }`}
                            style={{ width: `${type.percentage}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100 w-12 text-left">
                          {type.count}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Monthly Spending Trends */}
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center">
                <TrendingUp className="w-5 h-5 mr-2 text-green-600" />
                اتجاهات الإنفاق الشهري
              </h3>
              <div className="space-y-3">
                {analytics.monthlyStats.slice(-6).map((month, index) => (
                  <div key={month.month} className="flex items-center justify-between p-3 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg">
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <span className="text-sm text-gray-900 dark:text-gray-100">
                        {new Date(month.month + '-01').toLocaleDateString('ar', { year: 'numeric', month: 'long' })}
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 space-x-reverse">
                      <div className="text-right">
                        <div className="text-sm font-bold text-gray-900 dark:text-gray-100">{month.downloads} ملف</div>
                        <div className="text-xs text-green-600 dark:text-green-400">${month.cost.toFixed(2)}</div>
                      </div>
                      <div className="w-16 h-2 bg-gray-200 dark:bg-gray-700 rounded-full">
                        <div 
                          className="h-full bg-blue-500 rounded-full"
                          style={{ width: `${Math.min((month.downloads / Math.max(...analytics.monthlyStats.map(m => m.downloads))) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Advanced Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 shadow-sm border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">فلاتر متقدمة</h3>
            <div className="flex items-center space-x-2 space-x-reverse">
              <button
                onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                title={viewMode === 'grid' ? 'عرض قائمة' : 'عرض شبكة'}
              >
                {viewMode === 'grid' ? <List size={20} /> : <Grid3X3 size={20} />}
              </button>
              <button
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                title={`الترتيب: ${sortOrder === 'asc' ? 'تصاعدي' : 'تنازلي'}`}
              >
                {sortOrder === 'asc' ? <SortAsc size={20} /> : <SortDesc size={20} />}
              </button>
              <button
                onClick={() => exportData('csv')}
                className="flex items-center space-x-2 space-x-reverse bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors"
              >
                <FileDown size={16} />
                <span>تصدير CSV</span>
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="البحث في الملفات..."
                className="w-full pr-10 pl-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>

            {/* Source Filter */}
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            >
              {sources.map(source => (
                <option key={source.value} value={source.value}>
                  {source.label}
                </option>
              ))}
            </select>

            {/* Format Filter */}
            <select
              value={selectedFormat}
              onChange={(e) => setSelectedFormat(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            >
              {formats.map(format => (
                <option key={format.value} value={format.value}>
                  {format.label}
                </option>
              ))}
            </select>

            {/* Sort By */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            >
              <option value="date">ترتيب حسب التاريخ</option>
              <option value="cost">ترتيب حسب التكلفة</option>
              <option value="source">ترتيب حسب المصدر</option>
              <option value="size">ترتيب حسب الحجم</option>
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Date From */}
            <div className="relative">
              <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full pr-10 pl-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>

            {/* Date To */}
            <div className="relative">
              <Calendar className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full pr-10 pl-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>

            {/* Debug ID Search */}
            <div className="relative">
              <Hash className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                value={debugIdSearch}
                onChange={(e) => setDebugIdSearch(e.target.value)}
                placeholder="البحث بـ Debug ID..."
                className="w-full pr-10 pl-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              />
            </div>
          </div>
        </div>

        {/* Files Display */}
        {isLoading && files.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Loader2 className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400">جاري تحميل الملفات...</p>
            </div>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg p-12 shadow-sm border text-center">
            <FileImage className="mx-auto h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">لا توجد ملفات</h3>
            <p className="text-gray-600 dark:text-gray-400">
              {searchTerm || selectedSource || debugIdSearch 
                ? 'لم يتم العثور على ملفات تطابق معايير البحث'
                : 'لم تقم بتحميل أي ملفات بعد'
              }
            </p>
          </div>
        ) : (
          <>
            {viewMode === 'grid' ? (
              /* Grid View */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredFiles.map((file) => (
                  <div key={`${file.source}_${file.id}`} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border hover:shadow-lg transition-all duration-200">
                    {/* Thumbnail */}
                    <div className="aspect-video bg-gray-100 dark:bg-gray-600 relative overflow-hidden rounded-t-lg">
                      {file.thumbnail === '/placeholder-image.svg' ? (
                        <div className="w-full h-full flex items-center justify-center">
                          <FileImage className="text-gray-400" size={48} />
                        </div>
                      ) : (
                        <img
                          src={file.thumbnail}
                          alt={file.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = '/placeholder-image.svg';
                          }}
                        />
                      )}
                      <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">
                        {file.format}
                      </div>
                      <div className="absolute top-2 right-2 bg-white bg-opacity-90 p-1 rounded">
                        <img 
                          src={getSourceIcon(file.source)} 
                          alt={file.source} 
                          className="w-5 h-5 object-contain"
                          onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                        />
                      </div>
                      {file.cost_usd && file.cost_usd > 0 && (
                        <div className="absolute bottom-2 left-2 bg-green-600 text-white text-xs px-2 py-1 rounded flex items-center">
                          <DollarSign size={10} className="mr-1" />
                          {file.cost_usd.toFixed(2)}
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-4">
                      <h3 className="font-medium text-gray-900 dark:text-gray-100 truncate mb-2" title={file.title}>
                        {file.title}
                      </h3>
                      
                      {/* Enhanced Information */}
                      <div className="space-y-2 text-xs text-gray-600 dark:text-gray-400 mb-4">
                        {/* Debug ID */}
                        {file.debug_id && (
                          <div className="flex items-center justify-between">
                            <span>Debug ID:</span>
                            <div className="flex items-center space-x-1 space-x-reverse">
                              <code className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded font-mono text-xs">
                                {file.debug_id.substring(0, 8)}...
                              </code>
                              <button
                                onClick={() => copyDebugId(file.debug_id!)}
                                className={`p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                                  copiedDebugId === file.debug_id ? 'text-green-600' : 'text-gray-400'
                                }`}
                                title="نسخ Debug ID"
                              >
                                {copiedDebugId === file.debug_id ? <CheckCircle size={12} /> : <Copy size={12} />}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Cost Information */}
                        <div className="flex items-center justify-between">
                          <span>التكلفة:</span>
                          <div className="flex items-center space-x-2 space-x-reverse">
                            {file.cost_usd && file.cost_usd > 0 ? (
                              <span className="text-green-600 font-medium">${file.cost_usd.toFixed(2)}</span>
                            ) : (
                              <span className="text-gray-400">مجاني</span>
                            )}
                            {file.credit_used && file.credit_used > 0 && (
                              <span className="text-blue-600 text-xs">({file.credit_used} رصيد)</span>
                            )}
                          </div>
                        </div>

                        {/* File Size */}
                        {file.file_size && (
                          <div className="flex items-center justify-between">
                            <span>الحجم:</span>
                            <span>{file.file_size}</span>
                          </div>
                        )}

                        {/* Source */}
                        <div className="flex items-center justify-between">
                          <span>المصدر:</span>
                          <div className="flex items-center space-x-1 space-x-reverse">
                            <img 
                              src={getSourceIcon(file.source)} 
                              alt={file.source} 
                              className="w-3 h-3 object-contain"
                              onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                            />
                            <span className="font-medium">{file.source}</span>
                          </div>
                        </div>

                        {/* Date */}
                        <div className="flex items-center justify-between">
                          <span>التاريخ:</span>
                          <span>{new Date(file.dateDownloaded).toLocaleDateString('ar-SA')}</span>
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
                                className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-3 py-2 bg-blue-500 text-white text-sm font-medium rounded-lg opacity-50 cursor-not-allowed"
                              >
                                <Loader2 className="animate-spin w-4 h-4" />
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
                                <span>تحميل</span>
                              </button>
                            );
                          } else {
                            return (
                              <button
                                onClick={() => handleRedownload(file)}
                                className="flex-1 flex items-center justify-center space-x-2 space-x-reverse px-3 py-2 bg-blue-500 text-white text-sm font-medium rounded-lg hover:bg-blue-600"
                              >
                                <Download size={16} />
                                <span>إعادة تحميل</span>
                              </button>
                            );
                          }
                        })()}
                        <button 
                          onClick={() => handlePreview(file)}
                          className="flex items-center justify-center p-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                          title="معاينة"
                        >
                          <Eye size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* List View */
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          معاينة
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          اسم الملف
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          Debug ID
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          المصدر
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          التكلفة
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          الحجم
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          التاريخ
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          الإجراءات
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredFiles.map((file) => (
                        <tr key={`${file.source}_${file.id}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-600">
                              <img
                                src={file.thumbnail}
                                alt={file.title}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.src = '/placeholder-image.svg';
                                }}
                              />
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <div>
                              <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate max-w-xs" title={file.title}>
                                {file.file_name || file.title}
                              </div>
                              <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center mt-1">
                                <span className="bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded text-xs">
                                  {file.format}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            {file.debug_id ? (
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <code className="text-xs bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded font-mono">
                                  {file.debug_id.substring(0, 8)}...
                                </code>
                                <button
                                  onClick={() => copyDebugId(file.debug_id!)}
                                  className={`p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors ${
                                    copiedDebugId === file.debug_id ? 'text-green-600' : 'text-gray-400'
                                  }`}
                                  title="نسخ Debug ID"
                                >
                                  {copiedDebugId === file.debug_id ? <CheckCircle size={12} /> : <Copy size={12} />}
                                </button>
                              </div>
                            ) : (
                              <span className="text-gray-400 text-xs">غير متوفر</span>
                            )}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center space-x-2 space-x-reverse">
                              <img 
                                src={getSourceIcon(file.source)} 
                                alt={file.source}
                                className="w-4 h-4 object-contain"
                                onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                              />
                              <span className="text-sm text-gray-900 dark:text-gray-100">{file.source}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm">
                              {file.cost_usd && file.cost_usd > 0 ? (
                                <span className="text-green-600 font-medium">${file.cost_usd.toFixed(2)}</span>
                              ) : (
                                <span className="text-gray-400">مجاني</span>
                              )}
                              {file.credit_used && file.credit_used > 0 && (
                                <div className="text-xs text-blue-600">({file.credit_used} رصيد)</div>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                            {file.file_size || 'N/A'}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                            {new Date(file.dateDownloaded).toLocaleDateString('ar-SA')}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center space-x-2 space-x-reverse">
                              {(() => {
                                const fileKey = `${file.source}_${file.id}`;
                                const isRedownloading = redownloadingFiles.has(fileKey);
                                const isReadyForDownload = readyForDownload.has(fileKey);
                                
                                if (isRedownloading) {
                                  return (
                                    <button
                                      disabled={true}
                                      className="p-2 bg-blue-500 text-white rounded opacity-50 cursor-not-allowed"
                                    >
                                      <Loader2 className="animate-spin w-4 h-4" />
                                    </button>
                                  );
                                } else if (isReadyForDownload) {
                                  return (
                                    <button
                                      onClick={() => handleDownloadClick(file)}
                                      className="p-2 bg-green-500 text-white rounded hover:bg-green-600"
                                      title="تحميل"
                                    >
                                      <ExternalLink size={16} />
                                    </button>
                                  );
                                } else {
                                  return (
                                    <button
                                      onClick={() => handleRedownload(file)}
                                      className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                                      title="إعادة تحميل"
                                    >
                                      <Download size={16} />
                                    </button>
                                  );
                                }
                              })()}
                              <button 
                                onClick={() => handlePreview(file)}
                                className="p-2 border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 rounded hover:bg-gray-50 dark:hover:bg-gray-700"
                                title="معاينة"
                              >
                                <Eye size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700 dark:text-gray-300">
                  عرض {((currentPage - 1) * 20) + 1} إلى {Math.min(currentPage * 20, totalCount)} من {totalCount} نتيجة
                </div>
                <div className="flex items-center space-x-2 space-x-reverse">
                  <button
                    onClick={() => {
                      const newPage = currentPage - 1;
                      setCurrentPage(newPage);
                      loadFiles(newPage);
                    }}
                    disabled={!hasPrevPage}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm disabled:opacity-50"
                  >
                    السابق
                  </button>
                  <span className="text-sm text-gray-700 dark:text-gray-300">
                    {currentPage} من {totalPages}
                  </span>
                  <button
                    onClick={() => {
                      const newPage = currentPage + 1;
                      setCurrentPage(newPage);
                      loadFiles(newPage);
                    }}
                    disabled={!hasNextPage}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm disabled:opacity-50"
                  >
                    التالي
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* Enhanced Preview Modal */}
        {showPreviewModal && selectedFileForPreview && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4" onClick={() => setShowPreviewModal(false)}>
            <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              {/* Modal Header */}
              <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">تفاصيل الملف المحسنة</h2>
                <button 
                  onClick={() => setShowPreviewModal(false)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </button>
              </div>

              {/* Enhanced Modal Content */}
              <div className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Image Preview */}
                  <div className="space-y-4">
                    <div className="aspect-video bg-gray-100 dark:bg-gray-600 rounded-lg overflow-hidden relative">
                      <img
                        src={selectedFileForPreview.thumbnail}
                        alt={selectedFileForPreview.title}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src = '/placeholder-image.svg';
                        }}
                      />
                      <div className="absolute top-2 left-2 bg-black bg-opacity-70 text-white text-xs px-2 py-1 rounded">
                        {selectedFileForPreview.format}
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-2 gap-3">
                      {(() => {
                        const fileKey = `${selectedFileForPreview.source}_${selectedFileForPreview.id}`;
                        const isRedownloading = redownloadingFiles.has(fileKey);
                        const isReadyForDownload = readyForDownload.has(fileKey);
                        
                        if (isRedownloading) {
                          return (
                            <button
                              disabled={true}
                              className="flex items-center justify-center space-x-2 space-x-reverse px-4 py-2 bg-blue-500 text-white rounded-lg opacity-50 cursor-not-allowed"
                            >
                              <Loader2 className="animate-spin w-4 h-4" />
                              <span>جاري الإنشاء...</span>
                            </button>
                          );
                        } else if (isReadyForDownload) {
                          return (
                            <button
                              onClick={() => handleDownloadClick(selectedFileForPreview)}
                              className="flex items-center justify-center space-x-2 space-x-reverse px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600"
                            >
                              <ExternalLink size={16} />
                              <span>تحميل الآن</span>
                            </button>
                          );
                        } else {
                          return (
                            <button
                              onClick={() => handleRedownload(selectedFileForPreview)}
                              className="flex items-center justify-center space-x-2 space-x-reverse px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                            >
                              <Download size={16} />
                              <span>إعادة تحميل</span>
                            </button>
                          );
                        }
                      })()}
                      
                      {selectedFileForPreview.debug_id && (
                        <button
                          onClick={() => copyDebugId(selectedFileForPreview.debug_id!)}
                          className="flex items-center justify-center space-x-2 space-x-reverse px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
                        >
                          <Copy size={16} />
                          <span>نسخ Debug ID</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Enhanced File Details */}
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mb-4">
                        {selectedFileForPreview.title}
                      </h3>
                    </div>

                    {/* Comprehensive File Information */}
                    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                      <h4 className="font-medium text-gray-800 dark:text-gray-200 mb-3 flex items-center">
                        <FileText className="w-4 h-4 mr-2" />
                        معلومات مفصلة
                      </h4>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {selectedFileForPreview.debug_id && (
                          <div className="col-span-2">
                            <span className="text-gray-600 dark:text-gray-400">Debug ID:</span>
                            <div className="flex items-center space-x-2 space-x-reverse mt-1">
                              <code className="bg-white dark:bg-gray-800 border px-3 py-2 rounded font-mono text-xs flex-1">
                                {selectedFileForPreview.debug_id}
                              </code>
                              <button
                                onClick={() => copyDebugId(selectedFileForPreview.debug_id!)}
                                className={`p-2 rounded transition-colors ${
                                  copiedDebugId === selectedFileForPreview.debug_id ? 'text-green-600' : 'text-gray-400 hover:text-gray-600'
                                }`}
                              >
                                {copiedDebugId === selectedFileForPreview.debug_id ? <CheckCircle size={16} /> : <Copy size={16} />}
                              </button>
                            </div>
                          </div>
                        )}
                        
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">اسم الملف:</span>
                          <div className="font-medium text-gray-900 dark:text-gray-100 mt-1">
                            {selectedFileForPreview.file_name || 'غير متوفر'}
                          </div>
                        </div>
                        
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">المصدر:</span>
                          <div className="flex items-center space-x-2 space-x-reverse mt-1">
                            <img 
                              src={getSourceIcon(selectedFileForPreview.source)} 
                              alt={selectedFileForPreview.source}
                              className="w-4 h-4 object-contain"
                              onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                            />
                            <span className="font-medium text-gray-900 dark:text-gray-100">{selectedFileForPreview.source}</span>
                          </div>
                        </div>
                        
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">الصيغة:</span>
                          <div className="font-medium text-gray-900 dark:text-gray-100 mt-1">{selectedFileForPreview.format}</div>
                        </div>
                        
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">الحجم:</span>
                          <div className="font-medium text-gray-900 dark:text-gray-100 mt-1">
                            {selectedFileForPreview.file_size || 'غير متوفر'}
                          </div>
                        </div>
                        
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">التكلفة:</span>
                          <div className="mt-1">
                            {selectedFileForPreview.cost_usd && selectedFileForPreview.cost_usd > 0 ? (
                              <div>
                                <span className="text-green-600 font-bold">${selectedFileForPreview.cost_usd.toFixed(2)}</span>
                                {selectedFileForPreview.credit_used && (
                                  <div className="text-xs text-blue-600">({selectedFileForPreview.credit_used} رصيد)</div>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400">مجاني</span>
                            )}
                          </div>
                        </div>
                        
                        <div>
                          <span className="text-gray-600 dark:text-gray-400">الحالة:</span>
                          <div className="mt-1">
                            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                              selectedFileForPreview.status === 'completed' ? 'bg-green-100 text-green-800' : 
                              selectedFileForPreview.status === 'failed' ? 'bg-red-100 text-red-800' :
                              'bg-yellow-100 text-yellow-800'
                            }`}>
                              {selectedFileForPreview.status === 'completed' ? 'مكتمل' : 
                               selectedFileForPreview.status === 'failed' ? 'فاشل' : 'في الانتظار'}
                            </span>
                          </div>
                        </div>
                        
                        <div className="col-span-2">
                          <span className="text-gray-600 dark:text-gray-400">تاريخ التحميل:</span>
                          <div className="font-medium text-gray-900 dark:text-gray-100 mt-1">
                            {new Date(selectedFileForPreview.dateDownloaded).toLocaleString('ar-SA')}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Original URL */}
                    {selectedFileForPreview.downloadUrl && selectedFileForPreview.downloadUrl !== '#' && (
                      <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                        <h4 className="font-medium text-blue-800 dark:text-blue-200 mb-2 flex items-center">
                          <ExternalLink className="w-4 h-4 mr-2" />
                          الرابط الأصلي
                        </h4>
                        <a 
                          href={selectedFileForPreview.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 underline break-all"
                        >
                          {selectedFileForPreview.downloadUrl}
                        </a>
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
