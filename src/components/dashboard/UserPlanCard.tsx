'use client';

import { Clock, CreditCard, Calendar, AlertTriangle, CheckCircle } from 'lucide-react';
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
      <div className={`p-3 rounded-lg border ${
        plan.type === 'CREDIT_BASED' 
          ? 'bg-blue-50 border-blue-200' 
          : 'bg-purple-50 border-purple-200'
      }`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2 space-x-reverse">
            {plan.type === 'CREDIT_BASED' ? 
              <CreditCard size={14} className="text-blue-600" /> : 
              <Calendar size={14} className="text-purple-600" />
            }
            <span className="text-sm font-medium text-gray-900">
              {plan.type === 'CREDIT_BASED' ? 'باقة النقاط' : 'الاشتراك الشهري'}
            </span>
          </div>
          {getStatusIcon()}
        </div>

        <div className="space-y-1">
          {/* Credits display for both plan types */}
          {plan.credits && (
            <div className="text-xs text-gray-600">
              <span className={`font-medium ${
                plan.type === 'CREDIT_BASED' ? 'text-blue-600' : 'text-purple-600'
              }`}>
                {creditsRemaining.toLocaleString()}
              </span>
              {' من '}
              <span>{(plan.credits || 0).toLocaleString()}</span>
              {' نقطة'}
            </div>
          )}
          
          {/* Expiration date for time-based plans */}
          {plan.type === 'TIME_BASED' && plan.endDate && (
            <div className="text-xs text-gray-600">
              <span>ينتهي: </span>
              <span className={`font-medium ${getStatusColor()}`}>
                {formatDate(plan.endDate)}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-lg border p-4 ${
      plan.type === 'CREDIT_BASED' 
        ? 'bg-blue-50 border-blue-200' 
        : 'bg-purple-50 border-purple-200'
    } ${isExpired ? 'opacity-75' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2 space-x-reverse">
          {plan.type === 'CREDIT_BASED' ? 
            <CreditCard size={18} className="text-blue-600" /> : 
            <Calendar size={18} className="text-purple-600" />
          }
          <h3 className="font-semibold text-gray-900">
            {plan.name}
          </h3>
        </div>
        <div className="flex items-center space-x-1 space-x-reverse">
          {getStatusIcon()}
          <span className={`text-xs font-medium ${getStatusColor()}`}>
            {getStatusText()}
          </span>
        </div>
      </div>

      {showDetails && (
        <>
          {/* Credits Information */}
          {plan.credits && (
            <div className="mb-3">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-gray-600">النقاط المتاحة</span>
                <span className="text-sm font-medium text-gray-900">
                  {creditsRemaining.toLocaleString()} / {plan.credits.toLocaleString()}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    plan.type === 'CREDIT_BASED' ? 'bg-blue-500' : 'bg-purple-500'
                  }`}
                  style={{ width: `${Math.min(usagePercentage, 100)}%` }}
                ></div>
              </div>
              <div className="text-xs text-gray-500 mt-1">
                استخدمت {usagePercentage.toFixed(1)}% من النقاط
              </div>
            </div>
          )}

          {/* Expiration Date */}
          {plan.endDate && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">تاريخ الانتهاء</span>
              <span className={`font-medium ${getStatusColor()}`}>
                {formatDate(plan.endDate)}
              </span>
            </div>
          )}

          {/* Price Information */}
          {plan.price && plan.price > 0 && (
            <div className="flex justify-between items-center text-sm mt-2">
              <span className="text-gray-600">السعر</span>
              <span className="font-medium text-gray-900">
                ${plan.price}/{plan.type === 'TIME_BASED' ? 'شهر' : 'باقة'}
              </span>
            </div>
          )}
        </>
      )}

      {/* Warning for expiring/expired plans */}
      {(isExpired || isExpiringSoon) && (
        <div className={`mt-3 p-2 rounded-md text-xs ${
          isExpired 
            ? 'bg-red-100 text-red-700 border border-red-200' 
            : 'bg-yellow-100 text-yellow-700 border border-yellow-200'
        }`}>
          <div className="flex items-center space-x-1 space-x-reverse">
            <AlertTriangle size={12} />
            <span>
              {isExpired 
                ? 'انتهت صلاحية هذه الباقة' 
                : 'تنتهي صلاحية هذه الباقة خلال أسبوع'
              }
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
