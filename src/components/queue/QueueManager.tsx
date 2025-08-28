'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { 
  Play, 
  Pause, 
  Square, 
  RefreshCw, 
  Settings,
  Filter,
  Download,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Zap,
  Users,
  BarChart3,
  TrendingUp,
  Eye,
  Star,
  Brain,
  Target,
  Merge,
  Copy,
  Grid3X3,
  List,
  Search,
  ChevronDown,
  ChevronUp,
  ArrowUp,
  ArrowDown,
  Plus,
  X,
  Maximize2,
  Minimize2,
  Timer,
  Calendar,
  Wifi,
  WifiOff
} from 'lucide-react';

export interface QueueItem {
  id: string;
  url: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'paused' | 'cancelled';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  progress: number;
  downloadSpeed?: number;
  estimatedTime?: number;
  fileSize?: number;
  fileName?: string;
  thumbnail?: string;
  source: string;
  addedAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  errorMessage?: string;
  metadata?: {
    title?: string;
    description?: string;
    tags?: string[];
    resolution?: string;
    fileType?: string;
  };
}

export interface QueueStats {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
  paused: number;
  totalSize: number;
  downloadedSize: number;
  avgSpeed: number;
  estimatedCompletion?: Date;
}

interface QueueManagerProps {
  items: QueueItem[];
  stats: QueueStats;
  onItemAction: (itemId: string, action: 'pause' | 'resume' | 'cancel' | 'retry' | 'remove' | 'analyze' | 'preview') => void;
  onBulkAction: (itemIds: string[], action: string) => void;
  onQueueAction: (action: 'pause_all' | 'resume_all' | 'clear_completed' | 'clear_failed' | 'analyze_all' | 'optimize') => void;
  onPriorityChange: (itemId: string, priority: QueueItem['priority']) => void;
  onReorder: (itemIds: string[]) => void;
  onQueueSettings?: (settings: any) => void;
  isProcessing?: boolean;
  maxConcurrent?: number;
  realtimeConnected?: boolean;
  aiAnalysisEnabled?: boolean;
  className?: string;
}

export default function QueueManager({
  items,
  stats,
  onItemAction,
  onBulkAction,
  onQueueAction,
  onPriorityChange,
  onReorder,
  onQueueSettings,
  isProcessing = false,
  maxConcurrent = 3,
  realtimeConnected = false,
  aiAnalysisEnabled = false,
  className = ''
}: QueueManagerProps) {
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'priority' | 'date' | 'progress' | 'size' | 'quality'>('priority');
  const [showStats, setShowStats] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdvancedControls, setShowAdvancedControls] = useState(false);
  const [realtimeStatus, setRealtimeStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');

  // Real-time updates simulation (replace with actual WebSocket/SSE)
  useEffect(() => {
    if (!autoRefresh) return;
    
    const interval = setInterval(() => {
      // Trigger refresh of queue data
      // This would be replaced with WebSocket listeners
    }, 2000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const filteredItems = items.filter(item => {
    if (filterStatus === 'all') return true;
    return item.status === filterStatus;
  });

  const sortedItems = [...filteredItems].sort((a, b) => {
    switch (sortBy) {
      case 'priority':
        const priorityOrder = { urgent: 4, high: 3, normal: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      case 'date':
        return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
      case 'progress':
        return b.progress - a.progress;
      case 'size':
        return (b.fileSize || 0) - (a.fileSize || 0);
      default:
        return 0;
    }
  });

  const handleSelectItem = (itemId: string) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId);
    } else {
      newSelected.add(itemId);
    }
    setSelectedItems(newSelected);
  };

  const handleSelectAll = () => {
    setSelectedItems(new Set(filteredItems.map(item => item.id)));
  };

  const handleSelectNone = () => {
    setSelectedItems(new Set());
  };

  const getStatusIcon = (status: QueueItem['status']) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'processing': return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
      case 'completed': return <CheckCircle2 className="h-4 w-4 text-green-500" />;
      case 'failed': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'paused': return <Pause className="h-4 w-4 text-orange-500" />;
      case 'cancelled': return <Square className="h-4 w-4 text-gray-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getPriorityColor = (priority: QueueItem['priority']) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'normal': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'low': return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'غير محدد';
    const units = ['بايت', 'كيلو', 'ميجا', 'جيجا'];
    let size = bytes;
    let unitIndex = 0;
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const formatTime = (seconds?: number) => {
    if (!seconds) return 'غير محدد';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) return `${hours}س ${minutes}د`;
    if (minutes > 0) return `${minutes}د ${secs}ث`;
    return `${secs}ث`;
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Enhanced Header with Real-time Status */}
      <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gradient-to-r from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="flex items-center space-x-2 space-x-reverse">
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">إدارة الطوابير الذكية</h2>
              {realtimeConnected ? (
                <div className="flex items-center space-x-1 space-x-reverse text-green-600">
                  <Wifi size={16} className="animate-pulse" />
                  <span className="text-xs font-medium">متصل</span>
                </div>
              ) : (
                <div className="flex items-center space-x-1 space-x-reverse text-red-500">
                  <WifiOff size={16} />
                  <span className="text-xs font-medium">منقطع</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center space-x-3 space-x-reverse">
            {/* View Mode Toggle */}
            <div className="flex rounded-lg border border-gray-300 overflow-hidden">
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-primary-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              >
                <List size={16} />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-primary-500 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
              >
                <Grid3X3 size={16} />
              </button>
            </div>

            {/* AI Analysis Toggle */}
            {aiAnalysisEnabled && (
              <button
                onClick={() => onQueueAction('analyze_all')}
                className="inline-flex items-center space-x-1 space-x-reverse bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-2 rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-200"
              >
                <Brain size={16} />
                <span>تحليل ذكي</span>
              </button>
            )}

            {/* Smart Optimization */}
            <button
              onClick={() => onQueueAction('optimize')}
              className="inline-flex items-center space-x-1 space-x-reverse bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-4 py-2 rounded-lg hover:from-blue-600 hover:to-indigo-600 transition-all duration-200"
            >
              <Target size={16} />
              <span>تحسين ذكي</span>
            </button>

            {/* Advanced Controls Toggle */}
            <button
              onClick={() => setShowAdvancedControls(!showAdvancedControls)}
              className="inline-flex items-center space-x-1 space-x-reverse bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors"
            >
              <Settings size={16} />
              <span>إعدادات متقدمة</span>
              {showAdvancedControls ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="flex items-center space-x-4 space-x-reverse mb-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="البحث في العناصر..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* Quick Stats */}
          <div className="flex items-center space-x-4 space-x-reverse text-sm">
            <div className="flex items-center space-x-1 space-x-reverse text-blue-600">
              <BarChart3 size={14} />
              <span>{stats.total} عنصر</span>
            </div>
            <div className="flex items-center space-x-1 space-x-reverse text-green-600">
              <CheckCircle2 size={14} />
              <span>{Math.round((stats.completed / stats.total) * 100)}% مكتمل</span>
            </div>
            <div className="flex items-center space-x-1 space-x-reverse text-purple-600">
              <Timer size={14} />
              <span>{formatTime((stats.estimatedCompletion?.getTime() || Date.now()) - Date.now())}</span>
            </div>
          </div>
        </div>

        {/* Advanced Controls Panel */}
        {showAdvancedControls && (
          <div className="border-t border-gray-200 dark:border-gray-600 pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Queue Optimization */}
              <div className="space-y-2">
                <h4 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center space-x-1 space-x-reverse">
                  <Target size={14} />
                  <span>تحسين الطابور</span>
                </h4>
                <div className="space-y-2">
                  <button
                    onClick={() => onQueueAction('optimize')}
                    className="w-full text-left px-3 py-2 text-sm bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                  >
                    إعادة ترتيب حسب الأولوية
                  </button>
                  <button
                    onClick={() => onBulkAction(Array.from(selectedItems), 'group_by_source')}
                    className="w-full text-left px-3 py-2 text-sm bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
                  >
                    تجميع حسب المصدر
                  </button>
                </div>
              </div>

              {/* AI Features */}
              {aiAnalysisEnabled && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center space-x-1 space-x-reverse">
                    <Brain size={14} />
                    <span>الذكاء الاصطناعي</span>
                  </h4>
                  <div className="space-y-2">
                    <button
                      onClick={() => onQueueAction('analyze_all')}
                      className="w-full text-left px-3 py-2 text-sm bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
                    >
                      تحليل الجودة الذكي
                    </button>
                    <button
                      onClick={() => onBulkAction(Array.from(selectedItems), 'detect_duplicates')}
                      className="w-full text-left px-3 py-2 text-sm bg-pink-50 hover:bg-pink-100 rounded-lg transition-colors"
                    >
                      كشف المحتوى المكرر
                    </button>
                    <button
                      onClick={() => onBulkAction(Array.from(selectedItems), 'auto_tag')}
                      className="w-full text-left px-3 py-2 text-sm bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                    >
                      وسوم تلقائية
                    </button>
                  </div>
                </div>
              )}

              {/* Batch Operations */}
              <div className="space-y-2">
                <h4 className="font-semibold text-gray-900 dark:text-gray-100 flex items-center space-x-1 space-x-reverse">
                  <Users size={14} />
                  <span>عمليات مجمعة</span>
                </h4>
                <div className="space-y-2">
                  <button
                    onClick={() => handleSelectAll()}
                    className="w-full text-left px-3 py-2 text-sm bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    تحديد/إلغاء تحديد الكل
                  </button>
                  <button
                    onClick={() => onBulkAction(Array.from(selectedItems), 'export')}
                    className="w-full text-left px-3 py-2 text-sm bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                  >
                    تصدير المحدد
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Queue Statistics */}
      {showStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">إجمالي العناصر</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.total}</p>
              </div>
              <BarChart3 className="h-8 w-8 text-blue-500" />
            </div>
          </div>

          <div className="rounded-lg border border-yellow-200 dark:border-yellow-700 bg-yellow-50 dark:bg-yellow-900/20 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">في الانتظار</p>
                <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
          </div>

          <div className="rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600 dark:text-blue-400">قيد المعالجة</p>
                <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{stats.processing}</p>
              </div>
              <RefreshCw className="h-8 w-8 text-blue-500 animate-spin" />
            </div>
          </div>

          <div className="rounded-lg border border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-600 dark:text-green-400">مكتمل</p>
                <p className="text-2xl font-bold text-green-900 dark:text-green-100">{stats.completed}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-500" />
            </div>
          </div>

          <div className="rounded-lg border border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-600 dark:text-red-400">فاشل</p>
                <p className="text-2xl font-bold text-red-900 dark:text-red-100">{stats.failed}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-500" />
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">السرعة المتوسطة</p>
                <p className="text-lg font-bold text-gray-900 dark:text-gray-100">
                  {(stats.avgSpeed / 1024 / 1024).toFixed(1)} م.ب/ث
                </p>
              </div>
              <TrendingUp className="h-8 w-8 text-purple-500" />
            </div>
          </div>
        </div>
      )}

      {/* Queue Controls */}
      <div className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <div className="flex items-center space-x-4 space-x-reverse">
          {/* Global Queue Actions */}
          <div className="flex items-center space-x-2 space-x-reverse">
            <button
              onClick={() => onQueueAction('pause_all')}
              disabled={isProcessing || stats.processing === 0}
              className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-orange-500 hover:bg-orange-600 disabled:bg-gray-400 px-3 py-2 text-sm font-medium text-white transition-colors"
            >
              <Pause size={16} />
              <span>إيقاف الكل</span>
            </button>

            <button
              onClick={() => onQueueAction('resume_all')}
              disabled={isProcessing || stats.paused === 0}
              className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-green-500 hover:bg-green-600 disabled:bg-gray-400 px-3 py-2 text-sm font-medium text-white transition-colors"
            >
              <Play size={16} />
              <span>تشغيل الكل</span>
            </button>

            <button
              onClick={() => onQueueAction('clear_completed')}
              disabled={stats.completed === 0}
              className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 px-3 py-2 text-sm font-medium text-white transition-colors"
            >
              <CheckCircle2 size={16} />
              <span>مسح المكتمل</span>
            </button>

            <button
              onClick={() => onQueueAction('clear_failed')}
              disabled={stats.failed === 0}
              className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-red-500 hover:bg-red-600 disabled:bg-gray-400 px-3 py-2 text-sm font-medium text-white transition-colors"
            >
              <XCircle size={16} />
              <span>مسح الفاشل</span>
            </button>
          </div>

          {/* Concurrent Downloads Control */}
          <div className="flex items-center space-x-2 space-x-reverse">
            <span className="text-sm text-gray-600 dark:text-gray-400">التحميل المتزامن:</span>
            <div className="flex items-center space-x-1 space-x-reverse">
              <Zap className="h-4 w-4 text-yellow-500" />
              <span className="font-medium text-gray-900 dark:text-gray-100">{maxConcurrent}</span>
            </div>
          </div>
        </div>

        {/* Filters and Sort */}
        <div className="flex items-center space-x-3 space-x-reverse">
          {/* Status Filter */}
          <div className="flex items-center space-x-2 space-x-reverse">
            <Filter className="h-4 w-4 text-gray-500" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1 text-sm"
            >
              <option value="all">جميع الحالات</option>
              <option value="pending">في الانتظار</option>
              <option value="processing">قيد المعالجة</option>
              <option value="completed">مكتمل</option>
              <option value="failed">فاشل</option>
              <option value="paused">متوقف</option>
            </select>
          </div>

          {/* Sort Options */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1 text-sm"
          >
            <option value="priority">ترتيب حسب الأولوية</option>
            <option value="date">ترتيب حسب التاريخ</option>
            <option value="progress">ترتيب حسب التقدم</option>
            <option value="size">ترتيب حسب الحجم</option>
          </select>

          {/* Auto-refresh Toggle */}
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`rounded-md px-3 py-1 text-sm transition-colors ${
              autoRefresh 
                ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {autoRefresh ? 'التحديث التلقائي' : 'تحديث يدوي'}
          </button>
        </div>
      </div>

      {/* Bulk Selection Toolbar */}
      {selectedItems.size > 0 && (
        <div className="rounded-lg border border-blue-200 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/30 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 space-x-reverse">
              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                {selectedItems.size} عنصر محدد
              </span>
              <button
                onClick={handleSelectNone}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-200"
              >
                إلغاء التحديد
              </button>
            </div>

            <div className="flex items-center space-x-2 space-x-reverse">
              <button
                onClick={() => onBulkAction(Array.from(selectedItems), 'download')}
                className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-green-500 hover:bg-green-600 px-3 py-1.5 text-sm font-medium text-white"
              >
                <Download size={14} />
                <span>تحميل</span>
              </button>

              <button
                onClick={() => onBulkAction(Array.from(selectedItems), 'pause')}
                className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-orange-500 hover:bg-orange-600 px-3 py-1.5 text-sm font-medium text-white"
              >
                <Pause size={14} />
                <span>إيقاف</span>
              </button>

              <button
                onClick={() => onBulkAction(Array.from(selectedItems), 'remove')}
                className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-red-500 hover:bg-red-600 px-3 py-1.5 text-sm font-medium text-white"
              >
                <XCircle size={14} />
                <span>إزالة</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Queue Items List */}
      <div className="space-y-2">
        {sortedItems.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 p-12 text-center">
            <Download className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">
              لا توجد عناصر في الطابور
            </h3>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
              ابدأ بإضافة روابط التحميل لرؤية التقدم هنا
            </p>
          </div>
        ) : (
          sortedItems.map((item) => (
            <div
              key={item.id}
              className={`rounded-lg border transition-all duration-200 ${
                selectedItems.has(item.id)
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              <div className="p-4">
                <div className="flex items-center space-x-4 space-x-reverse">
                  {/* Selection Checkbox */}
                  <input
                    type="checkbox"
                    checked={selectedItems.has(item.id)}
                    onChange={() => handleSelectItem(item.id)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />

                  {/* Thumbnail */}
                  <div className="h-12 w-12 flex-shrink-0 rounded-lg bg-gray-100 dark:bg-gray-700 overflow-hidden">
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt={item.fileName || 'File thumbnail'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <Download className="h-6 w-6 text-gray-400" />
                      </div>
                    )}
                  </div>

                  {/* Item Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2 space-x-reverse">
                      {getStatusIcon(item.status)}
                      <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
                        {item.metadata?.title || item.fileName || 'ملف غير محدد'}
                      </h3>
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${getPriorityColor(item.priority)}`}>
                        {item.priority === 'urgent' ? 'عاجل' : 
                         item.priority === 'high' ? 'عالي' : 
                         item.priority === 'normal' ? 'عادي' : 'منخفض'}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center space-x-4 space-x-reverse text-xs text-gray-500 dark:text-gray-400">
                      <span>{item.source}</span>
                      <span>{formatFileSize(item.fileSize)}</span>
                      {item.downloadSpeed && (
                        <span>{(item.downloadSpeed / 1024 / 1024).toFixed(1)} م.ب/ث</span>
                      )}
                      {item.estimatedTime && (
                        <span>متبقي: {formatTime(item.estimatedTime)}</span>
                      )}
                    </div>

                    {/* Progress Bar */}
                    {item.status === 'processing' && (
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-gray-600 dark:text-gray-400">التقدم</span>
                          <span className="font-medium text-gray-900 dark:text-gray-100">{item.progress}%</span>
                        </div>
                        <div className="mt-1 h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                          <div
                            className="h-full rounded-full bg-blue-500 transition-all duration-300"
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Error Message */}
                    {item.status === 'failed' && item.errorMessage && (
                      <div className="mt-2 flex items-center space-x-2 space-x-reverse text-xs text-red-600 dark:text-red-400">
                        <AlertTriangle className="h-3 w-3" />
                        <span>{item.errorMessage}</span>
                      </div>
                    )}
                  </div>

                  {/* Item Actions */}
                  <div className="flex items-center space-x-2 space-x-reverse">
                    {/* Preview Action */}
                    {item.thumbnail && (
                      <button
                        onClick={() => onItemAction(item.id, 'preview')}
                        className="rounded-md bg-purple-100 hover:bg-purple-200 p-2 text-purple-600 transition-colors"
                        title="معاينة"
                      >
                        <Eye size={16} />
                      </button>
                    )}

                    {/* AI Analysis Action */}
                    {aiAnalysisEnabled && (item.status === 'completed' || item.status === 'pending') && (
                      <button
                        onClick={() => onItemAction(item.id, 'analyze')}
                        className="rounded-md bg-indigo-100 hover:bg-indigo-200 p-2 text-indigo-600 transition-colors"
                        title="تحليل ذكي"
                      >
                        <Brain size={16} />
                      </button>
                    )}

                    {item.status === 'processing' && (
                      <button
                        onClick={() => onItemAction(item.id, 'pause')}
                        className="rounded-md bg-orange-100 hover:bg-orange-200 p-2 text-orange-600 transition-colors"
                        title="إيقاف"
                      >
                        <Pause size={16} />
                      </button>
                    )}

                    {item.status === 'paused' && (
                      <button
                        onClick={() => onItemAction(item.id, 'resume')}
                        className="rounded-md bg-green-100 hover:bg-green-200 p-2 text-green-600 transition-colors"
                        title="استئناف"
                      >
                        <Play size={16} />
                      </button>
                    )}

                    {item.status === 'failed' && (
                      <button
                        onClick={() => onItemAction(item.id, 'retry')}
                        className="rounded-md bg-blue-100 hover:bg-blue-200 p-2 text-blue-600 transition-colors"
                        title="إعادة المحاولة"
                      >
                        <RefreshCw size={16} />
                      </button>
                    )}

                    {(item.status === 'pending' || item.status === 'paused') && (
                      <button
                        onClick={() => onItemAction(item.id, 'cancel')}
                        className="rounded-md bg-gray-100 hover:bg-gray-200 p-2 text-gray-600 transition-colors"
                        title="إلغاء"
                      >
                        <Square size={16} />
                      </button>
                    )}

                    {/* Priority Selector */}
                    <select
                      value={item.priority}
                      onChange={(e) => onPriorityChange(item.id, e.target.value as QueueItem['priority'])}
                      className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-2 py-1 text-xs"
                    >
                      <option value="urgent">عاجل</option>
                      <option value="high">عالي</option>
                      <option value="normal">عادي</option>
                      <option value="low">منخفض</option>
                    </select>

                    <button
                      onClick={() => onItemAction(item.id, 'remove')}
                      className="rounded-md bg-red-100 hover:bg-red-200 p-2 text-red-600 transition-colors"
                      title="إزالة من الطابور"
                    >
                      <XCircle size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Queue Summary */}
      <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="text-center">
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {formatFileSize(stats.totalSize)}
            </div>
            <div className="text-gray-600 dark:text-gray-400">الحجم الإجمالي</div>
          </div>

          <div className="text-center">
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {formatFileSize(stats.downloadedSize)}
            </div>
            <div className="text-gray-600 dark:text-gray-400">تم تحميله</div>
          </div>

          <div className="text-center">
            <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
              {stats.estimatedCompletion ? formatTime(
                (stats.estimatedCompletion.getTime() - Date.now()) / 1000
              ) : 'غير محدد'}
            </div>
            <div className="text-gray-600 dark:text-gray-400">الوقت المتوقع للإنتهاء</div>
          </div>
        </div>

        {/* Overall Progress */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">التقدم الإجمالي</span>
            <span className="font-medium text-gray-900 dark:text-gray-100">
              {Math.round((stats.downloadedSize / stats.totalSize) * 100)}%
            </span>
          </div>
          <div className="mt-2 h-3 rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-green-500 transition-all duration-500"
              style={{ width: `${Math.round((stats.downloadedSize / stats.totalSize) * 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Quick Actions for Selected */}
      {selectedItems.size > 0 && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50">
          <div className="flex items-center space-x-2 space-x-reverse rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-2 shadow-lg">
            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {selectedItems.size} محدد
            </span>
            
            <div className="h-4 w-px bg-gray-300 dark:bg-gray-600" />
            
            <button
              onClick={() => onBulkAction(Array.from(selectedItems), 'priority_high')}
              className="rounded-full p-1.5 text-orange-600 hover:bg-orange-100 dark:hover:bg-orange-900/20"
              title="أولوية عالية"
            >
              <Zap size={14} />
            </button>
            
            <button
              onClick={() => onBulkAction(Array.from(selectedItems), 'download')}
              className="rounded-full p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/20"
              title="تحميل"
            >
              <Download size={14} />
            </button>
            
            <button
              onClick={() => onBulkAction(Array.from(selectedItems), 'remove')}
              className="rounded-full p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/20"
              title="إزالة"
            >
              <XCircle size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
