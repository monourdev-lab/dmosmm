'use client';

import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  Upload,
  FileText,
  Database,
  Code,
  Clipboard,
  Search,
  Wand2,
  AlertTriangle,
  CheckCircle,
  Loader2,
  X,
  Plus,
  History,
  Link,
  Zap,
  Download,
  Eye,
  Sparkles,
  Target,
  Globe,
  FileJson,
  FileSpreadsheet,
  FileImage,
  RotateCcw,
  ExternalLink
} from 'lucide-react';

import {
  parseStockUrlAdvanced,
  importFromCSV,
  importFromJSON,
  importFromText,
  expandShortenedUrl,
  normalizeUrl,
  validateUrl,
  extractUrlsFromText,
  type ParsedUrl,
  type BulkImportResult
} from '@/lib/urlUtils';

interface AdvancedUrlInputProps {
  value: string;
  onChange: (value: string, parsedUrls?: ParsedUrl[]) => void;
  onParsedUrlsChange?: (urls: ParsedUrl[]) => void;
  placeholder?: string;
  maxUrls?: number;
  className?: string;
  disabled?: boolean;
}

export default function AdvancedUrlInput({
  value,
  onChange,
  onParsedUrlsChange,
  placeholder = 'أدخل روابط الملفات هنا...',
  maxUrls = 50,
  className = '',
  disabled = false
}: AdvancedUrlInputProps) {
  const [parsedUrls, setParsedUrls] = useState<ParsedUrl[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importType, setImportType] = useState<'csv' | 'json' | 'text' | null>(null);
  const [importResult, setImportResult] = useState<BulkImportResult | null>(null);
  const [clipboardUrls, setClipboardUrls] = useState<string[]>([]);
  const [showClipboardModal, setShowClipboardModal] = useState(false);
  const [urlHistory, setUrlHistory] = useState<string[]>([]);
  
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Parse URLs whenever value changes
  useEffect(() => {
    if (value) {
      const urls = value
        .split('\n')
        .map(url => url.trim())
        .filter(url => url.length > 0)
        .slice(0, maxUrls);
      
      const parsed = urls.map(url => parseStockUrlAdvanced(url));
      setParsedUrls(parsed);
      onParsedUrlsChange?.(parsed);
    } else {
      setParsedUrls([]);
      onParsedUrlsChange?.([]);
    }
  }, [value, maxUrls]); // Removed onParsedUrlsChange from dependencies to prevent infinite loop

  // Load URL history from localStorage
  useEffect(() => {
    try {
      const history = localStorage.getItem('dmosmm_url_history');
      if (history) {
        setUrlHistory(JSON.parse(history));
      }
    } catch (error) {
      console.warn('Failed to load URL history:', error);
    }
  }, []);

  // Save URLs to history
  const saveToHistory = useCallback((urls: string[]) => {
    try {
      const validUrls = urls.filter(url => url && url.includes('http'));
      if (validUrls.length === 0) return;
      
      const newHistory = Array.from(new Set([...validUrls, ...urlHistory])).slice(0, 20);
      setUrlHistory(newHistory);
      localStorage.setItem('dmosmm_url_history', JSON.stringify(newHistory));
    } catch (error) {
      console.warn('Failed to save URL history:', error);
    }
  }, [urlHistory]);

  // Handle drag and drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    if (disabled || isProcessing) return;

    const files = Array.from(e.dataTransfer.files);
    const text = e.dataTransfer.getData('text/plain');
    
    if (text && text.trim()) {
      // Handle dropped text/URLs
      const urls = extractUrlsFromText(text);
      if (urls.length > 0) {
        const newValue = value ? `${value}\n${urls.join('\n')}` : urls.join('\n');
        onChange(newValue);
        saveToHistory(urls);
        return;
      }
    }
    
    if (files.length > 0) {
      await handleFileImport(files);
    }
  }, [disabled, isProcessing, value, onChange, saveToHistory]);

  // Handle file import
  const handleFileImport = async (files: File[]) => {
    setIsProcessing(true);
    const results: BulkImportResult[] = [];
    
    for (const file of files) {
      try {
        const text = await file.text();
        let result: BulkImportResult;
        
        if (file.name.endsWith('.csv')) {
          result = await importFromCSV(text);
        } else if (file.name.endsWith('.json')) {
          result = await importFromJSON(text);
        } else {
          result = await importFromText(text);
        }
        
        results.push(result);
      } catch (error) {
        console.error('File import error:', error);
      }
    }
    
    // Combine results
    const combinedResult: BulkImportResult = results.reduce(
      (acc, result) => ({
        urls: [...acc.urls, ...result.urls],
        errors: [...acc.errors, ...result.errors],
        totalProcessed: acc.totalProcessed + result.totalProcessed,
        validUrls: acc.validUrls + result.validUrls,
        duplicates: acc.duplicates + result.duplicates
      }),
      { urls: [], errors: [], totalProcessed: 0, validUrls: 0, duplicates: 0 }
    );
    
    if (combinedResult.urls.length > 0) {
      const urlStrings = combinedResult.urls.map(u => u.url);
      const newValue = value ? `${value}\n${urlStrings.join('\n')}` : urlStrings.join('\n');
      onChange(newValue);
      saveToHistory(urlStrings);
      setImportResult(combinedResult);
      setShowImportModal(true);
    }
    
    setIsProcessing(false);
  };

  // Handle clipboard monitoring
  const monitorClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const urls = extractUrlsFromText(text);
      
      if (urls.length > 0) {
        setClipboardUrls(urls);
        setShowClipboardModal(true);
      }
    } catch (error) {
      console.warn('Clipboard access denied:', error);
    }
  };

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    onChange(newValue);
  };

  // Smart URL cleanup
  const cleanupUrls = () => {
    if (!value) return;
    
    const lines = value.split('\n');
    const cleanedUrls = lines
      .map(line => line.trim())
      .filter(line => line)
      .map(url => normalizeUrl(url))
      .filter((url, index, array) => array.indexOf(url) === index); // Remove duplicates
    
    const newValue = cleanedUrls.join('\n');
    onChange(newValue);
    saveToHistory(cleanedUrls);
  };

  // Expand shortened URLs
  const expandShortUrls = async () => {
    if (!value) return;
    
    setIsProcessing(true);
    const lines = value.split('\n');
    const expandedUrls: string[] = [];
    
    for (const line of lines) {
      const url = line.trim();
      if (url) {
        try {
          const expanded = await expandShortenedUrl(url);
          expandedUrls.push(expanded);
        } catch (error) {
          expandedUrls.push(url); // Keep original if expansion fails
        }
      }
    }
    
    const newValue = expandedUrls.join('\n');
    onChange(newValue);
    saveToHistory(expandedUrls);
    setIsProcessing(false);
  };

  const currentUrlCount = value.split('\n').filter(line => line.trim()).length;
  const validUrls = parsedUrls.filter(u => u.site && u.id).length;
  const invalidUrls = parsedUrls.length - validUrls;

  return (
    <div className={`relative ${className}`}>
      {/* Enhanced Input Area */}
      <div
        className={`relative rounded-xl border-2 transition-all duration-300 ${
          isDragOver
            ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
            : 'border-accent-200 dark:border-gray-600 hover:border-primary-300 dark:hover:border-primary-600'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Header with tools */}
        <div className="flex items-center justify-between border-b border-accent-200 dark:border-gray-600 p-3">
          <div className="flex items-center space-x-2 space-x-reverse">
            <div className="rounded-full bg-primary-100 dark:bg-primary-900 p-1">
              <Link size={16} className="text-primary-600 dark:text-primary-400" />
            </div>
            <span className="text-sm font-medium text-accent-700 dark:text-gray-300">
              إدخال الروابط المتقدم
            </span>
          </div>
          
          <div className="flex items-center space-x-2 space-x-reverse">
            {/* URL Counter */}
            <div className={`rounded-full px-3 py-1 text-xs font-medium ${
              currentUrlCount > maxUrls
                ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                : 'bg-accent-100 dark:bg-gray-700 text-accent-600 dark:text-gray-400'
            }`}>
              {currentUrlCount}/{maxUrls}
            </div>
            
            {/* Quick Actions */}
            <button
              onClick={monitorClipboard}
              className="rounded-full bg-white dark:bg-gray-700 p-1.5 text-accent-600 dark:text-gray-400 shadow-sm hover:bg-primary-50 dark:hover:bg-gray-600 transition-colors duration-200"
              title="لصق من الحافظة"
              disabled={disabled}
            >
              <Clipboard size={14} />
            </button>
            
            <button
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full bg-white dark:bg-gray-700 p-1.5 text-accent-600 dark:text-gray-400 shadow-sm hover:bg-primary-50 dark:hover:bg-gray-600 transition-colors duration-200"
              title="استيراد ملف"
              disabled={disabled || isProcessing}
            >
              {isProcessing ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            </button>
            
            <button
              onClick={cleanupUrls}
              className="rounded-full bg-white dark:bg-gray-700 p-1.5 text-accent-600 dark:text-gray-400 shadow-sm hover:bg-orange-50 dark:hover:bg-gray-600 transition-colors duration-200"
              title="تنظيف وإزالة المكرر"
              disabled={disabled || !value}
            >
              <Sparkles size={14} />
            </button>
            
            <button
              onClick={expandShortUrls}
              className="rounded-full bg-white dark:bg-gray-700 p-1.5 text-accent-600 dark:text-gray-400 shadow-sm hover:bg-blue-50 dark:hover:bg-gray-600 transition-colors duration-200"
              title="توسيع الروابط المختصرة"
              disabled={disabled || isProcessing || !value}
            >
              {isProcessing ? <Loader2 size={14} className="animate-spin" /> : <ExternalLink size={14} />}
            </button>
          </div>
        </div>

        {/* Main Textarea */}
        <div className="relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={handleInputChange}
            placeholder={`${placeholder}\n\n✨ مزايا متقدمة:\n• اسحب وأسقط الملفات مباشرة هنا\n• استيراد من CSV, JSON, أو ملف نص\n• توسيع الروابط المختصرة تلقائياً\n• تنظيف وإزالة الروابط المكررة\n• مراقبة الحافظة للروابط الجديدة`}
            className="h-56 w-full resize-none bg-transparent px-6 py-4 pr-24 font-mono text-sm leading-relaxed text-accent-900 dark:text-gray-100 placeholder:text-accent-400 dark:placeholder:text-gray-500 focus:outline-none"
            dir="ltr"
            disabled={disabled}
          />
          
          {/* Drag Overlay */}
          {isDragOver && (
            <div className="absolute inset-0 flex items-center justify-center bg-primary-500/10 backdrop-blur-sm rounded-lg">
              <div className="text-center">
                <Upload size={48} className="mx-auto mb-2 text-primary-600" />
                <p className="text-lg font-semibold text-primary-700 dark:text-primary-300">
                  أسقط الملفات هنا للاستيراد
                </p>
                <p className="text-sm text-primary-600 dark:text-primary-400">
                  CSV, JSON, أو ملفات نصية
                </p>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Quick Stats */}
      {parsedUrls.length > 0 && (
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-lg bg-green-50 dark:bg-green-900/20 p-3 text-center">
            <div className="text-lg font-bold text-green-600 dark:text-green-400">
              {validUrls}
            </div>
            <div className="text-xs text-green-700 dark:text-green-300">
              روابط صالحة
            </div>
          </div>
          
          <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-center">
            <div className="text-lg font-bold text-red-600 dark:text-red-400">
              {invalidUrls}
            </div>
            <div className="text-xs text-red-700 dark:text-red-300">
              غير مدعومة
            </div>
          </div>
          
          <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3 text-center">
            <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
              {parsedUrls.filter(u => u.confidence && u.confidence > 0.8).length}
            </div>
            <div className="text-xs text-blue-700 dark:text-blue-300">
              ثقة عالية
            </div>
          </div>
          
          <div className="rounded-lg bg-purple-50 dark:bg-purple-900/20 p-3 text-center">
            <div className="text-lg font-bold text-purple-600 dark:text-purple-400">
              {maxUrls - currentUrlCount}
            </div>
            <div className="text-xs text-purple-700 dark:text-purple-300">
              متبقي
            </div>
          </div>
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.json,.txt"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) {
            handleFileImport(Array.from(e.target.files));
          }
        }}
      />

      {/* Clipboard Modal */}
      {showClipboardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-gray-800 shadow-2xl">
            <div className="flex items-center justify-between border-b border-accent-200 dark:border-gray-600 p-4">
              <div className="flex items-center space-x-2 space-x-reverse">
                <Clipboard className="h-5 w-5 text-primary-600" />
                <h3 className="text-lg font-semibold text-accent-900 dark:text-gray-100">
                  روابط من الحافظة
                </h3>
              </div>
              <button
                onClick={() => setShowClipboardModal(false)}
                className="rounded-full p-1 hover:bg-accent-100 dark:hover:bg-gray-700"
              >
                <X size={20} className="text-accent-600 dark:text-gray-400" />
              </button>
            </div>
            
            <div className="p-4">
              <p className="mb-4 text-sm text-accent-600 dark:text-gray-400">
                تم اكتشاف {clipboardUrls.length} رابط في الحافظة. هل تريد إضافتها؟
              </p>
              
              <div className="mb-4 max-h-32 overflow-y-auto rounded-lg bg-accent-50 dark:bg-gray-700 p-3">
                {clipboardUrls.map((url, index) => (
                  <div key={index} className="mb-1 text-xs text-accent-700 dark:text-gray-300" dir="ltr">
                    {url}
                  </div>
                ))}
              </div>
              
              <div className="flex space-x-2 space-x-reverse">
                <button
                  onClick={() => {
                    const newValue = value ? `${value}\n${clipboardUrls.join('\n')}` : clipboardUrls.join('\n');
                    onChange(newValue);
                    saveToHistory(clipboardUrls);
                    setShowClipboardModal(false);
                  }}
                  className="flex-1 rounded-lg bg-primary-600 px-4 py-2 text-white hover:bg-primary-700 transition-colors duration-200"
                >
                  إضافة الكل
                </button>
                <button
                  onClick={() => setShowClipboardModal(false)}
                  className="flex-1 rounded-lg border border-accent-300 dark:border-gray-600 px-4 py-2 text-accent-700 dark:text-gray-300 hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors duration-200"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Import Result Modal */}
      {showImportModal && importResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-xl bg-white dark:bg-gray-800 shadow-2xl">
            <div className="flex items-center justify-between border-b border-accent-200 dark:border-gray-600 p-4">
              <div className="flex items-center space-x-2 space-x-reverse">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <h3 className="text-lg font-semibold text-accent-900 dark:text-gray-100">
                  نتائج الاستيراد
                </h3>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="rounded-full p-1 hover:bg-accent-100 dark:hover:bg-gray-700"
              >
                <X size={20} className="text-accent-600 dark:text-gray-400" />
              </button>
            </div>
            
            <div className="p-4">
              <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3 text-center">
                  <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                    {importResult.totalProcessed}
                  </div>
                  <div className="text-xs text-blue-700 dark:text-blue-300">معالج</div>
                </div>
                <div className="rounded-lg bg-green-50 dark:bg-green-900/20 p-3 text-center">
                  <div className="text-lg font-bold text-green-600 dark:text-green-400">
                    {importResult.validUrls}
                  </div>
                  <div className="text-xs text-green-700 dark:text-green-300">صالح</div>
                </div>
                <div className="rounded-lg bg-yellow-50 dark:bg-yellow-900/20 p-3 text-center">
                  <div className="text-lg font-bold text-yellow-600 dark:text-yellow-400">
                    {importResult.duplicates}
                  </div>
                  <div className="text-xs text-yellow-700 dark:text-yellow-300">مكرر</div>
                </div>
                <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-center">
                  <div className="text-lg font-bold text-red-600 dark:text-red-400">
                    {importResult.errors.length}
                  </div>
                  <div className="text-xs text-red-700 dark:text-red-300">خطأ</div>
                </div>
              </div>
              
              {importResult.errors.length > 0 && (
                <div className="mb-4 rounded-lg bg-red-50 dark:bg-red-900/20 p-3">
                  <h4 className="mb-2 text-sm font-medium text-red-700 dark:text-red-400">
                    الأخطاء:
                  </h4>
                  <div className="max-h-24 overflow-y-auto text-xs text-red-600 dark:text-red-300">
                    {importResult.errors.map((error, index) => (
                      <div key={index}>• {error}</div>
                    ))}
                  </div>
                </div>
              )}
              
              <button
                onClick={() => setShowImportModal(false)}
                className="w-full rounded-lg bg-primary-600 px-4 py-2 text-white hover:bg-primary-700 transition-colors duration-200"
              >
                موافق
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* URL History Panel */}
      {urlHistory.length > 0 && (
        <div className="mt-4 rounded-lg border border-accent-200 dark:border-gray-600 bg-accent-50 dark:bg-gray-700 p-3">
          <div className="mb-2 flex items-center space-x-2 space-x-reverse text-sm font-medium text-accent-700 dark:text-gray-300">
            <History size={14} />
            <span>الروابط المستخدمة مؤخراً</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {urlHistory.slice(0, 5).map((url, index) => (
              <button
                key={index}
                onClick={() => {
                  const newValue = value ? `${value}\n${url}` : url;
                  onChange(newValue);
                }}
                className="rounded-md bg-white dark:bg-gray-600 px-2 py-1 text-xs text-accent-600 dark:text-gray-300 hover:bg-primary-50 dark:hover:bg-gray-500 transition-colors duration-150 truncate max-w-48"
                title={url}
                dir="ltr"
              >
                {url.length > 30 ? `${url.substring(0, 30)}...` : url}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
