'use client';

import { useState, useEffect } from 'react';
import { Upload, FileText, AlertTriangle, CheckCircle, RefreshCw } from 'lucide-react';

interface BackupFile {
  id: string;
  filename: string;
  size: string;
  type: string;
  status: string;
  created_at: string;
  duration: string;
}

export default function RestorePage() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedBackup, setSelectedBackup] = useState<string | null>(null);
  const [backups, setBackups] = useState<BackupFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restoreOptions, setRestoreOptions] = useState({
    dropExisting: false,
    ignoreErrors: false,
    enableForeignKeys: true
  });

  const fetchBackups = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/database?action=backup-history', {
        credentials: 'include'
      });
      const result = await response.json();
      if (result.success) {
        setBackups(result.data.backups);
      } else {
        setError(result.error || 'فشل في جلب النسخ الاحتياطية');
      }
    } catch (error) {
      setError('خطأ في الاتصال بالخادم');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, []);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) setSelectedFile(file);
  };

  const handleRestore = async () => {
    if (!selectedFile) {
      alert('يرجى اختيار ملف النسخة الاحتياطية أولاً');
      return;
    }
    
    if (!confirm('هل أنت متأكد من استعادة قاعدة البيانات؟ سيتم الكتابة فوق البيانات الحالية!')) {
      return;
    }

    alert('سيتم إضافة ميزة الاستعادة قريباً');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Upload className="w-6 h-6" />
        <h1 className="text-2xl font-bold">استعادة قاعدة البيانات</h1>
      </div>

      <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
          <div>
            <h3 className="font-medium text-yellow-800 dark:text-yellow-200">تحذير هام</h3>
            <p className="text-yellow-700 dark:text-yellow-300 text-sm mt-1">
              ستؤدي عملية الاستعادة إلى الكتابة فوق البيانات الحالية. تأكد من إنشاء نسخة احتياطية قبل المتابعة.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border">
          <h2 className="text-lg font-semibold mb-4">اختيار ملف النسخة الاحتياطية</h2>
          <div className="space-y-4">
            <div>
              <input
                type="file"
                accept=".sql,.gz,.zip"
                onChange={handleFileSelect}
                className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>
            {selectedFile && (
              <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-green-700 dark:text-green-300">{selectedFile.name}</span>
                </div>
                <div className="text-sm text-green-600 dark:text-green-400 mt-1">
                  الحجم: {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border">
          <h2 className="text-lg font-semibold mb-4">خيارات الاستعادة</h2>
          <div className="space-y-3">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={restoreOptions.dropExisting}
                onChange={e => setRestoreOptions(prev => ({...prev, dropExisting: e.target.checked}))}
                className="rounded border-gray-300"
              />
              <span>حذف الجداول الموجودة</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={restoreOptions.ignoreErrors}
                onChange={e => setRestoreOptions(prev => ({...prev, ignoreErrors: e.target.checked}))}
                className="rounded border-gray-300"
              />
              <span>تجاهل الأخطاء</span>
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={restoreOptions.enableForeignKeys}
                onChange={e => setRestoreOptions(prev => ({...prev, enableForeignKeys: e.target.checked}))}
                className="rounded border-gray-300"
              />
              <span>تفعيل Foreign Keys</span>
            </label>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-semibold">جاهز للاستعادة</h3>
            <p className="text-gray-600 dark:text-gray-300 text-sm">
              {selectedFile ? `ملف: ${selectedFile.name}` : 'لم يتم اختيار ملف بعد'}
            </p>
          </div>
          <button
            onClick={handleRestore}
            disabled={!selectedFile}
            className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            بدء الاستعادة
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border">
        <h2 className="text-lg font-semibold mb-4">النسخ الاحتياطية المتاحة</h2>
        <div className="text-center py-8 text-gray-500">
          <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>لا توجد نسخ احتياطية محفوظة</p>
        </div>
      </div>
    </div>
  );
}
