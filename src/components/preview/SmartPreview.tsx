'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Eye,
  Download,
  Share2,
  Heart,
  Star,
  Tag,
  Info,
  Zap,
  Brain,
  Sparkles,
  Image as ImageIcon,
  Video,
  FileText,
  Music,
  Archive,
  Code,
  ChevronRight,
  ExternalLink,
  Copy,
  Check,
  AlertTriangle,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  Bookmark
} from 'lucide-react';

export interface ContentMetadata {
  title?: string;
  description?: string;
  tags?: string[];
  resolution?: string;
  fileType?: string;
  fileSize?: number;
  duration?: number;
  quality?: 'low' | 'medium' | 'high' | 'ultra';
  aiGenerated?: boolean;
  confidence?: number;
  similar?: string[];
  colors?: string[];
  subjects?: string[];
  style?: string;
  license?: string;
  artist?: string;
  source?: string;
}

export interface AIAnalysis {
  qualityScore: number;
  contentType: 'photo' | 'illustration' | 'vector' | 'video' | 'audio' | 'document' | 'other';
  subjects: string[];
  colors: string[];
  emotions?: string[];
  style?: string;
  technicalQuality: {
    resolution: string;
    clarity: number;
    composition: number;
    lighting?: number;
  };
  businessValue: {
    commercial: number;
    trending: number;
    uniqueness: number;
  };
  suggestions: string[];
  warnings?: string[];
  duplicates?: Array<{
    id: string;
    similarity: number;
    source: string;
  }>;
}

interface SmartPreviewProps {
  url: string;
  metadata?: ContentMetadata;
  aiAnalysis?: AIAnalysis;
  thumbnail?: string;
  onDownload?: () => void;
  onAddToCollection?: () => void;
  onTag?: (tags: string[]) => void;
  onRate?: (rating: number) => void;
  onReport?: (reason: string) => void;
  isLoading?: boolean;
  className?: string;
}

export default function SmartPreview({
  url,
  metadata,
  aiAnalysis,
  thumbnail,
  onDownload,
  onAddToCollection,
  onTag,
  onRate,
  onReport,
  isLoading = false,
  className = ''
}: SmartPreviewProps) {
  const [activeTab, setActiveTab] = useState<'preview' | 'metadata' | 'ai' | 'similar'>('preview');
  const [userRating, setUserRating] = useState(0);
  const [isFavorite, setIsFavorite] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showFullPreview, setShowFullPreview] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  const getFileTypeIcon = (type?: string) => {
    if (!type) return ImageIcon;
    
    if (type.startsWith('image/')) return ImageIcon;
    if (type.startsWith('video/')) return Video;
    if (type.startsWith('audio/')) return Music;
    if (type.includes('document') || type.includes('pdf')) return FileText;
    if (type.includes('zip') || type.includes('archive')) return Archive;
    if (type.includes('code') || type.includes('text')) return Code;
    
    return FileText;
  };

  const getQualityColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 60) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (score >= 40) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-red-600 bg-red-50 border-red-200';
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

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy URL:', error);
    }
  };

  const handleRating = (rating: number) => {
    setUserRating(rating);
    onRate?.(rating);
  };

  const FileTypeIcon = getFileTypeIcon(metadata?.fileType);

  return (
    <div className={`rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg overflow-hidden ${className}`}>
      {/* Preview Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-2">
              <FileTypeIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 truncate">
                {metadata?.title || 'معاينة الملف'}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {metadata?.fileType} • {formatFileSize(metadata?.fileSize)}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 space-x-reverse">
            {/* AI Badge */}
            {aiAnalysis && (
              <div className="flex items-center space-x-1 space-x-reverse rounded-full bg-purple-100 dark:bg-purple-900/30 px-2 py-1 text-xs font-medium text-purple-700 dark:text-purple-300">
                <Brain className="h-3 w-3" />
                <span>AI محسن</span>
              </div>
            )}

            {/* Quality Score */}
            {aiAnalysis && (
              <div className={`rounded-full border px-2 py-1 text-xs font-medium ${getQualityColor(aiAnalysis.qualityScore)}`}>
                {aiAnalysis.qualityScore}/100
              </div>
            )}

            {/* Action Buttons */}
            <button
              onClick={() => setIsFavorite(!isFavorite)}
              className={`rounded-full p-2 transition-colors ${
                isFavorite 
                  ? 'bg-red-100 text-red-600 hover:bg-red-200' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              onClick={() => setIsBookmarked(!isBookmarked)}
              className={`rounded-full p-2 transition-colors ${
                isBookmarked 
                  ? 'bg-blue-100 text-blue-600 hover:bg-blue-200' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-0 space-x-reverse">
          {[
            { id: 'preview', label: 'معاينة', icon: Eye },
            { id: 'metadata', label: 'البيانات', icon: Info },
            ...(aiAnalysis ? [{ id: 'ai', label: 'تحليل AI', icon: Brain }] : []),
            { id: 'similar', label: 'مشابه', icon: Sparkles }
          ].map((tab) => {
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 space-x-reverse px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                    : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                }`}
              >
                <TabIcon size={16} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="p-4">
        {activeTab === 'preview' && (
          <div className="space-y-4">
            {/* Main Preview */}
            <div 
              ref={previewRef}
              className="relative rounded-lg bg-gray-100 dark:bg-gray-700 overflow-hidden cursor-pointer group"
              onClick={() => setShowFullPreview(true)}
            >
              {isLoading ? (
                <div className="flex items-center justify-center h-64">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
                </div>
              ) : thumbnail ? (
                <>
                  <img
                    src={thumbnail}
                    alt={metadata?.title || 'Preview'}
                    className="w-full h-64 object-cover transition-transform group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
                    <Eye className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-64">
                  <FileTypeIcon className="h-16 w-16 text-gray-400" />
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 space-x-reverse">
                <button
                  onClick={onDownload}
                  className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 hover:bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors"
                >
                  <Download size={16} />
                  <span>تحميل</span>
                </button>

                <button
                  onClick={onAddToCollection}
                  className="inline-flex items-center space-x-2 space-x-reverse rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
                >
                  <Bookmark size={16} />
                  <span>إضافة لمجموعة</span>
                </button>
              </div>

              <div className="flex items-center space-x-2 space-x-reverse">
                <button
                  onClick={handleCopyUrl}
                  className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600"
                  title="نسخ الرابط"
                >
                  {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>

                <button
                  className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600"
                  title="مشاركة"
                >
                  <Share2 size={16} />
                </button>

                <button
                  className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 p-2 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600"
                  title="فتح في تبويب جديد"
                >
                  <ExternalLink size={16} />
                </button>
              </div>
            </div>

            {/* User Rating */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 space-x-reverse">
                <span className="text-sm text-gray-600 dark:text-gray-400">تقييمك:</span>
                <div className="flex items-center space-x-1 space-x-reverse">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => handleRating(star)}
                      className={`transition-colors ${
                        star <= userRating ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-600'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${star <= userRating ? 'fill-current' : ''}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-2 space-x-reverse">
                <button className="rounded-full p-1.5 text-green-600 hover:bg-green-100 dark:hover:bg-green-900/20">
                  <ThumbsUp size={14} />
                </button>
                <button className="rounded-full p-1.5 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/20">
                  <ThumbsDown size={14} />
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'metadata' && (
          <div className="space-y-4">
            {/* Basic Metadata */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  النوع
                </label>
                <div className="text-sm text-gray-900 dark:text-gray-100">
                  {metadata?.fileType || 'غير محدد'}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  الحجم
                </label>
                <div className="text-sm text-gray-900 dark:text-gray-100">
                  {formatFileSize(metadata?.fileSize)}
                </div>
              </div>

              {metadata?.resolution && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    الدقة
                  </label>
                  <div className="text-sm text-gray-900 dark:text-gray-100">
                    {metadata.resolution}
                  </div>
                </div>
              )}

              {metadata?.duration && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    المدة
                  </label>
                  <div className="text-sm text-gray-900 dark:text-gray-100">
                    {Math.floor(metadata.duration / 60)}:{(metadata.duration % 60).toString().padStart(2, '0')}
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            {metadata?.description && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  الوصف
                </label>
                <p className="text-sm text-gray-900 dark:text-gray-100 bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                  {metadata.description}
                </p>
              </div>
            )}

            {/* Tags */}
            {metadata?.tags && metadata.tags.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  العلامات
                </label>
                <div className="flex flex-wrap gap-2">
                  {metadata.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center rounded-full bg-blue-100 dark:bg-blue-900/30 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-300"
                    >
                      <Tag className="h-3 w-3 mr-1" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Additional Info */}
            {(metadata?.artist || metadata?.license || metadata?.source) && (
              <div className="space-y-2">
                {metadata.artist && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">الفنان:</span>
                    <span className="text-gray-900 dark:text-gray-100">{metadata.artist}</span>
                  </div>
                )}
                {metadata.license && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">الترخيص:</span>
                    <span className="text-gray-900 dark:text-gray-100">{metadata.license}</span>
                  </div>
                )}
                {metadata.source && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">المصدر:</span>
                    <span className="text-gray-900 dark:text-gray-100">{metadata.source}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'ai' && aiAnalysis && (
          <div className="space-y-4">
            {/* Quality Analysis */}
            <div className="rounded-lg bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-4">
              <div className="flex items-center space-x-2 space-x-reverse mb-3">
                <Sparkles className="h-5 w-5 text-purple-500" />
                <h4 className="font-semibold text-gray-900 dark:text-gray-100">تحليل الجودة</h4>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">النقاط الإجمالية</div>
                  <div className={`text-2xl font-bold ${getQualityColor(aiAnalysis.qualityScore).split(' ')[0]}`}>
                    {aiAnalysis.qualityScore}/100
                  </div>
                </div>

                <div>
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">نوع المحتوى</div>
                  <div className="text-sm font-medium text-gray-900 dark:text-gray-100 capitalize">
                    {aiAnalysis.contentType}
                  </div>
                </div>
              </div>

              {/* Technical Quality Breakdown */}
              <div className="mt-4 space-y-2">
                {Object.entries(aiAnalysis.technicalQuality).map(([key, value]) => (
                  key !== 'resolution' && (
                    <div key={key} className="flex items-center justify-between">
                      <span className="text-xs text-gray-600 dark:text-gray-400 capitalize">
                        {key === 'clarity' ? 'الوضوح' : 
                         key === 'composition' ? 'التكوين' : 
                         key === 'lighting' ? 'الإضاءة' : key}
                      </span>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <div className="w-16 h-2 bg-gray-200 dark:bg-gray-600 rounded-full">
                          <div
                            className="h-full bg-blue-500 rounded-full transition-all duration-300"
                            style={{ width: `${typeof value === 'number' ? value : 0}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-gray-900 dark:text-gray-100 w-8">
                          {typeof value === 'number' ? value : 0}%
                        </span>
                      </div>
                    </div>
                  )
                ))}
              </div>
            </div>

            {/* Business Value */}
            <div className="rounded-lg bg-gradient-to-r from-green-50 to-teal-50 dark:from-green-900/20 dark:to-teal-900/20 p-4">
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">القيمة التجارية</h4>
              <div className="grid grid-cols-3 gap-4">
                {Object.entries(aiAnalysis.businessValue).map(([key, value]) => (
                  <div key={key} className="text-center">
                    <div className="text-xs text-gray-600 dark:text-gray-400 mb-1">
                      {key === 'commercial' ? 'تجاري' : 
                       key === 'trending' ? 'رائج' : 
                       key === 'uniqueness' ? 'فريد' : key}
                    </div>
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {value}%
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Detected Subjects and Colors */}
            <div className="grid grid-cols-2 gap-4">
              {/* Subjects */}
              {aiAnalysis.subjects.length > 0 && (
                <div>
                  <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">الموضوعات المكتشفة</h5>
                  <div className="flex flex-wrap gap-1">
                    {aiAnalysis.subjects.slice(0, 6).map((subject, index) => (
                      <span
                        key={index}
                        className="inline-block rounded-full bg-green-100 dark:bg-green-900/30 px-2 py-1 text-xs text-green-700 dark:text-green-300"
                      >
                        {subject}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Colors */}
              {aiAnalysis.colors.length > 0 && (
                <div>
                  <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">الألوان السائدة</h5>
                  <div className="flex space-x-1 space-x-reverse">
                    {aiAnalysis.colors.slice(0, 8).map((color, index) => (
                      <div
                        key={index}
                        className="w-6 h-6 rounded-full border border-gray-300 dark:border-gray-600"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* AI Suggestions */}
            {aiAnalysis.suggestions.length > 0 && (
              <div>
                <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">اقتراحات التحسين</h5>
                <div className="space-y-2">
                  {aiAnalysis.suggestions.map((suggestion, index) => (
                    <div
                      key={index}
                      className="flex items-start space-x-2 space-x-reverse text-sm text-gray-700 dark:text-gray-300"
                    >
                      <Zap className="h-4 w-4 text-yellow-500 mt-0.5 flex-shrink-0" />
                      <span>{suggestion}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Warnings */}
            {aiAnalysis.warnings && aiAnalysis.warnings.length > 0 && (
              <div className="rounded-lg bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 p-3">
                <div className="flex items-center space-x-2 space-x-reverse mb-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-600" />
                  <h5 className="font-medium text-yellow-800 dark:text-yellow-200">تحذيرات</h5>
                </div>
                <div className="space-y-1">
                  {aiAnalysis.warnings.map((warning, index) => (
                    <div key={index} className="text-sm text-yellow-700 dark:text-yellow-300">
                      • {warning}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'similar' && (
          <div className="space-y-4">
            {/* Duplicate Detection */}
            {aiAnalysis?.duplicates && aiAnalysis.duplicates.length > 0 && (
              <div className="rounded-lg bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-700 p-4">
                <div className="flex items-center space-x-2 space-x-reverse mb-3">
                  <AlertTriangle className="h-5 w-5 text-orange-500" />
                  <h4 className="font-semibold text-orange-800 dark:text-orange-200">محتوى مشابه موجود</h4>
                </div>
                <div className="space-y-2">
                  {aiAnalysis.duplicates.map((duplicate, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded border"
                    >
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {duplicate.source}
                        </div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">
                          تشابه: {duplicate.similarity}%
                        </div>
                      </div>
                      <button className="text-blue-600 hover:text-blue-800 text-sm">
                        عرض
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Similar Content Suggestions */}
            <div>
              <h4 className="font-semibold text-gray-900 dark:text-gray-100 mb-3">محتوى مشابه مقترح</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {/* Placeholder for similar content */}
                {[1, 2, 3, 4, 5, 6].map((item) => (
                  <div
                    key={item}
                    className="rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3 hover:border-blue-300 dark:hover:border-blue-600 cursor-pointer transition-colors"
                  >
                    <div className="aspect-square bg-gray-200 dark:bg-gray-600 rounded mb-2" />
                    <div className="text-xs text-gray-600 dark:text-gray-400 truncate">
                      محتوى مشابه {item}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Related Tags */}
            <div>
              <h5 className="font-medium text-gray-900 dark:text-gray-100 mb-2">علامات مقترحة</h5>
              <div className="flex flex-wrap gap-2">
                {['تصميم', 'أعمال', 'طبيعة', 'تكنولوجيا', 'فن', 'تصوير'].map((tag, index) => (
                  <button
                    key={index}
                    onClick={() => onTag?.([tag])}
                    className="inline-flex items-center space-x-1 space-x-reverse rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-blue-300 dark:hover:border-blue-600"
                  >
                    <Tag className="h-3 w-3" />
                    <span>{tag}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Full Preview Modal */}
      {showFullPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="max-w-4xl max-h-full w-full bg-white dark:bg-gray-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                {metadata?.title || 'معاينة الملف'}
              </h3>
              <button
                onClick={() => setShowFullPreview(false)}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600"
              >
                ×
              </button>
            </div>
            <div className="p-4">
              {thumbnail && (
                <img
                  src={thumbnail}
                  alt={metadata?.title || 'Preview'}
                  className="w-full h-auto max-h-96 object-contain rounded-lg"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
