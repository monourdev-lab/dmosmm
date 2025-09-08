'use client';

import { Search, CreditCard, Download, ArrowLeft } from 'lucide-react';

const steps = [
  {
    number: 1,
    icon: Search,
    title: 'ضع رابط الملف',
    description: 'انسخ رابط الملف من أي موقع مدعوم والصقه في خانة البحث',
    details: 'ندعم أكثر من 25 موقع شهير',
    color: 'bg-blue-500',
    lightColor: 'bg-blue-50',
    textColor: 'text-blue-600'
  },
  {
    number: 2,
    icon: CreditCard,
    title: 'ادفع بأمان',
    description: 'اختر باقة الاعتمادات المناسبة وادفع بأمان عبر PayPal أو Stripe',
    details: 'دفع آمن 100% مع ضمان استرداد المال',
    color: 'bg-green-500',
    lightColor: 'bg-green-50',
    textColor: 'text-green-600'
  },
  {
    number: 3,
    icon: Download,
    title: 'حمل فوراً',
    description: 'احصل على ملفك بأعلى جودة متاحة في أقل من 30 ثانية',
    details: 'تحميل سريع ومباشر بدون انتظار',
    color: 'bg-purple-500',
    lightColor: 'bg-purple-50',
    textColor: 'text-purple-600'
  },
];


export default function HowItWorksSection() {
  return (
    <section className="py-16 md:py-24 bg-white dark:bg-gray-900 transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 dark:text-white mb-6">
            كيف يعمل
            <span className="text-primary-600 dark:text-primary-400"> دكان مصمم؟</span>
          </h2>
          <p className="text-xl text-accent-600 dark:text-gray-300 max-w-3xl mx-auto">
            خطوات بسيطة للحصول على ملفاتك المفضلة بأقل تكلفة وأسرع وقت
          </p>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={index} className="relative">
                {/* Connection Line */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-16 left-1/2 w-full h-0.5 bg-gradient-to-l from-accent-200 dark:from-gray-600 to-transparent z-0">
                    <ArrowLeft className="absolute -right-2 -top-3 w-6 h-6 text-accent-400 dark:text-gray-500" />
                  </div>
                )}

                {/* Step Card */}
                <div className="relative z-10 bg-white dark:bg-gray-800 border-2 border-accent-100 dark:border-gray-700 rounded-3xl p-8 text-center hover:shadow-2xl dark:hover:shadow-gray-900/50 hover:border-primary-200 dark:hover:border-primary-600 transition-all duration-300 hover:-translate-y-2">
                  {/* Step Number */}
                  <div className={`w-16 h-16 ${step.color} rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg`}>
                    <span className="text-white font-bold text-xl">{step.number}</span>
                  </div>

                  {/* Icon */}
                  <div className={`w-20 h-20 ${step.lightColor} dark:bg-opacity-20 rounded-2xl flex items-center justify-center mx-auto mb-6`}>
                    <Icon className={`${step.textColor} dark:text-white`} size={40} />
                  </div>

                  {/* Content */}
                  <h3 className="text-xl font-bold text-accent-900 dark:text-white mb-4">
                    {step.title}
                  </h3>
                  <p className="text-accent-600 dark:text-gray-300 mb-4 leading-relaxed">
                    {step.description}
                  </p>
                  <div className={`inline-block px-4 py-2 ${step.lightColor} dark:bg-opacity-20 ${step.textColor} dark:text-white text-sm font-medium rounded-lg`}>
                    {step.details}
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
