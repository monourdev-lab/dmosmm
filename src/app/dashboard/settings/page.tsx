'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { ThemeSelector } from '@/components/ui/ThemeSelector';
import ExtensionTokenManager from '@/components/dashboard/ExtensionTokenManager';
import { AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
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
  const router = useRouter();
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

  // Enhanced security states
  const [securitySettings, setSecuritySettings] = useState({
    sessionTimeout: 30,
    suspiciousActivityMonitoring: true,
    securityNotifications: true,
    loginNotifications: true,
    apiKeyVisible: false,
    twoFactorEnabled: false,
    lastPasswordChange: null as string | null,
    accountCreated: null as string | null
  });

  const [twoFactorSetup, setTwoFactorSetup] = useState({
    isSetupMode: false,
    qrCode: '',
    secret: '',
    verificationCode: '',
    backupCodes: [] as string[],
    showBackupCodes: false
  });

  const [sessionManagement, setSessionManagement] = useState({
    activeSessions: [] as Array<{
      id: string;
      device: string;
      browser: string;
      location: string;
      lastActivity: string;
      current: boolean;
      ipAddress: string;
    }>,
    loading: false
  });

  const [loginHistoryData, setLoginHistoryData] = useState({
    history: [] as Array<{
      id: string;
      device: string;
      location: string;
      browser: string;
      timestamp: string;
      ipAddress: string;
      status: 'success' | 'failed' | 'suspicious';
      failureReason?: string;
    }>,
    totalAttempts: 0,
    suspiciousAttempts: 0,
    failedAttempts: 0,
    loading: false
  });

  const [passwordRequirements, setPasswordRequirements] = useState({
    minLength: false,
    hasUppercase: false,
    hasLowercase: false,
    hasNumber: false,
    hasSpecialChar: false
  });

  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [username, setUsername] = useState('');
  const [userPlan, setUserPlan] = useState('free'); // free, pro, enterprise, vip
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

  // Advanced state management
  const [loginHistory, setLoginHistory] = useState<Array<{
    id: string;
    device: string;
    location: string;
    browser: string;
    timestamp: string;
    ipAddress: string;
    status: 'success' | 'failed' | 'suspicious';
  }>>([]);
  
  const [activeSessions, setActiveSessions] = useState<Array<{
    id: string;
    device: string;
    browser: string;
    location: string;
    lastActivity: string;
    current: boolean;
  }>>([]);
  
  const [webhooks, setWebhooks] = useState<Array<{
    id: string;
    url: string;
    events: string[];
    enabled: boolean;
    lastTriggered?: string;
    status: 'active' | 'failed' | 'pending';
  }>>([]);
  
  const [downloadPreferences, setDownloadPreferences] = useState({
    defaultQuality: 'high',
    preferredFormats: ['jpg', 'png'],
    maxFileSize: 50, // MB
    autoRetry: true,
    retryAttempts: 3,
    downloadTimeout: 300, // seconds
    parallelDownloads: 3,
    bandwidthLimit: 0, // 0 = unlimited
    compressionEnabled: false,
    metadataExtraction: true
  });
  
  const [advancedPreferences, setAdvancedPreferences] = useState({
    debugMode: false,
    betaFeatures: false,
    analyticsEnabled: true,
    cacheEnabled: true,
    previewEnabled: true,
    keyboardShortcuts: true,
    animationsEnabled: true,
    soundEnabled: false,
    autoSaveEnabled: true,
    collaborationEnabled: false
  });
  
  const [notificationSettings, setNotificationSettings] = useState({
    email: {
      enabled: true,
      frequency: 'immediate', // immediate, daily, weekly
      types: ['downloads', 'security', 'billing', 'system']
    },
    push: {
      enabled: false,
      frequency: 'immediate',
      types: ['downloads', 'security']
    },
    sms: {
      enabled: false,
      number: '',
      types: ['security']
    },
    inApp: {
      enabled: true,
      types: ['all']
    }
  });

  const tabs = [
    { id: 'overview', label: 'لمحة عامة', icon: UserCheck },
    { id: 'profile', label: 'الملف الشخصي', icon: User },
    { id: 'security', label: 'الأمان المتقدم', icon: Shield },
    { id: 'preferences', label: 'التفضيلات المتقدمة', icon: Settings },
    { id: 'downloads', label: 'إعدادات التحميل', icon: Download },
    { id: 'notifications', label: 'إدارة الإشعارات', icon: Bell },
    { id: 'extension', label: 'إضافة المتصفح', icon: Monitor },
    { id: 'api', label: 'API والتحليلات', icon: Key },
    { id: 'integrations', label: 'التكاملات', icon: Zap },
    { id: 'billing', label: 'الفوترة والاشتراك', icon: CreditCard },
    { id: 'data', label: 'البيانات والخصوصية', icon: Archive },
    { id: 'support', label: 'الدعم والمساعدة', icon: Activity }
  ];

  // Check URL parameters for direct tab navigation
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (tabParam && tabs.some(tab => tab.id === tabParam)) {
      setActiveTab(tabParam);
    }
  }, []);

  // Load functions accessible globally
  const loadActiveSessions = async () => {
    try {
      setSessionManagement(prev => ({ ...prev, loading: true }));
      const response = await fetch('/api/user/security/sessions');
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.data) {
          setSessionManagement(prev => ({
            ...prev,
            activeSessions: result.data.sessions,
            loading: false
          }));
        }
      }
    } catch (error) {
      console.error('Failed to load active sessions:', error);
      setSessionManagement(prev => ({ ...prev, loading: false }));
    }
  };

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

    const loadUserPlan = async () => {
      try {
        const response = await fetch('/api/user/subscription');
        if (response.ok) {
          const data = await response.json();
          setUserPlan(data.plan || 'free');
        }
      } catch (error) {
        console.error('Failed to load user plan:', error);
      }
    };

    const loadSecuritySettings = async () => {
      try {
        const response = await fetch('/api/user/security/settings');
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            setSecuritySettings(result.data);
            setSecurity(prev => ({
              ...prev,
              twoFactorEnabled: result.data.twoFactorEnabled,
              sessionTimeout: result.data.sessionTimeout,
              apiKeyVisible: result.data.apiKeyVisible
            }));
          }
        }
      } catch (error) {
        console.error('Failed to load security settings:', error);
      }
    };

    const loadLoginHistory = async () => {
      try {
        setLoginHistoryData(prev => ({ ...prev, loading: true }));
        const response = await fetch('/api/user/security/login-history');
        if (response.ok) {
          const result = await response.json();
          if (result.success && result.data) {
            setLoginHistoryData({
              history: result.data.history,
              totalAttempts: result.data.totalAttempts,
              suspiciousAttempts: result.data.suspiciousAttempts,
              failedAttempts: result.data.failedAttempts,
              loading: false
            });
          }
        }
      } catch (error) {
        console.error('Failed to load login history:', error);
        setLoginHistoryData(prev => ({ ...prev, loading: false }));
      }
    };

    loadProfile();
    loadPreferences();
    loadApiKey();
    loadApiUsage();
    loadUserPlan();
    loadSecuritySettings();
    loadActiveSessions();
    loadLoginHistory();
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

  // Enhanced security handlers
  const handleSecuritySettingsSave = async () => {
    setLoading(true);
    setError('');
    setSuccess('');
    
    try {
      const response = await fetch('/api/user/security/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(securitySettings)
      });

      const data = await response.json();
      
      if (response.ok) {
        setSuccess('تم حفظ إعدادات الأمان بنجاح');
      } else {
        setError(data.error || 'فشل في حفظ إعدادات الأمان');
      }
    } catch (error) {
      console.error('Failed to save security settings:', error);
      setError('فشل في حفظ إعدادات الأمان');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle2FA = async () => {
    if (!securitySettings.twoFactorEnabled) {
      // Start 2FA setup
      setLoading(true);
      try {
        const response = await fetch('/api/user/security/2fa', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ action: 'enable' })
        });

        const data = await response.json();
        
        if (response.ok && data.success) {
          setTwoFactorSetup({
            isSetupMode: true,
            qrCode: data.data.qrCode,
            secret: data.data.secret,
            verificationCode: '',
            backupCodes: [],
            showBackupCodes: false
          });
        } else {
          setError(data.error || 'فشل في بدء إعداد المصادقة الثنائية');
        }
      } catch (error) {
        console.error('Failed to start 2FA setup:', error);
        setError('فشل في بدء إعداد المصادقة الثنائية');
      } finally {
        setLoading(false);
      }
    } else {
      // Disable 2FA
      const password = prompt('أدخل كلمة المرور الحالية لإلغاء المصادقة الثنائية:');
      if (!password) return;

      setLoading(true);
      try {
        const response = await fetch('/api/user/security/2fa', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ action: 'disable', password })
        });

        const data = await response.json();
        
        if (response.ok && data.success) {
          setSecuritySettings(prev => ({ ...prev, twoFactorEnabled: false }));
          setSecurity(prev => ({ ...prev, twoFactorEnabled: false }));
          setSuccess('تم إلغاء المصادقة الثنائية بنجاح');
        } else {
          setError(data.error || 'فشل في إلغاء المصادقة الثنائية');
        }
      } catch (error) {
        console.error('Failed to disable 2FA:', error);
        setError('فشل في إلغاء المصادقة الثنائية');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleVerify2FA = async () => {
    if (!twoFactorSetup.verificationCode || twoFactorSetup.verificationCode.length !== 6) {
      setError('يرجى إدخال رمز التحقق المكون من 6 أرقام');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/user/security/2fa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          action: 'verify', 
          token: twoFactorSetup.verificationCode 
        })
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setSecuritySettings(prev => ({ ...prev, twoFactorEnabled: true }));
        setSecurity(prev => ({ ...prev, twoFactorEnabled: true }));
        setTwoFactorSetup(prev => ({
          ...prev,
          isSetupMode: false,
          backupCodes: data.data.backupCodes,
          showBackupCodes: true
        }));
        setSuccess('تم تفعيل المصادقة الثنائية بنجاح! احتفظ برموز الاسترداد في مكان آمن.');
      } else {
        setError(data.error || 'رمز التحقق غير صحيح');
      }
    } catch (error) {
      console.error('Failed to verify 2FA:', error);
      setError('فشل في التحقق من المصادقة الثنائية');
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerateBackupCodes = async () => {
    const confirm = window.confirm('هل أنت متأكد من تجديد رموز الاسترداد؟ ستصبح الرموز القديمة غير صالحة.');
    if (!confirm) return;

    setLoading(true);
    try {
      const response = await fetch('/api/user/security/2fa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'regenerate-codes' })
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setTwoFactorSetup(prev => ({
          ...prev,
          backupCodes: data.data.backupCodes,
          showBackupCodes: true
        }));
        setSuccess('تم تجديد رموز الاسترداد بنجاح');
      } else {
        setError(data.error || 'فشل في تجديد رموز الاسترداد');
      }
    } catch (error) {
      console.error('Failed to regenerate backup codes:', error);
      setError('فشل في تجديد رموز الاسترداد');
    } finally {
      setLoading(false);
    }
  };

  const handleTerminateSession = async (sessionId: string) => {
    const confirm = window.confirm('هل أنت متأكد من إنهاء هذه الجلسة؟');
    if (!confirm) return;

    try {
      const response = await fetch(`/api/user/security/sessions?sessionId=${sessionId}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setSessionManagement(prev => ({
          ...prev,
          activeSessions: prev.activeSessions.filter(s => s.id !== sessionId)
        }));
        setSuccess('تم إنهاء الجلسة بنجاح');
      } else {
        setError(data.error || 'فشل في إنهاء الجلسة');
      }
    } catch (error) {
      console.error('Failed to terminate session:', error);
      setError('فشل في إنهاء الجلسة');
    }
  };

  const handleTerminateAllSessions = async () => {
    const confirm = window.confirm('هل أنت متأكد من إنهاء جميع الجلسات الأخرى؟ ستحتاج إلى تسجيل الدخول مرة أخرى على الأجهزة الأخرى.');
    if (!confirm) return;

    try {
      const response = await fetch('/api/user/security/sessions?terminateAll=true', {
        method: 'DELETE'
      });

      const data = await response.json();
      
      if (response.ok && data.success) {
        setSessionManagement(prev => ({
          ...prev,
          activeSessions: prev.activeSessions.filter(s => s.current)
        }));
        setSuccess('تم إنهاء جميع الجلسات الأخرى بنجاح');
      } else {
        setError(data.error || 'فشل في إنهاء الجلسات');
      }
    } catch (error) {
      console.error('Failed to terminate all sessions:', error);
      setError('فشل في إنهاء الجلسات');
    }
  };

  // Password validation
  const validatePassword = (password: string) => {
    const requirements = {
      minLength: password.length >= 8,
      hasUppercase: /[A-Z]/.test(password),
      hasLowercase: /[a-z]/.test(password),
      hasNumber: /\d/.test(password),
      hasSpecialChar: /[!@#$%^&*(),.?":{}|<>]/.test(password)
    };
    setPasswordRequirements(requirements);
    return Object.values(requirements).every(req => req);
  };

  return (
    <DashboardLayout>
      <div className="mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen transition-colors duration-200" style={{ maxWidth: '100%' }}>
        <div className="p-6">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-accent-900 dark:text-white mb-2">الإعدادات</h1>
            <p className="text-accent-600 dark:text-gray-400">
              إدارة حسابك وتخصيص تجربتك
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* Sidebar */}
            <div className="lg:w-64 flex-shrink-0">
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isVipRequired = tab.id === 'api' && userPlan !== 'vip';
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full flex items-center justify-between px-4 py-3 text-sm font-medium transition-colors border-b border-accent-100 dark:border-gray-600 last:border-b-0 ${
                        activeTab === tab.id
                          ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 border-r-2 border-r-primary-500 dark:border-r-primary-400'
                          : 'text-accent-700 dark:text-gray-300 hover:bg-accent-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      <div className="flex items-center space-x-3 space-x-reverse">
                        <Icon size={18} />
                        <span>{tab.label}</span>
                      </div>
                      {tab.id === 'api' && (
                        <div className="flex items-center space-x-1 space-x-reverse">
                          <Crown size={14} className="text-yellow-500" />
                          <span className="bg-yellow-500 text-white text-xs px-1.5 py-0.5 rounded-full font-semibold">
                            VIP
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Content */}
            <div className="flex-1">
              {/* Error/Success Messages */}
              {error && (
                <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg flex items-center space-x-3 space-x-reverse">
                  <X size={20} className="text-red-500 dark:text-red-400 flex-shrink-0" />
                  <span className="text-red-700 dark:text-red-300">{error}</span>
                </div>
              )}
              {success && (
                <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg flex items-center space-x-3 space-x-reverse">
                  <Check size={20} className="text-green-500 dark:text-green-400 flex-shrink-0" />
                  <span className="text-green-700 dark:text-green-300">{success}</span>
                </div>
              )}

              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Account Status Card */}
                  <div className="bg-gradient-to-br from-primary-500 to-primary-700 dark:from-primary-600 dark:to-primary-800 rounded-xl p-6 text-white relative overflow-hidden shadow-lg">
                    <div className="absolute inset-0 bg-white/10 dark:bg-black/20 backdrop-blur-sm"></div>
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h2 className="text-2xl font-bold mb-1">مرحباً، {profile.name || 'مستخدم جديد'}</h2>
                          <p className="text-primary-100 dark:text-primary-200">حسابك نشط ويعمل بشكل ممتاز</p>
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
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6 shadow-sm">
                    <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-4">إجراءات سريعة</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <button 
                        onClick={() => setActiveTab('api')}
                        className="p-4 border border-accent-200 dark:border-gray-600 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors text-right group"
                      >
                        <div className="flex items-center space-x-3 space-x-reverse">
                          <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center group-hover:bg-blue-200 dark:group-hover:bg-blue-800/50 transition-colors">
                            <Key size={18} className="text-blue-600 dark:text-blue-400" />
                          </div>
                          <div>
                            <h4 className="font-medium text-accent-900 dark:text-white">إنشاء مفتاح API</h4>
                            <p className="text-sm text-accent-600 dark:text-gray-400">ابدأ استخدام واجهة API</p>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-accent-400 dark:text-gray-500 mt-2" />
                      </button>
                      
                      <button 
                        onClick={() => setActiveTab('profile')}
                        className="p-4 border border-accent-200 dark:border-gray-600 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors text-right group"
                      >
                        <div className="flex items-center space-x-3 space-x-reverse">
                          <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center group-hover:bg-green-200 dark:group-hover:bg-green-800/50 transition-colors">
                            <User size={18} className="text-green-600 dark:text-green-400" />
                          </div>
                          <div>
                            <h4 className="font-medium text-accent-900 dark:text-white">تحديث الملف الشخصي</h4>
                            <p className="text-sm text-accent-600 dark:text-gray-400">إدارة معلوماتك</p>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-accent-400 dark:text-gray-500 mt-2" />
                      </button>
                      
                      <button 
                        onClick={() => setActiveTab('extension')}
                        className="p-4 border border-accent-200 dark:border-gray-600 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors text-right group"
                      >
                        <div className="flex items-center space-x-3 space-x-reverse">
                          <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center group-hover:bg-orange-200 dark:group-hover:bg-orange-800/50 transition-colors">
                            <Monitor size={18} className="text-orange-600 dark:text-orange-400" />
                          </div>
                          <div>
                            <h4 className="font-medium text-accent-900 dark:text-white">إدارة الإضافة</h4>
                            <p className="text-sm text-accent-600 dark:text-gray-400">رموز إضافة المتصفح</p>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-accent-400 dark:text-gray-500 mt-2" />
                      </button>
                      
                      <button 
                        onClick={() => setActiveTab('billing')}
                        className="p-4 border border-accent-200 dark:border-gray-600 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors text-right group"
                      >
                        <div className="flex items-center space-x-3 space-x-reverse">
                          <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center group-hover:bg-purple-200 dark:group-hover:bg-purple-800/50 transition-colors">
                            <Crown size={18} className="text-purple-600 dark:text-purple-400" />
                          </div>
                          <div>
                            <h4 className="font-medium text-accent-900 dark:text-white">ترقية الخطة</h4>
                            <p className="text-sm text-accent-600 dark:text-gray-400">المزيد من المميزات</p>
                          </div>
                        </div>
                        <ChevronRight size={16} className="text-accent-400 dark:text-gray-500 mt-2" />
                      </button>
                    </div>
                  </div>

                  {/* Account Statistics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-accent-900 dark:text-white">إحصائيات الحساب</h3>
                        <Activity size={20} className="text-accent-500 dark:text-gray-400" />
                      </div>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">إجمالي طلبات API</span>
                          <span className="font-semibold text-accent-900 dark:text-white">{apiUsage.totalLifetime.requests.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">ملفات تم تحميلها</span>
                          <span className="font-semibold text-accent-900 dark:text-white">{apiUsage.totalLifetime.downloads.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">معدل النجاح</span>
                          <span className="font-semibold text-green-600 dark:text-green-400">{apiUsage.currentMonth.successRate.toFixed(1)}%</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6 shadow-sm">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-accent-900 dark:text-white">الأمان</h3>
                        <Shield size={20} className="text-accent-500 dark:text-gray-400" />
                      </div>
                      
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">كلمة المرور</span>
                          <span className="text-green-600 dark:text-green-400 flex items-center space-x-1 space-x-reverse">
                            <Check size={16} />
                            <span>آمنة</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">المصادقة الثنائية</span>
                          <span className={`flex items-center space-x-1 space-x-reverse ${
                            security.twoFactorEnabled ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'
                          }`}>
                            {security.twoFactorEnabled ? <Check size={16} /> : <AlertTriangle size={16} />}
                            <span>{security.twoFactorEnabled ? 'مفعّلة' : 'غير مفعّلة'}</span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-accent-600 dark:text-gray-400">مفتاح API</span>
                          <span className={`flex items-center space-x-1 space-x-reverse ${
                            apiKey ? 'text-green-600 dark:text-green-400' : 'text-accent-500 dark:text-gray-400'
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
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6 shadow-sm">
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">الملف الشخصي</h2>
                    <p className="text-sm text-accent-600 dark:text-gray-400">إدارة معلوماتك الشخصية</p>
                  </div>

                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                          الاسم الكامل
                        </label>
                        <div className="relative">
                          <User size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-500" />
                          <input
                            type="text"
                            value={profile.name}
                            onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                            className="w-full pr-10 pl-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                            placeholder="أدخل اسمك الكامل"
                          />
                        </div>
                      </div>

                      {username && (
                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            اسم المستخدم
                          </label>
                          <div className="relative">
                            <User size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-500" />
                            <input
                              type="text"
                              value={username}
                              readOnly
                              className="w-full pr-10 pl-4 py-3 border border-accent-200 dark:border-gray-600 rounded-lg bg-accent-50 dark:bg-gray-700 text-accent-600 dark:text-gray-400 cursor-not-allowed"
                            />
                          </div>
                          <p className="text-xs text-accent-500 dark:text-gray-400 mt-1">لا يمكن تغيير اسم المستخدم</p>
                        </div>
                      )}

                      <div>
                        <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                          البريد الإلكتروني
                        </label>
                        <div className="relative">
                          <Mail size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-500" />
                          <input
                            type="email"
                            value={profile.email}
                            readOnly
                            className="w-full pr-10 pl-4 py-3 border border-accent-200 dark:border-gray-600 rounded-lg bg-accent-50 dark:bg-gray-700 text-accent-600 dark:text-gray-400 cursor-not-allowed"
                          />
                        </div>
                        <p className="text-xs text-accent-500 dark:text-gray-400 mt-1">لا يمكن تغيير البريد الإلكتروني</p>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                          رقم الهاتف (اختياري)
                        </label>
                        <input
                          type="tel"
                          value={profile.phone}
                          onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                          className="w-full px-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent placeholder-gray-500 dark:placeholder-gray-400"
                          placeholder="+966 5xxxxxxxx"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                          الشركة (اختياري)
                        </label>
                        <input
                          type="text"
                          value={profile.company}
                          onChange={(e) => setProfile({ ...profile, company: e.target.value })}
                          className="w-full px-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent placeholder-gray-500 dark:placeholder-gray-400"
                          placeholder="اسم الشركة"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                          البلد
                        </label>
                        <select
                          value={profile.country}
                          onChange={(e) => setProfile({ ...profile, country: e.target.value })}
                          className="w-full px-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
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
                        className="flex items-center space-x-2 space-x-reverse px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm hover:shadow-md"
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
                  {/* Security Overview */}
                  <div className="bg-gradient-to-br from-red-500 to-red-600 dark:from-red-600 dark:to-red-700 rounded-xl p-6 text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-xl font-bold mb-2">مركز الأمان المتقدم</h2>
                        <p className="text-red-100 dark:text-red-200">حماية شاملة لحسابك وبياناتك</p>
                      </div>
                      <Shield size={32} className="text-white opacity-80" />
                    </div>
                    
                    {/* Security Score */}
                    <div className="mt-6 bg-white/10 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-white font-medium">نقاط الأمان</span>
                        <span className="text-white font-bold text-lg">
                          {(securitySettings.twoFactorEnabled ? 40 : 0) + 
                           (apiKey ? 30 : 0) + 
                           (securitySettings.securityNotifications ? 20 : 0) + 
                           (securitySettings.suspiciousActivityMonitoring ? 10 : 0)}%
                        </span>
                      </div>
                      <div className="w-full bg-white/20 rounded-full h-3">
                        <div 
                          className="bg-white h-3 rounded-full transition-all duration-500"
                          style={{ 
                            width: `${(securitySettings.twoFactorEnabled ? 40 : 0) + 
                                     (apiKey ? 30 : 0) + 
                                     (securitySettings.securityNotifications ? 20 : 0) + 
                                     (securitySettings.suspiciousActivityMonitoring ? 10 : 0)}%` 
                          }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Two Factor Authentication */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">المصادقة الثنائية</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">أضف طبقة حماية إضافية لحسابك</p>
                    </div>

                    {!twoFactorSetup.isSetupMode ? (
                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-sm font-medium text-accent-900 dark:text-white">تفعيل المصادقة الثنائية</h3>
                            <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">
                              يتطلب رمز إضافي عند تسجيل الدخول
                            </p>
                          </div>
                          <button
                            onClick={handleToggle2FA}
                            disabled={loading}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                              securitySettings.twoFactorEnabled
                                ? 'bg-red-600 text-white hover:bg-red-700'
                                : 'bg-green-600 text-white hover:bg-green-700'
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            {loading ? 'جاري المعالجة...' : 
                             securitySettings.twoFactorEnabled ? 'إلغاء تفعيل' : 'تفعيل الآن'}
                          </button>
                        </div>
                        
                        {securitySettings.twoFactorEnabled && (
                          <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
                            <div className="flex items-center space-x-3 space-x-reverse mb-3">
                              <Shield size={18} className="text-green-600 dark:text-green-400" />
                              <h4 className="font-medium text-green-900 dark:text-green-200">المصادقة الثنائية مفعّلة</h4>
                            </div>
                            <p className="text-sm text-green-700 dark:text-green-300 mb-4">
                              حسابك محمي بالمصادقة الثنائية. يمكنك إدارة رموز الاسترداد أدناه.
                            </p>
                            
                            {twoFactorSetup.showBackupCodes && twoFactorSetup.backupCodes.length > 0 && (
                              <div className="mb-4">
                                <h5 className="font-medium text-green-900 dark:text-green-200 mb-2">رموز الاسترداد الجديدة:</h5>
                                <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                                  {twoFactorSetup.backupCodes.map((code, index) => (
                                    <span key={index} className="bg-white dark:bg-gray-700 p-2 rounded border text-center">
                                      {code}
                                    </span>
                                  ))}
                                </div>
                                <div className="flex space-x-2 space-x-reverse mt-3">
                                  <button 
                                    onClick={() => {
                                      const codesText = twoFactorSetup.backupCodes.join('\n');
                                      navigator.clipboard.writeText(codesText);
                                      setSuccess('تم نسخ رموز الاسترداد بنجاح');
                                    }}
                                    className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors"
                                  >
                                    نسخ الرموز
                                  </button>
                                  <button 
                                    onClick={() => setTwoFactorSetup(prev => ({ ...prev, showBackupCodes: false }))}
                                    className="bg-gray-500 text-white px-3 py-1 rounded text-sm hover:bg-gray-600 transition-colors"
                                  >
                                    إخفاء
                                  </button>
                                </div>
                              </div>
                            )}
                            
                            <button 
                              onClick={handleRegenerateBackupCodes}
                              disabled={loading}
                              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition-colors disabled:opacity-50"
                            >
                              {loading ? 'جاري التجديد...' : 'تجديد رموز الاسترداد'}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      /* 2FA Setup Mode */
                      <div className="space-y-6">
                        <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
                          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-200 mb-4">إعداد المصادقة الثنائية</h3>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                              <h4 className="font-medium text-blue-900 dark:text-blue-200 mb-3">امسح رمز QR</h4>
                              <div className="bg-white p-4 rounded-lg border-2 border-blue-200 dark:border-blue-600">
                                {twoFactorSetup.qrCode ? (
                                  <img src={twoFactorSetup.qrCode} alt="QR Code" className="w-full max-w-48 mx-auto" />
                                ) : (
                                  <div className="w-48 h-48 bg-gray-100 dark:bg-gray-600 rounded-lg flex items-center justify-center mx-auto">
                                    <span className="text-gray-500 dark:text-gray-400">جاري التحميل...</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            <div>
                              <h4 className="font-medium text-blue-900 dark:text-blue-200 mb-3">أو أدخل المفتاح يدوياً</h4>
                              <div className="bg-white dark:bg-gray-700 p-3 rounded-lg border font-mono text-sm break-all mb-4">
                                {twoFactorSetup.secret}
                              </div>
                              
                              <div>
                                <label className="block text-sm font-medium text-blue-900 dark:text-blue-200 mb-2">
                                  رمز التحقق (6 أرقام)
                                </label>
                                <input
                                  type="text"
                                  value={twoFactorSetup.verificationCode}
                                  onChange={(e) => {
                                    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                                    setTwoFactorSetup(prev => ({ ...prev, verificationCode: value }));
                                  }}
                                  placeholder="123456"
                                  className="w-full px-4 py-3 border border-blue-300 dark:border-blue-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent text-center font-mono text-lg tracking-wider"
                                  maxLength={6}
                                />
                              </div>
                              
                              <div className="flex space-x-3 space-x-reverse mt-4">
                                <button
                                  onClick={handleVerify2FA}
                                  disabled={loading || twoFactorSetup.verificationCode.length !== 6}
                                  className="flex-1 bg-green-600 text-white py-2 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                  {loading ? 'جاري التحقق...' : 'تأكيد التفعيل'}
                                </button>
                                <button
                                  onClick={() => setTwoFactorSetup(prev => ({ ...prev, isSetupMode: false }))}
                                  className="bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                                >
                                  إلغاء
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Active Sessions */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">الجلسات النشطة</h3>
                          <p className="text-sm text-accent-600 dark:text-gray-400">إدارة الأجهزة المسجلة في حسابك</p>
                        </div>
                        <button
                          onClick={() => {
                            setSessionManagement(prev => ({ ...prev, loading: true }));
                            loadActiveSessions();
                          }}
                          disabled={sessionManagement.loading}
                          className="bg-primary-500 text-white px-3 py-1 rounded-lg text-sm hover:bg-primary-600 transition-colors disabled:opacity-50"
                        >
                          {sessionManagement.loading ? 'جاري التحديث...' : 'تحديث'}
                        </button>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      {sessionManagement.loading ? (
                        <div className="text-center py-8">
                          <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-accent-500" />
                          <p className="text-accent-500 dark:text-gray-400">جاري تحميل الجلسات...</p>
                        </div>
                      ) : sessionManagement.activeSessions.length > 0 ? (
                        sessionManagement.activeSessions.map((session) => (
                          <div key={session.id} className={`rounded-lg p-4 border-2 ${
                            session.current 
                              ? 'border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
                              : 'border-accent-200 dark:border-gray-600 bg-white dark:bg-gray-700/50'
                          }`}>
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3 space-x-reverse">
                                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                  session.current ? 'bg-green-100 dark:bg-green-900/40' : 'bg-blue-100 dark:bg-blue-900/30'
                                }`}>
                                  {session.device.toLowerCase().includes('mobile') || session.device.toLowerCase().includes('iphone') ? (
                                    <Smartphone size={18} className={session.current ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'} />
                                  ) : (
                                    <Monitor size={18} className={session.current ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'} />
                                  )}
                                </div>
                                <div>
                                  <h4 className="font-medium text-accent-900 dark:text-white flex items-center space-x-2 space-x-reverse">
                                    <span>{session.device}</span>
                                    {session.current && (
                                      <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">الحالية</span>
                                    )}
                                  </h4>
                                  <p className="text-sm text-accent-600 dark:text-gray-400">
                                    {session.browser} - {session.location}
                                  </p>
                                  <p className="text-xs text-accent-500 dark:text-gray-500">
                                    آخر نشاط: {new Date(session.lastActivity).toLocaleString('ar-SA')} • IP: {session.ipAddress}
                                  </p>
                                </div>
                              </div>
                              {!session.current && (
                                <button 
                                  onClick={() => handleTerminateSession(session.id)}
                                  className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 px-3 py-1 rounded border border-red-300 dark:border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors text-sm"
                                >
                                  إنهاء الجلسة
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-accent-500 dark:text-gray-400">
                          <Monitor size={48} className="mx-auto mb-4 opacity-50" />
                          <p>لا توجد جلسات نشطة أخرى</p>
                        </div>
                      )}
                    </div>
                    
                    {sessionManagement.activeSessions.filter(s => !s.current).length > 0 && (
                      <div className="mt-6 flex justify-end">
                        <button 
                          onClick={handleTerminateAllSessions}
                          className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm"
                        >
                          إنهاء جميع الجلسات الأخرى
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Login History */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">سجل تسجيل الدخول</h3>
                          <p className="text-sm text-accent-600 dark:text-gray-400">آخر عمليات تسجيل الدخول والأنشطة المشبوهة</p>
                        </div>
                        <div className="flex space-x-2 space-x-reverse text-sm">
                          <span className="text-accent-600 dark:text-gray-400">المشبوهة: </span>
                          <span className="font-semibold text-yellow-600 dark:text-yellow-400">{loginHistoryData.suspiciousAttempts}</span>
                          <span className="text-accent-600 dark:text-gray-400 mx-2">•</span>
                          <span className="text-accent-600 dark:text-gray-400">الفاشلة: </span>
                          <span className="font-semibold text-red-600 dark:text-red-400">{loginHistoryData.failedAttempts}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {loginHistoryData.loading ? (
                        <div className="text-center py-8">
                          <RefreshCw size={24} className="mx-auto mb-2 animate-spin text-accent-500" />
                          <p className="text-accent-500 dark:text-gray-400">جاري تحميل السجل...</p>
                        </div>
                      ) : loginHistoryData.history.length > 0 ? (
                        loginHistoryData.history.map((entry) => (
                          <div key={entry.id} className={`flex items-center justify-between py-3 px-4 rounded-lg border ${
                            entry.status === 'success' ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' :
                            entry.status === 'suspicious' ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800' :
                            'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                          }`}>
                            <div className="flex items-center space-x-3 space-x-reverse">
                              <div className={`w-3 h-3 rounded-full ${
                                entry.status === 'success' ? 'bg-green-500' :
                                entry.status === 'suspicious' ? 'bg-yellow-500' : 'bg-red-500'
                              }`}></div>
                              <div>
                                <p className="text-sm font-medium text-accent-900 dark:text-white">
                                  {entry.status === 'success' ? 'تسجيل دخول ناجح' :
                                   entry.status === 'suspicious' ? 'محاولة دخول مشبوهة' :
                                   'محاولة دخول فاشلة'}
                                </p>
                                <p className="text-xs text-accent-600 dark:text-gray-400">
                                  {entry.browser} على {entry.device} - {entry.location}
                                </p>
                                <p className="text-xs text-accent-500 dark:text-gray-500">
                                  IP: {entry.ipAddress}
                                  {entry.failureReason && ` • ${entry.failureReason}`}
                                </p>
                              </div>
                            </div>
                            <span className="text-xs text-accent-500 dark:text-gray-500">
                              {new Date(entry.timestamp).toLocaleString('ar-SA')}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-accent-500 dark:text-gray-400">
                          <History size={48} className="mx-auto mb-4 opacity-50" />
                          <p>لا يوجد سجل تسجيل دخول متاح</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Security Preferences */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">تفضيلات الأمان</h3>
                      <p className="text-sm text-accent-600 dark:text-gray-400">إعدادات أمنية إضافية</p>
                    </div>
                    
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">انتهاء مهلة الجلسة التلقائي</h4>
                          <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">تسجيل خروج تلقائي بعد فترة عدم نشاط</p>
                        </div>
                        <select
                          value={securitySettings.sessionTimeout}
                          onChange={(e) => setSecuritySettings({ ...securitySettings, sessionTimeout: parseInt(e.target.value) })}
                          className="px-3 py-2 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent text-sm"
                        >
                          <option value={5}>5 دقائق</option>
                          <option value={15}>15 دقيقة</option>
                          <option value={30}>30 دقيقة</option>
                          <option value={60}>ساعة واحدة</option>
                          <option value={120}>ساعتان</option>
                          <option value={480}>8 ساعات</option>
                        </select>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">مراقبة النشاط المشبوه</h4>
                          <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">مراقبة الأنشطة غير العادية في الحساب</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={securitySettings.suspiciousActivityMonitoring}
                            onChange={(e) => setSecuritySettings({ ...securitySettings, suspiciousActivityMonitoring: e.target.checked })}
                            className="sr-only peer" 
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">إشعارات الأمان</h4>
                          <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">تلقي تنبيهات فورية عند الأنشطة المشبوهة</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={securitySettings.securityNotifications}
                            onChange={(e) => setSecuritySettings({ ...securitySettings, securityNotifications: e.target.checked })}
                            className="sr-only peer" 
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">إشعارات تسجيل الدخول</h4>
                          <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">إشعار عند كل عملية تسجيل دخول</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input 
                            type="checkbox" 
                            checked={securitySettings.loginNotifications}
                            onChange={(e) => setSecuritySettings({ ...securitySettings, loginNotifications: e.target.checked })}
                            className="sr-only peer" 
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                    </div>
                    
                    <div className="mt-6 flex justify-end">
                      <button
                        onClick={handleSecuritySettingsSave}
                        disabled={loading}
                        className="flex items-center space-x-2 space-x-reverse px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Save size={18} />
                        <span>{loading ? 'جاري الحفظ...' : 'حفظ الإعدادات'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Enhanced Password Change */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">تغيير كلمة المرور</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">قم بتحديث كلمة المرور لحسابك</p>
                    </div>

                    <div className="space-y-6">
                      {/* Password Requirements */}
                      <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                        <h4 className="font-medium text-blue-900 dark:text-blue-200 mb-3">متطلبات كلمة المرور</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className={`flex items-center space-x-2 space-x-reverse text-sm ${
                            passwordRequirements.minLength ? 'text-green-600 dark:text-green-400' : 'text-accent-600 dark:text-gray-400'
                          }`}>
                            {passwordRequirements.minLength ? <Check size={16} /> : <X size={16} />}
                            <span>8 أحرف على الأقل</span>
                          </div>
                          <div className={`flex items-center space-x-2 space-x-reverse text-sm ${
                            passwordRequirements.hasUppercase ? 'text-green-600 dark:text-green-400' : 'text-accent-600 dark:text-gray-400'
                          }`}>
                            {passwordRequirements.hasUppercase ? <Check size={16} /> : <X size={16} />}
                            <span>حرف كبير واحد على الأقل</span>
                          </div>
                          <div className={`flex items-center space-x-2 space-x-reverse text-sm ${
                            passwordRequirements.hasLowercase ? 'text-green-600 dark:text-green-400' : 'text-accent-600 dark:text-gray-400'
                          }`}>
                            {passwordRequirements.hasLowercase ? <Check size={16} /> : <X size={16} />}
                            <span>حرف صغير واحد على الأقل</span>
                          </div>
                          <div className={`flex items-center space-x-2 space-x-reverse text-sm ${
                            passwordRequirements.hasNumber ? 'text-green-600 dark:text-green-400' : 'text-accent-600 dark:text-gray-400'
                          }`}>
                            {passwordRequirements.hasNumber ? <Check size={16} /> : <X size={16} />}
                            <span>رقم واحد على الأقل</span>
                          </div>
                          <div className={`flex items-center space-x-2 space-x-reverse text-sm ${
                            passwordRequirements.hasSpecialChar ? 'text-green-600 dark:text-green-400' : 'text-accent-600 dark:text-gray-400'
                          }`}>
                            {passwordRequirements.hasSpecialChar ? <Check size={16} /> : <X size={16} />}
                            <span>رمز خاص واحد على الأقل</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            كلمة المرور الحالية
                          </label>
                          <div className="relative">
                            <Lock size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-500" />
                            <input
                              type="password"
                              value={passwords.current}
                              onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                              className="w-full pr-10 pl-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                              placeholder="كلمة المرور الحالية"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            كلمة المرور الجديدة
                          </label>
                          <div className="relative">
                            <Lock size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-500" />
                            <input
                              type="password"
                              value={passwords.new}
                              onChange={(e) => {
                                setPasswords({ ...passwords, new: e.target.value });
                                validatePassword(e.target.value);
                              }}
                              className="w-full pr-10 pl-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                              placeholder="كلمة المرور الجديدة"
                            />
                          </div>
                          {/* Enhanced Password Strength Indicator */}
                          {passwords.new && (
                            <div className="mt-3">
                              <div className="flex items-center space-x-2 space-x-reverse mb-2">
                                <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                                  <div className={`h-2 rounded-full transition-all duration-300 ${
                                    Object.values(passwordRequirements).filter(Boolean).length < 2 ? 'w-1/5 bg-red-500' :
                                    Object.values(passwordRequirements).filter(Boolean).length < 3 ? 'w-2/5 bg-yellow-500' :
                                    Object.values(passwordRequirements).filter(Boolean).length < 4 ? 'w-3/5 bg-blue-500' :
                                    Object.values(passwordRequirements).filter(Boolean).length < 5 ? 'w-4/5 bg-green-500' :
                                    'w-full bg-green-600'
                                  }`}></div>
                                </div>
                                <span className={`text-xs font-medium ${
                                  Object.values(passwordRequirements).filter(Boolean).length < 2 ? 'text-red-600 dark:text-red-400' :
                                  Object.values(passwordRequirements).filter(Boolean).length < 3 ? 'text-yellow-600 dark:text-yellow-400' :
                                  Object.values(passwordRequirements).filter(Boolean).length < 4 ? 'text-blue-600 dark:text-blue-400' :
                                  Object.values(passwordRequirements).filter(Boolean).length < 5 ? 'text-green-600 dark:text-green-400' :
                                  'text-green-700 dark:text-green-300'
                                }`}>
                                  {
                                    Object.values(passwordRequirements).filter(Boolean).length < 2 ? 'ضعيفة جداً' :
                                    Object.values(passwordRequirements).filter(Boolean).length < 3 ? 'ضعيفة' :
                                    Object.values(passwordRequirements).filter(Boolean).length < 4 ? 'متوسطة' :
                                    Object.values(passwordRequirements).filter(Boolean).length < 5 ? 'جيدة' :
                                    'ممتازة'
                                  }
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            تأكيد كلمة المرور الجديدة
                          </label>
                          <div className="relative">
                            <Lock size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-500" />
                            <input
                              type="password"
                              value={passwords.confirm}
                              onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                              className="w-full pr-10 pl-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                              placeholder="تأكيد كلمة المرور"
                            />
                          </div>
                          {passwords.confirm && passwords.new !== passwords.confirm && (
                            <p className="text-xs text-red-600 dark:text-red-400 mt-1 flex items-center space-x-1 space-x-reverse">
                              <X size={12} />
                              <span>كلمات المرور غير متطابقة</span>
                            </p>
                          )}
                          {passwords.confirm && passwords.new === passwords.confirm && passwords.new && (
                            <p className="text-xs text-green-600 dark:text-green-400 mt-1 flex items-center space-x-1 space-x-reverse">
                              <Check size={12} />
                              <span>كلمات المرور متطابقة</span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          onClick={handlePasswordChange}
                          disabled={loading || !passwords.current || !passwords.new || !passwords.confirm || passwords.new !== passwords.confirm || !Object.values(passwordRequirements).every(req => req)}
                          className="flex items-center space-x-2 space-x-reverse px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                          <Save size={18} />
                          <span>{loading ? 'جاري التغيير...' : 'تغيير كلمة المرور'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'preferences' && (
                <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">التفضيلات</h2>
                    <p className="text-sm text-accent-600 dark:text-gray-400">تخصيص تجربتك في استخدام النظام</p>
                  </div>

                  <div className="space-y-8">
                    {/* Language & Theme */}
                    <div>
                      <h3 className="text-md font-medium text-accent-900 dark:text-white mb-4">المظهر واللغة</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            اللغة
                          </label>
                          <div className="relative">
                            <Languages size={18} className="absolute right-3 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-500" />
                            <select
                              value={preferences.language}
                              onChange={(e) => setPreferences({ ...preferences, language: e.target.value })}
                              className="w-full pr-10 pl-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                            >
                              <option value="ar">العربية</option>
                              <option value="en">English</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-3">
                            المظهر
                          </label>
                          <ThemeSelector 
                            size="md" 
                            showLabels={true} 
                            layout="horizontal"
                            className=""
                          />
                        </div>
                      </div>
                    </div>

                    {/* Notifications */}
                    <div>
                      <h3 className="text-md font-medium text-accent-900 dark:text-white mb-4">الإشعارات</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-accent-900 dark:text-white">إشعارات البريد الإلكتروني</h4>
                            <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">تلقي إشعارات عامة عبر البريد الإلكتروني</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={preferences.emailNotifications}
                              onChange={(e) => setPreferences({ ...preferences, emailNotifications: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-accent-900 dark:text-white">إشعارات التحميل</h4>
                            <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">إشعار عند اكتمال التحميل</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={preferences.downloadNotifications}
                              onChange={(e) => setPreferences({ ...preferences, downloadNotifications: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>

                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-accent-900 dark:text-white">الرسائل التسويقية</h4>
                            <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">عروض خاصة وتحديثات المنتج</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={preferences.marketingEmails}
                              onChange={(e) => setPreferences({ ...preferences, marketingEmails: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                      </div>
                    </div>

                    {/* Download Settings */}
                    <div>
                      <h3 className="text-md font-medium text-accent-900 dark:text-white mb-4">إعدادات التحميل</h3>
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">التحميل التلقائي</h4>
                          <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">بدء التحميل فور تأكيد الطلب</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={preferences.autoDownload}
                            onChange={(e) => setPreferences({ ...preferences, autoDownload: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        onClick={handlePreferencesSave}
                        disabled={loading}
                        className="flex items-center space-x-2 space-x-reverse px-6 py-3 bg-primary-500 text-white rounded-lg hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        <Save size={18} />
                        <span>{loading ? 'جاري الحفظ...' : 'حفظ التغييرات'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'extension' && (
                <ExtensionTokenManager />
              )}

              {activeTab === 'api' && (
                <div className="space-y-6">
                  {/* Check if user has VIP access */}
                  {userPlan !== 'vip' ? (
                    /* VIP Upgrade Required */
                    <div className="bg-gradient-to-br from-yellow-400 via-yellow-500 to-orange-500 dark:from-yellow-500 dark:via-yellow-600 dark:to-orange-600 rounded-xl p-8 text-white relative overflow-hidden shadow-2xl">
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
                      <div className="relative z-10">
                        <div className="flex items-center justify-between mb-6">
                          <div>
                            <div className="flex items-center space-x-3 space-x-reverse mb-3">
                              <Crown size={32} className="text-yellow-200" />
                              <h2 className="text-2xl font-bold">منطقة VIP الحصرية</h2>
                            </div>
                            <p className="text-yellow-100 dark:text-yellow-200 text-lg">
                              احصل على وصول حصري لـ API والتحليلات المتقدمة
                            </p>
                          </div>
                          <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center">
                            <Sparkles size={40} className="text-white" />
                          </div>
                        </div>
                        
                        <div className="bg-white/20 rounded-lg p-6 mb-6">
                          <h3 className="text-xl font-bold mb-4">مميزات VIP الحصرية:</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="flex items-center space-x-3 space-x-reverse">
                              <div className="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center">
                                <Key size={18} className="text-white" />
                              </div>
                              <span>وصول كامل لـ API بدون قيود</span>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                              <div className="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center">
                                <BarChart2 size={18} className="text-white" />
                              </div>
                              <span>تحليلات متقدمة في الوقت الفعلي</span>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                              <div className="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center">
                                <TrendingUp size={18} className="text-white" />
                              </div>
                              <span>رؤى تفصيلية للأداء</span>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                              <div className="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center">
                                <Activity size={18} className="text-white" />
                              </div>
                              <span>مراقبة فورية لجميع العمليات</span>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                              <div className="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center">
                                <Server size={18} className="text-white" />
                              </div>
                              <span>إحصائيات استهلاك البيانات</span>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                              <div className="w-8 h-8 bg-white/30 rounded-full flex items-center justify-center">
                                <Shield size={18} className="text-white" />
                              </div>
                              <span>أمان متقدم ومراقبة شاملة</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col sm:flex-row gap-4">
                          <button 
                            onClick={() => setActiveTab('billing')}
                            className="flex-1 bg-white text-yellow-600 font-bold py-4 px-6 rounded-lg hover:bg-white/90 transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 flex items-center justify-center space-x-2 space-x-reverse"
                          >
                            <Crown size={20} />
                            <span>ترقية إلى VIP الآن</span>
                          </button>
                          
                          <button className="bg-white/20 text-white border-2 border-white/30 font-semibold py-4 px-6 rounded-lg hover:bg-white/30 transition-all duration-300 flex items-center justify-center space-x-2 space-x-reverse">
                            <Gift size={20} />
                            <span>تجربة مجانية لمدة 7 أيام</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* VIP Content */
                    <>
                      {/* VIP Status Header */}
                      <div className="bg-gradient-to-br from-yellow-400 via-yellow-500 to-orange-500 dark:from-yellow-500 dark:via-yellow-600 dark:to-orange-600 rounded-xl p-6 text-white relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-pulse"></div>
                        <div className="relative z-10">
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="flex items-center space-x-3 space-x-reverse mb-2">
                                <Crown size={28} className="text-yellow-200" />
                                <h2 className="text-xl font-bold">عضو VIP نشط</h2>
                                <span className="bg-white/20 text-white text-xs px-3 py-1 rounded-full font-semibold">
                                  مميز
                                </span>
                              </div>
                              <p className="text-yellow-100 dark:text-yellow-200">
                                استمتع بالوصول الكامل لجميع مميزات API والتحليلات المتقدمة
                              </p>
                            </div>
                            <Sparkles size={32} className="text-white opacity-80" />
                          </div>
                        </div>
                      </div>

                      {/* API Key */}
                      <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                        <div className="mb-6">
                          <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2 flex items-center space-x-2 space-x-reverse">
                            <Key size={20} />
                            <span>مفتاح API</span>
                            <span className="bg-yellow-500 text-white text-xs px-2 py-0.5 rounded-full">VIP</span>
                          </h2>
                          <p className="text-sm text-accent-600 dark:text-gray-400">استخدم هذا المفتاح للوصول إلى خدماتنا عبر API</p>
                        </div>

                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                              مفتاح API الخاص بك
                            </label>
                            <div className="flex space-x-2 space-x-reverse">
                              <div className="relative flex-1">
                                <div className="absolute right-3 top-1/2 transform -translate-y-1/2 w-6 h-6 flex items-center justify-center bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 rounded">
                                  <Key size={14} />
                                </div>
                                <input
                                  type="text"
                                  value={apiKey || 'لم يتم إنشاء مفتاح API بعد'}
                                  readOnly
                                  className="w-full pr-10 pl-12 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-accent-50 dark:bg-gray-700 text-accent-900 dark:text-gray-300 font-mono text-sm"
                                  placeholder="dms_••••••••••••••••••••••••••••••••••••••••••••••••••••••••••••"
                                />
                                {apiKey && apiKey.includes('•') && (
                                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-accent-500 dark:text-gray-400 text-xs">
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
                                  className="px-4 py-3 border border-accent-300 dark:border-gray-600 text-accent-700 dark:text-gray-300 rounded-lg hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors flex items-center space-x-2 space-x-reverse"
                                >
                                  <Copy size={16} />
                                  <span>نسخ</span>
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-accent-500 dark:text-gray-400 mt-2">
                              {apiKey && apiKey.includes('•') ? 
                                'لأسباب أمنية، يظهر مفتاح API في صيغة مخفية. يمكنك رؤية المفتاح الكامل عند إنشاء مفتاح جديد' : 
                                'احتفظ بهذا المفتاح آمناً ولا تشاركه مع أحد'
                              }
                            </p>
                          </div>
                          
                          <div className="bg-accent-50 dark:bg-gray-700/50 p-4 rounded-lg border border-accent-200 dark:border-gray-600">
                            <div className="flex items-start space-x-3 space-x-reverse">
                              <div className="w-8 h-8 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                                <Terminal size={16} className="text-primary-600 dark:text-primary-400" />
                              </div>
                              <div>
                                <h3 className="font-medium text-accent-900 dark:text-white mb-1">استخدام API</h3>
                                <p className="text-sm text-accent-600 dark:text-gray-400 mb-3">للوصول إلى واجهة API، استخدم المفتاح الخاص بك في رأس الطلب كما يلي:</p>
                                
                                <div className="bg-accent-900 dark:bg-gray-800 text-accent-100 dark:text-gray-200 rounded p-3 mb-2 overflow-x-auto font-mono text-sm">
                                  Authorization: Bearer {apiKey && !apiKey.includes('•') ? apiKey : 'dms_your_actual_api_key_here'}
                                </div>
                                
                                <a href="/docs/api" className="text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 flex items-center space-x-1 space-x-reverse mt-2">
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
                              className="flex items-center space-x-2 space-x-reverse px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 dark:bg-orange-600 dark:hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                              <RefreshCw size={16} />
                              <span>{loading ? 'جاري الإنشاء...' : 'إنشاء مفتاح جديد'}</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* API Analytics Dashboard */}
                      <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                        <div className="mb-6">
                          <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2 flex items-center space-x-2 space-x-reverse">
                            <BarChart2 size={20} />
                            <span>تحليلات API المتقدمة</span>
                            <span className="bg-yellow-500 text-white text-xs px-2 py-0.5 rounded-full">VIP</span>
                          </h2>
                          <p className="text-sm text-accent-600 dark:text-gray-400">مراقبة شاملة لاستخدام API والأداء</p>
                        </div>

                        {/* Performance Metrics */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-4 text-white">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-blue-100 text-sm">طلبات هذا الشهر</p>
                                <p className="text-2xl font-bold">{apiUsage.currentMonth.requests.toLocaleString()}</p>
                              </div>
                              <BarChart2 size={24} className="text-blue-200" />
                            </div>
                          </div>
                          
                          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-4 text-white">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-green-100 text-sm">معدل النجاح</p>
                                <p className="text-2xl font-bold">{apiUsage.currentMonth.successRate.toFixed(1)}%</p>
                              </div>
                              <TrendingUp size={24} className="text-green-200" />
                            </div>
                          </div>
                          
                          <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-4 text-white">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-purple-100 text-sm">التحميلات</p>
                                <p className="text-2xl font-bold">{apiUsage.currentMonth.downloads.toLocaleString()}</p>
                              </div>
                              <Download size={24} className="text-purple-200" />
                            </div>
                          </div>
                          
                          <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-4 text-white">
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-orange-100 text-sm">استهلاك البيانات</p>
                                <p className="text-2xl font-bold">{(apiUsage.currentMonth.bandwidthUsed / 1024 / 1024).toFixed(1)} GB</p>
                              </div>
                              <Server size={24} className="text-orange-200" />
                            </div>
                          </div>
                        </div>

                        {/* Charts */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          <div className="bg-accent-50 dark:bg-gray-700/50 rounded-lg p-4">
                            <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-4">استخدام API - آخر 30 يوم</h3>
                            <div className="h-64">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={[
                                  { day: '1', requests: 45, downloads: 12 },
                                  { day: '5', requests: 67, downloads: 18 },
                                  { day: '10', requests: 89, downloads: 25 },
                                  { day: '15', requests: 134, downloads: 34 },
                                  { day: '20', requests: 156, downloads: 42 },
                                  { day: '25', requests: 178, downloads: 48 },
                                  { day: '30', requests: 201, downloads: 56 }
                                ]}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey="day" />
                                  <YAxis />
                                  <Tooltip />
                                  <Area type="monotone" dataKey="requests" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
                                  <Area type="monotone" dataKey="downloads" stroke="#10B981" fill="#10B981" fillOpacity={0.3} />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                          
                          <div className="bg-accent-50 dark:bg-gray-700/50 rounded-lg p-4">
                            <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-4">توزيع نوع الملفات</h3>
                            <div className="h-64">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={[
                                      { name: 'صور', value: 45, color: '#3B82F6' },
                                      { name: 'فيديو', value: 25, color: '#10B981' },
                                      { name: 'فيكتور', value: 20, color: '#F59E0B' },
                                      { name: 'أخرى', value: 10, color: '#EF4444' }
                                    ]}
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    dataKey="value"
                                  >
                                    {[
                                      { name: 'صور', value: 45, color: '#3B82F6' },
                                      { name: 'فيديو', value: 25, color: '#10B981' },
                                      { name: 'فيكتور', value: 20, color: '#F59E0B' },
                                      { name: 'أخرى', value: 10, color: '#EF4444' }
                                    ].map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                  </Pie>
                                  <Tooltip />
                                  <Legend />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Real-time API Monitoring */}
                      <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                        <div className="mb-6">
                          <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2 flex items-center space-x-2 space-x-reverse">
                            <Activity size={20} />
                            <span>مراقبة API الفورية</span>
                            <span className="bg-yellow-500 text-white text-xs px-2 py-0.5 rounded-full">VIP</span>
                          </h3>
                          <p className="text-sm text-accent-600 dark:text-gray-400">نشاط API في الوقت الفعلي</p>
                        </div>
                        
                        <div className="space-y-4">
                          {apiUsage.recentActivity.length > 0 ? (
                            apiUsage.recentActivity.slice(0, 10).map((activity, index) => (
                              <div key={index} className="flex items-center justify-between py-3 px-4 bg-accent-50 dark:bg-gray-700/50 rounded-lg">
                                <div className="flex items-center space-x-3 space-x-reverse">
                                  <div className={`w-3 h-3 rounded-full ${
                                    activity.status === 200 ? 'bg-green-500' : 
                                    activity.status >= 400 ? 'bg-red-500' : 'bg-yellow-500'
                                  }`}></div>
                                  <div>
                                    <p className="text-sm font-medium text-accent-900 dark:text-white">{activity.endpoint}</p>
                                    <p className="text-xs text-accent-600 dark:text-gray-400">{new Date(activity.date).toLocaleString('ar-SA')}</p>
                                  </div>
                                </div>
                                <div className="text-left">
                                  <p className="text-sm font-medium text-accent-900 dark:text-white">{activity.status}</p>
                                  <p className="text-xs text-accent-600 dark:text-gray-400">{activity.responseTime}ms</p>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-8 text-accent-500 dark:text-gray-400">
                              <Activity size={48} className="mx-auto mb-4 opacity-50" />
                              <p>لا توجد أنشطة API حديثة</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeTab === 'billing' && (
                <div className="space-y-6">
                  {/* Current Plan */}
                  <div className="bg-gradient-to-br from-purple-500 to-purple-700 dark:from-purple-600 dark:to-purple-800 rounded-xl p-6 text-white relative overflow-hidden">
                    <div className="absolute inset-0 bg-white/10 dark:bg-black/20 backdrop-blur-sm"></div>
                    <div className="relative z-10">
                      <div className="flex items-center justify-between mb-6">
                        <div>
                          <h2 className="text-2xl font-bold mb-2">الخطة الحالية</h2>
                          <p className="text-purple-100 dark:text-purple-200">إدارة اشتراكك وطرق الدفع</p>
                        </div>
                        <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
                          <Crown size={32} className="text-white" />
                        </div>
                      </div>
                      
                      <div className="bg-white/10 rounded-lg p-4 mb-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="text-xl font-bold">خطة مجانية</h3>
                            <p className="text-purple-100 dark:text-purple-200 text-sm">حتى 1,000 طلب API شهرياً</p>
                          </div>
                          <div className="text-right">
                            <p className="text-2xl font-bold">مجاني</p>
                            <p className="text-purple-100 dark:text-purple-200 text-sm">للأبد</p>
                          </div>
                        </div>
                      </div>
                      
                      <button className="w-full bg-white text-purple-700 font-semibold py-3 px-6 rounded-lg hover:bg-white/90 transition-colors">
                        ترقية إلى خطة مدفوعة
                      </button>
                    </div>
                  </div>

                  {/* Available Plans */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">الخطط المتاحة</h3>
                      <p className="text-sm text-accent-600 dark:text-gray-400">اختر الخطة التي تناسب احتياجاتك</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      {/* Free Plan */}
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-6 bg-accent-50 dark:bg-gray-700/50">
                        <div className="text-center mb-4">
                          <h4 className="text-lg font-semibold text-accent-900 dark:text-white">مجاني</h4>
                          <p className="text-3xl font-bold text-accent-900 dark:text-white my-2">0 ريال</p>
                          <p className="text-accent-600 dark:text-gray-400 text-sm">للأبد</p>
                        </div>
                        <ul className="space-y-3 mb-6">
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">1,000 طلب API شهرياً</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">100 تحميل شهرياً</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <X size={16} className="text-red-500 dark:text-red-400" />
                            <span className="text-accent-700 dark:text-gray-300">تحليلات API</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">دعم المجتمع</span>
                          </li>
                        </ul>
                        <button className="w-full bg-accent-600 text-white py-2 px-4 rounded-lg opacity-50 cursor-not-allowed">
                          الخطة الحالية
                        </button>
                      </div>
                      
                      {/* Pro Plan */}
                      <div className="border border-primary-500 dark:border-primary-400 rounded-lg p-6 bg-primary-50 dark:bg-primary-900/20">
                        <div className="text-center mb-4">
                          <h4 className="text-lg font-semibold text-accent-900 dark:text-white">احترافي</h4>
                          <p className="text-3xl font-bold text-accent-900 dark:text-white my-2">99 ريال</p>
                          <p className="text-accent-600 dark:text-gray-400 text-sm">شهرياً</p>
                        </div>
                        <ul className="space-y-3 mb-6">
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">10,000 طلب API شهرياً</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">1,000 تحميل شهرياً</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <X size={16} className="text-red-500 dark:text-red-400" />
                            <span className="text-accent-700 dark:text-gray-300">تحليلات API</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">دعم ذو أولوية</span>
                          </li>
                        </ul>
                        <button className="w-full bg-primary-500 text-white py-2 px-4 rounded-lg hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors">
                          ترقية الآن
                        </button>
                      </div>
                      
                      {/* Enterprise Plan */}
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-6 bg-white dark:bg-gray-700/50">
                        <div className="text-center mb-4">
                          <h4 className="text-lg font-semibold text-accent-900 dark:text-white">مؤسسي</h4>
                          <p className="text-3xl font-bold text-accent-900 dark:text-white my-2">299 ريال</p>
                          <p className="text-accent-600 dark:text-gray-400 text-sm">شهرياً</p>
                        </div>
                        <ul className="space-y-3 mb-6">
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">50,000 طلب API شهرياً</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">5,000 تحميل شهرياً</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <X size={16} className="text-red-500 dark:text-red-400" />
                            <span className="text-accent-700 dark:text-gray-300">تحليلات API</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">دعم مخصص 24/7</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">SLA مضمون</span>
                          </li>
                        </ul>
                        <button className="w-full bg-accent-600 text-white py-2 px-4 rounded-lg hover:bg-accent-700 dark:bg-accent-700 dark:hover:bg-accent-800 transition-colors">
                          تواصل معنا
                        </button>
                      </div>
                      
                      {/* VIP Plan */}
                      <div className="border-2 border-yellow-500 dark:border-yellow-400 rounded-lg p-6 bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 relative">
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                          <span className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-semibold flex items-center space-x-1 space-x-reverse">
                            <Crown size={12} />
                            <span>VIP حصري</span>
                          </span>
                        </div>
                        <div className="text-center mb-4">
                          <h4 className="text-lg font-semibold text-accent-900 dark:text-white flex items-center justify-center space-x-2 space-x-reverse">
                            <Crown size={20} className="text-yellow-600" />
                            <span>VIP</span>
                          </h4>
                          <p className="text-3xl font-bold text-accent-900 dark:text-white my-2">599 ريال</p>
                          <p className="text-accent-600 dark:text-gray-400 text-sm">شهرياً</p>
                        </div>
                        <ul className="space-y-3 mb-6">
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">طلبات API غير محدودة</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">تحميلات غير محدودة</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300 font-semibold">تحليلات API متقدمة</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">مراقبة فورية</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">دعم مخصص فوري</span>
                          </li>
                          <li className="flex items-center space-x-2 space-x-reverse text-sm">
                            <Check size={16} className="text-green-500 dark:text-green-400" />
                            <span className="text-accent-700 dark:text-gray-300">أولوية في المعالجة</span>
                          </li>
                        </ul>
                        <button className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white py-2 px-4 rounded-lg hover:from-yellow-600 hover:to-orange-600 transition-all duration-300 shadow-lg hover:shadow-xl font-semibold">
                          ترقية إلى VIP
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}


              {activeTab === 'downloads' && (
                <div className="space-y-6">
                  {/* Download Preferences */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">تفضيلات التحميل المتقدمة</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">تخصيص سلوك التحميل وأداء النظام</p>
                    </div>

                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            الجودة الافتراضية
                          </label>
                          <select
                            value={downloadPreferences.defaultQuality}
                            onChange={(e) => setDownloadPreferences({ ...downloadPreferences, defaultQuality: e.target.value })}
                            className="w-full px-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                          >
                            <option value="low">جودة منخفضة (سريع)</option>
                            <option value="medium">جودة متوسطة (متوازن)</option>
                            <option value="high">جودة عالية (بطيء)</option>
                            <option value="original">الجودة الأصلية</option>
                          </select>
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            الحد الأقصى لحجم الملف (MB)
                          </label>
                          <input
                            type="number"
                            value={downloadPreferences.maxFileSize}
                            onChange={(e) => setDownloadPreferences({ ...downloadPreferences, maxFileSize: parseInt(e.target.value) })}
                            className="w-full px-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                            min="1"
                            max="500"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            التحميلات المتوازية
                          </label>
                          <input
                            type="number"
                            value={downloadPreferences.parallelDownloads}
                            onChange={(e) => setDownloadPreferences({ ...downloadPreferences, parallelDownloads: parseInt(e.target.value) })}
                            className="w-full px-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                            min="1"
                            max="10"
                          />
                        </div>
                        
                        <div>
                          <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                            مهلة التحميل (ثانية)
                          </label>
                          <input
                            type="number"
                            value={downloadPreferences.downloadTimeout}
                            onChange={(e) => setDownloadPreferences({ ...downloadPreferences, downloadTimeout: parseInt(e.target.value) })}
                            className="w-full px-4 py-3 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                            min="30"
                            max="3600"
                          />
                        </div>
                      </div>

                      {/* Download Options */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-accent-900 dark:text-white">إعادة المحاولة التلقائية</h4>
                            <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">إعادة المحاولة عند فشل التحميل</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={downloadPreferences.autoRetry}
                              onChange={(e) => setDownloadPreferences({ ...downloadPreferences, autoRetry: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-accent-900 dark:text-white">ضغط الملفات</h4>
                            <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">ضغط الملفات لتوفير مساحة التخزين</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={downloadPreferences.compressionEnabled}
                              onChange={(e) => setDownloadPreferences({ ...downloadPreferences, compressionEnabled: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-accent-900 dark:text-white">استخراج البيانات الوصفية</h4>
                            <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">حفظ معلومات إضافية عن الملفات</p>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={downloadPreferences.metadataExtraction}
                              onChange={(e) => setDownloadPreferences({ ...downloadPreferences, metadataExtraction: e.target.checked })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'notifications' && (
                <div className="space-y-6">
                  {/* Notification Channels */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">قنوات الإشعارات</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">إدارة طرق تلقي الإشعارات</p>
                    </div>

                    <div className="space-y-6">
                      {/* Email Notifications */}
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3 space-x-reverse">
                            <Mail size={20} className="text-blue-600 dark:text-blue-400" />
                            <div>
                              <h3 className="font-medium text-accent-900 dark:text-white">إشعارات البريد الإلكتروني</h3>
                              <p className="text-sm text-accent-600 dark:text-gray-400">تلقي إشعارات عبر البريد الإلكتروني</p>
                            </div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationSettings.email.enabled}
                              onChange={(e) => setNotificationSettings({
                                ...notificationSettings,
                                email: { ...notificationSettings.email, enabled: e.target.checked }
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        {notificationSettings.email.enabled && (
                          <div className="space-y-3">
                            <div>
                              <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                                تكرار الإشعارات
                              </label>
                              <select
                                value={notificationSettings.email.frequency}
                                onChange={(e) => setNotificationSettings({
                                  ...notificationSettings,
                                  email: { ...notificationSettings.email, frequency: e.target.value }
                                })}
                                className="w-full px-3 py-2 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                              >
                                <option value="immediate">فوري</option>
                                <option value="daily">يومي</option>
                                <option value="weekly">أسبوعي</option>
                              </select>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Push Notifications */}
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3 space-x-reverse">
                            <Bell size={20} className="text-green-600 dark:text-green-400" />
                            <div>
                              <h3 className="font-medium text-accent-900 dark:text-white">الإشعارات الفورية</h3>
                              <p className="text-sm text-accent-600 dark:text-gray-400">إشعارات المتصفح الفورية</p>
                            </div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationSettings.push.enabled}
                              onChange={(e) => setNotificationSettings({
                                ...notificationSettings,
                                push: { ...notificationSettings.push, enabled: e.target.checked }
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                      </div>

                      {/* SMS Notifications */}
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3 space-x-reverse">
                            <Smartphone size={20} className="text-purple-600 dark:text-purple-400" />
                            <div>
                              <h3 className="font-medium text-accent-900 dark:text-white">إشعارات SMS</h3>
                              <p className="text-sm text-accent-600 dark:text-gray-400">إشعارات أمنية عبر الرسائل النصية</p>
                            </div>
                          </div>
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={notificationSettings.sms.enabled}
                              onChange={(e) => setNotificationSettings({
                                ...notificationSettings,
                                sms: { ...notificationSettings.sms, enabled: e.target.checked }
                              })}
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                          </label>
                        </div>
                        
                        {notificationSettings.sms.enabled && (
                          <div>
                            <label className="block text-sm font-medium text-accent-700 dark:text-gray-300 mb-2">
                              رقم الهاتف للإشعارات
                            </label>
                            <input
                              type="tel"
                              value={notificationSettings.sms.number}
                              onChange={(e) => setNotificationSettings({
                                ...notificationSettings,
                                sms: { ...notificationSettings.sms, number: e.target.value }
                              })}
                              className="w-full px-3 py-2 border border-accent-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 focus:border-transparent"
                              placeholder="+966 5xxxxxxxx"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'integrations' && (
                <div className="space-y-6">
                  {/* Webhook Management */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">إدارة Webhooks</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">تلقي إشعارات في التطبيقات الخارجية</p>
                    </div>

                    <div className="space-y-4">
                      {webhooks.length > 0 ? (
                        webhooks.map((webhook, index) => (
                          <div key={webhook.id} className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-3 space-x-reverse">
                                <div className={`w-3 h-3 rounded-full ${
                                  webhook.status === 'active' ? 'bg-green-500' :
                                  webhook.status === 'failed' ? 'bg-red-500' : 'bg-yellow-500'
                                }`}></div>
                                <div>
                                  <h4 className="font-medium text-accent-900 dark:text-white">{webhook.url}</h4>
                                  <p className="text-sm text-accent-600 dark:text-gray-400">
                                    الأحداث: {webhook.events.join(', ')}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-2 space-x-reverse">
                                <button className="text-accent-600 dark:text-gray-400 hover:text-accent-900 dark:hover:text-white">
                                  <Settings size={16} />
                                </button>
                                <button className="text-red-600 dark:text-red-400 hover:text-red-900 dark:hover:text-red-300">
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-accent-500 dark:text-gray-400">
                          <Zap size={48} className="mx-auto mb-4 opacity-50" />
                          <p>لا توجد webhooks مُكوّنة</p>
                          <button className="mt-4 bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors">
                            إضافة webhook جديد
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Third-party Integrations */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">التكاملات الخارجية</h3>
                      <p className="text-sm text-accent-600 dark:text-gray-400">ربط حسابك مع الخدمات الأخرى</p>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3 space-x-reverse">
                            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                              <Database size={18} className="text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                              <h4 className="font-medium text-accent-900 dark:text-white">Google Drive</h4>
                              <p className="text-sm text-accent-600 dark:text-gray-400">حفظ تلقائي في Google Drive</p>
                            </div>
                          </div>
                          <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm">
                            ربط
                          </button>
                        </div>
                      </div>
                      
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3 space-x-reverse">
                            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                              <HardDrive size={18} className="text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                              <h4 className="font-medium text-accent-900 dark:text-white">Dropbox</h4>
                              <p className="text-sm text-accent-600 dark:text-gray-400">مزامنة مع Dropbox</p>
                            </div>
                          </div>
                          <button className="bg-purple-600 text-white px-3 py-1 rounded text-sm">
                            ربط
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'support' && (
                <div className="space-y-6">
                  {/* Support Options */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">الدعم والمساعدة</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">احصل على المساعدة التي تحتاجها</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-6 hover:bg-accent-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer">
                        <div className="text-center">
                          <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                            <FileText size={24} className="text-blue-600 dark:text-blue-400" />
                          </div>
                          <h3 className="font-semibold text-accent-900 dark:text-white mb-2">المستندات</h3>
                          <p className="text-sm text-accent-600 dark:text-gray-400 mb-4">دليل المستخدم ووثائق API</p>
                          <button className="w-full bg-blue-500 text-white py-2 px-4 rounded-lg hover:bg-blue-600 transition-colors">
                            عرض المستندات
                          </button>
                        </div>
                      </div>
                      
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-6 hover:bg-accent-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer">
                        <div className="text-center">
                          <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Activity size={24} className="text-green-600 dark:text-green-400" />
                          </div>
                          <h3 className="font-semibold text-accent-900 dark:text-white mb-2">الدعم المباشر</h3>
                          <p className="text-sm text-accent-600 dark:text-gray-400 mb-4">تحدث مع فريق الدعم</p>
                          <button className="w-full bg-green-500 text-white py-2 px-4 rounded-lg hover:bg-green-600 transition-colors">
                            بدء محادثة
                          </button>
                        </div>
                      </div>
                      
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-6 hover:bg-accent-50 dark:hover:bg-gray-700/50 transition-colors cursor-pointer">
                        <div className="text-center">
                          <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Globe size={24} className="text-purple-600 dark:text-purple-400" />
                          </div>
                          <h3 className="font-semibold text-accent-900 dark:text-white mb-2">المجتمع</h3>
                          <p className="text-sm text-accent-600 dark:text-gray-400 mb-4">منتدى المستخدمين والنصائح</p>
                          <button className="w-full bg-purple-500 text-white py-2 px-4 rounded-lg hover:bg-purple-600 transition-colors">
                            انضم للمجتمع
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* System Status */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h3 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">حالة النظام</h3>
                      <p className="text-sm text-accent-600 dark:text-gray-400">مراقبة توفر الخدمات</p>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-accent-700 dark:text-gray-300">خدمة API</span>
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-green-600 dark:text-green-400 text-sm">تعمل بشكل طبيعي</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between py-2">
                        <span className="text-accent-700 dark:text-gray-300">خدمة التحميل</span>
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-green-600 dark:text-green-400 text-sm">تعمل بشكل طبيعي</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between py-2">
                        <span className="text-accent-700 dark:text-gray-300">خوادم البيانات</span>
                        <div className="flex items-center space-x-2 space-x-reverse">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <span className="text-green-600 dark:text-green-400 text-sm">تعمل بشكل طبيعي</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'data' && (
                <div className="space-y-6">
                  {/* Data Export */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">تصدير البيانات</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">احصل على نسخة من بياناتك الشخصية</p>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3 space-x-reverse">
                            <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                              <User size={18} className="text-blue-600 dark:text-blue-400" />
                            </div>
                            <div>
                              <h4 className="font-medium text-accent-900 dark:text-white">بيانات الملف الشخصي</h4>
                              <p className="text-sm text-accent-600 dark:text-gray-400">الاسم، البريد الإلكتروني، والمعلومات الأساسية</p>
                            </div>
                          </div>
                          <button className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors text-sm">
                            تصدير
                          </button>
                        </div>
                      </div>
                      
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3 space-x-reverse">
                            <div className="w-10 h-10 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center">
                              <Activity size={18} className="text-green-600 dark:text-green-400" />
                            </div>
                            <div>
                              <h4 className="font-medium text-accent-900 dark:text-white">سجل النشاط</h4>
                              <p className="text-sm text-accent-600 dark:text-gray-400">تاريخ طلبات API والتحميلات</p>
                            </div>
                          </div>
                          <button className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors text-sm">
                            تصدير
                          </button>
                        </div>
                      </div>
                      
                      <div className="border border-accent-200 dark:border-gray-600 rounded-lg p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3 space-x-reverse">
                            <div className="w-10 h-10 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center">
                              <Settings size={18} className="text-purple-600 dark:text-purple-400" />
                            </div>
                            <div>
                              <h4 className="font-medium text-accent-900 dark:text-white">الإعدادات والتفضيلات</h4>
                              <p className="text-sm text-accent-600 dark:text-gray-400">كامل إعداداتك الشخصية</p>
                            </div>
                          </div>
                          <button className="bg-primary-500 text-white px-4 py-2 rounded-lg hover:bg-primary-600 dark:bg-primary-600 dark:hover:bg-primary-700 transition-colors text-sm">
                            تصدير
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg">
                      <div className="flex items-start space-x-3 space-x-reverse">
                        <div className="w-6 h-6 bg-blue-100 dark:bg-blue-900/50 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Sparkles size={14} className="text-blue-600 dark:text-blue-400" />
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-blue-900 dark:text-blue-200 mb-1">تصدير شامل</h4>
                          <p className="text-sm text-blue-700 dark:text-blue-300 mb-3">احصل على نسخة كاملة من جميع بياناتك في ملف واحد</p>
                          <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 transition-colors text-sm">
                            طلب التصدير الشامل
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Privacy Settings */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-accent-200 dark:border-gray-700 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-accent-900 dark:text-white mb-2">إعدادات الخصوصية</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">تحكم في كيفية استخدام بياناتك</p>
                    </div>
                    
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">تحليل الاستخدام</h4>
                          <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">مساعدتنا في تحسين الخدمة من خلال بيانات الاستخدام المجهولة</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" defaultChecked className="sr-only peer" />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">الإعلانات المخصصة</h4>
                          <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">عرض إعلانات مخصصة بناءً على اهتماماتك</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="text-sm font-medium text-accent-900 dark:text-white">مشاركة البيانات</h4>
                          <p className="text-xs text-accent-600 dark:text-gray-400 mt-1">مشاركة البيانات مع شركاء موثوقين لتحسين التجربة</p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input type="checkbox" className="sr-only peer" />
                          <div className="w-11 h-6 bg-gray-200 dark:bg-gray-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 dark:peer-focus:ring-primary-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Account Actions */}
                  <div className="bg-white dark:bg-gray-800 rounded-lg border border-red-200 dark:border-red-800 p-6">
                    <div className="mb-6">
                      <h2 className="text-lg font-semibold text-red-600 dark:text-red-400 mb-2">إجراءات الحساب</h2>
                      <p className="text-sm text-accent-600 dark:text-gray-400">إجراءات حساسة ولا يمكن التراجع عنها</p>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="border border-red-200 dark:border-red-800 rounded-lg p-4 bg-red-50 dark:bg-red-900/30">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-red-900 dark:text-red-200">حذف جميع البيانات</h4>
                            <p className="text-xs text-red-700 dark:text-red-300 mt-1">حذف جميع بياناتك نهائياً من خوادمنا</p>
                          </div>
                          <button className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 transition-colors text-sm">
                            حذف البيانات
                          </button>
                        </div>
                      </div>
                      
                      <div className="border border-red-200 dark:border-red-800 rounded-lg p-4 bg-red-50 dark:bg-red-900/30">
                        <div className="flex items-center justify-between">
                          <div>
                            <h4 className="text-sm font-medium text-red-900 dark:text-red-200">حذف الحساب</h4>
                            <p className="text-xs text-red-700 dark:text-red-300 mt-1">إغلاق حسابك نهائياً وحذف جميع البيانات المرتبطة</p>
                          </div>
                          <button className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 transition-colors text-sm">
                            حذف الحساب
                          </button>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <AlertTriangle size={16} className="text-yellow-600 dark:text-yellow-400" />
                        <p className="text-xs text-yellow-800 dark:text-yellow-200">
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
      </div>
    </DashboardLayout>
  );
}
