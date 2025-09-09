'use client';

import { useState, useEffect } from 'react';
import { Download, Calendar, Settings, Database, Play, Clock, RefreshCw, FileDown, Trash2, Eye } from 'lucide-react';

interface BackupFile {
  id: string;
  filename: string;
  size: string;
  type: string;
  status: string;
  created_at: string;
  duration: string;
}

export default function BackupPage() {
  const [backupType, setBackupType] = useState('full');
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backups, setBackups] = useState<BackupFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isDownloading, setIsDownloading] = useState('');
  const [isDownloadingCurrent, setIsDownloadingCurrent] = useState(false);

  const fetchBackups = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/database?action=backup-history', {
        headers: token ? {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        } : {
          'Content-Type': 'application/json'
        },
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

  const createBackup = async () => {
    setIsCreatingBackup(true);
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        alert('❌ لم يتم العثور على رمز المصادقة');
        return;
      }

      const response = await fetch('/api/admin/database', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'create_backup', data: { type: backupType } })
      });
      const result = await response.json();
      if (result.success) {
        alert('✅ تم إنشاء النسخة الاحتياطية بنجاح!');
        fetchBackups(); // تحديث القائمة
      } else {
        alert(`❌ ${result.error || 'فشل في إنشاء النسخة الاحتياطية'}`);
      }
    } catch (error) {
      alert('❌ فشل في إنشاء النسخة الاحتياطية');
    } finally {
      setIsCreatingBackup(false);
    }
  };

  const downloadBackup = async (filename: string) => {
    setIsDownloading(filename);
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        alert('❌ لم يتم العثور على رمز المصادقة');
        return;
      }

      const response = await fetch(`/api/admin/database/download?filename=${encodeURIComponent(filename)}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        credentials: 'include'
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        alert('✅ تم تحميل الملف بنجاح!');
      } else {
        const result = await response.json();
        alert(`❌ ${result.error || 'فشل في تحميل الملف'}`);
      }
    } catch (error) {
      alert('❌ فشل في تحميل الملف');
    } finally {
      setIsDownloading('');
    }
  };

  const downloadCurrentDatabase = async () => {
    setIsDownloadingCurrent(true);
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        alert('❌ لم يتم العثور على رمز المصادقة');
        return;
      }

      // First create a backup
      const createResponse = await fetch('/api/admin/database', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          action: 'create_backup', 
          data: { type: 'full', immediate_download: true } 
        })
      });
      
      const createResult = await createResponse.json();
      if (createResult.success && createResult.backup?.filename) {
        // Now download the created backup
        await downloadBackup(createResult.backup.filename);
        fetchBackups(); // تحديث القائمة
      } else {
        alert(`❌ ${createResult.error || 'فشل في إنشاء النسخة الاحتياطية للتحميل'}`);
      }
    } catch (error) {
      alert('❌ فشل في تحميل قاعدة البيانات الحالية');
    } finally {
      setIsDownloadingCurrent(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Download className="w-6 h-6" />
          <h1 className="text-2xl font-bold">النسخ الاحتياطي المتقدم</h1>
        </div>
        <button 
          onClick={downloadCurrentDatabase} 
          disabled={isDownloadingCurrent}
          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isDownloadingCurrent ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <FileDown className="w-4 h-4" />
          )}
          {isDownloadingCurrent ? 'جاري التحميل...' : 'تحميل قاعدة البيانات الحالية'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border">
          <h2 className="text-lg font-semibold mb-4">إنشاء نسخة احتياطية</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">نوع النسخة الاحتياطية</label>
              <select value={backupType} onChange={e => setBackupType(e.target.value)} className="w-full p-2 border rounded-lg">
                <option value="full">كاملة</option>
                <option value="partial">جزئية</option>
                <option value="structure">الهيكل فقط</option>
              </select>
            </div>
            <button onClick={createBackup} disabled={isCreatingBackup} className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2 justify-center">
              <Play className="w-4 h-4" />
              {isCreatingBackup ? 'جاري الإنشاء...' : 'إنشاء النسخة الاحتياطية'}
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border">
          <h2 className="text-lg font-semibold mb-4">الجدولة التلقائية</h2>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              <span>يومي الساعة 2:00 ص</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              <span>آخر نسخة: اليوم 2:15 ص</span>
            </div>
            <button className="bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700">تحديث الجدولة</button>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">النسخ الاحتياطية الحديثة</h2>
          <button 
            onClick={fetchBackups} 
            disabled={loading}
            className="flex items-center gap-2 px-3 py-1 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            تحديث
          </button>
        </div>
        
        {loading ? (
          <div className="text-center py-8">
            <RefreshCw className="w-8 h-8 mx-auto mb-4 animate-spin text-gray-400" />
            <p className="text-gray-500">جاري تحميل النسخ الاحتياطية...</p>
          </div>
        ) : error ? (
          <div className="text-center py-8 text-red-500">
            <Database className="w-12 h-12 mx-auto mb-4 text-red-300" />
            <p>{error}</p>
            <button 
              onClick={fetchBackups} 
              className="mt-3 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
            >
              إعادة المحاولة
            </button>
          </div>
        ) : backups.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Database className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>لا توجد نسخ احتياطية حديثة</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-right py-2">اسم الملف</th>
                  <th className="text-right py-2">الحجم</th>
                  <th className="text-right py-2">النوع</th>
                  <th className="text-right py-2">تاريخ الإنشاء</th>
                  <th className="text-right py-2">الحالة</th>
                  <th className="text-right py-2">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {backups.map((backup) => (
                  <tr key={backup.id} className="border-b hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="py-2 font-medium">{backup.filename}</td>
                    <td className="py-2">{backup.size}</td>
                    <td className="py-2">
                      <span className={`px-2 py-1 rounded text-xs ${
                        backup.type === 'sql' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {backup.type === 'sql' ? 'SQL' : 'ملف'}
                      </span>
                    </td>
                    <td className="py-2">{new Date(backup.created_at).toLocaleDateString('ar-SA')}</td>
                    <td className="py-2">
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                        {backup.status === 'completed' ? 'مكتمل' : backup.status}
                      </span>
                    </td>
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => downloadBackup(backup.filename)}
                          disabled={isDownloading === backup.filename}
                          className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          title="تحميل الملف"
                        >
                          {isDownloading === backup.filename ? (
                            <RefreshCw className="w-3 h-3 animate-spin" />
                          ) : (
                            <FileDown className="w-3 h-3" />
                          )}
                          {isDownloading === backup.filename ? 'جاري...' : 'تحميل'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
