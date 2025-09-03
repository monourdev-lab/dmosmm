'use client';

import { Clock, CreditCard, Calendar, AlertTriangle, CheckCircle, Zap, Sparkles } from 'lucide-react';
import { UserPlan } from '@/contexts/UserPlansContext';
import { hijriToGregorian, formatArabicDate } from '@/lib/dateUtils';

interface UserPlanCardProps {
  plan: UserPlan;
  isCompact?: boolean;
  showDetails?: boolean;
}

export default function UserPlanCard({ plan, isCompact = false, showDetails = true }: UserPlanCardProps) {
  const isExpired = plan.endDate && new Date(plan.endDate) < new Date();
  const isExpiringSoon = plan.endDate && 
    new Date(plan.endDate) > new Date() && 
    new Date(plan.endDate) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'غير محدد';
    
    // Check if it's a Hijri date string (contains Arabic text)
    if (dateString.includes('هـ') || dateString.includes('ربيع') || dateString.includes('محرم') || 
        dateString.includes('صفر') || dateString.includes('جمادى') || dateString.includes('رجب') ||
        dateString.includes('شعبان') || dateString.includes('رمضان') || dateString.includes('شوال') ||
        dateString.includes('ذو القعدة') || dateString.includes('ذو الحجة')) {
      
      // Convert Hijri to Gregorian
      const gregorianDate = hijriToGregorian(dateString);
      if (gregorianDate) {
        return formatArabicDate(gregorianDate, { format: 'medium' });
      }
    }
    
    // Handle regular Gregorian date
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'تاريخ غير صحيح';
      }
      return formatArabicDate(date, { format: 'medium' });
    } catch (error) {
      return 'تاريخ غير صحيح';
    }
  };

  const getStatusColor = () => {
    if (isExpired) return 'text-red-600';
    if (isExpiringSoon) return 'text-yellow-600';
    if (plan.status === 'active') return 'text-green-600';
    return 'text-gray-600';
  };

  const getStatusIcon = () => {
    if (isExpired) return <AlertTriangle size={12} className="text-red-500" />;
    if (isExpiringSoon) return <Clock size={12} className="text-yellow-500" />;
    if (plan.status === 'active') return <CheckCircle size={12} className="text-green-500" />;
    return <Clock size={12} className="text-gray-500" />;
  };

  const getStatusText = () => {
    if (isExpired) return 'منتهية الصلاحية';
    if (isExpiringSoon) return 'تنتهي قريباً';
    if (plan.status === 'active') return 'نشطة';
    return 'غير نشطة';
  };

  const creditsRemaining = Math.max(0, (plan.credits || 0) - (plan.creditsUsed || 0)); // Ensure no negative values
  const usagePercentage = plan.credits ? Math.min(100, ((plan.creditsUsed || 0) / plan.credits) * 100) : 0; // Cap at 100%

  if (isCompact) {
    return (
      <div className={`relative overflow-hidden rounded-xl p-3 transition-all duration-300 hover:scale-[1.02] hover:shadow-md group cursor-pointer ${
        plan.type === 'CREDIT_BASED' 
          ? 'bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200/60' 
          : 'bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200/60'
      } ${isExpired ? 'opacity-75 grayscale' : ''}`}>
        {/* Subtle accent bar */}
        <div className={`absolute top-0 left-0 right-0 h-0.5 ${
          plan.type === 'CREDIT_BASED' ? 'bg-blue-500' : 'bg-purple-500'
        }`}></div>
        
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2 space-x-reverse">
            <div className={`p-1.5 rounded-lg ${
              plan.type === 'CREDIT_BASED' 
                ? 'bg-blue-500/10 text-blue-600' 
                : 'bg-purple-500/10 text-purple-600'
            }`}>
              {plan.type === 'CREDIT_BASED' ? 
                <Zap size={12} /> : 
                <Sparkles size={12} />
              }
            </div>
            <span className="text-xs font-semibold text-gray-800 leading-tight">
              {plan.type === 'CREDIT_BASED' ? 'باقة النقاط' : 'الاشتراك الشهري'}
            </span>
          </div>
          <div className="flex items-center">
            {getStatusIcon()}
          </div>
        </div>

        {/* Credits display */}
        {plan.credits && (
          <div className="mb-1">
            <div className="flex items-baseline space-x-1 space-x-reverse">
              <span className={`font-bold text-lg leading-none ${
                plan.type === 'CREDIT_BASED' ? 'text-blue-700' : 'text-purple-700'
              }`}>
                {creditsRemaining.toLocaleString()}
              </span>
              <span className="text-xs text-gray-500 font-medium">/ {(plan.credits || 0).toLocaleString()}</span>
            </div>
            <div className="text-[10px] text-gray-600 font-medium mt-0.5">
              نقطة متبقية
            </div>
          </div>
        )}
        
        {/* Mini progress bar */}
        {plan.credits && (
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
              <div 
                className={`h-full transition-all duration-700 ease-out rounded-full ${
                  plan.type === 'CREDIT_BASED' 
                    ? 'bg-gradient-to-r from-blue-400 to-blue-500' 
                    : 'bg-gradient-to-r from-purple-400 to-purple-500'
                }`}
                style={{ width: `${Math.max(8, 100 - usagePercentage)}%` }}
              ></div>
            </div>
          </div>
        )}
        
        {/* Expiration date for time-based plans */}
        {plan.type === 'TIME_BASED' && plan.endDate && (
          <div className="text-[10px] text-gray-500 mt-2 flex items-center space-x-1 space-x-reverse">
            <Clock size={8} className="opacity-60" />
            <span>ينتهي {formatDate(plan.endDate)}</span>
          </div>
        )}

        {/* Hover effect overlay */}
        <div className={`absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none ${
          plan.type === 'CREDIT_BASED' 
            ? 'bg-gradient-to-br from-blue-500/5 to-blue-600/5' 
            : 'bg-gradient-to-br from-purple-500/5 to-purple-600/5'
        }`}></div>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden rounded-2xl shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-[1.01] group ${
      plan.type === 'CREDIT_BASED' 
        ? 'bg-gradient-to-br from-white via-blue-50/50 to-blue-100/80 border border-blue-200/50' 
        : 'bg-gradient-to-br from-white via-purple-50/50 to-purple-100/80 border border-purple-200/50'
    } ${isExpired ? 'opacity-75 grayscale' : ''}`}>
      {/* Elegant top accent */}
      <div className={`h-1 w-full ${
        plan.type === 'CREDIT_BASED' ? 'bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600' : 'bg-gradient-to-r from-purple-400 via-purple-500 to-purple-600'
      }`}></div>
      
      <div className="p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center space-x-4 space-x-reverse">
            <div className={`p-3 rounded-2xl shadow-sm transition-transform duration-300 group-hover:scale-110 ${
              plan.type === 'CREDIT_BASED' 
                ? 'bg-gradient-to-br from-blue-500 to-blue-600 text-white' 
                : 'bg-gradient-to-br from-purple-500 to-purple-600 text-white'
            }`}>
              {plan.type === 'CREDIT_BASED' ? 
                <Zap size={22} /> : 
                <Sparkles size={22} />
              }
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">
                {plan.name}
              </h3>
              <div className="flex items-center space-x-2 space-x-reverse">
                {getStatusIcon()}
                <span className={`text-sm font-semibold ${getStatusColor()}`}>
                  {getStatusText()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {showDetails && (
          <>
            {/* Credits Information */}
            {plan.credits && (
              <div className="mb-6">
                <div className="flex items-end justify-between mb-4">
                  <div>
                    <div className="text-4xl font-bold text-gray-900 leading-none mb-1">
                      {creditsRemaining.toLocaleString()}
                    </div>
                    <div className="text-sm text-gray-600 font-medium">
                      من {plan.credits.toLocaleString()} نقطة متاحة
                    </div>
                  </div>
                  <div className={`text-sm font-bold px-4 py-2 rounded-full shadow-sm transition-colors ${
                    usagePercentage > 80 ? 'bg-red-100 text-red-700 border border-red-200' :
                    usagePercentage > 50 ? 'bg-yellow-100 text-yellow-700 border border-yellow-200' :
                    'bg-green-100 text-green-700 border border-green-200'
                  }`}>
                    {(100 - usagePercentage).toFixed(0)}% متبقي
                  </div>
                </div>
                
                {/* Modern Progress bar */}
                <div className="relative">
                  <div className="w-full bg-gray-200 rounded-full h-4 shadow-inner overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ease-out relative ${
                        plan.type === 'CREDIT_BASED' 
                          ? 'bg-gradient-to-r from-blue-400 via-blue-500 to-blue-600' 
                          : 'bg-gradient-to-r from-purple-400 via-purple-500 to-purple-600'
                      }`}
                      style={{ width: `${Math.max(6, 100 - usagePercentage)}%` }}
                    >
                      {/* Subtle shine effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-pulse"></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Additional Details Grid */}
            <div className="grid grid-cols-1 gap-4">
              {/* Expiration Date */}
              {plan.endDate && (
                <div className="flex justify-between items-center p-4 bg-white/70 rounded-xl border border-gray-100 shadow-sm">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <Calendar size={16} className="text-gray-500" />
                    <span className="text-sm font-semibold text-gray-700">تاريخ الانتهاء</span>
                  </div>
                  <span className={`text-sm font-bold ${getStatusColor()}`}>
                    {formatDate(plan.endDate)}
                  </span>
                </div>
              )}

              {/* Price Information */}
              {plan.price && plan.price > 0 && (
                <div className="flex justify-between items-center p-4 bg-white/70 rounded-xl border border-gray-100 shadow-sm">
                  <div className="flex items-center space-x-2 space-x-reverse">
                    <CreditCard size={16} className="text-gray-500" />
                    <span className="text-sm font-semibold text-gray-700">السعر</span>
                  </div>
                  <span className="text-sm font-bold text-gray-900">
                    ${plan.price}/{plan.type === 'TIME_BASED' ? 'شهر' : 'باقة'}
                  </span>
                </div>
              )}
            </div>
          </>
        )}

        {/* Warning for expiring/expired plans */}
        {(isExpired || isExpiringSoon) && (
          <div className={`mt-5 p-4 rounded-xl text-sm font-semibold shadow-sm border transition-all duration-300 ${
            isExpired 
              ? 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100' 
              : 'bg-yellow-50 text-yellow-800 border-yellow-200 hover:bg-yellow-100'
          }`}>
            <div className="flex items-center space-x-3 space-x-reverse">
              <div className={`p-1 rounded-full ${
                isExpired ? 'bg-red-200' : 'bg-yellow-200'
              }`}>
                <AlertTriangle size={14} />
              </div>
              <span>
                {isExpired 
                  ? 'انتهت صلاحية هذه الباقة' 
                  : 'تنتهي صلاحية هذه الباقة خلال أسبوع'
                }
              </span>
            </div>
          </div>
        )}

        {/* Subtle hover overlay */}
        <div className={`absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none ${
          plan.type === 'CREDIT_BASED' 
            ? 'bg-gradient-to-br from-blue-500/3 to-blue-600/3' 
            : 'bg-gradient-to-br from-purple-500/3 to-purple-600/3'
        }`}></div>
      </div>
    </div>
  );
}
