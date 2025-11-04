'use client';

import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Check, Star, Zap, Crown, Shield, Clock } from 'lucide-react';
import Link from 'next/link';

const plans = [
  {
    name: 'المجاني',
    nameEn: 'Free',
    price: 0,
    period: '',
    description: 'مثالي للمبتدئين والاستخدام الخفيف',
    features: [
      '5 تحميلات شهرياً',
      'دقة محدودة (SD فقط)',
      'مواقع مختارة',
      'دعم فني أساسي',
      'مدة انتظار 60 ثانية'
    ],
    limitations: [
      'لا يشمل ملفات فيديو عالية الدقة',
      'لا يشمل ملفات صوتية',
      'مدة انتظار بين التحميلات'
    ],
    icon: Shield,
    color: 'bg-gray-500',
    popular: false,
    buttonText: 'البدء مجاناً'
  },
  {
    name: 'المميز',
    nameEn: 'Premium',
    price: 15,
    period: '/شهرياً',
    description: 'الأكثر شيوعاً بين المصممين المحترفين',
    features: [
      '100 تحميل شهرياً',
      'جميع الدقات (SD, HD, 4K)',
      'جميع المواقع المدعومة',
      'تحميل بدون انتظار',
      'دعم فني مميز',
      'ملفات فيديو عالية الدقة',
      'ملفات صوتية'
    ],
    limitations: [],
    icon: Star,
    color: 'bg-blue-500',
    popular: true,
    buttonText: 'اشترك الآن'
  },
  {
    name: 'الاحترافي',
    nameEn: 'Professional',
    price: 25,
    period: '/شهرياً',
    description: 'للشركات والمصممين المحترفين',
    features: [
      '300 تحميل شهرياً',
      'جميع الدقات بما في ذلك RAW',
      'جميع المواقع + المواقع المميزة',
      'تحميل فوري',
      'دعم فني أولوية',
      'API للتكامل',
      'ملفات فيديو وصوتية مميزة',
      'تقارير مفصلة'
    ],
    limitations: [],
    icon: Crown,
    color: 'bg-purple-500',
    popular: false,
    buttonText: 'اشترك الآن'
  },
  {
    name: 'الشركات',
    nameEn: 'Enterprise',
    price: null,
    period: 'حسب الطلب',
    description: 'حلول مخصصة للشركات الكبيرة',
    features: [
      'تحميلات غير محدودة',
      'جميع الدقات والتنسيقات',
      'جميع المواقع',
      'إدارة متعددة المستخدمين',
      'دعم فني 24/7',
      'API مخصص',
      'تقارير تحليلية متقدمة',
      'تخزين سحابي',
      'تدريب فريق العمل'
    ],
    limitations: [],
    icon: Zap,
    color: 'bg-green-500',
    popular: false,
    buttonText: 'تواصل معنا'
  }
];

const faqs = [
  {
    question: 'ما هي المواقع المدعومة؟',
    answer: 'ندعم أكثر من 25 موقعاً منها Shutterstock، Getty Images، Adobe Stock، Freepik، iStock وغيرها الكثير.'
  },
  {
    question: 'هل يمكنني إلغاء الاشتراك في أي وقت؟',
    answer: 'نعم، يمكنك إلغاء الاشتراك في أي وقت من لوحة التحكم الخاصة بك دون أي رسوم إضافية.'
  },
  {
    question: 'ما هي طرق الدفع المقبولة؟',
    answer: 'نقبل جميع بطاقات الائتمان والدفع عبر PayPal والتحويل البنكي والعملات المشفرة.'
  },
  {
    question: 'هل التحميلات قانونية؟',
    answer: 'نعم، جميع الملفات التي نوفرها مرخصة قانونياً للاستخدام التجاري والشخصي حسب شروط كل موقع.'
  }
];

export default function PricingPage() {
  return (
    <>
      <Header />
      
      <main className="dark:bg-gray-900 transition-colors">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 py-16 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-gray-100 mb-6 transition-colors">
                خطط الأسعار
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-3xl mx-auto transition-colors">
                اختر الخطة التي تناسب احتياجاتك. جميع الخطط تشمل دعم فني وضمان استرداد الأموال لمدة 30 يوماً
              </p>
              
              {/* Pricing Toggle */}
              <div className="flex items-center justify-center mb-8">
                <span className="text-sm text-gray-500 dark:text-gray-400 transition-colors">وفر 20% مع الدفع السنوي</span>
              </div>
            </div>

            {/* Pricing Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {plans.map((plan, index) => {
                const Icon = plan.icon;
                return (
                  <div
                    key={index}
                    className={`relative bg-white dark:bg-gray-800 rounded-3xl shadow-lg border-2 dark:border-gray-700 p-8 transition-colors ${
                      plan.popular 
                        ? 'border-blue-500 transform scale-105 z-10' 
                        : 'border-gray-100'
                    }`}
                  >
                    {plan.popular && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                        <span className="bg-blue-500 text-white px-4 py-2 rounded-full text-sm font-medium">
                          الأكثر شيوعاً
                        </span>
                      </div>
                    )}
                    
                    <div className="text-center mb-8">
                      <div className={`w-16 h-16 ${plan.color} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                        <Icon className="w-8 h-8 text-white" />
                      </div>
                      
                      <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-2 transition-colors">{plan.name}</h3>
                      <p className="text-gray-600 dark:text-gray-300 mb-6 transition-colors">{plan.description}</p>
                      
                      <div className="mb-6">
                        {plan.price !== null ? (
                          <div className="flex items-baseline justify-center">
                            <span className="text-4xl font-bold text-gray-900 dark:text-gray-100 transition-colors">{plan.price}</span>
                            <span className="text-xl text-gray-500 dark:text-gray-400 mr-1 transition-colors">ريال</span>
                            <span className="text-gray-500 dark:text-gray-400 mr-1 transition-colors">{plan.period}</span>
                          </div>
                        ) : (
                          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100 transition-colors">
                            {plan.period}
                          </div>
                        )}
                      </div>
                    </div>

                    <ul className="space-y-4 mb-8">
                      {plan.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-start">
                          <Check className="w-5 h-5 text-green-500 ml-3 mt-0.5 flex-shrink-0" />
                          <span className="text-gray-700 dark:text-gray-300 transition-colors">{feature}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      className={`w-full py-3 px-6 rounded-xl font-semibold transition-colors ${
                        plan.popular
                          ? 'bg-blue-500 text-white hover:bg-blue-600'
                          : 'bg-gray-100 text-gray-900 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600'
                      }`}
                    >
                      {plan.buttonText}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Features Comparison */}
        <section className="py-16 bg-gray-50 dark:bg-gray-900 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4 transition-colors">
                مقارنة شاملة بين الخطط
              </h2>
              <p className="text-lg text-gray-600 dark:text-gray-300 transition-colors">
                تفاصيل كاملة لجميع المميزات المتاحة في كل خطة
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full bg-white dark:bg-gray-800 rounded-2xl shadow-lg overflow-hidden transition-colors">
                <thead className="bg-gray-50 dark:bg-gray-700 transition-colors">
                  <tr>
                    <th className="px-6 py-4 text-right text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">المميزات</th>
                    <th className="px-6 py-4 text-center text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">المجاني</th>
                    <th className="px-6 py-4 text-center text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">المميز</th>
                    <th className="px-6 py-4 text-center text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">الاحترافي</th>
                    <th className="px-6 py-4 text-center text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">الشركات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700 transition-colors">
                  <tr>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">التحميلات الشهرية</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">5</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">100</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">300</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">غير محدود</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">جودة الملفات</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">SD</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">HD, 4K</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">HD, 4K, RAW</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">جميع الجودات</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-gray-100 transition-colors">المواقع المدعومة</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">5</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">25+</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">30+</td>
                    <td className="px-6 py-4 text-center text-sm text-gray-900 dark:text-gray-100 transition-colors">جميع المواقع</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4 transition-colors">
                أسئلة شائعة
              </h2>
            </div>

            <div className="space-y-8">
              {faqs.map((faq, index) => (
                <div key={index} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 p-8 transition-colors">
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-4 transition-colors">
                    {faq.question}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-300 leading-relaxed transition-colors">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="bg-gradient-to-r from-blue-500 to-purple-600 py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
              جاهز للبدء؟
            </h2>
            <p className="text-xl text-blue-100 mb-8">
              انضم لأكثر من 10,000 مصمم يستخدمون دكان مصمم
            </p>
            <Link
              href="/auth/signup"
              className="bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold hover:bg-blue-50 dark:bg-gray-100 dark:hover:bg-gray-200 dark:text-blue-700 transition-colors inline-flex items-center gap-2"
            >
              ابدأ مجاناً الآن
              <Clock className="w-5 h-5" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
