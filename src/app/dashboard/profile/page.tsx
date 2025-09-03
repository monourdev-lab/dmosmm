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
  Phone, 
  MapPin, 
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
  Eye,
  EyeOff,
  Copy,
  Sparkles,
  Gift,
  Zap,
  Trophy,
  Target,
  Flame,
  Lock,
  Gem,
  ArrowRight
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

// Badge definitions for the system
const badgeDefinitions = [
  {
    id: 'first-download',
    nameAr: 'التحميل الأول',
    descriptionAr: 'أول تحميل في النظام',
    icon: '🚀',
    rarity: 'common' as const,
    color: '#10B981'
  },
  {
    id: 'power-user',
    nameAr: 'مستخدم متقدم',
    descriptionAr: 'أكثر من 100 تحميل',
    icon: '⚡',
    rarity: 'rare' as const,
    color: '#3B82F6'
  },
  {
    id: 'early-adopter',
    nameAr: 'المستخدم الأول',
    descriptionAr: 'انضم في الأشهر الأولى',
    icon: '🌟',
    rarity: 'epic' as const,
    color: '#8B5CF6'
  },
  {
    id: 'premium-member',
    nameAr: 'عضو مميز',
    descriptionAr: 'عضو في باقة مدفوعة',
    icon: '💎',
    rarity: 'legendary' as const,
    color: '#F59E0B'
  },
  {
    id: 'email-verified',
    nameAr: 'بريد مؤكد',
    descriptionAr: 'تأكيد البريد الإلكتروني',
    icon: '✅',
    rarity: 'common' as const,
    color: '#10B981'
  },
  {
    id: 'profile-complete',
    nameAr: 'ملف مكتمل',
    descriptionAr: 'اكتمال جميع بيانات الملف الشخصي',
    icon: '📝',
    rarity: 'common' as const,
    color: '#10B981'
  }
];

// Simple badge component
function UserBadge({ badge, size = 'md', showTooltip = true }: { 
  badge: typeof badgeDefinitions[0], 
  size?: 'sm' | 'md' | 'lg',
  showTooltip?: boolean 
}) {
  const sizeClasses = {
    sm: 'w-8 h-8 text-lg',
    md: 'w-12 h-12 text-2xl',
    lg: 'w-16 h-16 text-3xl'
  };

  return (
    <div 
      className={`${sizeClasses[size]} rounded-full flex items-center justify-center shadow-lg transition-all duration-200 hover:scale-110 cursor-pointer`}
      style={{ backgroundColor: badge.color }}
      title={showTooltip ? `${badge.nameAr}: ${badge.descriptionAr}` : ''}
    >
      <span className="filter drop-shadow-sm">{badge.icon}</span>
    </div>
  );
}

// Function to get user badges based on criteria
function getUserBadges(userProfile: {
  planType: string;
  memberSince: Date;
  totalDownloads: number;
  emailVerified: boolean;
  profileComplete: boolean;
}) {
  const earnedBadges = [];

  // First download badge
  if (userProfile.totalDownloads > 0) {
    earnedBadges.push(badgeDefinitions.find(b => b.id === 'first-download')!);
  }

  // Power user badge
  if (userProfile.totalDownloads >= 100) {
    earnedBadges.push(badgeDefinitions.find(b => b.id === 'power-user')!);
  }

  // Early adopter badge (joined before a certain date)
  const earlyAdopterCutoff = new Date('2024-01-01');
  if (userProfile.memberSince < earlyAdopterCutoff) {
    earnedBadges.push(badgeDefinitions.find(b => b.id === 'early-adopter')!);
  }

  // Premium member badge
  if (userProfile.planType !== 'free') {
    earnedBadges.push(badgeDefinitions.find(b => b.id === 'premium-member')!);
  }

  // Email verified badge
  if (userProfile.emailVerified) {
    earnedBadges.push(badgeDefinitions.find(b => b.id === 'email-verified')!);
  }

  // Profile complete badge
  if (userProfile.profileComplete) {
    earnedBadges.push(badgeDefinitions.find(b => b.id === 'profile-complete')!);
  }

  return earnedBadges;
}

export default function ProfilePage() {
  const { data: session, update: updateSession } = useSession();
  const router = useRouter();
  const { credits } = useUserCredits();
  const { creditPlan, monthlyPlan } = useUserPlans();
  
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [showPersonalInfo, setShowPersonalInfo] = useState(false);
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
    emailVerified: !!session?.user?.emailVerified,
    profileComplete: true,
  });

  if (!session) {
    router.push('/login');
    return null;
  }

  // Get available badges that user doesn't have yet
  const lockedBadges = badgeDefinitions.filter(badge => 
    !userBadges.some(userBadge => userBadge.id === badge.id)
  ).slice(0, 6); // Show first 6 locked badges

  // Group badges by rarity for better display
  const badgesByRarity = {
    legendary: userBadges.filter(b => b.rarity === 'legendary'),
    epic: userBadges.filter(b => b.rarity === 'epic'),
    rare: userBadges.filter(b => b.rarity === 'rare'),
    common: userBadges.filter(b => b.rarity === 'common')
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Success/Error Messages */}
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3 animate-in slide-in-from-top-2 duration-300">
            <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-500" />
            </div>
            <span className="text-green-800 font-medium">{success}</span>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3 animate-in slide-in-from-top-2 duration-300">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <span className="text-red-800 font-medium">{error}</span>
          </div>
        )}

        {/* Hero Profile Header */}
        <div className="relative bg-gradient-to-br from-blue-600 via-purple-700 to-indigo-800 rounded-3xl overflow-hidden shadow-2xl">
          {/* Animated Background */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 via-purple-600/20 to-indigo-600/20 backdrop-blur-3xl"></div>
          <div className="absolute top-0 left-1/4 w-72 h-72 bg-purple-300/30 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-0 right-1/3 w-96 h-96 bg-blue-300/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
          
          <div className="relative px-8 py-12">
            <div className="flex flex-col lg:flex-row items-center gap-8">
              {/* Avatar Section */}
              <div className="relative">
                <div className="w-32 h-32 bg-white/20 backdrop-blur-sm rounded-full p-1 shadow-2xl">
                  <div className="relative w-full h-full rounded-full overflow-hidden">
                    <Avatar
                      src={session.user?.image}
                      name={formData.name}
                      email={formData.email}
                      size="2xl"
                      className="w-full h-full"
                    />
                    {/* Online Status */}
                    <div className="absolute bottom-2 right-2 w-6 h-6 bg-green-400 border-4 border-white rounded-full shadow-lg animate-pulse"></div>
                  </div>
                </div>
                {editing && (
                  <button className="absolute bottom-0 left-0 w-12 h-12 bg-primary-500 text-white rounded-full flex items-center justify-center hover:bg-primary-600 transition-all duration-200 shadow-lg hover:scale-105">
                    <Camera className="w-5 h-5" />
                  </button>
                )}
              </div>

              {/* Profile Info */}
              <div className="flex-1 text-center lg:text-right text-white">
                <div className="space-y-4">
                  {editing ? (
                    <div className="space-y-4">
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        className="text-3xl font-bold bg-white/20 backdrop-blur-sm border border-white/30 rounded-xl px-4 py-3 w-full text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
                        placeholder="الاسم الكامل"
                      />
                      <textarea
                        value={formData.bio}
                        onChange={(e) => setFormData(prev => ({ ...prev, bio: e.target.value }))}
                        className="bg-white/20 backdrop-blur-sm border border-white/30 rounded-xl px-4 py-3 w-full text-white placeholder-white/70 resize-none focus:outline-none focus:ring-2 focus:ring-white/50"
                        rows={2}
                        placeholder="نبذة شخصية قصيرة..."
                      />
                    </div>
                  ) : (
                    <div>
                      <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-white to-gray-200 bg-clip-text text-transparent">
                        {formData.name}
                      </h1>
                      <p className="text-white/90 text-lg mb-4">
                        {formData.bio || 'مرحباً بكم في ملفي الشخصي في دكان مصمم'}
                      </p>
                      
                      {/* Level & Rank */}
                      <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mb-6">
                        <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                          <Crown className="w-5 h-5 text-yellow-300" />
                          <span className="font-semibold">المرتبة #{displayStats.communityRank}</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white/20 backdrop-blur-sm rounded-full px-4 py-2">
                          <Flame className="w-5 h-5 text-orange-300" />
                          <span className="font-semibold">نقاط الخبرة {displayStats.totalCreditsUsed}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex flex-wrap gap-3 justify-center lg:justify-start">
                    {!editing ? (
                      <button
                        onClick={() => setEditing(true)}
                        className="flex items-center gap-2 px-6 py-3 bg-white/20 backdrop-blur-sm text-white rounded-xl font-semibold hover:bg-white/30 transition-all duration-200 hover:scale-105"
                      >
                        <Edit2 className="w-4 h-4" />
                        تعديل الملف الشخصي
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={handleSave}
                          disabled={loading}
                          className="flex items-center gap-2 px-6 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all duration-200 hover:scale-105 disabled:opacity-50"
                        >
                          <Save className="w-4 h-4" />
                          {loading ? 'جاري الحفظ...' : 'حفظ التغييرات'}
                        </button>
                        <button
                          onClick={handleCancel}
                          className="flex items-center gap-2 px-6 py-3 bg-white/20 backdrop-blur-sm text-white rounded-xl font-semibold hover:bg-white/30 transition-all duration-200"
                        >
                          <X className="w-4 h-4" />
                          إلغاء
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="flex flex-col gap-4 lg:gap-6">
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center text-white min-w-[160px]">
                  <div className="text-3xl font-bold mb-1">{displayStats.totalDownloads}</div>
                  <div className="text-sm text-white/80 flex items-center justify-center gap-1">
                    <Download className="w-4 h-4" />
                    إجمالي التحميلات
                  </div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center text-white min-w-[160px]">
                  <div className="text-3xl font-bold mb-1">{userBadges.length}</div>
                  <div className="text-sm text-white/80 flex items-center justify-center gap-1">
                    <Award className="w-4 h-4" />
                    الشارات المكتسبة
                  </div>
                </div>
                <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-6 text-center text-white min-w-[160px]">
                  <div className="text-3xl font-bold mb-1">{credits}</div>
                  <div className="text-sm text-white/80 flex items-center justify-center gap-1">
                    <Star className="w-4 h-4" />
                    النقاط المتاحة
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Achievements & Badges Section */}
        <div className="bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 px-8 py-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-white" />
                  </div>
                  الإنجازات والشارات
                </h2>
                <p className="text-gray-600 mt-1">اجمع الشارات واكسب نقاط الخبرة لترتقي في المراتب</p>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-amber-600">{userBadges.length}</div>
                <div className="text-sm text-gray-500">من أصل {badgeDefinitions.length}</div>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="mt-6">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>التقدم الإجمالي</span>
                <span>{Math.round((userBadges.length / badgeDefinitions.length) * 100)}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div 
                  className="bg-gradient-to-r from-amber-400 to-orange-500 h-3 rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${(userBadges.length / badgeDefinitions.length) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>

          <div className="p-8">
            {/* Legendary Badges */}
            {badgesByRarity.legendary.length > 0 && (
              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-yellow-500" />
                  الشارات الأسطورية
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {badgesByRarity.legendary.map((badge) => (
                    <div key={badge.id} className="bg-gradient-to-br from-yellow-50 to-amber-50 border-2 border-yellow-200 rounded-2xl p-6 text-center hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl">
                      <div className="relative">
                        <UserBadge badge={badge} size="lg" showTooltip={true} />
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-400 rounded-full flex items-center justify-center">
                          <Sparkles className="w-2 h-2 text-white" />
                        </div>
                      </div>
                      <h4 className="text-sm font-bold text-gray-900 mt-3">{badge.nameAr}</h4>
                      <p className="text-xs text-gray-600 mt-1">{badge.descriptionAr}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Epic & Rare Badges */}
            {(badgesByRarity.epic.length > 0 || badgesByRarity.rare.length > 0) && (
              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Gem className="w-5 h-5 text-purple-500" />
                  الشارات المميزة
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {[...badgesByRarity.epic, ...badgesByRarity.rare].map((badge) => (
                    <div key={badge.id} className="bg-gradient-to-br from-purple-50 to-blue-50 border-2 border-purple-200 rounded-2xl p-6 text-center hover:scale-105 transition-all duration-200 shadow-md hover:shadow-lg">
                      <UserBadge badge={badge} size="lg" showTooltip={true} />
                      <h4 className="text-sm font-bold text-gray-900 mt-3">{badge.nameAr}</h4>
                      <p className="text-xs text-gray-600 mt-1">{badge.descriptionAr}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Common Badges */}
            {badgesByRarity.common.length > 0 && (
              <div className="mb-8">
                <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-500" />
                  الشارات الأساسية
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
                  {badgesByRarity.common.map((badge) => (
                    <div key={badge.id} className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-4 text-center hover:scale-105 transition-all duration-200 shadow-sm hover:shadow-md">
                      <UserBadge badge={badge} size="md" showTooltip={true} />
                      <h4 className="text-xs font-semibold text-gray-900 mt-2">{badge.nameAr}</h4>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Locked Badges - Motivation Section */}
            {lockedBadges.length > 0 && (
              <div>
                <div className="bg-gradient-to-r from-gray-50 to-slate-50 rounded-2xl p-6 border-2 border-dashed border-gray-300">
                  <h3 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Target className="w-5 h-5 text-blue-500" />
                    الشارات القادمة - تحديات جديدة!
                  </h3>
                  <p className="text-gray-600 mb-6">واصل نشاطك واكسب هذه الشارات الرائعة!</p>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    {lockedBadges.map((badge) => (
                      <div key={badge.id} className="bg-white border-2 border-gray-200 rounded-xl p-4 text-center relative hover:scale-105 transition-all duration-200 hover:shadow-md group">
                        <div className="absolute inset-0 bg-gray-100/50 rounded-xl flex items-center justify-center z-10 group-hover:bg-gray-100/30 transition-colors">
                          <div className="bg-white rounded-full p-2 shadow-md">
                            <Lock className="w-4 h-4 text-gray-400" />
                          </div>
                        </div>
                        <div className="opacity-40">
                          <UserBadge badge={badge} size="md" showTooltip={false} />
                        </div>
                        <h4 className="text-xs font-semibold text-gray-500 mt-2">{badge.nameAr}</h4>
                        <p className="text-xs text-gray-400 mt-1">{badge.descriptionAr}</p>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 text-center">
                    <button className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl font-semibold hover:scale-105 transition-all duration-200 shadow-lg hover:shadow-xl">
                      <Trophy className="w-4 h-4" />
                      اكتشف كيفية الحصول على المزيد
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Additional Profile Information */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Account Details & Stats */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Information Card */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-600" />
                    المعلومات الشخصية
                  </h3>
                  <button
                    onClick={() => setShowPersonalInfo(!showPersonalInfo)}
                    className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    {showPersonalInfo ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {showPersonalInfo ? 'إخفاء' : 'إظهار'}
                  </button>
                </div>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      البريد الإلكتروني
                    </label>
                    <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                      <span className={showPersonalInfo ? 'text-gray-900' : 'text-gray-400'}>
                        {showPersonalInfo ? formData.email : '••••••••@••••••.com'}
                      </span>
                      {showPersonalInfo && (
                        <button
                          onClick={() => copyToClipboard(formData.email)}
                          className="text-gray-400 hover:text-blue-600 transition-colors"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      تاريخ الانضمام
                    </label>
                    <div className="p-3 bg-gray-50 rounded-lg border">
                      <span className="text-gray-900">{displayStats.memberSince.toLocaleDateString('ar-SA')}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-gray-400" />
                      حالة الحساب
                    </label>
                    <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-200">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span className="text-green-700 font-medium">نشط ومؤكد</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-gray-400" />
                      آخر نشاط
                    </label>
                    <div className="p-3 bg-gray-50 rounded-lg border">
                      <span className="text-gray-900">{displayStats.lastActivity.toLocaleDateString('ar-SA')}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Performance Stats */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-emerald-50 to-green-50 px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  إحصائيات الأداء
                </h3>
              </div>

              <div className="p-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border border-blue-200">
                    <Download className="w-8 h-8 text-blue-600 mx-auto mb-3" />
                    <div className="text-2xl font-bold text-blue-900 mb-1">{displayStats.totalDownloads}</div>
                    <div className="text-sm text-blue-600">إجمالي التحميلات</div>
                  </div>

                  <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border border-green-200">
                    <Star className="w-8 h-8 text-green-600 mx-auto mb-3" />
                    <div className="text-2xl font-bold text-green-900 mb-1">{credits}</div>
                    <div className="text-sm text-green-600">النقاط المتاحة</div>
                  </div>

                  <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl border border-purple-200">
                    <Award className="w-8 h-8 text-purple-600 mx-auto mb-3" />
                    <div className="text-2xl font-bold text-purple-900 mb-1">{userBadges.length}</div>
                    <div className="text-sm text-purple-600">الشارات</div>
                  </div>

                  <div className="text-center p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl border border-orange-200">
                    <Crown className="w-8 h-8 text-orange-600 mx-auto mb-3" />
                    <div className="text-2xl font-bold text-orange-900 mb-1">#{displayStats.communityRank}</div>
                    <div className="text-sm text-orange-600">الترتيب</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Current Plan Card */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-purple-50 to-indigo-50 px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Zap className="w-5 h-5 text-purple-600" />
                  الباقة الحالية
                </h3>
              </div>
              
              <div className="p-6">
                {(creditPlan || monthlyPlan) ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 bg-green-500 rounded-full animate-pulse"></div>
                      <span className="font-semibold text-gray-900">
                        {creditPlan ? 'باقة النقاط' : 'باقة شهرية'}
                      </span>
                    </div>
                    <div className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
                      {creditPlan && `${creditPlan.creditsRemaining} نقطة متبقية`}
                      {monthlyPlan && `صالحة حتى ${monthlyPlan.endDate.toLocaleDateString('ar-SA')}`}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <Gift className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 mb-4">لا توجد باقة نشطة</p>
                    <button className="w-full bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-3 rounded-xl font-semibold hover:scale-105 transition-all duration-200">
                      اختيار باقة مناسبة
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              <div className="bg-gradient-to-r from-gray-50 to-slate-50 px-6 py-4 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">إجراءات سريعة</h3>
              </div>
              
              <div className="p-6 space-y-3">
                <button className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 rounded-xl transition-all duration-200 border border-blue-200">
                  <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-right flex-1">
                    <div className="text-sm font-semibold text-gray-900">إعدادات الأمان</div>
                    <div className="text-xs text-gray-500">إدارة كلمة المرور والحماية</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </button>

                <button className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200 rounded-xl transition-all duration-200 border border-purple-200">
                  <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                    <Award className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-right flex-1">
                    <div className="text-sm font-semibold text-gray-900">دليل الشارات</div>
                    <div className="text-xs text-gray-500">تعرف على جميع الإنجازات</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </button>

                <button className="w-full flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-green-100 hover:from-green-100 hover:to-green-200 rounded-xl transition-all duration-200 border border-green-200">
                  <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                    <Activity className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-right flex-1">
                    <div className="text-sm font-semibold text-gray-900">تاريخ النشاط</div>
                    <div className="text-xs text-gray-500">استعرض سجل عملياتك</div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
