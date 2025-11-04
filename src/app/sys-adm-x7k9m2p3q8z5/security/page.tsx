'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { 
  Shield, Lock, Eye, AlertTriangle, Users, Activity, 
  Settings, FileText, Download, CheckCircle, XCircle,
  Clock, TrendingUp, BarChart3, Globe, Key, Smartphone,
  Ban, Wifi, MapPin, Zap, Server, RefreshCw, Search,
  User, UserX, FileDown, Trash2, Archive, Filter, Calendar,
  Copy, RotateCw, Power, LogOut, Database, HardDrive,
  ShieldCheck, Mail, Bell, Wrench
} from 'lucide-react';

interface SecurityStats {
  totalLoginAttempts: number;
  failedLogins: number;
  activeAdminSessions: number;
  suspiciousActivities: number;
  blockedIPs: number;
  twoFactorEnabled: number;
  dataExportRequests: number;
  gdprRequests: number;
}

interface PrivacyData {
  overview: {
    totalUsers: number;
    dataExportRequests: number;
    dataDeletionRequests: number;
    consentRecords: number;
    privacySettings: number;
    complianceScore: number;
  };
  recentRequests: Array<{
    id: string;
    type: string;
    user: {
      id: string;
      name: string;
      email: string;
    };
    status: string;
    requestedAt: string;
    completedAt?: string;
  }>;
  privacyNotifications: Array<{
    id: string;
    type: string;
    message: string;
    severity: string;
    createdAt: string;
  }>;
  consentStats: {
    totalConsents: number;
    withdrawnConsents: number;
    pendingRequests: number;
  };
}

interface AuditLogData {
  auditLogs: Array<{
    id: string;
    eventType: string;
    severity: string;
    description: string;
    details?: string;
    ipAddress: string;
    userAgent: string;
    admin?: {
      id: string;
      name: string;
      email: string;
    };
    user?: {
      id: string;
      name: string;
      email: string;
    };
    createdAt: string;
    metadata?: string;
  }>;
  pagination: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
      summary: {
        totalEvents: number;
        actionStats: Record<string, number>;
        adminActivityStats: Record<string, number>;
        topAdmins: Array<{
          admin: {
            id: string;
            name: string;
            email: string;
          };
          eventCount: number;
        }>;
        recentEvents: Array<{
          id: string;
          action: string;
          details: string;
          createdAt: string;
          admin?: {
            name: string;
            email: string;
          };
        }>;
        criticalEvents: Array<{
          id: string;
          eventType: string;
          severity: string;
          description: string;
          createdAt: string;
          admin?: {
            id: string;
            name: string;
            email: string;
          };
        }>;
      };
  filters: {
    availableAdmins: Array<{
      id: string;
      name: string;
      email: string;
    }>;
    eventTypes: string[];
    severityLevels: string[];
  };
}

interface TwoFactorData {
  enabled: boolean;
  secret?: string;
  qrCode?: string;
  manualEntryKey?: string;
  backupCodes?: string[];
  backupCodesRemaining?: number;
  setupDate?: string;
}

interface SecuritySettingsData {
  settings: {
    passwordPolicy: {
      minLength: number;
      requireUppercase: boolean;
      requireLowercase: boolean;
      requireNumbers: boolean;
      requireSpecialChars: boolean;
      preventReuse: number;
      expirationDays: number;
      lockoutAttempts: number;
      lockoutDuration: number;
    };
    sessionManagement: {
      sessionTimeout: number;
      maxConcurrentSessions: number;
      requireReauthForSensitive: boolean;
      logoutOnBrowserClose: boolean;
      rememberMeDuration: number;
      ipWhitelist: string[];
      allowedCountries: string[];
    };
    securityFeatures: {
      bruteForceProtection: boolean;
      rateLimiting: boolean;
      ipBlocking: boolean;
      suspiciousActivityDetection: boolean;
      emailNotifications: boolean;
      smsNotifications: boolean;
      webhookNotifications: boolean;
      maintenanceMode: boolean;
    };
    apiSecurity: {
      rateLimitPerMinute: number;
      rateLimitPerHour: number;
      rateLimitPerDay: number;
      requireApiKey: boolean;
      corsEnabled: boolean;
      allowedOrigins: string[];
      logAllRequests: boolean;
    };
    backupSettings: {
      autoBackupEnabled: boolean;
      backupFrequency: string;
      retentionPeriod: number;
      encryptBackups: boolean;
      offSiteBackup: boolean;
      backupLocation: string;
    };
  };
  stats: {
    activeSessions: number;
    blockedIPs: number;
    recentEventsCount: number;
    lastSecurityEvent?: string;
  };
}

interface SecurityEvent {
  id: string;
  type: 'login_attempt' | 'failed_login' | 'suspicious_activity' | 'admin_action' | 'data_breach';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  ipAddress: string;
  userAgent: string;
  userId?: string;
  adminId?: string;
  timestamp: string;
  status: 'resolved' | 'investigating' | 'blocked' | 'allowed';
}

interface ApiSecurityData {
  overview: {
    totalRequests: number;
    blockedRequests: number;
    rateLimitViolations: number;
    averageResponseTime: number;
    errorRate: number;
    uniqueIPs: number;
    suspiciousIPs: number;
    geographicSpread: number;
  };
  realTimeMetrics: {
    requestsPerMinute: number;
    averageLatency: number;
    errorRate: number;
    activeConnections: number;
    rateLimitHits: number;
    blockedAttacks: number;
  };
  topEndpoints: Array<{
    endpoint: string;
    method: string;
    requests: number;
    blocked: number;
    avgResponseTime: number;
    errorRate: number;
    riskScore: string;
  }>;
  suspiciousIPs: Array<{
    ipAddress: string;
    country: string;
    requestCount: number;
    blockedRequests: number;
    riskScore: number;
    threats: string[];
    firstSeen: string;
    lastSeen: string;
    status: string;
  }>;
  geographicDistribution: Array<{
    country: string;
    requests: number;
    percentage: number;
    blocked: number;
  }>;
}

const tabs = [
  { id: 'overview', name: 'نظرة عامة', icon: Shield },
  { id: 'monitoring', name: 'مراقبة الأمان', icon: Eye },
  { id: 'audit', name: 'سجل الأمان', icon: FileText },
  { id: 'privacy', name: 'إدارة الخصوصية', icon: Lock },
  { id: '2fa', name: 'المصادقة الثنائية', icon: Smartphone },
  { id: 'settings', name: 'إعدادات الأمان', icon: Settings },
];

export default function SecurityPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [securityStats, setSecurityStats] = useState<SecurityStats | null>(null);
  const [recentEvents, setRecentEvents] = useState<SecurityEvent[]>([]);
  const [apiSecurityData, setApiSecurityData] = useState<ApiSecurityData | null>(null);
  const [privacyData, setPrivacyData] = useState<PrivacyData | null>(null);
  const [auditData, setAuditData] = useState<AuditLogData | null>(null);
  const [twoFactorData, setTwoFactorData] = useState<TwoFactorData | null>(null);
  const [securitySettingsData, setSecuritySettingsData] = useState<SecuritySettingsData | null>(null);
  const [monitoringTimeRange, setMonitoringTimeRange] = useState('24h');
  const [privacyTimeRange, setPrivacyTimeRange] = useState('30d');
  const [auditTimeRange, setAuditTimeRange] = useState('7d');
  const [auditFilters, setAuditFilters] = useState({
    eventType: 'all',
    severity: 'all',
    adminId: '',
    search: ''
  });
  const [auditPage, setAuditPage] = useState(1);
  const [privacyLoading, setPrivacyLoading] = useState(false);
  const [auditLoading, setAuditLoading] = useState(false);
  const [twoFactorLoading, setTwoFactorLoading] = useState(false);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [verificationToken, setVerificationToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [settingsFormData, setSettingsFormData] = useState<SecuritySettingsData['settings'] | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  // Sync active tab with ?tab= query param and path segment
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && tabs.some(t => t.id === tabParam)) {
      setActiveTab(tabParam);
      return;
    }
    // Fallback: derive from last path segment if present
    const segments = pathname.split('/').filter(Boolean);
    const last = segments[segments.length - 1];
    if (last && tabs.some(t => t.id === last)) {
      setActiveTab(last);
    }
  }, [searchParams, pathname]);

  useEffect(() => {
    fetchSecurityData();
  }, []);
  
  useEffect(() => {
    if (activeTab === 'privacy') {
      fetchPrivacyData();
    } else if (activeTab === 'audit') {
      fetchAuditData();
    } else if (activeTab === '2fa') {
      fetch2FAData();
    } else if (activeTab === 'settings') {
      fetchSecuritySettingsData();
    }
  }, [activeTab, privacyTimeRange, auditTimeRange, auditFilters, auditPage]);

  useEffect(() => {
    if (activeTab === 'monitoring') {
      fetchApiSecurityData();
    }
  }, [activeTab, monitoringTimeRange]);

  const fetchPrivacyData = async () => {
    try {
      setPrivacyLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch(`/api/admin/security/privacy?timeRange=${privacyTimeRange}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPrivacyData(data);
      }
    } catch (error) {
      console.error('Error fetching privacy data:', error);
      setError('فشل في تحميل بيانات الخصوصية');
    } finally {
      setPrivacyLoading(false);
    }
  };

  const fetch2FAData = async () => {
    try {
      setTwoFactorLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch('/api/admin/security/2fa', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setTwoFactorData(data.data);
        }
      }
    } catch (error) {
      console.error('Error fetching 2FA data:', error);
      setError('فشل في تحميل بيانات المصادقة الثنائية');
    } finally {
      setTwoFactorLoading(false);
    }
  };

  const fetchSecuritySettingsData = async () => {
    try {
      setSettingsLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch('/api/admin/security/settings', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setSecuritySettingsData(data.data);
          setSettingsFormData(data.data.settings);
        }
      }
    } catch (error) {
      console.error('Error fetching security settings:', error);
      setError('فشل في تحميل إعدادات الأمان');
    } finally {
      setSettingsLoading(false);
    }
  };

  const handle2FAAction = async (action: string, token?: string, backupCode?: string) => {
    try {
      const authToken = localStorage.getItem('adminToken');
      if (!authToken) return;

      const response = await fetch('/api/admin/security/2fa', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action, token, backupCode })
      });

      const data = await response.json();
      if (data.success) {
        alert(data.message);
        if (data.data?.backupCodes) {
          setShowBackupCodes(true);
        }
        fetch2FAData(); // Refresh data
      } else {
        alert(data.error || 'فشل في تنفيذ العملية');
      }
    } catch (error) {
      console.error('Error performing 2FA action:', error);
      alert('فشل في تنفيذ العملية');
    }
  };

  const handleSecurityAction = async (action: string, data?: any) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch('/api/admin/security/settings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action, data })
      });

      const result = await response.json();
      if (result.success) {
        alert(result.message);
        fetchSecuritySettingsData(); // Refresh data
      } else {
        alert(result.error || 'فشل في تنفيذ العملية');
      }
    } catch (error) {
      console.error('Error performing security action:', error);
      alert('فشل في تنفيذ العملية');
    }
  };

  const fetchAuditData = async () => {
    try {
      setAuditLoading(true);
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const params = new URLSearchParams({
        timeRange: auditTimeRange,
        page: auditPage.toString(),
        limit: '20',
        eventType: auditFilters.eventType,
        severity: auditFilters.severity,
      });

      if (auditFilters.adminId) {
        params.append('adminId', auditFilters.adminId);
      }

      if (auditFilters.search) {
        params.append('search', auditFilters.search);
      }

      const response = await fetch(`/api/admin/security/audit?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setAuditData(data.data);
        }
      }
    } catch (error) {
      console.error('Error fetching audit data:', error);
      setError('فشل في تحميل سجلات التدقيق');
    } finally {
      setAuditLoading(false);
    }
  };

  const handlePrivacyAction = async (action: string, userId?: string, requestId?: string, reason?: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch('/api/admin/security/privacy', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action,
          userId,
          requestId,
          reason
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          alert(data.message || 'تم تنفيذ الإجراء بنجاح');
          fetchPrivacyData(); // Refresh data
        }
      }
    } catch (error) {
      console.error('Error performing privacy action:', error);
      alert('فشل في تنفيذ الإجراء');
    }
  };

  const fetchApiSecurityData = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch(`/api/admin/security/api-monitoring?timeRange=${monitoringTimeRange}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setApiSecurityData(data.data);
        }
      }
    } catch (error) {
      console.error('Error fetching API security data:', error);
    }
  };

  const blockIP = async (ipAddress: string, reason: string) => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) return;

      const response = await fetch('/api/admin/security/api-monitoring', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action: 'block',
          ipAddress,
          reason,
          duration: '24h'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          alert(data.message);
          fetchApiSecurityData(); // Refresh data
        }
      }
    } catch (error) {
      console.error('Error blocking IP:', error);
      alert('فشل في حظر عنوان IP');
    }
  };

  const fetchSecurityData = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      if (!token) {
        router.push('/admin/login');
        return;
      }

      // Fetch real security dashboard data from our new API
      const response = await fetch('/api/security/dashboard?timeframe=24h', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch security data');
      }

      const data = await response.json();
      if (data.success) {
        const overview = data.data.overview;
        const recentActivity = data.data.recentActivity;
        
        setSecurityStats({
          totalLoginAttempts: overview.totalEvents,
          failedLogins: overview.blockedRequests,
          activeAdminSessions: overview.activeThreats,
          suspiciousActivities: overview.criticalAlerts,
          blockedIPs: overview.activeThreats,
          twoFactorEnabled: 0, // TODO: Implement 2FA counting
          dataExportRequests: 0, // TODO: Implement data export counting
          gdprRequests: 0 // TODO: Implement GDPR request counting
        });

        // Convert security events to expected format
        const formattedEvents = recentActivity.map((event: any) => ({
          id: event.id,
          type: event.type.toLowerCase().replace('_', '_'),
          severity: event.severity.toLowerCase(),
          description: event.description,
          ipAddress: event.ipAddress,
          userAgent: 'Unknown', // Not available in security events
          userId: undefined,
          adminId: undefined,
          timestamp: event.timestamp,
          status: event.status.toLowerCase()
        }));
        
        setRecentEvents(formattedEvents);
      }

      // Fetch data for active tab if needed
      if (activeTab === 'monitoring') {
        fetchApiSecurityData();
      } else if (activeTab === 'privacy') {
        fetchPrivacyData();
      } else if (activeTab === 'audit') {
        fetchAuditData();
      } else if (activeTab === '2fa') {
        fetch2FAData();
      } else if (activeTab === 'settings') {
        fetchSecuritySettingsData();
      }

    } catch (error) {
      console.error('Error fetching security data:', error);
      setError('فشل في تحميل بيانات الأمان');
    } finally {
      setLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-800 dark:text-red-300 bg-red-100 dark:bg-red-900/30';
      case 'high': return 'text-orange-800 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/30';
      case 'medium': return 'text-yellow-800 dark:text-yellow-300 bg-yellow-100 dark:bg-yellow-900/30';
      case 'low': return 'text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/30';
      default: return 'text-gray-800 dark:text-gray-300 bg-gray-100 dark:bg-gray-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'resolved': return 'text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/30';
      case 'blocked': return 'text-red-800 dark:text-red-300 bg-red-100 dark:bg-red-900/30';
      case 'investigating': return 'text-yellow-800 dark:text-yellow-300 bg-yellow-100 dark:bg-yellow-900/30';
      case 'allowed': return 'text-blue-800 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30';
      default: return 'text-gray-800 dark:text-gray-300 bg-gray-100 dark:bg-gray-700';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'resolved': return CheckCircle;
      case 'blocked': return XCircle;
      case 'investigating': return Clock;
      case 'allowed': return CheckCircle;
      default: return AlertTriangle;
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 dark:border-blue-400"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 dark:text-red-400 text-lg mb-4">{error}</div>
        <button 
          onClick={fetchSecurityData}
          className="bg-blue-600 dark:bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-700 dark:hover:bg-blue-600"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Security Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 dark:text-gray-400">محاولات تسجيل الدخول</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white dark:text-white">{securityStats?.totalLoginAttempts}</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-sm text-red-600 dark:text-red-400">
              {securityStats?.failedLogins} فاشلة
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 dark:text-gray-400">الجلسات النشطة</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white dark:text-white">{securityStats?.activeAdminSessions}</p>
            </div>
            <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
              <Activity className="w-6 h-6 text-green-600 dark:text-green-400" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-sm text-green-600 dark:text-green-400">
              نشطة الآن
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 dark:text-gray-400">أنشطة مشبوهة</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white dark:text-white">{securityStats?.suspiciousActivities}</p>
            </div>
            <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-orange-600 dark:text-orange-400" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-sm text-orange-600 dark:text-orange-400">
              تتطلب مراجعة
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-400 dark:text-gray-400">عناوين محظورة</p>
              <p className="text-2xl font-semibold text-gray-900 dark:text-white dark:text-white">{securityStats?.blockedIPs}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
              <XCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
            </div>
          </div>
          <div className="mt-4">
            <span className="text-sm text-red-600 dark:text-red-400">
              محظورة حالياً
            </span>
          </div>
        </div>
      </div>

      {/* Recent Security Events */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700 dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white dark:text-white">الأحداث الأمنية الأخيرة</h3>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-gray-700 dark:divide-gray-700">
          {recentEvents.map((event) => {
            const StatusIcon = getStatusIcon(event.status);
            return (
              <div key={event.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 dark:hover:bg-gray-700/50">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 space-x-reverse">
                    <div className={`p-2 rounded-full ${getSeverityColor(event.severity)}`}>
                      <StatusIcon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white dark:text-white">{event.description}</p>
                      <div className="mt-1 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400 dark:text-gray-400">
                        <span>IP: {event.ipAddress}</span>
                        <span>{new Date(event.timestamp).toLocaleString('ar-SA')}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(event.severity)}`}>
                      {event.severity}
                    </span>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(event.status)}`}>
                      {event.status}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <Key className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-medium text-gray-900 dark:text-white dark:text-white">المصادقة الثنائية</h3>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-400 mb-4">
            {securityStats?.twoFactorEnabled} من المديرين مفعلين للمصادقة الثنائية
          </p>
          <button className="text-blue-600 dark:text-blue-400 text-sm font-medium hover:text-blue-700 dark:hover:text-blue-300">
            إدارة المصادقة الثنائية ←
          </button>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <Globe className="w-5 h-5 text-green-600 dark:text-green-400" />
            <h3 className="text-sm font-medium text-gray-900 dark:text-white dark:text-white">حماية البيانات</h3>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-400 mb-4">
            {securityStats?.gdprRequests} طلبات حماية بيانات معلقة
          </p>
          <button className="text-green-600 dark:text-green-400 text-sm font-medium hover:text-green-700 dark:hover:text-green-300">
            مراجعة الطلبات ←
          </button>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <Download className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <h3 className="text-sm font-medium text-gray-900 dark:text-white dark:text-white">تصدير البيانات</h3>
          </div>
          <p className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-400 mb-4">
            {securityStats?.dataExportRequests} طلبات تصدير بيانات جديدة
          </p>
          <button className="text-purple-600 dark:text-purple-400 text-sm font-medium hover:text-purple-700 dark:hover:text-purple-300">
            معالجة الطلبات ←
          </button>
        </div>
      </div>
    </div>
  );

  const renderMonitoringTab = () => {
    if (!apiSecurityData) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
          <span className="mr-3 text-gray-600 dark:text-gray-400 dark:text-gray-400">جاري تحميل بيانات مراقبة API...</span>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Time Range Selector */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white dark:text-white">مراقبة أمان API</h3>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 dark:text-gray-400 dark:text-gray-400">فترة المراقبة:</label>
            <select 
              value={monitoringTimeRange} 
              onChange={(e) => setMonitoringTimeRange(e.target.value)}
              className="px-3 py-1 border border-gray-300 dark:border-gray-600 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white dark:text-white"
            >
              <option value="1h">آخر ساعة</option>
              <option value="24h">آخر 24 ساعة</option>
              <option value="7d">آخر 7 أيام</option>
              <option value="30d">آخر 30 يوم</option>
            </select>
            <button 
              onClick={fetchApiSecurityData}
              className="p-2 text-gray-600 dark:text-gray-400 dark:text-gray-400 hover:text-gray-900 dark:text-white dark:hover:text-gray-200"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Real-time Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 dark:text-gray-400">طلبات/دقيقة</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white">{apiSecurityData.realTimeMetrics.requestsPerMinute}</p>
              </div>
              <Zap className="w-5 h-5 text-blue-500 dark:text-blue-400" />
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 dark:text-gray-400">زمن الاستجابة</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white">{apiSecurityData.realTimeMetrics.averageLatency}ms</p>
              </div>
              <Clock className="w-5 h-5 text-green-500 dark:text-green-400" />
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 dark:text-gray-400">معدل الأخطاء</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white">{apiSecurityData.realTimeMetrics.errorRate}%</p>
              </div>
              <AlertTriangle className="w-5 h-5 text-yellow-500 dark:text-yellow-400" />
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 dark:text-gray-400">الاتصالات النشطة</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white">{apiSecurityData.realTimeMetrics.activeConnections}</p>
              </div>
              <Wifi className="w-5 h-5 text-purple-500 dark:text-purple-400" />
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 dark:text-gray-400">تجاوز الحدود</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white">{apiSecurityData.realTimeMetrics.rateLimitHits}</p>
              </div>
              <Ban className="w-5 h-5 text-orange-500 dark:text-orange-400" />
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-gray-600 dark:text-gray-400 dark:text-gray-400">هجمات محظورة</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white dark:text-white">{apiSecurityData.realTimeMetrics.blockedAttacks}</p>
              </div>
              <Shield className="w-5 h-5 text-red-500 dark:text-red-400" />
            </div>
          </div>
        </div>

        {/* Main Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">إجمالي الطلبات</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{apiSecurityData.overview.totalRequests.toLocaleString()}</p>
              </div>
              <Server className="w-8 h-8 text-blue-500" />
            </div>
            <div className="mt-4">
              <span className="text-sm text-gray-500 dark:text-gray-400">متوسط زمن الاستجابة: {apiSecurityData.overview.averageResponseTime}ms</span>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">طلبات محظورة</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{apiSecurityData.overview.blockedRequests.toLocaleString()}</p>
              </div>
              <XCircle className="w-8 h-8 text-red-500" />
            </div>
            <div className="mt-4">
              <span className="text-sm text-red-600 dark:text-red-400">{((apiSecurityData.overview.blockedRequests / apiSecurityData.overview.totalRequests) * 100).toFixed(1)}% من إجمالي الطلبات</span>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">IP مشبوهة</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{apiSecurityData.overview.suspiciousIPs}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-orange-500" />
            </div>
            <div className="mt-4">
              <span className="text-sm text-orange-600">من {apiSecurityData.overview.uniqueIPs} IP فريد</span>
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">التوزيع الجغرافي</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{apiSecurityData.overview.geographicSpread}</p>
              </div>
              <Globe className="w-8 h-8 text-green-500" />
            </div>
            <div className="mt-4">
              <span className="text-sm text-green-600 dark:text-green-400">دولة نشطة</span>
            </div>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Endpoints */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">أهم نقاط النهاية</h3>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {apiSecurityData.topEndpoints.map((endpoint, index) => {
                const getRiskColor = (risk: string) => {
                  switch (risk) {
                    case 'high': return 'text-red-600 dark:text-red-300 bg-red-100 dark:bg-red-900/30';
                    case 'medium': return 'text-yellow-600 bg-yellow-100';
                    case 'low': return 'text-green-600 dark:text-green-300 bg-green-100 dark:bg-green-900/30';
                    default: return 'text-gray-600 dark:text-gray-400 bg-gray-100';
                  }
                };
                return (
                  <div key={index} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                            {endpoint.method}
                          </span>
                          <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                            {endpoint.endpoint}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                          <span>{endpoint.requests.toLocaleString()} طلب</span>
                          <span>{endpoint.blocked.toLocaleString()} محظور</span>
                          <span>{endpoint.avgResponseTime}ms</span>
                          <span>{endpoint.errorRate}% أخطاء</span>
                        </div>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getRiskColor(endpoint.riskScore)}`}>
                        {endpoint.riskScore}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Suspicious IPs */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">IP مشبوهة</h3>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {apiSecurityData.suspiciousIPs.map((ip, index) => {
                const getRiskLevel = (score: number) => {
                  if (score >= 80) return { color: 'text-red-600 dark:text-red-300 bg-red-100 dark:bg-red-900/30', label: 'عالي' };
                  if (score >= 60) return { color: 'text-orange-600 bg-orange-100', label: 'متوسط' };
                  return { color: 'text-yellow-600 bg-yellow-100', label: 'منخفض' };
                };
                const risk = getRiskLevel(ip.riskScore);
                return (
                  <div key={index} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900 dark:text-white">{ip.ipAddress}</span>
                          <MapPin className="w-4 h-4 text-gray-400" />
                          <span className="text-xs text-gray-500 dark:text-gray-400">{ip.country}</span>
                        </div>
                        <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          <span>{ip.requestCount} طلب ({ip.blockedRequests} محظور)</span>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-1">
                          {ip.threats.map((threat, i) => (
                            <span key={i} className="px-2 py-1 text-xs bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded">
                              {threat}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${risk.color}`}>
                          {risk.label} ({ip.riskScore})
                        </span>
                        <button 
                          onClick={() => blockIP(ip.ipAddress, ip.threats.join(', '))}
                          className="p-1 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded"
                          disabled={ip.status === 'blocked'}
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Geographic Distribution */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">التوزيع الجغرافي للطلبات</h3>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              {apiSecurityData.geographicDistribution.map((country, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-900 dark:text-white min-w-32">{country.country}</span>
                    <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-48">
                      <div 
                        className="bg-blue-500 h-2 rounded-full" 
                        style={{ width: `${country.percentage}%` }}
                      ></div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-gray-600 dark:text-gray-400">{country.requests.toLocaleString()} طلب</span>
                    <span className="text-gray-500 dark:text-gray-400">{country.percentage}%</span>
                    <span className="text-red-600 dark:text-red-400">{country.blocked} محظور</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderPlaceholderTab = (tabName: string) => (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <Settings className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">قريباً</h3>
      <p className="text-gray-600 dark:text-gray-400">
        قسم {tabName} قيد التطوير وسيكون متاحاً قريباً
      </p>
    </div>
  );

  const renderPrivacyTab = () => {
    if (privacyLoading || !privacyData) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="mr-3 text-gray-600 dark:text-gray-400">جاري تحميل بيانات الخصوصية...</span>
        </div>
      );
    }

    const getStatusColor = (status: string) => {
      switch (status) {
        case 'completed': return 'text-green-800 bg-green-100';
        case 'processing': return 'text-blue-800 bg-blue-100';
        case 'pending': return 'text-yellow-800 bg-yellow-100';
        case 'rejected': return 'text-red-800 bg-red-100';
        default: return 'text-gray-800 bg-gray-100';
      }
    };

    const getSeverityColor = (severity: string) => {
      switch (severity) {
        case 'critical': return 'text-red-800 bg-red-100';
        case 'high': return 'text-orange-800 bg-orange-100';
        case 'medium': return 'text-yellow-800 bg-yellow-100';
        case 'low': return 'text-green-800 bg-green-100';
        default: return 'text-gray-800 bg-gray-100';
      }
    };

    return (
      <div className="space-y-6">
        {/* Time Range Selector */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">إدارة الخصوصية</h3>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600 dark:text-gray-400">الفترة الزمنية:</label>
            <select 
              value={privacyTimeRange} 
              onChange={(e) => setPrivacyTimeRange(e.target.value)}
              className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm"
            >
              <option value="24h">آخر 24 ساعة</option>
              <option value="7d">آخر 7 أيام</option>
              <option value="30d">آخر 30 يوم</option>
              <option value="90d">آخر 90 يوم</option>
            </select>
            <button 
              onClick={fetchPrivacyData}
              className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:text-white"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Privacy Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">إجمالي المستخدمين</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{privacyData.overview.totalUsers.toLocaleString()}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-sm text-blue-600 dark:text-blue-400">
                مع {privacyData.overview.consentRecords} سجل موافقة
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">طلبات البيانات</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{privacyData.overview.dataExportRequests + privacyData.overview.dataDeletionRequests}</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileDown className="w-6 h-6 text-purple-600" />
              </div>
            </div>
            <div className="mt-4 flex gap-4">
              <span className="text-sm text-purple-600">
                {privacyData.overview.dataExportRequests} تصدير
              </span>
              <span className="text-sm text-red-600">
                {privacyData.overview.dataDeletionRequests} حذف
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">نسبة الامتثال</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{privacyData.overview.complianceScore}%</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div 
                  className={`h-2.5 rounded-full ${privacyData.overview.complianceScore > 80 ? 'bg-green-600 dark:bg-green-500' : privacyData.overview.complianceScore > 60 ? 'bg-yellow-500 dark:bg-yellow-400' : 'bg-red-600 dark:bg-red-500'}`} 
                  style={{ width: `${privacyData.overview.complianceScore}%` }}
                ></div>
              </div>
            </div>
            <div className="mt-1">
              <span className="text-sm text-green-600 dark:text-green-400">
                {privacyData.overview.privacySettings} إعداد خصوصية نشط
              </span>
            </div>
          </div>
        </div>

        {/* Two Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Requests */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">طلبات البيانات الأخيرة</h3>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => {
                    const userId = prompt('أدخل معرف المستخدم:');
                    if (userId) handlePrivacyAction('export_data', userId);
                  }}
                  className="px-3 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700"
                >
                  طلب تصدير جديد
                </button>
              </div>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {privacyData.recentRequests.length > 0 ? (
                privacyData.recentRequests.map((request) => (
                  <div key={request.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 space-x-reverse">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gray-900 dark:text-white">{request.user.name}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400">{request.user.email}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                            <span>نوع الطلب: {request.type === 'data_export' ? 'تصدير بيانات' : 'حذف بيانات'}</span>
                            <span>تاريخ الطلب: {new Date(request.requestedAt).toLocaleString('ar-SA')}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(request.status)}`}>
                          {request.status === 'completed' ? 'مكتمل' : 
                           request.status === 'processing' ? 'قيد المعالجة' : 
                           request.status === 'pending' ? 'قيد الانتظار' : 
                           request.status === 'rejected' ? 'مرفوض' : request.status}
                        </span>
                        {request.status === 'pending' && (
                          <button 
                            onClick={() => handlePrivacyAction('approve_deletion', undefined, request.id)}
                            className="p-1 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-gray-500 dark:text-gray-400">
                  لا توجد طلبات بيانات حديثة
                </div>
              )}
            </div>
          </div>

          {/* Privacy Notifications */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">إشعارات الخصوصية</h3>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700">
              {privacyData.privacyNotifications.length > 0 ? (
                privacyData.privacyNotifications.map((notification) => (
                  <div key={notification.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 space-x-reverse">
                        <div className={`p-2 rounded-full ${getSeverityColor(notification.severity)}`}>
                          <AlertTriangle className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{notification.message}</p>
                          <div className="mt-1 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                            <span>النوع: {notification.type}</span>
                            <span>{new Date(notification.createdAt).toLocaleString('ar-SA')}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(notification.severity)}`}>
                          {notification.severity === 'critical' ? 'حرج' : 
                           notification.severity === 'high' ? 'عالي' : 
                           notification.severity === 'medium' ? 'متوسط' : 
                           notification.severity === 'low' ? 'منخفض' : notification.severity}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-6 text-center text-gray-500 dark:text-gray-400">
                  لا توجد إشعارات خصوصية حديثة
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Privacy Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 overflow-hidden">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">إجراءات الخصوصية</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 divide-x-0 md:divide-x divide-gray-200 dark:divide-gray-700 rtl:divide-x-reverse">
            <div className="p-6 flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-medium text-gray-900 dark:text-white">البحث عن مستخدم</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                البحث عن مستخدم لإدارة خصوصية بياناته وإعداداته
              </p>
              <div className="flex items-center gap-2 mb-3">
                <input 
                  type="text" 
                  placeholder="البحث بالاسم أو البريد الإلكتروني" 
                  className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm"
                />
                <button className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-200">
                  <Search className="w-4 h-4" />
                </button>
              </div>
              <button className="text-blue-600 dark:text-blue-400 text-sm font-medium hover:text-blue-700 dark:hover:text-blue-300 mt-auto">
                عرض كافة المستخدمين ←
              </button>
            </div>

            <div className="p-6 flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                <Archive className="w-5 h-5 text-purple-600" />
                <h3 className="text-sm font-medium text-gray-900 dark:text-white">تصدير البيانات</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                تصدير بيانات المستخدمين بما يتوافق مع متطلبات GDPR
              </p>
              <div className="space-y-2 mb-3">
                <button className="w-full px-3 py-2 text-sm bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded hover:bg-purple-200 text-right">
                  تصدير بيانات مستخدم محدد
                </button>
                <button className="w-full px-3 py-2 text-sm bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded hover:bg-purple-200 text-right">
                  تصدير بيانات مجمعة
                </button>
              </div>
              <div className="mt-auto">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {privacyData.consentStats.pendingRequests} طلب معلق
                </span>
              </div>
            </div>

            <div className="p-6 flex flex-col">
              <div className="flex items-center gap-3 mb-4">
                <UserX className="w-5 h-5 text-red-600" />
                <h3 className="text-sm font-medium text-gray-900 dark:text-white">حذف البيانات</h3>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                حذف بيانات المستخدمين نهائياً حسب طلبهم أو وفقاً للسياسات
              </p>
              <div className="space-y-2 mb-3">
                <button 
                  onClick={() => {
                    const userId = prompt('أدخل معرف المستخدم:');
                    if (userId) handlePrivacyAction('delete_data', userId, undefined, 'طلب المستخدم');
                  }}
                  className="w-full px-3 py-2 text-sm bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded hover:bg-red-200 text-right"
                >
                  طلب حذف بيانات مستخدم
                </button>
                <button className="w-full px-3 py-2 text-sm bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded hover:bg-red-200 text-right">
                  مراجعة طلبات الحذف
                </button>
              </div>
              <div className="mt-auto">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {privacyData.consentStats.withdrawnConsents} موافقة مسحوبة
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAuditTab = () => {
    if (auditLoading || !auditData) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
          <span className="mr-3 text-gray-600 dark:text-gray-400">جاري تحميل سجلات التدقيق...</span>
        </div>
      );
    }

    const getEventTypeIcon = (eventType: string) => {
      switch (eventType) {
        case 'admin_login':
        case 'admin_logout':
          return <User className="w-4 h-4" />;
        case 'user_created':
        case 'user_updated':
        case 'user_deleted':
          return <Users className="w-4 h-4" />;
        case 'security_violation':
          return <AlertTriangle className="w-4 h-4" />;
        case 'data_export':
        case 'data_deletion':
          return <FileDown className="w-4 h-4" />;
        case 'system_config_changed':
          return <Settings className="w-4 h-4" />;
        default:
          return <Activity className="w-4 h-4" />;
      }
    };

    const getEventTypeColor = (eventType: string) => {
      switch (eventType) {
        case 'security_violation':
          return 'text-red-600 dark:text-red-300 bg-red-100 dark:bg-red-900/30';
        case 'admin_login':
        case 'admin_logout':
          return 'text-blue-600 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/30';
        case 'data_export':
        case 'data_deletion':
          return 'text-purple-600 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/30';
        case 'user_deleted':
          return 'text-orange-600 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/30';
        default:
          return 'text-gray-600 dark:text-gray-400 bg-gray-100 dark:bg-gray-700';
      }
    };

    const getSeverityColor = (severity: string) => {
      switch (severity) {
        case 'critical': return 'text-red-800 dark:text-red-300 bg-red-100 dark:bg-red-900/30';
        case 'high': return 'text-orange-800 dark:text-orange-300 bg-orange-100 dark:bg-orange-900/30';
        case 'medium': return 'text-yellow-800 dark:text-yellow-300 bg-yellow-100 dark:bg-yellow-900/30';
        case 'low': return 'text-green-800 dark:text-green-300 bg-green-100 dark:bg-green-900/30';
        default: return 'text-gray-800 dark:text-gray-300 bg-gray-100 dark:bg-gray-700';
      }
    };

    return (
      <div className="space-y-6">
        {/* Filters and Controls */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 p-4">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">سجلات التدقيق الأمني</h3>
            
            <div className="flex flex-wrap gap-3 items-center">
              {/* Time Range */}
              <select 
                value={auditTimeRange} 
                onChange={(e) => setAuditTimeRange(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="24h">آخر 24 ساعة</option>
                <option value="7d">آخر 7 أيام</option>
                <option value="30d">آخر 30 يوم</option>
                <option value="90d">آخر 90 يوم</option>
                <option value="all">الكل</option>
              </select>

              {/* Event Type Filter */}
              <select 
                value={auditFilters.eventType} 
                onChange={(e) => setAuditFilters({...auditFilters, eventType: e.target.value})}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="all">كافة الأحداث</option>
                {auditData.filters.eventTypes.map(type => (
                  <option key={type} value={type}>
                    {type === 'admin_login' ? 'تسجيل دخول المدير' :
                     type === 'admin_logout' ? 'تسجيل خروج المدير' :
                     type === 'user_created' ? 'إنشاء مستخدم' :
                     type === 'user_updated' ? 'تحديث مستخدم' :
                     type === 'user_deleted' ? 'حذف مستخدم' :
                     type === 'security_violation' ? 'انتهاك أمني' :
                     type === 'data_export' ? 'تصدير بيانات' :
                     type === 'data_deletion' ? 'حذف بيانات' :
                     type === 'system_config_changed' ? 'تغيير إعدادات النظام' : type}
                  </option>
                ))}
              </select>

              {/* Severity Filter */}
              <select 
                value={auditFilters.severity} 
                onChange={(e) => setAuditFilters({...auditFilters, severity: e.target.value})}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="all">كافة المستويات</option>
                <option value="critical">حرج</option>
                <option value="high">عالي</option>
                <option value="medium">متوسط</option>
                <option value="low">منخفض</option>
              </select>

              {/* Admin Filter */}
              <select 
                value={auditFilters.adminId} 
                onChange={(e) => setAuditFilters({...auditFilters, adminId: e.target.value})}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">كافة المديرين</option>
                {auditData.filters.availableAdmins.map(admin => (
                  <option key={admin.id} value={admin.id}>
                    {admin.name}
                  </option>
                ))}
              </select>

              {/* Search */}
              <div className="flex items-center gap-1">
                <input 
                  type="text" 
                  placeholder="بحث في السجلات..." 
                  value={auditFilters.search}
                  onChange={(e) => setAuditFilters({...auditFilters, search: e.target.value})}
                  className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm w-48 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                />
                <button className="p-2 bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-200">
                  <Search className="w-4 h-4" />
                </button>
              </div>

              <button 
                onClick={fetchAuditData}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:text-white"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">إجمالي الأحداث</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{auditData.summary.totalEvents.toLocaleString()}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                <Activity className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">أحداث حرجة</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{auditData.summary.actionStats?.security_violation || 0}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">المديرين النشطين</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{auditData.summary.topAdmins.length}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                <User className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">أحداث أمنية</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{auditData.summary.actionStats?.security_violation || 0}</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Audit Logs Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 overflow-hidden">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">سجل الأحداث التفصيلي</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    الحدث
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    المستوى
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    المدير
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    التفاصيل
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    التوقيت
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    IP Address
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {auditData.auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-full ${getEventTypeColor(log.eventType)}`}>
                          {getEventTypeIcon(log.eventType)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {log.eventType === 'admin_login' ? 'تسجيل دخول مدير' :
                             log.eventType === 'admin_logout' ? 'تسجيل خروج مدير' :
                             log.eventType === 'user_created' ? 'إنشاء مستخدم' :
                             log.eventType === 'user_updated' ? 'تحديث مستخدم' :
                             log.eventType === 'user_deleted' ? 'حذف مستخدم' :
                             log.eventType === 'security_violation' ? 'انتهاك أمني' :
                             log.eventType === 'data_export' ? 'تصدير بيانات' :
                             log.eventType === 'data_deletion' ? 'حذف بيانات' :
                             log.eventType}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 max-w-xs truncate">
                            {log.description}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(log.severity)}`}>
                        {log.severity === 'critical' ? 'حرج' :
                         log.severity === 'high' ? 'عالي' :
                         log.severity === 'medium' ? 'متوسط' :
                         log.severity === 'low' ? 'منخفض' : log.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {log.admin ? (
                        <div className="text-sm">
                          <div className="font-medium text-gray-900 dark:text-white">{log.admin.name}</div>
                          <div className="text-gray-500 dark:text-gray-400 text-xs">{log.admin.email}</div>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">نظام</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {log.details && (
                        <div className="text-sm text-gray-600 dark:text-gray-400 max-w-xs">
                          <details className="cursor-pointer">
                            <summary className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300">عرض التفاصيل</summary>
                            <div className="mt-2 text-xs bg-gray-50 dark:bg-gray-700 p-2 rounded max-h-20 overflow-y-auto text-gray-900 dark:text-white">
                              {log.details}
                            </div>
                          </details>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(log.createdAt).toLocaleString('ar-SA')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400 font-mono">
                      {log.ipAddress}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {auditData.pagination.totalPages > 1 && (
            <div className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">
                  عرض {((auditData.pagination.currentPage - 1) * 20) + 1} إلى {Math.min(auditData.pagination.currentPage * 20, auditData.pagination.totalCount)} من أصل {auditData.pagination.totalCount} سجل
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setAuditPage(auditPage - 1)}
                    disabled={!auditData.pagination.hasPrev}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    السابق
                  </button>
                  <span className="px-3 py-1 text-sm">
                    الصفحة {auditData.pagination.currentPage} من {auditData.pagination.totalPages}
                  </span>
                  <button 
                    onClick={() => setAuditPage(auditPage + 1)}
                    disabled={!auditData.pagination.hasNext}
                    className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100 dark:hover:bg-gray-700 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    التالي
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Critical Events Sidebar */}
        {auditData.summary.criticalEvents && auditData.summary.criticalEvents.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                الأحداث الحرجة الأخيرة
              </h3>
            </div>
            <div className="divide-y divide-gray-200 dark:divide-gray-700 max-h-80 overflow-y-auto">
              {auditData.summary.criticalEvents.map((event) => (
                <div key={event.id} className="p-4 hover:bg-red-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-red-800">{event.description}</p>
                      <div className="mt-1 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                        <span>النوع: {event.eventType}</span>
                        <span>الوقت: {new Date(event.createdAt).toLocaleString('ar-SA')}</span>
                        {event.admin && (
                          <span>بواسطة: {event.admin.name}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const render2FATab = () => {
    if (twoFactorLoading || !twoFactorData) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 dark:border-blue-400"></div>
          <span className="mr-3 text-gray-600 dark:text-gray-400">جاري تحميل بيانات المصادقة الثنائية...</span>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* 2FA Status */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                  twoFactorData.enabled ? 'bg-green-100 dark:bg-green-900/30' : 'bg-yellow-100 dark:bg-yellow-900/30'
                }`}>
                  <Smartphone className={`w-6 h-6 ${
                    twoFactorData.enabled ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'
                  }`} />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">المصادقة الثنائية (2FA)</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {twoFactorData.enabled 
                      ? 'تم تفعيل المصادقة الثنائية لحسابك' 
                      : 'يُنصح بتفعيل المصادقة الثنائية لحماية إضافية'
                    }
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  twoFactorData.enabled 
                    ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' 
                    : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                }`}>
                  {twoFactorData.enabled ? 'مُفعّل' : 'غير مُفعّل'}
                </span>
              </div>
            </div>

            {/* Setup or Management */}
            {!twoFactorData.enabled ? (
              // Setup 2FA
              <div className="space-y-6">
                {twoFactorData.qrCode ? (
                  // Show QR Code for setup
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">امسح رمز QR</h4>
                      <div className="bg-white dark:bg-gray-700 p-4 border dark:border-gray-600 rounded-lg">
                        <img src={twoFactorData.qrCode} alt="QR Code" className="mx-auto" />
                      </div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-2">
                        استخدم تطبيق مثل Google Authenticator أو Authy لمسح هذا الرمز
                      </p>
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">أو أدخل المفتاح يدوياً</h4>
                      <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded border dark:border-gray-600">
                        <code className="text-sm font-mono break-all text-gray-900 dark:text-white">{twoFactorData.manualEntryKey}</code>
                        <button 
                          onClick={() => navigator.clipboard.writeText(twoFactorData.manualEntryKey!)}
                          className="mr-2 p-1 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-300"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="mt-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300 mb-2">
                          أدخل الرمز المكون من 6 أرقام
                        </label>
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            value={verificationToken}
                            onChange={(e) => setVerificationToken(e.target.value)}
                            placeholder="123456" 
                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-center font-mono bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                            maxLength={6}
                          />
                          <button 
                            onClick={() => handle2FAAction('enable', verificationToken)}
                            disabled={verificationToken.length !== 6}
                            className="px-4 py-2 bg-green-600 dark:bg-green-500 text-white rounded hover:bg-green-700 dark:hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            تفعيل 2FA
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Start setup
                  <div className="text-center py-8">
                    <Smartphone className="w-16 h-16 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                    <h4 className="text-lg font-medium text-gray-900 dark:text-white mb-2">تفعيل المصادقة الثنائية</h4>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      احمِ حسابك بطبقة أمان إضافية باستخدام المصادقة الثنائية
                    </p>
                    <button 
                      onClick={fetch2FAData}
                      className="bg-blue-600 dark:bg-blue-500 text-white px-6 py-2 rounded hover:bg-blue-700 dark:hover:bg-blue-600"
                    >
                      بدء الإعداد
                    </button>
                  </div>
                )}
              </div>
            ) : (
              // Manage 2FA
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                      <div>
                        <div className="text-sm font-medium text-green-800 dark:text-green-300">مُفعّل</div>
                        <div className="text-xs text-green-600 dark:text-green-400">المصادقة الثنائية نشطة</div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <Key className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      <div>
                        <div className="text-sm font-medium text-blue-800 dark:text-blue-300">{twoFactorData.backupCodesRemaining} رموز</div>
                        <div className="text-xs text-blue-600 dark:text-blue-400">رموز احتياطية متبقية</div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <Clock className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                      <div>
                        <div className="text-sm font-medium text-gray-800 dark:text-gray-300">نشط</div>
                        <div className="text-xs text-gray-600 dark:text-gray-400">منذ التفعيل</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-3">
                  <button 
                    onClick={() => {
                      const token = prompt('أدخل الرمز الحالي للمصادقة الثنائية:');
                      if (token) handle2FAAction('regenerate_backup_codes', token);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded hover:bg-blue-700 dark:hover:bg-blue-600"
                  >
                    <RotateCw className="w-4 h-4" />
                    إعادة توليد الرموز الاحتياطية
                  </button>
                  <button 
                    onClick={() => {
                      if (confirm('هل أنت متأكد من إلغاء تفعيل المصادقة الثنائية؟')) {
                        const token = prompt('أدخل الرمز الحالي أو الرمز الاحتياطي:');
                        if (token) {
                          // Check if it's a backup code (8 chars) or TOTP (6 chars)
                          if (token.length === 8) {
                            handle2FAAction('disable', undefined, token);
                          } else {
                            handle2FAAction('disable', token);
                          }
                        }
                      }
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 dark:bg-red-500 text-white rounded hover:bg-red-700 dark:hover:bg-red-600"
                  >
                    <Power className="w-4 h-4" />
                    إلغاء تفعيل 2FA
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Backup Codes Modal */}
        {showBackupCodes && twoFactorData.enabled && (
          <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full border dark:border-gray-700">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">الرموز الاحتياطية</h3>
                  <button 
                    onClick={() => setShowBackupCodes(false)}
                    className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400"
                  >
                    <XCircle className="w-5 h-5" />
                  </button>
                </div>
                <div className="mb-4">
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                    احفظ هذه الرموز في مكان آمن. يمكنك استخدامها للدخول إذا فقدت هاتفك.
                  </p>
                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded border dark:border-gray-600">
                    {twoFactorData.backupCodes?.map((code, index) => (
                      <div key={index} className="font-mono text-sm text-center py-1 text-gray-900 dark:text-white">
                        {code}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      const codes = twoFactorData.backupCodes?.join('\n');
                      navigator.clipboard.writeText(codes!);
                      alert('تم نسخ الرموز');
                    }}
                    className="flex-1 px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded hover:bg-blue-700 dark:hover:bg-blue-600"
                  >
                    نسخ الرموز
                  </button>
                  <button 
                    onClick={() => setShowBackupCodes(false)}
                    className="flex-1 px-4 py-2 bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 dark:text-gray-300 rounded hover:bg-gray-400 dark:hover:bg-gray-500"
                  >
                    إغلاق
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderSettingsTab = () => {
    if (settingsLoading || !securitySettingsData) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="mr-3 text-gray-600 dark:text-gray-400">جاري تحميل إعدادات الأمان...</span>
        </div>
      );
    }

    const { settings, stats } = securitySettingsData;
    
    const updateFormData = (category: string, field: string, value: any) => {
      if (!settingsFormData) return;
      
      setSettingsFormData({
        ...settingsFormData,
        [category]: {
          ...settingsFormData[category as keyof typeof settingsFormData],
          [field]: value
        }
      });
    };
    
    const currentSettings = settingsFormData || settings;
    
    // Ensure we have valid settings before rendering form elements
    if (!currentSettings) {
      return (
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="mr-3 text-gray-600 dark:text-gray-400">جاري تحميل إعدادات الأمان...</span>
        </div>
      );
    }

    return (
      <div className="space-y-6">
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">الجلسات النشطة</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.activeSessions}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">IP محظورة</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.blockedIPs}</p>
              </div>
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-lg flex items-center justify-center">
                <Ban className="w-6 h-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">أحداث أمنية</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.recentEventsCount}</p>
              </div>
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900/30 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">وضع الصيانة</p>
                <p className="text-lg font-semibold text-gray-900 dark:text-white">
                  {settings.securityFeatures.maintenanceMode ? 'مُفعّل' : 'غير مُفعّل'}
                </p>
              </div>
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                settings.securityFeatures.maintenanceMode ? 'bg-red-100 dark:bg-red-900/30' : 'bg-green-100 dark:bg-green-900/30'
              }`}>
                <Wrench className={`w-6 h-6 ${
                  settings.securityFeatures.maintenanceMode ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'
                }`} />
              </div>
            </div>
          </div>
        </div>

        {/* Settings Categories */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Password Policy */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Key className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">سياسة كلمات المرور</h3>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">الحد الأدنى للطول</label>
                <input 
                    type="number" 
                    value={currentSettings.passwordPolicy.minLength}
                    onChange={(e) => updateFormData('passwordPolicy', 'minLength', parseInt(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    min={6} max={50}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">منع إعادة الاستخدام</label>
                <input 
                    type="number" 
                    value={currentSettings.passwordPolicy.preventReuse}
                    onChange={(e) => updateFormData('passwordPolicy', 'preventReuse', parseInt(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    min={0} max={10}
                  />
                </div>
              </div>
              <div className="space-y-3">
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.passwordPolicy.requireUppercase}
                    onChange={(e) => updateFormData('passwordPolicy', 'requireUppercase', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">يتطلب أحرف كبيرة</span>
                </label>
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.passwordPolicy.requireLowercase}
                    onChange={(e) => updateFormData('passwordPolicy', 'requireLowercase', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">يتطلب أحرف صغيرة</span>
                </label>
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.passwordPolicy.requireNumbers}
                    onChange={(e) => updateFormData('passwordPolicy', 'requireNumbers', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">يتطلب أرقام</span>
                </label>
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.passwordPolicy.requireSpecialChars}
                    onChange={(e) => updateFormData('passwordPolicy', 'requireSpecialChars', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">يتطلب رموز خاصة</span>
                </label>
              </div>
            </div>
          </div>

          {/* Session Management */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-green-600 dark:text-green-400" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">إدارة الجلسات</h3>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">انتهاء الجلسة (دقيقة)</label>
                <input 
                    type="number" 
                    value={currentSettings.sessionManagement.sessionTimeout}
                    onChange={(e) => updateFormData('sessionManagement', 'sessionTimeout', parseInt(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    min={15} max={1440}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">الحد الأقصى للجلسات</label>
                <input 
                    type="number" 
                    value={currentSettings.sessionManagement.maxConcurrentSessions}
                    onChange={(e) => updateFormData('sessionManagement', 'maxConcurrentSessions', parseInt(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    min={1} max={10}
                  />
                </div>
              </div>
              <div className="space-y-3">
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.sessionManagement.requireReauthForSensitive}
                    onChange={(e) => updateFormData('sessionManagement', 'requireReauthForSensitive', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">إعادة مصادقة للعمليات الحساسة</span>
                </label>
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.sessionManagement.logoutOnBrowserClose}
                    onChange={(e) => updateFormData('sessionManagement', 'logoutOnBrowserClose', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">تسجيل خروج عند إغلاق المتصفح</span>
                </label>
              </div>
            </div>
          </div>

          {/* Security Features */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">ميزات الأمان</h3>
              </div>
            </div>
            <div className="p-6 space-y-3">
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">حماية من الهجمات العنيفة</span>
                <input 
                  type="checkbox" 
                  checked={currentSettings.securityFeatures.bruteForceProtection} 
                  onChange={(e) => updateFormData('securityFeatures', 'bruteForceProtection', e.target.checked)}
                  className="rounded" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">تحديد معدل الطلبات</span>
                <input 
                  type="checkbox" 
                  checked={currentSettings.securityFeatures.rateLimiting} 
                  onChange={(e) => updateFormData('securityFeatures', 'rateLimiting', e.target.checked)}
                  className="rounded" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">حظر IP التلقائي</span>
                <input 
                  type="checkbox" 
                  checked={currentSettings.securityFeatures.ipBlocking} 
                  onChange={(e) => updateFormData('securityFeatures', 'ipBlocking', e.target.checked)}
                  className="rounded" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">كشف النشاط المشبوه</span>
                <input 
                  type="checkbox" 
                  checked={currentSettings.securityFeatures.suspiciousActivityDetection} 
                  onChange={(e) => updateFormData('securityFeatures', 'suspiciousActivityDetection', e.target.checked)}
                  className="rounded" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">إشعارات البريد الإلكتروني</span>
                <input 
                  type="checkbox" 
                  checked={currentSettings.securityFeatures.emailNotifications} 
                  onChange={(e) => updateFormData('securityFeatures', 'emailNotifications', e.target.checked)}
                  className="rounded" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">وضع الصيانة</span>
                <input 
                  type="checkbox" 
                  checked={currentSettings.securityFeatures.maintenanceMode} 
                  onChange={(e) => {
                    if (e.target.checked) {
                      if (confirm('هل أنت متأكد من تفعيل وضع الصيانة؟ سيمنع هذا المستخدمين من الوصول للموقع.')) {
                        updateFormData('securityFeatures', 'maintenanceMode', true);
                        handleSecurityAction('enable_maintenance_mode', { currentFeatures: currentSettings.securityFeatures });
                      }
                    } else {
                      updateFormData('securityFeatures', 'maintenanceMode', false);
                      handleSecurityAction('disable_maintenance_mode', { currentFeatures: currentSettings.securityFeatures });
                    }
                  }}
                  className="rounded" 
                />
              </label>
            </div>
          </div>

          {/* API Security */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center gap-3">
                <Server className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">أمان API</h3>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">طلبات/دقيقة</label>
                <input 
                    type="number" 
                    value={currentSettings.apiSecurity.rateLimitPerMinute}
                    onChange={(e) => updateFormData('apiSecurity', 'rateLimitPerMinute', parseInt(e.target.value))}
                    className="mt-1 w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-xs bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    min={1} max={1000}
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">طلبات/ساعة</label>
                <input 
                    type="number" 
                    value={currentSettings.apiSecurity.rateLimitPerHour}
                    onChange={(e) => updateFormData('apiSecurity', 'rateLimitPerHour', parseInt(e.target.value))}
                    className="mt-1 w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-xs bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300 dark:text-gray-300">طلبات/يوم</label>
                <input 
                    type="number" 
                    value={currentSettings.apiSecurity.rateLimitPerDay}
                    onChange={(e) => updateFormData('apiSecurity', 'rateLimitPerDay', parseInt(e.target.value))}
                    className="mt-1 w-full px-2 py-1 border border-gray-300 dark:border-gray-600 rounded text-xs bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.apiSecurity.requireApiKey}
                    onChange={(e) => updateFormData('apiSecurity', 'requireApiKey', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">يتطلب مفتاح API</span>
                </label>
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.apiSecurity.corsEnabled}
                    onChange={(e) => updateFormData('apiSecurity', 'corsEnabled', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">تمكين CORS</span>
                </label>
                <label className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    checked={currentSettings.apiSecurity.logAllRequests}
                    onChange={(e) => updateFormData('apiSecurity', 'logAllRequests', e.target.checked)}
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 dark:text-gray-300">تسجيل جميع الطلبات</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">إجراءات سريعة</h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <button 
                onClick={() => {
                  if (confirm('هل أنت متأكد من إلغاء حظر جميع عناوين IP؟')) {
                    handleSecurityAction('clear_blocked_ips');
                  }
                }}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 dark:bg-blue-500 text-white rounded hover:bg-blue-700 dark:hover:bg-blue-600"
              >
                <Ban className="w-4 h-4" />
                إلغاء حظر جميع IP
              </button>
              <button 
                onClick={() => {
                  if (confirm('هل أنت متأكد من إنهاء جميع جلسات المديرين الأخرين؟')) {
                    handleSecurityAction('force_logout_all');
                  }
                }}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-orange-600 dark:bg-orange-500 text-white rounded hover:bg-orange-700 dark:hover:bg-orange-600"
              >
                <LogOut className="w-4 h-4" />
                إنهاء جميع الجلسات
              </button>
              <button 
                onClick={() => {
                  if (confirm('هل أنت متأكد من إعادة تعيين عدادات محاولات الدخول الفاشلة؟')) {
                    handleSecurityAction('reset_failed_attempts');
                  }
                }}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-green-600 dark:bg-green-500 text-white rounded hover:bg-green-700 dark:hover:bg-green-600"
              >
                <RotateCw className="w-4 h-4" />
                إعادة تعيين المحاولات
              </button>
              <button 
                onClick={fetchSecuritySettingsData}
                className="flex items-center justify-center gap-2 px-4 py-2 bg-gray-600 dark:bg-gray-500 text-white rounded hover:bg-gray-700 dark:hover:bg-gray-600"
              >
                <RefreshCw className="w-4 h-4" />
                تحديث البيانات
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">الأمان والخصوصية</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              إدارة أمان النظام وحماية خصوصية المستخدمين
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-400 rounded-full"></div>
            <span className="text-sm text-gray-600 dark:text-gray-400">النظام آمن</span>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8 px-6" dir="ltr">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    // Update URL for deep linking
                    router.replace(`${pathname}?tab=${tab.id}`);
                  }}
                  className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 dark:border-blue-400 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'overview' && renderOverviewTab()}
          {activeTab === 'monitoring' && renderMonitoringTab()}
          {activeTab === 'audit' && renderAuditTab()}
          {activeTab === 'privacy' && renderPrivacyTab()}
          {activeTab === '2fa' && render2FATab()}
          {activeTab === 'settings' && renderSettingsTab()}
        </div>
      </div>
    </div>
  );
}
