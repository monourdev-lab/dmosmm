'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { useUserCredits } from '@/contexts/UserCreditsContext';
import { useUserPlans } from '@/contexts/UserPlansContext';
import Avatar from '@/components/ui/Avatar';
import { 
  User, 
  Mail, 
  Calendar,
  Camera,
  Edit2,
  Save,
  X,
  Shield,
  Award,
  Activity,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertTriangle,
  Crown,
  Star,
  Download,
  Copy,
  Settings,
  BarChart3,
  CreditCard,
  Bell,
  Globe,
  Bookmark,
  FileText,
  Plus,
  ExternalLink,
  EyeOff,
  Eye
} from 'lucide-react';

interface UserStats {
  totalDownloads: number;
  memberSince: Date;
  lastActivity: Date;
  profileViews: number;
  achievementsCount: number;
  communityRank: number;
  totalCreditsUsed: number;
  favoriteCategories: string[];
}

// Level definitions with rewards (max 10% discount)
const levelDefinitions = [
  {
    id: 'bronze',
    nameAr: 'البرونزي',
    minDownloads: 0,
    maxDownloads: 99,
    discount: 3,
    color: '#CD7F32',
    icon: '🥉',
    benefits: ['خصم 3% على جميع الباقات', 'دعم فني أساسي', 'وصول للمحتوى المجاني']
  },
  {
    id: 'silver',
    nameAr: 'الفضي', 
    minDownloads: 100,
    maxDownloads: 499,
    discount: 5,
    color: '#C0C0C0',
    icon: '🥈',
    benefits: ['خصم 5% على جميع الباقات', 'دعم فني متقدم', 'وصول مبكر للمحتوى الجديد', 'إشعارات مخصصة']
  },
  {
    id: 'gold',
    nameAr: 'الذهبي',
    minDownloads: 500,
    maxDownloads: 999, 
    discount: 7,
    color: '#FFD700',
    icon: '🥇',
    benefits: ['خصم 7% على جميع الباقات', 'دعم فني VIP', 'محتوى حصري شهري', 'مراجعات أولوية', 'شارات خاصة']
  },
  {
    id: 'platinum',
    nameAr: 'البلاتيني',
    minDownloads: 1000,
    maxDownloads: Infinity,
    discount: 10,
    color: '#E5E4E2', 
    icon: '💎',
    benefits: ['خصم 10% على جميع الباقات', 'دعم فني مخصص', 'وصول كامل للمحتوى الحصري', 'استشارات تصميم مجانية', 'شارات VIP حصرية']
  }
];

// Enhanced badge definitions organized by categories
const badgeCategories = {
  activity: {
    nameAr: 'النشاط',
    icon: '⚡',
    badges: [
      {
        id: 'first-download',
        nameAr: 'التحميل الأول',
        descriptionAr: 'أول تحميل في النظام',
        icon: '🚀',
        rarity: 'common' as const,
        color: '#10B981',
        requirement: 'تحميل أول ملف'
      },
      {
        id: 'power-user',
        nameAr: 'مستخدم متقدم',
        descriptionAr: 'أكثر من 100 تحميل',
        icon: '⚡',
        rarity: 'rare' as const,
        color: '#3B82F6',
        requirement: '100 تحميل'
      },
      {
        id: 'download-master',
        nameAr: 'خبير التحميل',
        descriptionAr: 'أكثر من 500 تحميل',
        icon: '🔥',
        rarity: 'epic' as const,
        color: '#F59E0B',
        requirement: '500 تحميل'
      },
      {
        id: 'download-legend',
        nameAr: 'أسطورة التحميل',
        descriptionAr: 'أكثر من 1000 تحميل',
        icon: '🏆',
        rarity: 'legendary' as const,
        color: '#8B5CF6',
        requirement: '1000 تحميل'
      },
      {
        id: 'daily-streak-7',
        nameAr: 'المواظب الأسبوعي',
        descriptionAr: '7 أيام متتالية من النشاط',
        icon: '📅',
        rarity: 'rare' as const,
        color: '#06B6D4',
        requirement: '7 أيام متتالية'
      },
      {
        id: 'daily-streak-30',
        nameAr: 'المواظب الشهري',
        descriptionAr: '30 يوم متتالي من النشاط',
        icon: '🗓️',
        rarity: 'epic' as const,
        color: '#8B5CF6',
        requirement: '30 يوم متتالي'
      }
    ]
  },
  social: {
    nameAr: 'المجتمع',
    icon: '👥',
    badges: [
      {
        id: 'first-review',
        nameAr: 'أول مراجعة',
        descriptionAr: 'كتابة أول مراجعة للمنتج',
        icon: '⭐',
        rarity: 'common' as const,
        color: '#F59E0B',
        requirement: 'كتابة مراجعة واحدة'
      },
      {
        id: 'helpful-reviewer',
        nameAr: 'مراجع مفيد',
        descriptionAr: '10 مراجعات مفيدة',
        icon: '👍',
        rarity: 'rare' as const,
        color: '#10B981',
        requirement: '10 مراجعات مفيدة'
      },
      {
        id: 'referral-master',
        nameAr: 'سفير المنصة',
        descriptionAr: 'دعوة 5 أصدقاء للانضمام',
        icon: '🤝',
        rarity: 'epic' as const,
        color: '#3B82F6',
        requirement: 'دعوة 5 أشخاص'
      },
      {
        id: 'community-helper',
        nameAr: 'مساعد المجتمع',
        descriptionAr: 'مساعدة المستخدمين الجدد',
        icon: '🆘',
        rarity: 'rare' as const,
        color: '#06B6D4',
        requirement: 'مساعدة 10 مستخدمين'
      }
    ]
  },
  achievement: {
    nameAr: 'الإنجازات',
    icon: '🏆', 
    badges: [
      {
        id: 'early-adopter',
        nameAr: 'المستخدم الأول',
        descriptionAr: 'انضم في الأشهر الأولى',
        icon: '🌟',
        rarity: 'epic' as const,
        color: '#8B5CF6',
        requirement: 'عضوية مبكرة'
      },
      {
        id: 'premium-member',
        nameAr: 'عضو مميز',
        descriptionAr: 'عضو في باقة مدفوعة',
        icon: '💎',
        rarity: 'legendary' as const,
        color: '#F59E0B',
        requirement: 'شراء باقة مدفوعة'
      },
      {
        id: 'email-verified',
        nameAr: 'بريد مؤكد',
        descriptionAr: 'تأكيد البريد الإلكتروني',
        icon: '✅',
        rarity: 'common' as const,
        color: '#10B981',
        requirement: 'تأكيد البريد'
      },
      {
        id: 'profile-complete',
        nameAr: 'ملف مكتمل',
        descriptionAr: 'اكتمال جميع بيانات الملف الشخصي',
        icon: '📝',
        rarity: 'common' as const,
        color: '#10B981',
        requirement: 'إكمال الملف الشخصي'
      },
      {
        id: 'beta-tester',
        nameAr: 'مختبر بيتا',
        descriptionAr: 'اختبار الميزات الجديدة',
        icon: '🧪',
        rarity: 'legendary' as const,
        color: '#EC4899',
        requirement: 'اختبار 3 ميزات جديدة'
      }
    ]
  },
  special: {
    nameAr: 'الشارات الخاصة',
    icon: '🎖️',
    badges: [
      {
        id: 'vip-member',
        nameAr: 'عضو VIP',
        descriptionAr: 'عضوية VIP خاصة',
        icon: '👑',
        rarity: 'legendary' as const,
        color: '#7C3AED',
        requirement: 'دعوة خاصة'
      },
      {
        id: 'top-contributor',
        nameAr: 'أفضل مساهم',
        descriptionAr: 'أعلى مساهمة في المجتمع',
        icon: '🌟',
        rarity: 'legendary' as const,
        color: '#F59E0B',
        requirement: 'مساهمة استثنائية'
      },
      {
        id: 'anniversary',
        nameAr: 'الذكرى السنوية',
        descriptionAr: 'عام كامل في المنصة',
        icon: '🎂',
        rarity: 'epic' as const,
        color: '#EC4899',
        requirement: 'عضوية لمدة سنة'
      }
    ]
  }
};

// Flatten all badges for easy access
const allBadgeDefinitions = Object.values(badgeCategories).flatMap(category => category.badges);

// Helper function to get user's current level
function getUserLevel(downloads: number) {
  return levelDefinitions.find(level => 
    downloads >= level.minDownloads && downloads <= level.maxDownloads
  ) || levelDefinitions[0];
}

// Helper function to get next level
function getNextLevel(downloads: number) {
  const currentLevel = getUserLevel(downloads);
  const currentIndex = levelDefinitions.findIndex(level => level.id === currentLevel.id);
  return levelDefinitions[currentIndex + 1] || null;
}

// Helper function to calculate progress to next level
function getLevelProgress(downloads: number) {
  const currentLevel = getUserLevel(downloads);
  const nextLevel = getNextLevel(downloads);
  
  if (!nextLevel) return { progress: 100, remaining: 0 };
  
  const progress = ((downloads - currentLevel.minDownloads) / (nextLevel.minDownloads - currentLevel.minDownloads)) * 100;
  const remaining = nextLevel.minDownloads - downloads;
  
  return { progress: Math.min(100, progress), remaining };
}

// Enhanced badge component
function UserBadge({ badge, size = 'md', showTooltip = true, locked = false }: { 
  badge: any,
  size?: 'sm' | 'md' | 'lg',
  showTooltip?: boolean,
  locked?: boolean
}) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-lg',
    md: 'w-12 h-12 text-2xl',
    lg: 'w-16 h-16 text-3xl'
  };

  const rarityBorder = {
    common: 'ring-2 ring-gray-300 dark:ring-gray-600',
    rare: 'ring-2 ring-blue-400 dark:ring-blue-500',
    epic: 'ring-2 ring-purple-400 dark:ring-purple-500', 
    legendary: 'ring-2 ring-yellow-400 dark:ring-yellow-500'
  };

  return (
    <div className="relative">
      <div 
        className={`${sizeClasses[size]} rounded-full flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-110 cursor-pointer ${(rarityBorder as any)[badge.rarity] || ''} ${locked ? 'opacity-40 grayscale' : ''}`}
        style={{ backgroundColor: locked ? '#9CA3AF' : badge.color }}
        title={showTooltip ? `${badge.nameAr}: ${badge.descriptionAr}` : ''}
      >
        <span className="filter drop-shadow-sm">{locked ? '🔒' : badge.icon}</span>
      </div>
      {locked && size !== 'sm' && (
        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-gray-500 rounded-full flex items-center justify-center">
          <span className="text-xs text-white">🔒</span>
        </div>
      )}
    </div>
  );
}

// Enhanced function to get user badges based on criteria
function getUserBadges(userProfile: {
  planType: string;
  memberSince: Date;
  totalDownloads: number;
  emailVerified: boolean;
  profileComplete: boolean;
}) {
  const earnedBadges = [];

  // Activity badges
  if (userProfile.totalDownloads > 0) {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'first-download')!);
  }
  if (userProfile.totalDownloads >= 100) {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'power-user')!);
  }
  if (userProfile.totalDownloads >= 500) {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'download-master')!);
  }
  if (userProfile.totalDownloads >= 1000) {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'download-legend')!);
  }

  // Achievement badges
  const earlyAdopterCutoff = new Date('2024-01-01');
  if (userProfile.memberSince < earlyAdopterCutoff) {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'early-adopter')!);
  }
  if (userProfile.planType !== 'free') {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'premium-member')!);
  }
  if (userProfile.emailVerified) {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'email-verified')!);
  }
  if (userProfile.profileComplete) {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'profile-complete')!);
  }

  // Check for anniversary badge (1 year membership)
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  if (userProfile.memberSince <= oneYearAgo) {
    earnedBadges.push(allBadgeDefinitions.find(b => b.id === 'anniversary')!);
  }

  return earnedBadges.filter(Boolean);
}

export default function ProfilePage() {
  const { data: session, update: updateSession } = useSession();
  const router = useRouter();
  const { credits } = useUserCredits();
  const { creditPlan, monthlyPlan } = useUserPlans();
  
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    bio: '',
    country: 'SA',
    city: '',
    website: '',
    linkedin: '',
    twitter: ''
  });

  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (session?.user) {
      setFormData(prev => ({
        ...prev,
        name: session.user.name || '',
        email: session.user.email || '',
      }));
      loadUserStats();
    }
  }, [session]);

  const loadUserStats = async () => {
    try {
      const response = await fetch('/api/user/stats');
      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          const statsWithDates = {
            ...data.stats,
            memberSince: new Date(data.stats.memberSince),
            lastActivity: new Date(data.stats.lastActivity)
          };
          setUserStats(statsWithDates);
        }
      }
    } catch (error) {
      console.error('Error loading user stats:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          await updateSession();
          setSuccess('تم تحديث الملف الشخصي بنجاح');
          setEditing(false);
          setTimeout(() => setSuccess(''), 3000);
        }
      } else {
        setError('فشل في تحديث الملف الشخصي');
      }
    } catch (error) {
      setError('حدث خطأ أثناء التحديث');
    } finally {
      setLoading(false);
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleCancel = () => {
    if (session?.user) {
      setFormData(prev => ({
        ...prev,
        name: session.user.name || '',
        email: session.user.email || '',
      }));
    }
    setEditing(false);
    setError('');
  };

  const copyToClipboard = (text: string) => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setSuccess('تم النسخ إلى الحافظة');
      setTimeout(() => setSuccess(''), 2000);
    }
  };

  // Mock user stats if not loaded
  const displayStats: UserStats = userStats || {
    totalDownloads: 247,
    memberSince: new Date('2023-06-15'),
    lastActivity: new Date(),
    profileViews: 156,
    achievementsCount: 8,
    communityRank: 42,
    totalCreditsUsed: 1450,
    favoriteCategories: ['تصميم جرافيك', 'صور فوتوغرافية', 'أيقونات']
  };

  const userBadges = getUserBadges({
    planType: (creditPlan || monthlyPlan) ? 'premium' : 'free',
    memberSince: new Date(displayStats.memberSince),
    totalDownloads: displayStats.totalDownloads,
    emailVerified: !!(session?.user as any)?.emailVerified,
    profileComplete: true,
  });

  // Calculate user level and progress
  const currentLevel = getUserLevel(displayStats.totalDownloads);
  const nextLevel = getNextLevel(displayStats.totalDownloads);
  const levelProgress = getLevelProgress(displayStats.totalDownloads);
  const earnedBadgesCount = userBadges.length;
  const totalBadgesCount = allBadgeDefinitions.length;

  if (!session) {
    router.push('/login');
    return null;
  }

  // Recent activity mock data
  const recentActivity = [
    { id: 1, action: 'تحميل ملف', item: 'شعار احترافي', time: 'منذ ساعة', type: 'download' },
    { id: 2, action: 'حصل على شارة', item: 'مستخدم متقدم', time: 'منذ 3 ساعات', type: 'badge' },
    { id: 3, action: 'تسجيل دخول', item: '', time: 'منذ 5 ساعات', type: 'login' },
    { id: 4, action: 'إضافة إلى المفضلة', item: 'تصميم بطاقة أعمال', time: 'منذ يوم', type: 'favorite' },
  ];

  // Quick stats for the overview
  const quickStats = [
    { label: 'التحميلات', value: displayStats.totalDownloads, icon: Download, color: 'blue' },
    { label: 'النقاط', value: credits, icon: Star, color: 'green' },
    { label: 'الشارات', value: userBadges.length, icon: Award, color: 'purple' },
    { label: 'الترتيب', value: `#${displayStats.communityRank}`, icon: Crown, color: 'orange' }
  ];

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto">
        {/* Success/Error Messages */}
        {success && (
          <div className="mb-6 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-500 dark:text-green-400" />
            <span className="text-green-800 dark:text-green-200">{success}</span>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 dark:text-red-400" />
            <span className="text-red-800 dark:text-red-200">{error}</span>
          </div>
        )}

        {/* Clean Profile Header */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8 mb-8">
          <div className="flex flex-col md:flex-row items-start gap-6">
            {/* Avatar */}
            <div className="relative flex-shrink-0">
              <div className="w-24 h-24 rounded-2xl overflow-hidden border-4 border-white dark:border-gray-700 shadow-lg">
                <Avatar
                  src={session.user?.image}
                  name={formData.name}
                  email={formData.email}
                  size={96}
                  className="w-full h-full"
                />
              </div>
              {editing && (
                <button className="absolute -bottom-2 -right-2 w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center hover:bg-blue-600 transition-colors shadow-lg">
                  <Camera className="w-4 h-4" />
                </button>
              )}
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-green-500 border-3 border-white dark:border-gray-700 rounded-full"></div>
            </div>

            {/* Profile Details */}
            <div className="flex-1 min-w-0">
              {editing ? (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="text-2xl font-bold border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="الاسم الكامل"
                  />
                  <textarea
                    value={formData.bio}
                    onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                    className="border border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2 w-full bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="نبذة شخصية..."
                  />
                </div>
              ) : (
                <div>
                  <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                    {formData.name || session.user?.name}
                  </h1>
                  <p className="text-gray-600 dark:text-gray-300 mb-4">
                    {formData.bio || 'مرحباً بكم في ملفي الشخصي في دكان مصمم'}
                  </p>
                  <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>عضو منذ {displayStats.memberSince.toLocaleDateString('ar-SA', { year: 'numeric', month: 'long' })}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Activity className="w-4 h-4" />
                      <span>نشط الآن</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Edit Button */}
            <div className="flex-shrink-0">
              {!editing ? (
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 px-4 py-2 text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <Edit2 className="w-4 h-4" />
                  تعديل
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {loading ? 'حفظ...' : 'حفظ'}
                  </button>
                  <button
                    onClick={handleCancel}
                    className="flex items-center gap-2 px-4 py-2 text-gray-600 dark:text-gray-300 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <X className="w-4 h-4" />
                    إلغاء
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {quickStats.map((stat, index) => {
            const Icon = stat.icon;
            const colorClasses = {
              blue: 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800',
              green: 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800',
              purple: 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800',
              orange: 'bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 border-orange-200 dark:border-orange-800'
            }[stat.color];
            
            return (
              <div key={index} className={`bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6 text-center hover:shadow-md transition-shadow`}>
                <div className={`w-12 h-12 rounded-lg ${colorClasses} flex items-center justify-center mx-auto mb-3`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white mb-1">{stat.value}</div>
                <div className="text-sm text-gray-600 dark:text-gray-300 dark:text-gray-400">{stat.label}</div>
              </div>
            );
          })}
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 mb-6">
          <div className="flex overflow-x-auto p-1">
            {[
              { id: 'overview', label: 'نظرة عامة', icon: User },
              { id: 'achievements', label: 'الإنجازات', icon: Award },
              { id: 'activity', label: 'النشاط', icon: Activity },
              { id: 'settings', label: 'الإعدادات', icon: Settings }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-3 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                      : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-700'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="space-y-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {/* Level Progress Card */}
                <div className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl border border-purple-200 dark:border-purple-800 p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                      <Crown className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                      مستواك الحالي
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{currentLevel.icon}</span>
                      <span className="font-bold text-lg" style={{ color: currentLevel.color }}>{currentLevel.nameAr}</span>
                    </div>
                  </div>
                  
                  {/* Current Level Benefits */}
                  <div className="mb-6">
                    <div className="flex items-center gap-2 mb-3">
                      <Star className="w-5 h-5 text-yellow-500" />
                      <span className="font-semibold text-gray-900 dark:text-white">خصم حالي: {currentLevel.discount}%</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {currentLevel.benefits.map((benefit, index) => (
                        <div key={index} className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                          <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                          <span>{benefit}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Progress to Next Level */}
                  {nextLevel && (
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                          التقدم إلى المستوى التالي: {nextLevel.nameAr} {nextLevel.icon}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {levelProgress.remaining} تحميل متبقي
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 mb-2">
                        <div 
                          className="bg-gradient-to-r from-purple-500 to-blue-500 h-3 rounded-full transition-all duration-1000"
                          style={{ width: `${levelProgress.progress}%` }}
                        ></div>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                        {Math.round(levelProgress.progress)}% مكتمل
                      </div>
                      
                      {/* Next Level Rewards Preview */}
                      <div className="mt-4 p-3 bg-white dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                        <div className="text-sm font-medium text-gray-900 dark:text-white mb-2">
                          مكافآت المستوى التالي:
                        </div>
                        <div className="space-y-1">
                          {nextLevel.benefits.slice(0, 2).map((benefit, index) => (
                            <div key={index} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                              <Star className="w-3 h-3 text-yellow-400 flex-shrink-0" />
                              <span>{benefit}</span>
                            </div>
                          ))}
                          {nextLevel.benefits.length > 2 && (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              +{nextLevel.benefits.length - 2} مكافآت إضافية
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Account Information */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <User className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                    معلومات الحساب
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">البريد الإلكتروني</label>
                      <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-gray-900 dark:text-white">{formData.email}</span>
                        <button
                          onClick={() => copyToClipboard(formData.email)}
                          className="text-gray-400 hover:text-gray-600 dark:text-gray-300 transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-sm font-medium text-gray-500 dark:text-gray-400">تاريخ الانضمام</label>
                      <div className="p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <span className="text-gray-900 dark:text-white">{displayStats.memberSince.toLocaleDateString('ar-SA')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                    النشاط الأخير
                  </h3>
                  <div className="space-y-3">
                    {recentActivity.map((activity) => (
                      <div key={activity.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          activity.type === 'download' ? 'bg-blue-100 text-blue-600' :
                          activity.type === 'badge' ? 'bg-purple-100 text-purple-600' :
                          activity.type === 'login' ? 'bg-green-100 text-green-600' :
                          'bg-orange-100 text-orange-600'
                        }`}>
                          {activity.type === 'download' && <Download className="w-4 h-4" />}
                          {activity.type === 'badge' && <Award className="w-4 h-4" />}
                          {activity.type === 'login' && <User className="w-4 h-4" />}
                          {activity.type === 'favorite' && <Bookmark className="w-4 h-4" />}
                        </div>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {activity.action} {activity.item && <span className="text-gray-600 dark:text-gray-300">• {activity.item}</span>}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{activity.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                {/* Current Plan */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                    الباقة الحالية
                  </h3>
                  {(creditPlan || monthlyPlan) ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {creditPlan ? 'باقة النقاط' : 'باقة شهرية'}
                        </span>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 rounded-lg p-3">
                        {creditPlan && `${(creditPlan as any).creditsRemaining || creditPlan.credits} نقطة متبقية`}
                        {monthlyPlan && monthlyPlan.endDate && `صالحة حتى ${new Date(monthlyPlan.endDate).toLocaleDateString('ar-SA')}`}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-gray-500 dark:text-gray-400 mb-3">لا توجد باقة نشطة</p>
                      <button className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg font-medium hover:bg-blue-700 transition-colors">
                        اختيار باقة
                      </button>
                    </div>
                  )}
                </div>

                {/* Level Rewards Overview */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Crown className="w-5 h-5 text-yellow-500" />
                    جميع المستويات
                  </h3>
                  <div className="space-y-3">
                    {levelDefinitions.map((level) => {
                      const isCurrentLevel = level.id === currentLevel.id;
                      const isAchieved = displayStats.totalDownloads >= level.minDownloads;
                      
                      return (
                        <div 
                          key={level.id} 
                          className={`p-3 rounded-lg border transition-all ${
                            isCurrentLevel 
                              ? 'border-purple-300 dark:border-purple-600 bg-purple-50 dark:bg-purple-900/20' 
                              : isAchieved 
                              ? 'border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20'
                              : 'border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 opacity-60'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-lg">{level.icon}</span>
                              <span className={`font-medium ${
                                isCurrentLevel ? 'text-purple-700 dark:text-purple-300' :
                                isAchieved ? 'text-green-700 dark:text-green-300' :
                                'text-gray-600 dark:text-gray-400'
                              }`}>
                                {level.nameAr}
                              </span>
                              {isCurrentLevel && (
                                <span className="px-2 py-1 bg-purple-100 dark:bg-purple-800 text-purple-700 dark:text-purple-300 text-xs rounded-full font-medium">
                                  حالي
                                </span>
                              )}
                            </div>
                            <span className={`text-sm font-bold ${
                              isCurrentLevel ? 'text-purple-600 dark:text-purple-400' :
                              isAchieved ? 'text-green-600 dark:text-green-400' :
                              'text-gray-500 dark:text-gray-400'
                            }`}>
                              {level.discount}% خصم
                            </span>
                          </div>
                          <div className="text-xs text-gray-600 dark:text-gray-300">
                            {level.minDownloads === 0 ? '0' : level.minDownloads.toLocaleString()} - {level.maxDownloads === Infinity ? '∞' : level.maxDownloads.toLocaleString()} تحميل
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">إجراءات سريعة</h3>
                  <div className="space-y-2">
                    <button className="w-full flex items-center gap-3 p-3 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 rounded-lg transition-colors">
                      <BarChart3 className="w-5 h-5" />
                      <span>عرض الإحصائيات التفصيلية</span>
                      <ExternalLink className="w-4 h-4 mr-auto" />
                    </button>
                    <button className="w-full flex items-center gap-3 p-3 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 rounded-lg transition-colors">
                      <Bell className="w-5 h-5" />
                      <span>إدارة الإشعارات</span>
                      <ExternalLink className="w-4 h-4 mr-auto" />
                    </button>
                    <button className="w-full flex items-center gap-3 p-3 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 dark:bg-gray-700 rounded-lg transition-colors">
                      <Shield className="w-5 h-5" />
                      <span>إعدادات الأمان</span>
                      <ExternalLink className="w-4 h-4 mr-auto" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Achievements Tab */}
          {activeTab === 'achievements' && (
            <div className="space-y-6">
              {/* Overall Progress */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">تقدم الإنجازات</h3>
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    {earnedBadgesCount} من أصل {totalBadgesCount}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mx-auto mb-2">
                      <span className="text-2xl text-white font-bold">{earnedBadgesCount}</span>
                    </div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white">الشارات المحصلة</div>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto mb-2">
                      <span className="text-2xl">{currentLevel.icon}</span>
                    </div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white">{currentLevel.nameAr}</div>
                  </div>
                  <div className="text-center">
                    <div className="w-16 h-16 bg-gradient-to-br from-green-400 to-blue-500 rounded-full flex items-center justify-center mx-auto mb-2">
                      <span className="text-2xl text-white font-bold">{currentLevel.discount}%</span>
                    </div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white">خصم حالي</div>
                  </div>
                </div>
              </div>

              {/* Achievement Challenges */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  التحديات والأهداف
                </h3>
                <div className="space-y-4">
                  {/* Next Level Challenge */}
                  {nextLevel && (
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border border-blue-200 dark:border-blue-700 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Crown className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          <span className="font-semibold text-gray-900 dark:text-white">الوصول إلى {nextLevel.nameAr}</span>
                        </div>
                        <span className="text-sm font-medium text-blue-600 dark:text-blue-400">+{nextLevel.discount - currentLevel.discount}% خصم</span>
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                        حمّل {levelProgress.remaining} ملف إضافي للوصول إلى المستوى التالي
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                        <div 
                          className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-1000"
                          style={{ width: `${levelProgress.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Badge Challenges */}
                  {allBadgeDefinitions.filter(badge => 
                    !userBadges.some(userBadge => userBadge.id === badge.id)
                  ).slice(0, 4).map((badge) => (
                    <div key={badge.id} className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
                      <UserBadge badge={badge} size="sm" locked />
                      <div className="flex-1">
                        <div className="font-medium text-gray-900 dark:text-white">{badge.nameAr}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-300">{badge.descriptionAr}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          المتطلب: {badge.requirement}
                        </div>
                      </div>
                      <div className={`px-3 py-1 rounded-full text-xs font-medium ${
                        badge.rarity === 'common' ? 'bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300' :
                        badge.rarity === 'rare' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300' :
                        badge.rarity === 'epic' ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300' :
                        'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                      }`}>
                        {badge.rarity === 'common' && 'عادي'}
                        {badge.rarity === 'rare' && 'نادر'}
                        {badge.rarity === 'epic' && 'ملحمي'}
                        {badge.rarity === 'legendary' && 'أسطوري'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Badge Categories */}
              {Object.entries(badgeCategories).map(([categoryKey, category]) => {
                const categoryBadges = userBadges.filter(badge => 
                  category.badges.some(categoryBadge => categoryBadge.id === badge.id)
                );
                const categoryProgress = (categoryBadges.length / category.badges.length) * 100;
                
                return (
                  <div key={categoryKey} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        <span className="text-xl">{category.icon}</span>
                        {category.nameAr}
                      </h4>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {categoryBadges.length}/{category.badges.length} ({Math.round(categoryProgress)}%)
                      </div>
                    </div>
                    
                    {/* Category Progress Bar */}
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2 mb-4">
                      <div 
                        className="bg-gradient-to-r from-green-400 to-blue-500 h-2 rounded-full transition-all duration-1000"
                        style={{ width: `${categoryProgress}%` }}
                      ></div>
                    </div>

                    {/* Category Badges Grid */}
                    <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
                      {category.badges.map((badge) => {
                        const isEarned = userBadges.some(userBadge => userBadge.id === badge.id);
                        return (
                          <div key={badge.id} className="text-center p-2">
                            <div className={`${isEarned ? 'transform hover:scale-110' : 'opacity-50'} transition-all duration-200`}>
                              <UserBadge badge={badge} size="md" locked={!isEarned} />
                            </div>
                            <h5 className={`text-xs font-medium mt-2 ${isEarned ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>
                              {badge.nameAr}
                            </h5>
                            {!isEarned && (
                              <div className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                {badge.requirement}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Activity Tab */}
          {activeTab === 'activity' && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">سجل النشاط</h3>
              <div className="space-y-4">
                {recentActivity.concat([
                  { id: 5, action: 'تحديث الملف الشخصي', item: '', time: 'منذ 3 أيام', type: 'profile' },
                  { id: 6, action: 'شراء باقة', item: 'باقة النقاط المتوسطة', time: 'منذ أسبوع', type: 'purchase' }
                ]).map((activity) => (
                  <div key={activity.id} className="flex items-center gap-4 p-4 border border-gray-100 dark:border-gray-600 rounded-lg">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      activity.type === 'download' ? 'bg-blue-100 text-blue-600' :
                      activity.type === 'badge' ? 'bg-purple-100 text-purple-600' :
                      activity.type === 'login' ? 'bg-green-100 text-green-600' :
                      activity.type === 'favorite' ? 'bg-orange-100 text-orange-600' :
                      activity.type === 'profile' ? 'bg-gray-100 dark:bg-gray-600 text-gray-600 dark:text-gray-300' :
                      'bg-indigo-100 text-indigo-600'
                    }`}>
                      {activity.type === 'download' && <Download className="w-5 h-5" />}
                      {activity.type === 'badge' && <Award className="w-5 h-5" />}
                      {activity.type === 'login' && <User className="w-5 h-5" />}
                      {activity.type === 'favorite' && <Bookmark className="w-5 h-5" />}
                      {activity.type === 'profile' && <Edit2 className="w-5 h-5" />}
                      {activity.type === 'purchase' && <CreditCard className="w-5 h-5" />}
                    </div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 dark:text-white">
                        {activity.action}
                        {activity.item && <span className="text-gray-600 dark:text-gray-300 font-normal"> • {activity.item}</span>}
                      </div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{activity.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              {/* Profile Settings */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">إعدادات الملف الشخصي</h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-200">الاسم الكامل</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700 dark:text-gray-200">البريد الإلكتروني</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-200">النبذة الشخصية</label>
                    <textarea
                      value={formData.bio}
                      onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                      rows={3}
                      className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      placeholder="أخبرنا عن نفسك..."
                    />
                  </div>
                </div>
              </div>

              {/* Account Security */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                  الأمان والخصوصية
                </h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">كلمة المرور</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">آخر تحديث منذ 30 يوم</div>
                    </div>
                    <button className="px-4 py-2 text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors">
                      تغيير
                    </button>
                  </div>
                  <div className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">التحقق بخطوتين</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">حماية إضافية للحساب</div>
                    </div>
                    <button className="px-4 py-2 text-green-600 border border-green-200 rounded-lg hover:bg-green-50 transition-colors">
                      مفعل
                    </button>
                  </div>
                </div>
              </div>

              {/* Privacy Settings */}
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">إعدادات الخصوصية</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">إظهار الملف الشخصي للعامة</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">السماح للآخرين بعرض ملفك الشخصي</div>
                    </div>
                    <div className="relative">
                      <input type="checkbox" className="sr-only" id="public-profile" />
                      <div className="w-11 h-6 bg-gray-200 dark:bg-gray-600 rounded-full border border-gray-300 dark:border-gray-600 toggle-bg">
                        <div className="w-4 h-4 bg-white dark:bg-gray-800 rounded-full shadow-md transform transition-transform translate-x-1 mt-1"></div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900 dark:text-white">إشعارات البريد الإلكتروني</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">تلقي تحديثات عبر البريد الإلكتروني</div>
                    </div>
                    <div className="relative">
                      <input type="checkbox" className="sr-only" id="email-notifications" checked />
                      <div className="w-11 h-6 bg-blue-600 rounded-full border border-blue-600 toggle-bg">
                        <div className="w-4 h-4 bg-white dark:bg-gray-800 rounded-full shadow-md transform transition-transform translate-x-5 mt-1"></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
