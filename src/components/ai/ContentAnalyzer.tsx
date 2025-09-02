'use client';

import React, { useState, useEffect } from 'react';
import { 
  Brain,
  Sparkles,
  Eye,
  Target,
  Zap,
  TrendingUp,
  Award,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  X,
  Loader2,
  RefreshCw,
  Settings,
  BarChart3,
  PieChart,
  Activity,
  Lightbulb,
  Search,
  Filter,
  Download,
  Share2,
  Bookmark,
  Tag,
  Star,
  Heart,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  Users,
  Clock
} from 'lucide-react';

export interface ContentAnalysisResult {
  id: string;
  url: string;
  status: 'analyzing' | 'completed' | 'failed';
  confidence: number;
  
  // Quality Metrics
  qualityScore: number;
  technicalQuality: {
    resolution: number;
    clarity: number;
    composition: number;
    lighting: number;
    colorBalance: number;
    noise: number;
  };
  
  // Content Classification
  contentType: 'photo' | 'illustration' | 'vector' | 'design' | 'artwork' | 'other';
  category: string;
  subcategory?: string;
  
  // Visual Analysis
  subjects: Array<{
    name: string;
    confidence: number;
    boundingBox?: { x: number; y: number; width: number; height: number };
  }>;
  colors: Array<{
    hex: string;
    percentage: number;
    name: string;
  }>;
  emotions?: Array<{
    emotion: string;
    intensity: number;
  }>;
  style: {
    artistic: string[];
    technical: string[];
    mood: string[];
  };
  
  // Business Intelligence
  commercialValue: {
    marketDemand: number;
    trendingScore: number;
    uniqueness: number;
    versatility: number;
    brandSafety: number;
  };
  
  // SEO and Discoverability
  seoScore: number;
  suggestedKeywords: string[];
  suggestedTags: string[];
  suggestedCategories: string[];
  
  // Recommendations
  improvements: Array<{
    type: 'technical' | 'creative' | 'seo' | 'business';
    priority: 'low' | 'medium' | 'high';
    suggestion: string;
    impact: number;
  }>;
  
  // Similar Content
  similarContent?: Array<{
    id: string;
    similarity: number;
    source: string;
    thumbnail?: string;
  }>;
  
  // Potential Issues
  warnings: Array<{
    type: 'copyright' | 'quality' | 'content' | 'technical';
    severity: 'low' | 'medium' | 'high';
    message: string;
  }>;
  
  // Analysis Metadata
  analysisTime: number;
  model: string;
  version: string;
  timestamp: Date;
}

interface ContentAnalyzerProps {
  analysisResults: ContentAnalysisResult[];
  onAnalyze: (urls: string[]) => Promise<void>;
  onReanalyze: (resultId: string) => Promise<void>;
  onApplySuggestion: (resultId: string, suggestionIndex: number) => Promise<void>;
  onExport: (resultIds: string[], format: 'json' | 'csv' | 'report') => Promise<void>;
  isAnalyzing?: boolean;
  className?: string;
}

export default function ContentAnalyzer({
  analysisResults,
  onAnalyze,
  onReanalyze,
  onApplySuggestion,
  onExport,
  isAnalyzing = false,
  className = ''
}: ContentAnalyzerProps) {
  const [activeResult, setActiveResult] = useState<ContentAnalysisResult | null>(null);
  const [viewMode, setViewMode] = useState<'overview' | 'detailed' | 'comparison'>('overview');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'quality' | 'date' | 'commercial' | 'uniqueness'>('quality');
  const [selectedResults, setSelectedResults] = useState<Set<string>>(new Set());

  const getQualityColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100 border-green-200';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100 border-yellow-200';
    if (score >= 40) return 'text-orange-600 bg-orange-100 border-orange-200';
    return 'text-red-600 bg-red-100 border-red-200';
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const filteredResults = analysisResults
    .filter(result => filterCategory === 'all' || result.category === filterCategory)
    .sort((a, b) => {
      switch (sortBy) {
        case 'quality':
          return b.qualityScore - a.qualityScore;
        case 'date':
          return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
        case 'commercial':
          return b.commercialValue.marketDemand - a.commercialValue.marketDemand;
        case 'uniqueness':
          return b.commercialValue.uniqueness - a.commercialValue.uniqueness;
        default:
          return 0;
      }
    });

  const averageQuality = analysisResults.reduce((sum, result) => sum + result.qualityScore, 0) / analysisResults.length || 0;
  const averageCommercial = analysisResults.reduce((sum, result) => sum + result.commercialValue.marketDemand, 0) / analysisResults.length || 0;

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Analysis Header */}
      <div className="rounded-lg border border-purple-200 dark:border-purple-700 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="rounded-lg bg-purple-500 p-3">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                محلل المحتوى الذكي
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                تحليل المحتوى بالذكاء الاصطناعي لتحسين الجودة والاكتشاف
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 space-x-reverse">
            {isAnalyzing && (
              <div className="flex items-center space-x-2 space-x-reverse text-sm text-purple-600 dark:text-purple-400">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>جاري التحليل...</span>
              </div>
            )}

            <button
              onClick={() => onExport(Array.from(selectedResults), 'report')}
              disabled={selectedResults.size === 0}
              className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 px-4 py-2 text-sm font-medium text-white transition-colors"
            >
              <Download size={16} />
              <span>تصدير التقرير</span>
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        {analysisResults.length > 0 && (
          <div className="mt-6 grid grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {analysisResults.length}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">محتوى محلل</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {averageQuality.toFixed(0)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">متوسط الجودة</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {averageCommercial.toFixed(0)}%
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">القيمة التجارية</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                {analysisResults.filter(r => r.warnings.length > 0).length}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">تحذيرات</div>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 space-x-reverse">
          {/* View Mode Toggle */}
          <div className="flex rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-1">
            {[
              { id: 'overview', label: 'نظرة عامة', icon: BarChart3 },
              { id: 'detailed', label: 'تفصيلي', icon: Eye },
              { id: 'comparison', label: 'مقارنة', icon: PieChart }
            ].map((mode) => {
              const ModeIcon = mode.icon;
              return (
                <button
                  key={mode.id}
                  onClick={() => setViewMode(mode.id as any)}
                  className={`flex items-center space-x-1.5 space-x-reverse rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    viewMode === mode.id
                      ? 'bg-purple-500 text-white'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  <ModeIcon size={16} />
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          {/* Filter and Sort */}
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
          >
            <option value="all">جميع الفئات</option>
            <option value="photo">صور</option>
            <option value="illustration">رسوم توضيحية</option>
            <option value="vector">رسوم متجهة</option>
            <option value="design">تصاميم</option>
            <option value="artwork">أعمال فنية</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="rounded-md border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-3 py-2 text-sm"
          >
            <option value="quality">ترتيب حسب الجودة</option>
            <option value="date">ترتيب حسب التاريخ</option>
            <option value="commercial">ترتيب حسب القيمة التجارية</option>
            <option value="uniqueness">ترتيب حسب التفرد</option>
          </select>
        </div>

        {/* Bulk Actions */}
        {selectedResults.size > 0 && (
          <div className="flex items-center space-x-2 space-x-reverse">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {selectedResults.size} محدد
            </span>
            <button
              onClick={() => onExport(Array.from(selectedResults), 'json')}
              className="inline-flex items-center space-x-1 space-x-reverse rounded-md bg-blue-500 hover:bg-blue-600 px-3 py-1.5 text-sm font-medium text-white"
            >
              <Download size={14} />
              <span>تصدير</span>
            </button>
          </div>
        )}
      </div>

      {/* Results Display */}
      {viewMode === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredResults.map((result) => (
            <div
              key={result.id}
              className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg overflow-hidden hover:shadow-xl transition-shadow cursor-pointer"
              onClick={() => setActiveResult(result)}
            >
              {/* Result Header */}
              <div className="border-b border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <input
                      type="checkbox"
                      checked={selectedResults.has(result.id)}
                      onChange={(e) => {
                        e.stopPropagation();
                        const newSelected = new Set(selectedResults);
                        if (newSelected.has(result.id)) {
                          newSelected.delete(result.id);
                        } else {
                          newSelected.add(result.id);
                        }
                        setSelectedResults(newSelected);
                      }}
                      className="rounded border-gray-300 text-purple-600"
                    />
                    
                    {result.status === 'analyzing' ? (
                      <Loader2 className="h-5 w-5 animate-spin text-purple-500" />
                    ) : result.status === 'completed' ? (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                  </div>

                  <div className="flex items-center space-x-2 space-x-reverse">
                    <span className={`text-xs font-medium ${getConfidenceColor(result.confidence)}`}>
                      ثقة: {(result.confidence * 100).toFixed(0)}%
                    </span>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onReanalyze(result.id);
                      }}
                      className="rounded-full p-1 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600"
                      title="إعادة التحليل"
                    >
                      <RefreshCw size={14} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Quality Score */}
              <div className="p-4">
                <div className="text-center mb-4">
                  <div className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-medium ${getQualityColor(result.qualityScore)}`}>
                    <Award className="h-4 w-4 mr-1" />
                    {result.qualityScore}/100
                  </div>
                </div>

                {/* Quick Metrics */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="text-center">
                    <div className="font-bold text-gray-900 dark:text-gray-100">
                      {result.contentType}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">نوع المحتوى</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="font-bold text-gray-900 dark:text-gray-100">
                      {result.commercialValue.marketDemand}%
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">طلب السوق</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="font-bold text-gray-900 dark:text-gray-100">
                      {result.subjects.length}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">موضوعات</div>
                  </div>
                  
                  <div className="text-center">
                    <div className="font-bold text-gray-900 dark:text-gray-100">
                      {result.improvements.length}
                    </div>
                    <div className="text-gray-600 dark:text-gray-400">اقتراحات</div>
                  </div>
                </div>

                {/* Top Colors */}
                {result.colors.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">الألوان السائدة</div>
                    <div className="flex space-x-1 space-x-reverse">
                      {result.colors.slice(0, 5).map((color, index) => (
                        <div
                          key={index}
                          className="w-6 h-6 rounded-full border border-gray-300 dark:border-gray-600"
                          style={{ backgroundColor: color.hex }}
                          title={`${color.name} (${color.percentage.toFixed(1)}%)`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Top Subjects */}
                {result.subjects.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs text-gray-600 dark:text-gray-400 mb-2">الموضوعات الرئيسية</div>
                    <div className="flex flex-wrap gap-1">
                      {result.subjects.slice(0, 3).map((subject, index) => (
                        <span
                          key={index}
                          className="inline-block rounded-full bg-purple-100 dark:bg-purple-900/30 px-2 py-0.5 text-xs text-purple-700 dark:text-purple-300"
                        >
                          {subject.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Warnings */}
                {result.warnings.length > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center space-x-1 space-x-reverse text-xs text-red-600 dark:text-red-400">
                      <AlertTriangle className="h-3 w-3" />
                      <span>{result.warnings.length} تحذير</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detailed View */}
      {viewMode === 'detailed' && activeResult && (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg overflow-hidden">
          {/* Detailed Header */}
          <div className="border-b border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3 space-x-reverse">
                <div className={`rounded-lg p-2 ${getQualityColor(activeResult.qualityScore)}`}>
                  <Brain className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    تحليل مفصل للمحتوى
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    نموذج: {activeResult.model} • إصدار: {activeResult.version}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActiveResult(null)}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Detailed Content */}
          <div className="p-6 space-y-6">
            {/* Technical Quality Breakdown */}
            <div>
              <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                تحليل الجودة التقنية
              </h4>
              <div className="grid grid-cols-2 gap-4">
                {Object.entries(activeResult.technicalQuality).map(([metric, score]) => (
                  <div key={metric} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400 capitalize">
                        {metric === 'resolution' ? 'الدقة' :
                         metric === 'clarity' ? 'الوضوح' :
                         metric === 'composition' ? 'التكوين' :
                         metric === 'lighting' ? 'الإضاءة' :
                         metric === 'colorBalance' ? 'توازن الألوان' :
                         metric === 'noise' ? 'التشويش' : metric}
                      </span>
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {score}/100
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          score >= 80 ? 'bg-green-500' :
                          score >= 60 ? 'bg-yellow-500' :
                          score >= 40 ? 'bg-orange-500' : 'bg-red-500'
                        }`}
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Commercial Value Analysis */}
            <div>
              <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                تحليل القيمة التجارية
              </h4>
              <div className="grid grid-cols-5 gap-4">
                {Object.entries(activeResult.commercialValue).map(([metric, score]) => (
                  <div key={metric} className="text-center">
                    <div className="text-lg font-bold text-gray-900 dark:text-gray-100">
                      {score}%
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {metric === 'marketDemand' ? 'طلب السوق' :
                       metric === 'trendingScore' ? 'الرواج' :
                       metric === 'uniqueness' ? 'التفرد' :
                       metric === 'versatility' ? 'التنوع' :
                       metric === 'brandSafety' ? 'أمان العلامة' : metric}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Detected Subjects */}
            {activeResult.subjects.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  الموضوعات المكتشفة
                </h4>
                <div className="space-y-2">
                  {activeResult.subjects.map((subject, index) => (
                    <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 dark:bg-gray-700">
                      <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {subject.name}
                      </span>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <div className="w-16 h-2 bg-gray-200 dark:bg-gray-600 rounded-full">
                          <div
                            className="h-full bg-purple-500 rounded-full transition-all duration-300"
                            style={{ width: `${subject.confidence * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-600 dark:text-gray-400 w-8">
                          {(subject.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Improvement Suggestions */}
            {activeResult.improvements.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  اقتراحات التحسين
                </h4>
                <div className="space-y-3">
                  {activeResult.improvements.map((improvement, index) => (
                    <div key={index} className="rounded-lg border border-gray-200 dark:border-gray-600 p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 space-x-reverse mb-2">
                            <Lightbulb className="h-4 w-4 text-yellow-500" />
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                              improvement.priority === 'high' ? 'bg-red-100 text-red-700' :
                              improvement.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-blue-100 text-blue-700'
                            }`}>
                              {improvement.priority === 'high' ? 'أولوية عالية' :
                               improvement.priority === 'medium' ? 'أولوية متوسطة' : 'أولوية منخفضة'}
                            </span>
                            <span className="text-xs text-gray-500">
                              تأثير: {improvement.impact}%
                            </span>
                          </div>
                          <p className="text-sm text-gray-900 dark:text-gray-100">
                            {improvement.suggestion}
                          </p>
                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onApplySuggestion(activeResult.id, index);
                          }}
                          className="ml-2 rounded-md bg-purple-500 hover:bg-purple-600 px-3 py-1 text-xs font-medium text-white transition-colors"
                        >
                          تطبيق
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Warnings */}
            {activeResult.warnings.length > 0 && (
              <div>
                <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                  تحذيرات ومشاكل محتملة
                </h4>
                <div className="space-y-2">
                  {activeResult.warnings.map((warning, index) => (
                    <div
                      key={index}
                      className={`rounded-lg border p-3 ${getSeverityColor(warning.severity)}`}
                    >
                      <div className="flex items-start space-x-2 space-x-reverse">
                        <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                        <div>
                          <div className="text-xs font-medium uppercase tracking-wide mb-1">
                            {warning.type === 'copyright' ? 'حقوق النشر' :
                             warning.type === 'quality' ? 'الجودة' :
                             warning.type === 'content' ? 'المحتوى' :
                             warning.type === 'technical' ? 'تقني' : warning.type}
                          </div>
                          <p className="text-sm">{warning.message}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SEO Recommendations */}
            <div>
              <h4 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
                تحسين محركات البحث
              </h4>
              <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                    نقاط SEO
                  </span>
                  <span className="text-lg font-bold text-blue-600 dark:text-blue-400">
                    {activeResult.seoScore}/100
                  </span>
                </div>

                {/* Suggested Keywords */}
                <div className="space-y-3">
                  <div>
                    <div className="text-xs text-blue-700 dark:text-blue-300 mb-2">كلمات مفتاحية مقترحة</div>
                    <div className="flex flex-wrap gap-1">
                      {activeResult.suggestedKeywords.slice(0, 6).map((keyword, index) => (
                        <span
                          key={index}
                          className="inline-block rounded-full bg-blue-100 dark:bg-blue-800 px-2 py-0.5 text-xs text-blue-700 dark:text-blue-300"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs text-blue-700 dark:text-blue-300 mb-2">علامات مقترحة</div>
                    <div className="flex flex-wrap gap-1">
                      {activeResult.suggestedTags.slice(0, 6).map((tag, index) => (
                        <button
                          key={index}
                          onClick={() => {/* Apply tag */}}
                          className="inline-flex items-center space-x-1 space-x-reverse rounded-full border border-blue-300 dark:border-blue-600 bg-white dark:bg-gray-700 px-2 py-0.5 text-xs text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                        >
                          <Tag className="h-3 w-3" />
                          <span>{tag}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Comparison View */}
      {viewMode === 'comparison' && selectedResults.size > 1 && (
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
            مقارنة المحتوى المحدد ({selectedResults.size} عنصر)
          </h3>

          <div className="overflow-x-auto">
            <table className="min-w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-right py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">المحتوى</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">الجودة</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">تجاري</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">تفرد</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">SEO</th>
                  <th className="text-center py-3 px-4 text-sm font-medium text-gray-700 dark:text-gray-300">تحذيرات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {analysisResults
                  .filter(result => selectedResults.has(result.id))
                  .map((result, index) => (
                    <tr key={result.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <div className="w-8 h-8 rounded bg-gray-200 dark:bg-gray-600" />
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {result.contentType}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {result.category}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-block w-12 h-2 rounded-full ${
                          result.qualityScore >= 80 ? 'bg-green-500' :
                          result.qualityScore >= 60 ? 'bg-yellow-500' :
                          result.qualityScore >= 40 ? 'bg-orange-500' : 'bg-red-500'
                        }`} />
                        <div className="text-xs mt-1 text-gray-600 dark:text-gray-400">
                          {result.qualityScore}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {result.commercialValue.marketDemand}%
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {result.commercialValue.uniqueness}%
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {result.seoScore}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {result.warnings.length > 0 ? (
                          <span className="inline-flex items-center space-x-1 space-x-reverse text-red-600 dark:text-red-400">
                            <AlertTriangle className="h-3 w-3" />
                            <span className="text-xs">{result.warnings.length}</span>
                          </span>
                        ) : (
                          <CheckCircle2 className="h-4 w-4 text-green-500 mx-auto" />
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {analysisResults.length === 0 && (
        <div className="rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 p-12 text-center">
          <Brain className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-medium text-gray-900 dark:text-gray-100">
            لا توجد تحاليل متاحة
          </h3>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            ابدأ بتحليل المحتوى لرؤية النتائج والتوصيات هنا
          </p>
        </div>
      )}
    </div>
  );
}
