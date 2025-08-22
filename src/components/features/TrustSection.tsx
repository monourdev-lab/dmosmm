'use client';

import { Shield, Lock, Award, Users, Star, CheckCircle, Zap, Clock } from 'lucide-react';

const trustBadges = [
  {
    icon: Shield,
    title: 'حماية البيانات',
    description: 'تشفير SSL 256-bit',
    color: 'text-green-600',
    bgColor: 'bg-green-100',
  },
  {
    icon: Lock,
    title: 'دفع آمن',
    description: 'PayPal & Stripe',
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
  },
  {
    icon: Award,
    title: 'جودة مضمونة',
    description: '99.9% معدل النجاح',
    color: 'text-purple-600',
    bgColor: 'bg-purple-100',
  },
  {
    icon: Clock,
    title: 'دعم 24/7',
    description: 'استجابة فورية',
    color: 'text-orange-600',
    bgColor: 'bg-orange-100',
  },
];

const achievements = [
  {
    number: '12,000+',
    label: 'عميل راضي',
    icon: Users,
    color: 'text-primary-600'
  },
  {
    number: '50,000+',
    label: 'ملف تم تحميله',
    icon: CheckCircle,
    color: 'text-green-600'
  },
  {
    number: '4.9/5',
    label: 'تقييم العملاء',
    icon: Star,
    color: 'text-yellow-600'
  },
  {
    number: '< 30s',
    label: 'متوسط زمن التحميل',
    icon: Zap,
    color: 'text-blue-600'
  },
];

export default function TrustSection() {
  return (
    <section className="py-16 bg-gradient-to-br from-slate-50 to-blue-50/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 mb-4">
            موثوق من آلاف المصممين
          </h2>
          <p className="text-xl text-accent-600 max-w-3xl mx-auto">
            نحن نضع الأمان والموثوقية في المقدمة لنضمن لك تجربة آمنة وموثوقة
          </p>
        </div>

        {/* Trust Badges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
          {trustBadges.map((badge, index) => {
            const Icon = badge.icon;
            return (
              <div
                key={index}
                className="bg-white rounded-2xl p-6 text-center shadow-lg border border-accent-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
              >
                <div className={`w-16 h-16 ${badge.bgColor} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                  <Icon className={`${badge.color}`} size={32} />
                </div>
                <h3 className="text-lg font-bold text-accent-900 mb-2">
                  {badge.title}
                </h3>
                <p className="text-accent-600 text-sm">
                  {badge.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Achievements Stats */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-xl border border-accent-100">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-accent-900 mb-2">
              إنجازاتنا تتحدث عن نفسها
            </h3>
            <p className="text-accent-600">
              أرقام حقيقية تعكس ثقة عملائنا وجودة خدماتنا
            </p>
          </div>
          
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {achievements.map((achievement, index) => {
              const Icon = achievement.icon;
              return (
                <div key={index} className="text-center">
                  <div className="flex items-center justify-center mb-3">
                    <Icon className={`w-8 h-8 ${achievement.color}`} />
                  </div>
                  <div className={`text-3xl md:text-4xl font-bold ${achievement.color} mb-2`}>
                    {achievement.number}
                  </div>
                  <div className="text-accent-700 font-medium">
                    {achievement.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Security Badges */}
        <div className="mt-12 flex flex-wrap justify-center items-center gap-8 opacity-60">
          <div className="bg-white px-6 py-3 rounded-lg shadow border border-accent-100 flex items-center gap-2">
            <Shield className="w-5 h-5 text-green-600" />
            <span className="text-sm font-medium text-accent-700">SSL Secured</span>
          </div>
          <div className="bg-white px-6 py-3 rounded-lg shadow border border-accent-100 flex items-center gap-2">
            <Lock className="w-5 h-5 text-blue-600" />
            <span className="text-sm font-medium text-accent-700">PayPal Verified</span>
          </div>
          <div className="bg-white px-6 py-3 rounded-lg shadow border border-accent-100 flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-600" />
            <span className="text-sm font-medium text-accent-700">99.9% Uptime</span>
          </div>
        </div>
      </div>
    </section>
  );
}
