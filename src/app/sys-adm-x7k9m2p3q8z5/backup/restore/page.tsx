'use client';

import { useState, useEffect, useRef } from 'react';
import { 
  Upload, Database, AlertTriangle, CheckCircle, 
  Clock, FileText, ArrowLeft, Shield, Info,
  Download, Trash2, RefreshCw, AlertCircle
} from 'lucide-react';
import Link from 'next/link';

interface RestoreInfo {
  currentDatabase: {
    exists: boolean;
    size?: string;
    lastModified?: string;
  };
  availableBackups: Array<{
    filename: string;
    size: string;
    created: string;
    modified: string;
  }>;
  maxFileSize: string;
  supportedFormats: string[];
  warning: string;
}

export default function BackupRestorePage() {
  const [restoreInfo, setRestoreInfo] = useState<RestoreInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRestoring, setIsRestoring] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchRestoreInfo();
  }, []);

  const fetchRestoreInfo = async () => {
    try {
      setIsLoading(true);
      setError('');
      
      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('لم يتم العثور على رمز المصادقة');
        return;
      }

      const response = await fetch('/api/admin/backup/restore', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (!response.ok) {
        throw new Error('فشل في تحميل معلومات الاستعادة');
      }

      const result = await response.json();
      if (result.success) {
        setRestoreInfo(result.data);
      } else {
        setError(result.error);
      }
    } catch (error) {
      console.error('Error fetching restore info:', error);
      setError('خطأ في تحميل معلومات الاستعادة');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
    setError('');
    setSuccess('');
  };

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragOver(false);
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleRestoreConfirm = async () => {
    if (!selectedFile) return;
    
    try {
      setIsRestoring(true);
      setError('');
      setSuccess('');
      setShowConfirmDialog(false);

      const token = localStorage.getItem('adminToken');
      if (!token) {
        setError('لم يتم العثور على رمز المصادقة');
        return;
      }

      const formData = new FormData();
      formData.append('backup', selectedFile);
      formData.append('confirm', 'true');

      const response = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const result = await response.json();
      
      if (result.success) {
        setSuccess(`✅ ${result.message}\n\n📄 ملف: ${result.data.originalFileName}\n📊 حجم: ${result.data.restoredSize}\n⏰ وقت الاستعادة: ${new Date(result.data.restoredAt).toLocaleString('ar-SA')}\n\n⚠️ ${result.data.warning}`);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        // Refresh the page info
        await fetchRestoreInfo();
      } else {
        setError(result.error || 'فشل في استعادة النسخة الاحتياطية');
      }
    } catch (error) {
      console.error('Restore error:', error);
      setError('خطأ في عملية الاستعادة');
    } finally {
      setIsRestoring(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  const validateFile = (file: File) => {
    const errors = [];
    
    if (!file.name.endsWith('.db')) {
      errors.push('نوع الملف غير صحيح. يجب أن يكون ملف .db');
    }
    
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      errors.push(`حجم الملف كبير جداً. الحد الأقصى ${formatFileSize(maxSize)}`);
    }
    
    if (file.size < 1024) {
      errors.push('حجم الملف صغير جداً. قد يكون الملف تالفاً');
    }
    
    return errors;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600 dark:text-gray-300">جاري تحميل معلومات الاستعادة...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-purple-600 to-purple-700 dark:from-purple-700 dark:to-purple-800 rounded-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold mb-2">استعادة النسخ الاحتياطية</h1>
            <p className="text-purple-100">استعادة قاعدة البيانات من نسخة احتياطية سابقة</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => window.location.reload()}
              className="bg-purple-500 hover:bg-purple-400 text-white p-2 rounded-lg transition-colors"
              title="تحديث"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <Link
              href="/sys-adm-x7k9m2p3q8z5/dashboard"
              className="bg-purple-500 hover:bg-purple-400 text-white p-2 rounded-lg transition-colors flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              العودة
            </Link>
          </div>
        </div>
      </div>

      {/* Warning Alert */}
      <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400 flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="font-semibold text-red-800 dark:text-red-300 mb-2">تحذير مهم</h3>
            <p className="text-red-700 dark:text-red-300 text-sm leading-relaxed">
              {restoreInfo?.warning || 'استعادة النسخة الاحتياطية ستستبدل جميع البيانات الحالية. تأكد من إنشاء نسخة احتياطية من البيانات الحالية قبل المتابعة.'}
            </p>
          </div>
        </div>
      </div>

      {/* Current Database Info */}
      {restoreInfo?.currentDatabase && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <Database className="w-5 h-5 text-blue-500" />
            قاعدة البيانات الحالية
          </h3>
          
          {restoreInfo.currentDatabase.exists ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">الحالة:</span>
                <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                  <CheckCircle className="w-4 h-4" />
                  <span className="font-medium">نشطة</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">الحجم:</span>
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {restoreInfo.currentDatabase.size}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">آخر تعديل:</span>
                <span className="font-medium text-gray-900 dark:text-gray-100">
                  {new Date(restoreInfo.currentDatabase.lastModified!).toLocaleString('ar-SA')}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <AlertCircle className="w-4 h-4" />
              <span>لم يتم العثور على قاعدة البيانات</span>
            </div>
          )}
        </div>
      )}

      {/* File Upload Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
          <Upload className="w-5 h-5 text-purple-500" />
          رفع ملف النسخة الاحتياطية
        </h3>

        {/* Upload Area */}
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragOver
              ? 'border-purple-400 bg-purple-50 dark:bg-purple-900/20'
              : 'border-gray-300 dark:border-gray-600 hover:border-purple-300 dark:hover:border-purple-600'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <Upload className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
          
          <div className="space-y-2 mb-4">
            <p className="text-lg font-medium text-gray-900 dark:text-gray-100">
              اسحب وأفلت ملف النسخة الاحتياطية هنا
            </p>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              أو اضغط لتحديد الملف من جهازك
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".db"
            onChange={handleFileInputChange}
            className="hidden"
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-2 rounded-lg transition-colors"
          >
            اختيار ملف
          </button>

          <div className="mt-4 text-xs text-gray-500 dark:text-gray-400">
            <p>الملفات المدعومة: {restoreInfo?.supportedFormats.join(', ')}</p>
            <p>الحد الأقصى للحجم: {restoreInfo?.maxFileSize}</p>
          </div>
        </div>

        {/* Selected File Info */}
        {selectedFile && (
          <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
            <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-3">الملف المحدد:</h4>
            <div className="flex items-center gap-3">
              <FileText className="w-8 h-8 text-purple-500" />
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-gray-100">{selectedFile.name}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {formatFileSize(selectedFile.size)} • {selectedFile.type || 'ملف قاعدة بيانات'}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedFile(null);
                  if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                  }
                }}
                className="text-red-500 hover:text-red-700 p-1"
                title="إلغاء الاختيار"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* File Validation */}
            {(() => {
              const validationErrors = validateFile(selectedFile);
              if (validationErrors.length > 0) {
                return (
                  <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-red-800 dark:text-red-300 mb-1">مشاكل في الملف:</p>
                        <ul className="text-sm text-red-700 dark:text-red-400 space-y-1">
                          {validationErrors.map((error, index) => (
                            <li key={index}>• {error}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                );
              }
              return (
                <div className="mt-3 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <p className="text-sm text-green-800 dark:text-green-300">الملف صحيح وجاهز للاستعادة</p>
                  </div>
                </div>
              );
            })()}

            {/* Restore Button */}
            {selectedFile && validateFile(selectedFile).length === 0 && (
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => setShowConfirmDialog(true)}
                  disabled={isRestoring}
                  className="bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white px-6 py-2 rounded-lg transition-colors flex items-center gap-2"
                >
                  {isRestoring ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      جاري الاستعادة...
                    </>
                  ) : (
                    <>
                      <Database className="w-4 h-4" />
                      استعادة النسخة الاحتياطية
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Available Backups */}
      {restoreInfo?.availableBackups && restoreInfo.availableBackups.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
            <Shield className="w-5 h-5 text-green-500" />
            النسخ الاحتياطية المتاحة
          </h3>
          
          <div className="space-y-3">
            {restoreInfo.availableBackups.map((backup, index) => (
              <div key={backup.filename} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center gap-3">
                  <Database className="w-5 h-5 text-blue-500" />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-gray-100">{backup.filename}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {backup.size} • {new Date(backup.created).toLocaleString('ar-SA')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/admin/backup/download/${backup.filename.replace('.db', '')}`}
                    className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 p-1"
                    title="تحميل"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Messages */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-red-700 dark:text-red-300 whitespace-pre-line">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
            <p className="text-green-700 dark:text-green-300 whitespace-pre-line">{success}</p>
          </div>
        </div>
      )}

      {/* Confirmation Dialog */}
      {showConfirmDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md mx-4">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-red-500" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                تأكيد عملية الاستعادة
              </h3>
            </div>
            
            <div className="mb-6">
              <p className="text-gray-700 dark:text-gray-300 mb-3">
                هل أنت متأكد من أنك تريد استعادة النسخة الاحتياطية؟
              </p>
              <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">
                <p className="text-red-700 dark:text-red-300 text-sm">
                  ⚠️ سيتم استبدال جميع البيانات الحالية بالبيانات من الملف المحدد.
                  سيتم إنشاء نسخة احتياطية تلقائية من البيانات الحالية قبل الاستعادة.
                </p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={handleRestoreConfirm}
                disabled={isRestoring}
                className="bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white px-4 py-2 rounded-lg transition-colors flex-1"
              >
                {isRestoring ? 'جاري الاستعادة...' : 'نعم، استعادة'}
              </button>
              <button
                onClick={() => setShowConfirmDialog(false)}
                disabled={isRestoring}
                className="bg-gray-300 hover:bg-gray-400 dark:bg-gray-600 dark:hover:bg-gray-500 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-lg transition-colors flex-1"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Section */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-medium text-blue-800 dark:text-blue-300 mb-2">معلومات مهمة</h4>
            <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
              <li>• تأكد من أن ملف النسخة الاحتياطية صحيح وغير تالف</li>
              <li>• سيتم إنشاء نسخة احتياطية من البيانات الحالية قبل الاستعادة</li>
              <li>• قد تحتاج إلى إعادة تشغيل النظام بعد الاستعادة</li>
              <li>• تأكد من أن لديك صلاحيات المدير لتنفيذ هذه العملية</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
