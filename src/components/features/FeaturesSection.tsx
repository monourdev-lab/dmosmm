'use client';

import { Download, Shield, Zap, Users, Clock, Heart, Star, Globe } from 'lucide-react';

const features = [
  {
    icon: Download,
    title: 'تحميل سريع ومباشر',
    description: 'احصل على ملفاتك في ثوانٍ معدودة دون انتظار أو قيود على السرعة',
    color: 'text-blue-600',
    bgColor: 'bg-blue-100',
  },
  {
    icon: Shield,
    title: 'آمان وموثوقية عالية',
    description: 'جميع الملفات آمنة ومحمية، مع ضمان عدم تسرب أي معلومات شخصية',
    color: 'text-green-600',
    bgColor: 'bg-green-100',
  },
  {
    icon: Zap,
    title: 'أسعار تنافسية',
    description: 'وفر حتى 80% من تكلفة الاشتراك المباشر في المواقع الأصلية',
    color: 'text-yellow-600',
    bgColor: 'bg-yellow-100',
  },
  {
    icon: Globe,
    title: '+25 موقع مدعوم',
    description: 'أكبر شبكة من المواقع المدعومة في منطقة الشرق الأوسط وشمال أفريقيا',
    color: 'text-purple-600',
    bgColor: 'bg-purple-100',
  },
  {
    icon: Users,
    title: 'دعم فني 24/7',
    description: 'فريق دعم محترف متاح على مدار الساعة لحل أي مشكلة قد تواجهك',
    color: 'text-red-600',
    bgColor: 'bg-red-100',
  },
  {
    icon: Heart,
    title: 'مصمم للمصممين العرب',
    description: 'منصة عربية بالكامل مع واجهة سهلة الاستخدام ومحتوى باللغة العربية',
    color: 'text-pink-600',
    bgColor: 'bg-pink-100',
  },
];

export default function FeaturesSection() {
  return (
    <section className="py-16 md:py-24 bg-gradient-to-br from-white to-blue-50/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary-100 text-primary-700 rounded-full text-sm font-medium mb-4">
            <Star className="w-4 h-4" />
            <span>مميزاتنا الفريدة</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 mb-6">
            لماذا تختار 
            <span className="text-primary-600">دكان مصمم؟</span>
          </h2>
          <p className="text-xl text-accent-600 max-w-3xl mx-auto">
            نحن نوفر لك أفضل تجربة لتحميل الملفات التصميمية من أشهر المواقع العالمية
            بأسعار لا تقبل المنافسة وجودة عالية
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="group relative bg-white border-2 border-accent-100 rounded-3xl p-8 hover:shadow-2xl hover:border-primary-200 transition-all duration-500 hover:-translate-y-2 overflow-hidden"
              >
                {/* Background gradient on hover */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary-50/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                
                {/* Icon */}
                <div className={`relative w-20 h-20 ${feature.bgColor} rounded-3xl flex items-center justify-center mb-6 group-hover:scale-110 transition-all duration-500 shadow-lg group-hover:shadow-xl`}>
                  <Icon className={`${feature.color} group-hover:scale-110 transition-transform duration-500`} size={36} />
                </div>

                {/* Content */}
                <h3 className="relative text-xl font-bold text-accent-900 mb-4 group-hover:text-primary-700 transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className="relative text-accent-600 leading-relaxed group-hover:text-accent-700 transition-colors duration-300">
                  {feature.description}
                </p>
                
                {/* Hover arrow */}
                <div className="absolute bottom-6 right-6 opacity-0 group-hover:opacity-100 transform translate-x-2 group-hover:translate-x-0 transition-all duration-300">
                  <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center">
                    <Heart className="w-4 h-4 text-white" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
}
