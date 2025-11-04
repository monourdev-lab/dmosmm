'use client';

import { useState, useEffect } from 'react';
import { 
  Settings, Save, RefreshCw, AlertTriangle, 
  CheckCircle, Shield, Globe, Mail, 
  Sliders, Database, Bell
} from 'lucide-react';

interface SystemSettings {
  maintenanceMode: { value: boolean; updatedAt: string | null };
  registrationEnabled: { value: boolean; updatedAt: string | null };
  maxCreditsPerUser: { value: number; updatedAt: string | null };
  defaultUserCredits: { value: number; updatedAt: string | null };
  apiRateLimit: { value: number; updatedAt: string | null };
  maxDownloadsPerDay: { value: number; updatedAt: string | null };
  systemMessage: { value: string; updatedAt: string | null };
  emailNotifications: { value: boolean; updatedAt: string | null };
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [currentAdmin, setCurrentAdmin] = useState<{ role: string } | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    maintenanceMode: false,
    registrationEnabled: true,
    maxCreditsPerUser: 1000,
    defaultUserCredits: 10,
    apiRateLimit: 100,
    maxDownloadsPerDay: 50,
    systemMessage: '',
    emailNotifications: true
  });

  useEffect(() => {
    fetchSettings();
    getCurrentAdmin();
  }, []);

  const getCurrentAdmin = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch('/api/auth/me', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const userData = await response.json();
        setCurrentAdmin(userData.user);
      }
    } catch (error) {
      console.error('Error fetching admin info:', error);
    }
  };

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch('/api/admin/settings', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const data = await response.json();
        setSettings(data.data.settings);
        
        // Update form data
        setFormData({
          maintenanceMode: data.data.settings.maintenanceMode?.value || false,
          registrationEnabled: data.data.settings.registrationEnabled?.value || true,
          maxCreditsPerUser: data.data.settings.maxCreditsPerUser?.value || 1000,
          defaultUserCredits: data.data.settings.defaultUserCredits?.value || 10,
          apiRateLimit: data.data.settings.apiRateLimit?.value || 100,
          maxDownloadsPerDay: data.data.settings.maxDownloadsPerDay?.value || 50,
          systemMessage: data.data.settings.systemMessage?.value || '',
          emailNotifications: data.data.settings.emailNotifications?.value || true
        });
      } else {
        setError('خطأ في تحميل الإعدادات');
      }
    } catch (error) {
      setError('خطأ في الاتصال بالخادم');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError('');
    setSuccessMessage('');

    try {
      const token = localStorage.getItem('adminToken');
      const response = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(`تم حفظ ${data.data.totalUpdated} إعداد بنجاح`);
        fetchSettings(); // Refresh settings
        
        // Clear success message after 3 seconds
        setTimeout(() => setSuccessMessage(''), 3000);
      } else {
        setError(data.error || 'خطأ في حفظ الإعدادات');
      }
    } catch (error) {
      setError('خطأ في الاتصال بالخادم');
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (key: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const isRestricted = (settingKey: string) => {
    const restrictedSettings = ['maintenanceMode', 'registrationEnabled', 'maxCreditsPerUser'];
    return restrictedSettings.includes(settingKey) && currentAdmin?.role !== 'SUPER_ADMIN';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-600 dark:border-blue-400 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-gray-600 dark:text-gray-400">جاري تحميل الإعدادات...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-l from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 rounded-lg p-6 text-white">
        <div className="flex items-center gap-3">
          <Settings className="w-8 h-8" />
          <div>
            <h2 className="text-2xl font-bold mb-2">إعدادات النظام</h2>
            <p className="text-blue-100 dark:text-blue-200">تخصيص وضبط سلوك النظام والميزات المختلفة</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400 flex-shrink-0" />
          <span className="text-red-700 dark:text-red-300">{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex items-center gap-3">
          <CheckCircle className="w-5 h-5 text-green-500 dark:text-green-400 flex-shrink-0" />
          <span className="text-green-700 dark:text-green-300">{successMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* System Control */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <Shield className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">التحكم بالنظام</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">إعدادات حيوية تؤثر على وظائف النظام الأساسية</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Maintenance Mode */}
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-900 dark:text-white">وضع الصيانة</label>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  تعطيل الوصول للموقع للمستخدمين العاديين
                  {isRestricted('maintenanceMode') && (
                    <span className="text-red-500 dark:text-red-400 font-medium mr-2">• للمدير العام فقط</span>
                  )}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.maintenanceMode}
                  onChange={(e) => handleInputChange('maintenanceMode', e.target.checked)}
                  disabled={isRestricted('maintenanceMode')}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600 dark:peer-checked:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed"></div>
              </label>
            </div>

            {/* Registration Enabled */}
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-900 dark:text-white">تفعيل التسجيل</label>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  السماح للمستخدمين الجدد بالتسجيل في النظام
                  {isRestricted('registrationEnabled') && (
                    <span className="text-red-500 dark:text-red-400 font-medium mr-2">• للمدير العام فقط</span>
                  )}
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.registrationEnabled}
                  onChange={(e) => handleInputChange('registrationEnabled', e.target.checked)}
                  disabled={isRestricted('registrationEnabled')}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600 dark:peer-checked:bg-green-500 disabled:opacity-50 disabled:cursor-not-allowed"></div>
              </label>
            </div>
          </div>
        </div>

        {/* User Settings */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <Sliders className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">إعدادات المستخدمين</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">تحديد حدود وقيم افتراضية للمستخدمين</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Max Credits Per User */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                الحد الأقصى للاعتمادات لكل مستخدم
                {isRestricted('maxCreditsPerUser') && (
                  <span className="text-red-500 dark:text-red-400 font-medium mr-2">• للمدير العام فقط</span>
                )}
              </label>
              <input
                type="number"
                min="1"
                value={formData.maxCreditsPerUser}
                onChange={(e) => handleInputChange('maxCreditsPerUser', parseInt(e.target.value) || 0)}
                disabled={isRestricted('maxCreditsPerUser')}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent disabled:bg-gray-100 dark:disabled:bg-gray-800 disabled:cursor-not-allowed"
              />
            </div>

            {/* Default User Credits */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                الاعتمادات الافتراضية للمستخدمين الجدد
              </label>
              <input
                type="number"
                min="0"
                value={formData.defaultUserCredits}
                onChange={(e) => handleInputChange('defaultUserCredits', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
              />
            </div>

            {/* Max Downloads Per Day */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                الحد الأقصى للتحميلات اليومية لكل مستخدم
              </label>
              <input
                type="number"
                min="1"
                value={formData.maxDownloadsPerDay}
                onChange={(e) => handleInputChange('maxDownloadsPerDay', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* API Settings */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <Database className="w-6 h-6 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">إعدادات API</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">ضبط حدود استخدام واجهة برمجة التطبيقات</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* API Rate Limit */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                حد معدل طلبات API (طلب في الساعة)
              </label>
              <input
                type="number"
                min="1"
                value={formData.apiRateLimit}
                onChange={(e) => handleInputChange('apiRateLimit', parseInt(e.target.value) || 0)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                عدد الطلبات المسموحة لكل مستخدم في الساعة الواحدة
              </p>
            </div>
          </div>
        </div>

        {/* Communication Settings */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <Bell className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">إعدادات التواصل</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">تخصيص الرسائل والإشعارات</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* System Message */}
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                رسالة النظام العامة
              </label>
              <textarea
                rows={3}
                value={formData.systemMessage}
                onChange={(e) => handleInputChange('systemMessage', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
                placeholder="رسالة تظهر للمستخدمين في الصفحة الرئيسية..."
              />
            </div>

            {/* Email Notifications */}
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <label className="text-sm font-medium text-gray-900 dark:text-white">تفعيل الإشعارات البريدية</label>
                <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                  إرسال إشعارات للمديرين عند الأحداث المهمة
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.emailNotifications}
                  onChange={(e) => handleInputChange('emailNotifications', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-600 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600 dark:peer-checked:bg-green-500"></div>
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Last Updated Info */}
      {settings && (
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">آخر التحديثات</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {Object.entries(settings).map(([key, setting]) => (
              <div key={key} className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">{key}:</span>
                <span className="text-gray-800 dark:text-gray-300">
                  {setting.updatedAt 
                    ? new Date(setting.updatedAt).toLocaleString('ar-SA')
                    : 'لم يتم التحديث'
                  }
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-4">
          <button
            onClick={fetchSettings}
            disabled={isLoading}
            className="flex items-center gap-2 px-4 py-2 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            تحديث
          </button>
        </div>

        <button
          onClick={handleSave}
          disabled={isSaving || isLoading}
          className="flex items-center gap-2 px-6 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded-lg hover:bg-blue-700 dark:hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Save className="w-4 h-4" />
          {isSaving ? 'جاري الحفظ...' : 'حفظ الإعدادات'}
        </button>
      </div>
    </div>
  );
}
