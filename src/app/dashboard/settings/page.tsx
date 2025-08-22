'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { 
  User, 
  Mail, 
  Lock, 
  Bell, 
  Globe, 
  Eye, 
  EyeOff,
  Save,
  Trash2,
  Key,
  Shield,
  Download,
  Palette,
  Moon,
  Sun,
  Languages,
  AlertTriangle,
  Check,
  X,
  Copy,
  Terminal,
  BarChart2,
  Clock,
  ExternalLink,
  Activity,
  Server,
  HardDrive,
  Database,
  FileDown,
  Award,
  RefreshCw,
  CreditCard,
  Calendar,
  Zap,
  TrendingUp,
  UserCheck,
  Settings,
  Star,
  ChevronRight,
  Sparkles,
  Gift,
  Crown,
  History,
  LogOut,
  Monitor,
  Smartphone,
  Download as DownloadIcon,
  FileText,
  Archive
} from 'lucide-react';

interface UserProfile {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  country?: string;
}

interface UserPreferences {
  language: string;
  theme: string;
  emailNotifications: boolean;
  downloadNotifications: boolean;
  marketingEmails: boolean;
  autoDownload: boolean;
}

interface SecuritySettings {
  twoFactorEnabled: boolean;
  apiKeyVisible: boolean;
  sessionTimeout: number;
}

export default function SettingsPage() {
  const { data: session, update: updateSession } = useSession();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    email: '',
    phone: '',
    company: '',
    country: 'SA'
  });

  const [preferences, setPreferences] = useState<UserPreferences>({
    language: 'ar',
    theme: 'light',
    emailNotifications: true,
    downloadNotifications: true,
    marketingEmails: false,
    autoDownload: false
  });

  const [security, setSecurity] = useState<SecuritySettings>({
    twoFactorEnabled: false,
    apiKeyVisible: false,
    sessionTimeout: 30
  });

  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });

  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [username, setUsername] = useState('');
  const [apiUsage, setApiUsage] = useState<{
    currentMonth: {
      requests: number;
      downloads: number;
      errors: number;
      successRate: number;
      bandwidthUsed: number;
    };
    lastMonth: {
      requests: number;
      downloads: number;
      errors: number;
    };
    totalLifetime: {
      requests: number;
      downloads: number;
      errors: number;
    };
    quotas: {
      monthlyRequests: number;
      monthlyDownloads: number;
      monthlyBandwidth: number;
    };
    recentActivity: Array<{
      date: string;
      endpoint: string;
      status: number;
      responseTime: number;
    }>;
  }>({
    currentMonth: {
      requests: 0,
      downloads: 0,
      errors: 0,
      successRate: 0,
      bandwidthUsed: 0,
    },
    lastMonth: {
      requests: 0,
      downloads: 0,
      errors: 0,
    },
    totalLifetime: {
      requests: 0,
      downloads: 0,
      errors: 0,
    },
    quotas: {
      monthlyRequests: 0,
      monthlyDownloads: 0,
      monthlyBandwidth: 0,
    },
    recentActivity: []
  });

  // Load profile data on component mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await fetch('/api/user/profile');
        if (response.ok) {
          const data = await response.json();
          setProfile({
            name: data.name || '',
            email: data.email || '',
            phone: data.phone || '',
            company: data.company || '',
            country: data.country || 'SA'
          });
          setUsername(data.username || '');
        }
      } catch (error) {
        console.error('Failed to load profile:', error);
      }
    };

    const loadPreferences = async () => {
      try {
        const response = await fetch('/api/user/preferences');
        if (response.ok) {
          const data = await response.json();
          setPreferences({
            language: data.language || 'ar',
            theme: data.theme || 'light',
            emailNotifications: data.emailNotifications ?? true,
            downloadNotifications: data.downloadNotifications ?? true,
            marketingEmails: data.marketingEmails ?? false,
            autoDownload: data.autoDownload ?? false
          });
        }
      } catch (error) {
        console.error('Failed to load preferences:', error);
      }
    };

    const loadApiKey = async () => {
      try {
        const response = await fetch('/api/user/api-key');
        if (response.ok) {
          const data = await response.json();
          setApiKey(data.data?.apiKey || '');
        }
      } catch (error) {
        console.error('Failed to load API key:', error);
      }
    };
    
    const loadApiUsage = async () => {
      try {
        const response = await fetch('/api/user/api-usage');
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            setApiUsage(result.data);
          }
        }
      } catch (error) {
        console.error('Failed to load API usage stats:', error);
      }
    };

    loadProfile();
    loadPreferences();
    loadApiKey();
    loadApiUsage();
  }, []);

  const handleProfileSave = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: profile.name,
          phone: profile.phone,
          company: profile.company,
          country: profile.country
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setSuccess('تم حفظ الملف الشخصي بنجاح');
        // Update session with new profile data
        if (session) {
          await updateSession({
            ...session,
            user: {
              ...session.user,
              name: profile.name
            }
          });
        }
      } else {
        setError(data.message || 'فشل في حفظ الملف الشخصي');
      }
    } catch (error) {
      console.error('Failed to save profile:', error);
      setError('فشل في حفظ الملف الشخصي');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async () => {
    if (passwords.new !== passwords.confirm) {
      setError('كلمات المرور الجديدة غير متطابقة');
      return;
    }
    
    if (passwords.new.length < 8) {
      setError('كلمة المرور يجب أن تكون 8 أحرف على الأقل');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch('/api/user/password', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          currentPassword: passwords.current,
          newPassword: passwords.new
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setPasswords({ current: '', new: '', confirm: '' });
        setSuccess('تم تغيير كلمة المرور بنجاح');
      } else {
        setError(data.message || 'فشل في تغيير كلمة المرور');
      }
    } catch (error) {
      console.error('Failed to change password:', error);
      setError('فشل في تغيير كلمة المرور');
    } finally {
      setLoading(false);
    }
  };

  const handlePreferencesSave = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch('/api/user/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(preferences)
      });

      const data = await response.json();
      
      if (response.ok) {
        setSuccess('تم حفظ التفضيلات بنجاح');
      } else {
        setError(data.message || 'فشل في حفظ التفضيلات');
      }
    } catch (error) {
      console.error('Failed to save preferences:', error);
      setError('فشل في حفظ التفضيلات');
    } finally {
      setLoading(false);
    }
  };

  const loadApiUsage = async () => {
    try {
      const response = await fetch('/api/user/api-usage');
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          setApiUsage(result.data);
        }
      }
    } catch (error) {
      console.error('Failed to load API usage stats:', error);
    }
  };

  const generateNewApiKey = async () => {
    const confirm = window.confirm('هل أنت متأكد من إنشاء مفتاح API جديد؟ سيؤدي هذا إلى إبطال المفتاح الحالي.');
    if (!confirm) return;

    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch('/api/user/api-key', {
        method: 'POST'
      });

      const data = await response.json();
      
                      if (response.ok && data.data?.apiKey) {
                        setApiKey(data.data.apiKey);
                        setSuccess('تم إنشاء مفتاح API جديد بنجاح! احتفظ به في مكان آمن - لن يمكنك رؤيته مرة أخرى.');
                        setShowApiKey(true); // Show the key immediately after generation
      } else {
        setError(data.message || 'فشل في إنشاء مفتاح API جديد');
      }
    } catch (error) {
      console.error('Failed to generate API key:', error);
      setError('فشل في إنشاء مفتاح API جديد');
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'لمحة عامة', icon: UserCheck },
    { id: 'profile', label: 'الملف الشخصي', icon: User },
    { id: 'security', label: 'الأمان', icon: Shield },
    { id: 'preferences', label: 'التفضيلات', icon: Bell },
    { id: 'api', label: 'إعدادات API', icon: Key },
    { id: 'billing', label: 'الفوترة والاشتراك', icon: CreditCard },
    { id: 'data', label: 'البيانات والخصوصية', icon: Archive }
  ];

  return (
    <DashboardLayout>
      <div className="mx-auto" style={{ maxWidth: '100%' }}>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-accent-900 mb-2">الإعدادات</h1>
        <p className="text-accent-600">
          إدارة حسابك وتخصيص تجربتك
        </p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <div className="lg:w-64 flex-shrink-0">
          <div className="bg-white rounded-lg border border-accent-200 overflow-hidden">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full flex items-center space-x-3 space-x-reverse px-4 py-3 text-sm font-medium transition-colors border-b border-accent-100 last:border-b-0 ${
                    activeTab === tab.id
                      ? 'bg-primary-50 text-primary-700 border-r-2 border-r-primary-500'
                      : 'text-accent-700 hover:bg-accent-50'
                  }`}
                >
                  <Icon size={18} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1">
          {/* Error/Success Messages */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center space-x-3 space-x-reverse">
              <X size={20} className="text-red-500 flex-shrink-0" />
              <span className="text-red-700">{error}</span>
            </div>
          )}
          {success && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center space-x-3 space-x-reverse">
              <Check size={20} className="text-green-500 flex-shrink-0" />
              <span className="text-green-700">{success}</span>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Account Status Card */}
              <div className="bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl p-6 text-white relative overflow-hidden">
                <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-2xl font-bold mb-1">مرحباً، {profile.name || 'مستخدم جديد'}</h2>
                      <p className="text-primary-100">حسابك نشط ويعمل بشكل ممتاز</p>
                    </div>
                    <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                      <UserCheck size={32} className="text-white" />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                    <div className="bg-white/10 rounded-lg p-4">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Star className="text-yellow-300" size={18} />
                        <span className="text-sm">الخطة الحالية</span>
                      </div>
                      <p className="text-lg font-semibold mt-1">خطة مجانية</p>
                    </div>
                    
                    <div className="bg-white/10 rounded-lg p-4">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <TrendingUp className="text-green-300" size={18} />
                        <span className="text-sm">طلبات API</span>
                      </div>
                      <p className="text-lg font-semibold mt-1">{apiUsage.currentMonth.requests.toLocaleString()}</p>
                    </div>
                    
                    <div className="bg-white/10 rounded-lg p-4">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <Calendar className="text-blue-300" size={18} />
                        <span className="text-sm">عضو منذ</span>
                      </div>
                      <p className="text-lg font-semibold mt-1">أكتوبر 2024</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <h3 className="text-lg font-semibold text-accent-900 mb-4">إجراءات سريعة</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <button 
                    onClick={() => setActiveTab('api')}
                    className="p-4 border border-accent-200 rounded-lg hover:bg-accent-50 transition-colors text-right group"
                  >
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                        <Key size={18} className="text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-accent-900">إنشاء مفتاح API</h4>
                        <p className="text-sm text-accent-600">ابدأ استخدام واجهة API</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-accent-400 mt-2" />
                  </button>
                  
                  <button 
                    onClick={() => setActiveTab('profile')}
                    className="p-4 border border-accent-200 rounded-lg hover:bg-accent-50 transition-colors text-right group"
                  >
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center group-hover:bg-green-200 transition-colors">
                        <User size={18} className="text-green-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-accent-900">تحديث الملف الشخصي</h4>
                        <p className="text-sm text-accent-600">إدارة معلوماتك</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-accent-400 mt-2" />
                  </button>
                  
                  <button 
                    onClick={() => setActiveTab('billing')}
                    className="p-4 border border-accent-200 rounded-lg hover:bg-accent-50 transition-colors text-right group"
                  >
                    <div className="flex items-center space-x-3 space-x-reverse">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                        <Crown size={18} className="text-purple-600" />
                      </div>
                      <div>
                        <h4 className="font-medium text-accent-900">ترقية الخطة</h4>
                        <p className="text-sm text-accent-600">المزيد من المميزات</p>
                      </div>
                    </div>
                    <ChevronRight size={16} className="text-accent-400 mt-2" />
                  </button>
                </div>
              </div>

              {/* Account Statistics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg border border-accent-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-accent-900">إحصائيات الحساب</h3>
                    <Activity size={20} className="text-accent-500" />
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-accent-600">إجمالي طلبات API</span>
                      <span className="font-semibold text-accent-900">{apiUsage.totalLifetime.requests.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-accent-600">ملفات تم تحميلها</span>
                      <span className="font-semibold text-accent-900">{apiUsage.totalLifetime.downloads.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-accent-600">معدل النجاح</span>
                      <span className="font-semibold text-green-600">{apiUsage.currentMonth.successRate.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>
                
                <div className="bg-white rounded-lg border border-accent-200 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-accent-900">الأمان</h3>
                    <Shield size={20} className="text-accent-500" />
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-accent-600">كلمة المرور</span>
                      <span className="text-green-600 flex items-center space-x-1 space-x-reverse">
                        <Check size={16} />
                        <span>آمنة</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-accent-600">المصادقة الثنائية</span>
                      <span className={`flex items-center space-x-1 space-x-reverse ${
                        security.twoFactorEnabled ? 'text-green-600' : 'text-yellow-600'
                      }`}>
                        {security.twoFactorEnabled ? <Check size={16} /> : <AlertTriangle size={16} />}
                        <span>{security.twoFactorEnabled ? 'مفعّلة' : 'غير مفعّلة'}</span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-accent-600">مفتاح API</span>
                      <span className={`flex items-center space-x-1 space-x-reverse ${
                        apiKey ? 'text-green-600' : 'text-accent-500'
                      }`}>
                        {apiKey ? <Check size={16} /> : <X size={16} />}
                        <span>{apiKey ? 'تم إنشاؤه' : 'لم يتم إنشاؤه'}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="bg-white rounded-lg border border-accent-200 p-6">
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-accent-900 mb-2">الملف الشخصي</h2>
                <p className="text-sm text-accent-600">إدارة معلوماتك الشخصية</p>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      الاسم الكامل
                    </label>
                    <div className="relative">
                      <User size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400" />
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                        className="w-full pr-10 pl-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="أدخل اسمك الكامل"
                      />
                    </div>
                  </div>

                  {username && (
                    <div>
                      <label className="block text-sm font-medium text-accent-700 mb-2">
                        اسم المستخدم
                      </label>
                      <div className="relative">
                        <User size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400" />
                        <input
                          type="text"
                          value={username}
                          readOnly
                          className="w-full pr-10 pl-4 py-3 border border-accent-200 rounded-lg bg-accent-50 text-accent-600 cursor-not-allowed"
                        />
                      </div>
                      <p className="text-xs text-accent-500 mt-1">لا يمكن تغيير اسم المستخدم</p>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      البريد الإلكتروني
                    </label>
                    <div className="relative">
                      <Mail size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400" />
                      <input
                        type="email"
                        value={profile.email}
                        readOnly
                        className="w-full pr-10 pl-4 py-3 border border-accent-200 rounded-lg bg-accent-50 text-accent-600 cursor-not-allowed"
                      />
                    </div>
                    <p className="text-xs text-accent-500 mt-1">لا يمكن تغيير البريد الإلكتروني</p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      رقم الهاتف (اختياري)
                    </label>
                    <input
                      type="tel"
                      value={profile.phone}
                      onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                      className="w-full px-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="+966 5xxxxxxxx"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      الشركة (اختياري)
                    </label>
                    <input
                      type="text"
                      value={profile.company}
                      onChange={(e) => setProfile({ ...profile, company: e.target.value })}
                      className="w-full px-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="اسم الشركة"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      البلد
                    </label>
                    <select
                      value={profile.country}
                      onChange={(e) => setProfile({ ...profile, country: e.target.value })}
                      className="w-full px-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    >
                      <option value="SA">المملكة العربية السعودية</option>
                      <option value="AE">الإمارات العربية المتحدة</option>
                      <option value="KW">الكويت</option>
                      <option value="QA">قطر</option>
                      <option value="BH">البحرين</option>
                      <option value="OM">عمان</option>
                      <option value="JO">الأردن</option>
                      <option value="LB">لبنان</option>
                      <option value="EG">مصر</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={handleProfileSave}
                    disabled={loading}
                    className="flex items-center space-x-2 space-x-reverse px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Save size={18} />
                    <span>{loading ? 'جاري الحفظ...' : 'حفظ التغييرات'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              {/* Change Password */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-accent-900 mb-2">تغيير كلمة المرور</h2>
                  <p className="text-sm text-accent-600">قم بتحديث كلمة المرور لحسابك</p>
                </div>

                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      كلمة المرور الحالية
                    </label>
                    <div className="relative">
                      <Lock size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400" />
                      <input
                        type="password"
                        value={passwords.current}
                        onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                        className="w-full pr-10 pl-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      كلمة المرور الجديدة
                    </label>
                    <div className="relative">
                      <Lock size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400" />
                      <input
                        type="password"
                        value={passwords.new}
                        onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                        className="w-full pr-10 pl-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      تأكيد كلمة المرور الجديدة
                    </label>
                    <div className="relative">
                      <Lock size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400" />
                      <input
                        type="password"
                        value={passwords.confirm}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                        className="w-full pr-10 pl-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  <button
                    onClick={handlePasswordChange}
                    disabled={loading || !passwords.current || !passwords.new || !passwords.confirm}
                    className="flex items-center space-x-2 space-x-reverse px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Save size={18} />
                    <span>{loading ? 'جاري التغيير...' : 'تغيير كلمة المرور'}</span>
                  </button>
                </div>
              </div>

              {/* Two Factor Authentication */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-accent-900 mb-2">المصادقة الثنائية</h2>
                  <p className="text-sm text-accent-600">أضف طبقة حماية إضافية لحسابك</p>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-medium text-accent-900">تفعيل المصادقة الثنائية</h3>
                    <p className="text-xs text-accent-600 mt-1">
                      يتطلب رمز إضافي عند تسجيل الدخول
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={security.twoFactorEnabled}
                      onChange={(e) => setSecurity({ ...security, twoFactorEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="bg-white rounded-lg border border-accent-200 p-6">
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-accent-900 mb-2">التفضيلات</h2>
                <p className="text-sm text-accent-600">تخصيص تجربتك في استخدام النظام</p>
              </div>

              <div className="space-y-8">
                {/* Language & Theme */}
                <div>
                  <h3 className="text-md font-medium text-accent-900 mb-4">المظهر واللغة</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-accent-700 mb-2">
                        اللغة
                      </label>
                      <div className="relative">
                        <Languages size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400" />
                        <select
                          value={preferences.language}
                          onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                          className="w-full pr-10 pl-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        >
                          <option value="ar">العربية</option>
                          <option value="en">English</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-accent-700 mb-2">
                        المظهر
                      </label>
                      <div className="relative">
                        <Palette size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400" />
                        <select
                          value={preferences.theme}
                          onChange={(e) => setPreferences({ ...preferences, theme: e.target.value })}
                          className="w-full pr-10 pl-4 py-3 border border-accent-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        >
                          <option value="light">فاتح</option>
                          <option value="dark">داكن</option>
                          <option value="auto">تلقائي</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Notifications */}
                <div>
                  <h3 className="text-md font-medium text-accent-900 mb-4">الإشعارات</h3>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-accent-900">إشعارات البريد الإلكتروني</h4>
                        <p className="text-xs text-accent-600 mt-1">تلقي إشعارات عامة عبر البريد الإلكتروني</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={preferences.emailNotifications}
                          onChange={(e) => setPreferences({ ...preferences, emailNotifications: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-accent-900">إشعارات التحميل</h4>
                        <p className="text-xs text-accent-600 mt-1">إشعار عند اكتمال التحميل</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={preferences.downloadNotifications}
                          onChange={(e) => setPreferences({ ...preferences, downloadNotifications: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-accent-900">الرسائل التسويقية</h4>
                        <p className="text-xs text-accent-600 mt-1">عروض خاصة وتحديثات المنتج</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={preferences.marketingEmails}
                          onChange={(e) => setPreferences({ ...preferences, marketingEmails: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* Download Settings */}
                <div>
                  <h3 className="text-md font-medium text-accent-900 mb-4">إعدادات التحميل</h3>
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-accent-900">التحميل التلقائي</h4>
                      <p className="text-xs text-accent-600 mt-1">بدء التحميل فور تأكيد الطلب</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={preferences.autoDownload}
                        onChange={(e) => setPreferences({ ...preferences, autoDownload: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={handlePreferencesSave}
                    disabled={loading}
                    className="flex items-center space-x-2 space-x-reverse px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Save size={18} />
                    <span>{loading ? 'جاري الحفظ...' : 'حفظ التغييرات'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'api' && (
            <div className="space-y-6">
              {/* API Key */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-accent-900 mb-2">مفتاح API</h2>
                  <p className="text-sm text-accent-600">استخدم هذا المفتاح للوصول إلى خدماتنا عبر API</p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-accent-700 mb-2">
                      مفتاح API الخاص بك
                    </label>
                    <div className="flex space-x-2 space-x-reverse">
                      <div className="relative flex-1">
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-primary-100 text-primary-600 rounded">
                          <Key size={14} />
                        </div>
                        <input
                          type="text"
                          value={apiKey || 'لم يتم إنشاء مفتاح API بعد'}
                          readOnly
                          className="w-full pr-10 pl-12 py-3 border border-accent-300 rounded-lg bg-accent-50 text-accent-900 font-mono text-sm"
                          placeholder="dms_••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••"
                        />
                        {apiKey && apiKey.includes('•') && (
                          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-accent-500 text-xs">
                            مخفي
                          </div>
                        )}
                      </div>
                      {apiKey && !apiKey.includes('•') && (
                        <button
                          onClick={() => {
                            navigator.clipboard.writeText(apiKey);
                            setSuccess('تم نسخ مفتاح API بنجاح');
                            setTimeout(() => setSuccess(''), 3000);
                          }}
                          className="px-4 py-3 border border-accent-300 text-accent-700 rounded-lg hover:bg-accent-50 transition-colors flex items-center space-x-2 space-x-reverse"
                        >
                          <Copy size={16} />
                          <span>نسخ</span>
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-accent-500 mt-2">
                      {apiKey && apiKey.includes('•') ? 
                        'لأسباب أمنية، يظهر مفتاح API في صيغة مخفية. يمكنك رؤية المفتاح الكامل عند إنشاء مفتاح جديد' : 
                        'احتفظ بهذا المفتاح آمناً ولا تشاركه مع أحد'
                      }
                    </p>
                  </div>
                  
                  <div className="bg-accent-50 p-4 rounded-lg border border-accent-200">
                    <div className="flex items-start space-x-3 space-x-reverse">
                      <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                        <Terminal size={16} className="text-primary-600" />
                      </div>
                      <div>
                        <h3 className="font-medium text-accent-900 mb-1">استخدام API</h3>
                        <p className="text-sm text-accent-600 mb-3">للوصول إلى واجهة API، استخدم المفتاح الخاص بك في رأس الطلب كما يلي:</p>
                        
                        <div className="bg-accent-900 text-accent-100 rounded p-3 mb-2 overflow-x-auto font-mono text-sm">
                          Authorization: Bearer {apiKey && !apiKey.includes('•') ? apiKey : 'dms_your_actual_api_key_here'}
                        </div>
                        
                        <a href="/docs/api" className="text-sm text-primary-600 hover:text-primary-700 flex items-center space-x-1 space-x-reverse mt-2">
                          <span>عرض وثائق API الكاملة</span>
                          <ExternalLink size={14} />
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="flex space-x-3 space-x-reverse">
                    <button
                      onClick={generateNewApiKey}
                      disabled={loading}
                      className="flex items-center space-x-2 space-x-reverse px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <RefreshCw size={16} />
                      <span>{loading ? 'جاري الإنشاء...' : 'إنشاء مفتاح جديد'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* API Usage */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6 flex justify-between items-center">
                  <div>
                    <h2 className="text-lg font-semibold text-accent-900 mb-2">استخدام API</h2>
                    <p className="text-sm text-accent-600">إحصائيات استخدامك لخدمات API</p>
                  </div>
                  <button 
                    onClick={loadApiUsage}
                    className="p-2 rounded-full hover:bg-accent-100 text-accent-500 hover:text-accent-700"
                    title="تحديث البيانات"
                  >
                    <RefreshCw size={18} />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="text-center bg-accent-50 p-4 rounded-lg border border-accent-100">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Server size={22} className="text-blue-600" />
                    </div>
                    <p className="text-3xl font-bold text-accent-900">{apiUsage.currentMonth.requests.toLocaleString()}</p>
                    <p className="text-sm text-accent-600">طلبات API هذا الشهر</p>
                    <div className="text-xs text-accent-500 mt-2">
                      <span className="inline-flex items-center bg-accent-200 px-2 py-1 rounded">
                        <Activity size={12} className="ml-1" />
                        {((apiUsage.currentMonth.requests / apiUsage.quotas.monthlyRequests) * 100).toFixed(1)}% من الحد المسموح
                      </span>
                    </div>
                  </div>

                  <div className="text-center bg-accent-50 p-4 rounded-lg border border-accent-100">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <FileDown size={22} className="text-green-600" />
                    </div>
                    <p className="text-3xl font-bold text-accent-900">{apiUsage.currentMonth.downloads.toLocaleString()}</p>
                    <p className="text-sm text-accent-600">ملفات تم تحميلها</p>
                    <div className="text-xs text-accent-500 mt-2">
                      <span className="inline-flex items-center bg-accent-200 px-2 py-1 rounded">
                        <Award size={12} className="ml-1" />
                        {((apiUsage.currentMonth.downloads / apiUsage.currentMonth.requests) * 100).toFixed(1)}% معدل التحويل
                      </span>
                    </div>
                  </div>

                  <div className="text-center bg-accent-50 p-4 rounded-lg border border-accent-100">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <AlertTriangle size={22} className="text-red-600" />
                    </div>
                    <p className="text-3xl font-bold text-accent-900">{apiUsage.currentMonth.errors.toLocaleString()}</p>
                    <p className="text-sm text-accent-600">طلبات فاشلة</p>
                    <div className="text-xs text-accent-500 mt-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded ${apiUsage.currentMonth.successRate > 99 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        <Check size={12} className="ml-1" />
                        {apiUsage.currentMonth.successRate.toFixed(2)}% معدل النجاح
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Monthly Usage Progress */}
                <div className="mb-8">
                  <h3 className="text-md font-medium text-accent-900 mb-4">الاستخدام الشهري</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span className="font-medium">الطلبات ({apiUsage.currentMonth.requests.toLocaleString()} / {apiUsage.quotas.monthlyRequests.toLocaleString()})</span>
                        <span>{Math.floor((apiUsage.currentMonth.requests / apiUsage.quotas.monthlyRequests) * 100)}%</span>
                      </div>
                      <div className="w-full bg-accent-200 rounded-full h-2.5">
                        <div 
                          className="bg-blue-600 h-2.5 rounded-full" 
                          style={{ width: `${Math.min(100, (apiUsage.currentMonth.requests / apiUsage.quotas.monthlyRequests) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span className="font-medium">التحميلات ({apiUsage.currentMonth.downloads.toLocaleString()} / {apiUsage.quotas.monthlyDownloads.toLocaleString()})</span>
                        <span>{Math.floor((apiUsage.currentMonth.downloads / apiUsage.quotas.monthlyDownloads) * 100)}%</span>
                      </div>
                      <div className="w-full bg-accent-200 rounded-full h-2.5">
                        <div 
                          className="bg-green-600 h-2.5 rounded-full" 
                          style={{ width: `${Math.min(100, (apiUsage.currentMonth.downloads / apiUsage.quotas.monthlyDownloads) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                    
                    <div>
                      <div className="flex justify-between mb-1 text-sm">
                        <span className="font-medium">سعة النقل ({apiUsage.currentMonth.bandwidthUsed.toLocaleString()} / {apiUsage.quotas.monthlyBandwidth.toLocaleString()} ميجابايت)</span>
                        <span>{Math.floor((apiUsage.currentMonth.bandwidthUsed / apiUsage.quotas.monthlyBandwidth) * 100)}%</span>
                      </div>
                      <div className="w-full bg-accent-200 rounded-full h-2.5">
                        <div 
                          className="bg-orange-500 h-2.5 rounded-full" 
                          style={{ width: `${Math.min(100, (apiUsage.currentMonth.bandwidthUsed / apiUsage.quotas.monthlyBandwidth) * 100)}%` }}
                        ></div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Recent Activity */}
                <div>
                  <h3 className="text-md font-medium text-accent-900 mb-4">النشاط الأخير</h3>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-accent-200">
                      <thead className="bg-accent-50">
                        <tr>
                          <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-accent-700 uppercase tracking-wider">الوقت</th>
                          <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-accent-700 uppercase tracking-wider">واجهة API</th>
                          <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-accent-700 uppercase tracking-wider">الحالة</th>
                          <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-accent-700 uppercase tracking-wider">وقت الاستجابة</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-accent-200">
                        {apiUsage.recentActivity && apiUsage.recentActivity.map((activity, index) => (
                          <tr key={index} className="hover:bg-accent-50">
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-accent-700">
                              <div className="flex items-center">
                                <Clock size={14} className="ml-1 text-accent-400" />
                                {new Date(activity.date).toLocaleString('ar-SA', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                  hour12: true
                                })}
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-accent-900 font-mono">
                              {activity.endpoint}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${activity.status >= 400 ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'}`}>
                                {activity.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-accent-700">
                              {activity.responseTime} مللي ثانية
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="space-y-6">
              {/* Current Plan */}
              <div className="bg-gradient-to-br from-purple-500 to-purple-700 rounded-xl p-6 text-white relative overflow-hidden">
                <div className="absolute inset-0 bg-white/10 backdrop-blur-sm"></div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h2 className="text-2xl font-bold mb-2">الخطة الحالية</h2>
                      <p className="text-purple-100">إدارة اشتراكك وطرق الدفع</p>
                    </div>
                    <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                      <Crown size={32} className="text-white" />
                    </div>
                  </div>
                  
                  <div className="bg-white/10 rounded-lg p-4 mb-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-bold">خطة مجانية</h3>
                        <p className="text-purple-100 text-sm">حتى 1,000 طلب API شهرياً</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-bold">مجاني</p>
                        <p className="text-purple-100 text-sm">للأبد</p>
                      </div>
                    </div>
                  </div>
                  
                  <button className="w-full bg-white text-purple-700 font-semibold py-3 px-6 rounded-lg hover:bg-white/90 transition-colors">
                    ترقية إلى خطة مدفوعة
                  </button>
                </div>
              </div>

              {/* Available Plans */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-accent-900 mb-2">الخطط المتاحة</h3>
                  <p className="text-sm text-accent-600">اختر الخطة التي تناسب احتياجاتك</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {/* Free Plan */}
                  <div className="border border-accent-200 rounded-lg p-6 bg-accent-50">
                    <div className="text-center mb-4">
                      <h4 className="text-lg font-semibold text-accent-900">مجاني</h4>
                      <p className="text-3xl font-bold text-accent-900 my-2">0 ريال</p>
                      <p className="text-accent-600 text-sm">للأبد</p>
                    </div>
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>1,000 طلب API شهرياً</span>
                      </li>
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>100 تحميل شهرياً</span>
                      </li>
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>دعم المجتمع</span>
                      </li>
                    </ul>
                    <button className="w-full bg-accent-600 text-white py-2 px-4 rounded-lg opacity-50 cursor-not-allowed">
                      الخطة الحالية
                    </button>
                  </div>
                  
                  {/* Pro Plan */}
                  <div className="border-2 border-primary-500 rounded-lg p-6 bg-primary-50 relative">
                    <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                      <span className="bg-primary-500 text-white px-3 py-1 rounded-full text-xs font-semibold">
                        الأكثر شعبية
                      </span>
                    </div>
                    <div className="text-center mb-4">
                      <h4 className="text-lg font-semibold text-accent-900">احترافي</h4>
                      <p className="text-3xl font-bold text-accent-900 my-2">99 ريال</p>
                      <p className="text-accent-600 text-sm">شهرياً</p>
                    </div>
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>10,000 طلب API شهرياً</span>
                      </li>
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>1,000 تحميل شهرياً</span>
                      </li>
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>دعم ذو أولوية</span>
                      </li>
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>تحليلات متقدمة</span>
                      </li>
                    </ul>
                    <button className="w-full bg-primary-500 text-white py-2 px-4 rounded-lg hover:bg-primary-600 transition-colors">
                      ترقية الآن
                    </button>
                  </div>
                  
                  {/* Enterprise Plan */}
                  <div className="border border-accent-200 rounded-lg p-6">
                    <div className="text-center mb-4">
                      <h4 className="text-lg font-semibold text-accent-900">مؤسسي</h4>
                      <p className="text-3xl font-bold text-accent-900 my-2">299 ريال</p>
                      <p className="text-accent-600 text-sm">شهرياً</p>
                    </div>
                    <ul className="space-y-3 mb-6">
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>50,000 طلب API شهرياً</span>
                      </li>
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>5,000 تحميل شهرياً</span>
                      </li>
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>دعم مخصص 24/7</span>
                      </li>
                      <li className="flex items-center space-x-2 space-x-reverse text-sm">
                        <Check size={16} className="text-green-500" />
                        <span>SLA مضمون</span>
                      </li>
                    </ul>
                    <button className="w-full bg-accent-600 text-white py-2 px-4 rounded-lg hover:bg-accent-700 transition-colors">
                      تواصل معنا
                    </button>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-accent-900 mb-2">طرق الدفع</h3>
                  <p className="text-sm text-accent-600">إدارة طرق الدفع المحفوظة</p>
                </div>
                
                <div className="bg-accent-50 border-2 border-dashed border-accent-300 rounded-lg p-8 text-center">
                  <CreditCard size={48} className="text-accent-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-accent-900 mb-2">لا توجد طرق دفع محفوظة</h4>
                  <p className="text-accent-600 mb-4">أضف بطاقة ائتمان أو حساب بنكي لتسهيل عمليات الدفع</p>
                  <button className="bg-primary-500 text-white px-6 py-2 rounded-lg hover:bg-primary-600 transition-colors">
                    إضافة طريقة دفع
                  </button>
                </div>
              </div>

              {/* Billing History */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-accent-900 mb-2">سجل الفواتير</h3>
                  <p className="text-sm text-accent-600">عرض وتحميل فواتيرك السابقة</p>
                </div>
                
                <div className="bg-accent-50 border-2 border-dashed border-accent-300 rounded-lg p-8 text-center">
                  <FileText size={48} className="text-accent-400 mx-auto mb-4" />
                  <h4 className="text-lg font-medium text-accent-900 mb-2">لا توجد فواتير</h4>
                  <p className="text-accent-600">ستظهر فواتيرك هنا بعد الترقية إلى خطة مدفوعة</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'data' && (
            <div className="space-y-6">
              {/* Data Export */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-accent-900 mb-2">تصدير البيانات</h2>
                  <p className="text-sm text-accent-600">احصل على نسخة من بياناتك الشخصية</p>
                </div>
                
                <div className="space-y-4">
                  <div className="border border-accent-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <User size={18} className="text-blue-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-accent-900">بيانات الملف الشخصي</h4>
                          <p className="text-sm text-accent-600">الاسم، البريد الإلكتروني، والمعلومات الأساسية</p>
                        </div>
                      </div>
                      <button className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors text-sm">
                        تصدير
                      </button>
                    </div>
                  </div>
                  
                  <div className="border border-accent-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                          <Activity size={18} className="text-green-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-accent-900">سجل النشاط</h4>
                          <p className="text-sm text-accent-600">تاريخ طلبات API والتحميلات</p>
                        </div>
                      </div>
                      <button className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors text-sm">
                        تصدير
                      </button>
                    </div>
                  </div>
                  
                  <div className="border border-accent-200 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <Settings size={18} className="text-purple-600" />
                        </div>
                        <div>
                          <h4 className="font-medium text-accent-900">الإعدادات والتفضيلات</h4>
                          <p className="text-sm text-accent-600">كامل إعداداتك الشخصية</p>
                        </div>
                      </div>
                      <button className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors text-sm">
                        تصدير
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start space-x-3 space-x-reverse">
                    <div className="w-6 h-6 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Sparkles size={14} className="text-blue-600" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-blue-900 mb-1">تصدير شامل</h4>
                      <p className="text-sm text-blue-700 mb-3">احصل على نسخة كاملة من جميع بياناتك في ملف واحد</p>
                      <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm">
                        طلب التصدير الشامل
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Privacy Settings */}
              <div className="bg-white rounded-lg border border-accent-200 p-6">
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-accent-900 mb-2">إعدادات الخصوصية</h2>
                  <p className="text-sm text-accent-600">تحكم في كيفية استخدام بياناتك</p>
                </div>
                
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-accent-900">تحليل الاستخدام</h4>
                      <p className="text-xs text-accent-600 mt-1">مساعدتنا في تحسين الخدمة من خلال بيانات الاستخدام المجهولة</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-accent-900">الإعلانات المخصصة</h4>
                      <p className="text-xs text-accent-600 mt-1">عرض إعلانات مخصصة بناءً على اهتماماتك</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-medium text-accent-900">مشاركة البيانات</h4>
                      <p className="text-xs text-accent-600 mt-1">مشاركة البيانات مع شركاء موثوقين لتحسين التجربة</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Account Actions */}
              <div className="bg-white rounded-lg border border-red-200 p-6">
                <div className="mb-6">
                  <h2 className="text-lg font-semibold text-red-600 mb-2">إجراءات الحساب</h2>
                  <p className="text-sm text-accent-600">إجراءات حساسة ولا يمكن التراجع عنها</p>
                </div>
                
                <div className="space-y-4">
                  <div className="border border-red-200 rounded-lg p-4 bg-red-50">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-red-900">حذف جميع البيانات</h4>
                        <p className="text-xs text-red-700 mt-1">حذف جميع بياناتك نهائياً من خوادمنا</p>
                      </div>
                      <button className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm">
                        حذف البيانات
                      </button>
                    </div>
                  </div>
                  
                  <div className="border border-red-200 rounded-lg p-4 bg-red-50">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-medium text-red-900">حذف الحساب</h4>
                        <p className="text-xs text-red-700 mt-1">إغلاق حسابك نهائياً وحذف جميع البيانات المرتبطة</p>
                      </div>
                      <button className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm">
                        حذف الحساب
                      </button>
                    </div>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <AlertTriangle size={16} className="text-yellow-600" />
                    <p className="text-xs text-yellow-800">
                      <strong>تحذير:</strong> هذه الإجراءات نهائية ولا يمكن التراجع عنها. تأكد من تصدير بياناتك أولاً.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </DashboardLayout>
  );
}
