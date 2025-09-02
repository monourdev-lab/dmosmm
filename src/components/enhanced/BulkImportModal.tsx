'use client';

import React, { useState, useRef, useCallback } from 'react';
import { 
  Upload,
  X,
  FileSpreadsheet,
  FileText,
  FileJson,
  Database,
  RefreshCw,
  AlertCircle,
  CheckCircle
} from 'lucide-react';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (urls: string[], options: ImportOptions) => Promise<void>;
}

interface ImportOptions {
  createCollection: boolean;
  collectionName: string;
  skipDuplicates: boolean;
  validateUrls: boolean;
}

interface ParsedData {
  urls: string[];
  valid: number;
  invalid: number;
  duplicates: number;
  preview: Array<{
    url: string;
    isValid: boolean;
    site?: string;
    estimatedCost?: number;
    error?: string;
  }>;
}

const supportedFormats = [
  {
    name: 'CSV File',
    ext: '.csv',
    description: 'ملف CSV مع روابط في العمود الأول',
    icon: FileSpreadsheet
  },
  {
    name: 'Text File',
    ext: '.txt',
    description: 'ملف نصي مع رابط في كل سطر',
    icon: FileText
  },
  {
    name: 'JSON File', 
    ext: '.json',
    description: 'ملف JSON مع مصفوفة روابط',
    icon: FileJson
  }
];

export default function BulkImportModal({ isOpen, onClose, onImport }: BulkImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [importOptions, setImportOptions] = useState<ImportOptions>({
    createCollection: false,
    collectionName: '',
    skipDuplicates: true,
    validateUrls: true
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFileUpload(files[0]);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFileUpload(files[0]);
    }
  };

  const handleFileUpload = async (uploadedFile: File) => {
    const validExtensions = ['.csv', '.txt', '.json', '.xlsx'];
    const extension = uploadedFile.name.toLowerCase().split('.').pop();
    
    if (!extension || !validExtensions.includes('.' + extension)) {
      alert('نوع الملف غير مدعوم. يرجى استخدام CSV، TXT، JSON، أو XLSX');
      return;
    }

    if (uploadedFile.size > 5 * 1024 * 1024) { // 5MB limit
      alert('حجم الملف كبير جداً. الحد الأقصى 5 ميجا بايت');
      return;
    }

    setFile(uploadedFile);
    setIsProcessing(true);

    try {
      const text = await uploadedFile.text();
      const data = await parseFileContent(text, extension);
      setParsedData(data);
    } catch (error) {
      console.error('Error parsing file:', error);
      alert('خطأ في قراءة الملف');
      setFile(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const parseFileContent = async (content: string, extension: string): Promise<ParsedData> => {
    let urls: string[] = [];

    try {
      switch (extension) {
        case 'csv':
          urls = content
            .split('\n')
            .map(line => line.split(',')[0].trim())
            .filter(Boolean);
          break;

        case 'txt':
          urls = content
            .split('\n')
            .map(line => line.trim())
            .filter(Boolean);
          break;

        case 'json':
          const jsonData = JSON.parse(content);
          if (Array.isArray(jsonData)) {
            urls = jsonData.filter((item: any) => typeof item === 'string');
          } else if (jsonData.urls && Array.isArray(jsonData.urls)) {
            urls = jsonData.urls.filter((item: any) => typeof item === 'string');
          } else {
            throw new Error('تنسيق JSON غير صحيح');
          }
          break;

        default:
          throw new Error('نوع الملف غير مدعوم');
      }

      // Remove duplicates if option is enabled
      if (importOptions.skipDuplicates) {
        urls = Array.from(new Set(urls));
      }

      // Limit to 50 URLs maximum
      if (urls.length > 50) {
        urls = urls.slice(0, 50);
        alert('تم تحديد عدد الروابط بـ 50 رابط كحد أقصى');
      }

      // Validate URLs if option is enabled
      const duplicates = findDuplicates(urls);
      let validatedUrls: ParsedData['preview'] = [];

      if (importOptions.validateUrls) {
        validatedUrls = validateUrls(urls);
      } else {
        validatedUrls = urls.map(url => ({
          url,
          isValid: true,
          estimatedCost: 1
        }));
      }

      const valid = validatedUrls.filter(u => u.isValid).length;
      const invalid = validatedUrls.filter(u => !u.isValid).length;

      return {
        urls,
        valid,
        invalid,
        duplicates: duplicates.length,
        preview: validatedUrls.slice(0, 10) // Show first 10 for preview
      };

    } catch (error) {
      throw new Error('فشل في معالجة الملف: ' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const validateUrls = (urls: string[]) => {
    const supportedSites = [
      'shutterstock.com',
      'stock.adobe.com', 
      'istockphoto.com',
      'freepik.com',
      'depositphotos.com',
      'dreamstime.com',
      '123rf.com',
      'vectorstock.com'
    ];

    return urls.map(url => {
      try {
        const urlObj = new URL(url);
        const hostname = urlObj.hostname.toLowerCase();
        const supportedSite = supportedSites.find(site => hostname.includes(site));
        
        if (!supportedSite) {
          return {
            url,
            isValid: false,
            error: 'Unsupported site'
          };
        }

        return {
          url,
          isValid: true,
          site: supportedSite,
          estimatedCost: getEstimatedCost(supportedSite)
        };
      } catch {
        return {
          url,
          isValid: false,
          error: 'Invalid URL format'
        };
      }
    });
  };

  const findDuplicates = (urls: string[]): string[] => {
    const seen = new Set<string>();
    const duplicates: string[] = [];
    
    urls.forEach(url => {
      if (seen.has(url)) {
        duplicates.push(url);
      } else {
        seen.add(url);
      }
    });
    
    return duplicates;
  };

  const getEstimatedCost = (site: string): number => {
    const costMap: Record<string, number> = {
      'shutterstock.com': 1,
      'stock.adobe.com': 2,
      'istockphoto.com': 3,
      'freepik.com': 1,
      'depositphotos.com': 2,
      'dreamstime.com': 1,
      '123rf.com': 2,
      'vectorstock.com': 1
    };
    return costMap[site] || 1;
  };

  const handleImport = async () => {
    if (!parsedData) return;
    
    const validUrls = parsedData.preview
      .filter(item => item.isValid)
      .map(item => item.url);
    
    if (validUrls.length === 0) {
      alert('لا توجد روابط صالحة للاستيراد');
      return;
    }

    try {
      await onImport(validUrls, importOptions);
      onClose();
    } catch (error) {
      console.error('Import error:', error);
      alert('خطأ في استيراد الروابط');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white dark:bg-gray-800 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 dark:border-gray-600 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-6">
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="rounded-lg bg-blue-500 p-2">
              <Upload className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100">
                استيراد مجمع للروابط
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                قم بتحميل ملف يحتوي على روابط متعددة للمعالجة المجمعة
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full bg-white dark:bg-gray-700 p-2 text-gray-600 dark:text-gray-400 shadow-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-all duration-200"
          >
            <X size={20} />
          </button>
        </div>

        <div className="max-h-[calc(90vh-140px)] overflow-y-auto p-6">
          {!file ? (
            <>
              {/* File Upload Area */}
              <div
                className={`relative rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300 ${
                  isDragOver
                    ? 'border-blue-400 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-300 dark:border-gray-600 hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-900/10'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
                  <Upload className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                </div>
                
                <h4 className="mb-2 text-lg font-semibold text-gray-900 dark:text-gray-100">
                  اسحب وأفلت الملف هنا
                </h4>
                <p className="mb-4 text-sm text-gray-600 dark:text-gray-400">
                  أو انقر لاختيار ملف من جهازك
                </p>
                
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 px-6 py-3 text-sm font-medium text-white transition-all duration-200 hover:bg-blue-600 hover:shadow-lg"
                >
                  <Upload size={16} />
                  <span>اختيار ملف</span>
                </button>
                
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.txt,.json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>

              {/* Supported Formats */}
              <div className="mt-6">
                <h4 className="mb-4 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  التنسيقات المدعومة:
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {supportedFormats.map((format) => {
                    const IconComponent = format.icon;
                    return (
                      <div
                        key={format.ext}
                        className="flex items-center space-x-3 space-x-reverse rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-3"
                      >
                        <div className="rounded-lg bg-blue-100 dark:bg-blue-900 p-2">
                          <IconComponent className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {format.name}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {format.description}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* File Info & Processing */}
              <div className="mb-6 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 space-x-reverse">
                    <div className="rounded-lg bg-green-100 dark:bg-green-900 p-2">
                      {file.name.endsWith('.csv') ? (
                        <FileSpreadsheet className="h-5 w-5 text-green-600 dark:text-green-400" />
                      ) : file.name.endsWith('.json') ? (
                        <FileJson className="h-5 w-5 text-green-600 dark:text-green-400" />
                      ) : (
                        <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        {file.name}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        {(file.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => {
                      setFile(null);
                      setParsedData(null);
                      setShowPreview(false);
                    }}
                    className="rounded-lg bg-red-100 dark:bg-red-900/30 p-2 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
                
                {isProcessing && (
                  <div className="mt-4 flex items-center space-x-2 space-x-reverse">
                    <RefreshCw className="animate-spin h-4 w-4 text-blue-500" />
                    <span className="text-sm text-blue-600 dark:text-blue-400">
                      جاري معالجة الملف...
                    </span>
                  </div>
                )}
              </div>

              {parsedData && (
                <>
                  {/* Summary Stats */}
                  <div className="mb-6 grid grid-cols-4 gap-4">
                    <div className="rounded-lg bg-green-50 dark:bg-green-900/20 p-3 text-center">
                      <div className="text-lg font-bold text-green-600 dark:text-green-400">
                        {parsedData.valid}
                      </div>
                      <div className="text-xs text-green-700 dark:text-green-300">
                        صالح
                      </div>
                    </div>
                    
                    <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-3 text-center">
                      <div className="text-lg font-bold text-red-600 dark:text-red-400">
                        {parsedData.invalid}
                      </div>
                      <div className="text-xs text-red-700 dark:text-red-300">
                        غير صالح
                      </div>
                    </div>
                    
                    <div className="rounded-lg bg-yellow-50 dark:bg-yellow-900/20 p-3 text-center">
                      <div className="text-lg font-bold text-yellow-600 dark:text-yellow-400">
                        {parsedData.duplicates}
                      </div>
                      <div className="text-xs text-yellow-700 dark:text-yellow-300">
                        مكرر
                      </div>
                    </div>
                    
                    <div className="rounded-lg bg-blue-50 dark:bg-blue-900/20 p-3 text-center">
                      <div className="text-lg font-bold text-blue-600 dark:text-blue-400">
                        {parsedData.preview.filter(p => p.isValid).reduce((sum, p) => sum + (p.estimatedCost || 0), 0)}
                      </div>
                      <div className="text-xs text-blue-700 dark:text-blue-300">
                        نقاط تقديرية
                      </div>
                    </div>
                  </div>

                  {/* Preview List */}
                  {showPreview && (
                    <div className="mb-6 rounded-lg border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <h5 className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          معاينة الروابط (أول 10 عناصر):
                        </h5>
                      </div>
                      
                      <div className="max-h-48 space-y-2 overflow-y-auto">
                        {parsedData.preview.map((item, index) => (
                          <div
                            key={index}
                            className={`flex items-center justify-between rounded-lg p-2 text-xs ${
                              item.isValid
                                ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-700'
                                : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700'
                            }`}
                          >
                            <div className="flex items-center space-x-2 space-x-reverse flex-1 min-w-0">
                              {item.isValid ? (
                                <CheckCircle className="h-3 w-3 text-green-500 flex-shrink-0" />
                              ) : (
                                <AlertCircle className="h-3 w-3 text-red-500 flex-shrink-0" />
                              )}
                              <span className="truncate font-mono" dir="ltr">
                                {item.url}
                              </span>
                            </div>
                            
                            <div className="flex items-center space-x-2 space-x-reverse flex-shrink-0">
                              {item.isValid ? (
                                <>
                                  <span className="text-green-600 dark:text-green-400">
                                    {item.site}
                                  </span>
                                  <span className="rounded bg-green-100 dark:bg-green-800 px-2 py-0.5 text-green-700 dark:text-green-300">
                                    {item.estimatedCost} نقطة
                                  </span>
                                </>
                              ) : (
                                <span className="text-red-600 dark:text-red-400">
                                  {item.error}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        {parsedData && (
          <div className="border-t border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 p-6">
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600 dark:text-gray-400">
                سيتم استيراد {parsedData.valid} رابط صالح من أصل {parsedData.urls.length}
              </div>
              
              <div className="flex space-x-3 space-x-reverse">
                <button
                  onClick={onClose}
                  className="inline-flex items-center space-x-2 space-x-reverse rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-600"
                >
                  <X size={16} />
                  <span>إلغاء</span>
                </button>
                
                <button
                  onClick={handleImport}
                  disabled={parsedData.valid === 0}
                  className="inline-flex items-center space-x-2 space-x-reverse rounded-lg bg-blue-500 px-6 py-2 text-sm font-bold text-white transition-all duration-200 hover:bg-blue-600 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Database size={16} />
                  <span>استيراد ({parsedData.valid} رابط)</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
