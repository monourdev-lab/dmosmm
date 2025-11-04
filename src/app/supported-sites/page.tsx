'use client';

import { Metadata } from 'next';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import SupportedSitesInfiniteSlider from '@/components/features/SupportedSitesInfiniteSlider';

// Remove metadata export since we're using 'use client'
// export const metadata: Metadata = {
//   title: 'المواقع المدعومة - دكان مصمم',
//   description: 'جميع المواقع المدعومة في دكان مصمم لتحميل الملفات التصميمية وملفات الاستضافة',
// };

export default function SupportedSitesPage() {
  return (
    <>
      <Header />
      
      <main className="dark:bg-gray-900 transition-colors">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary-50 via-white to-blue-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 py-16 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <h1 className="text-4xl md:text-6xl font-bold text-gray-900 dark:text-gray-100 mb-6 transition-colors">
                المواقع المدعومة
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto mb-8 transition-colors">
                نحن ندعم أكثر من 50 موقعاً عالمياً لتحميل الملفات التصميمية والاستضافة بأفضل جودة وأسرع وقت
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <div className="bg-white dark:bg-gray-800 px-6 py-3 rounded-full shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">+50</span>
                  <span className="text-gray-600 dark:text-gray-300 mr-2 transition-colors">موقع مدعوم</span>
                </div>
                <div className="bg-white dark:bg-gray-800 px-6 py-3 rounded-full shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
                  <span className="text-green-600 dark:text-green-400 font-semibold">99.9%</span>
                  <span className="text-gray-600 dark:text-gray-300 mr-2 transition-colors">معدل نجاح</span>
                </div>
                <div className="bg-white dark:bg-gray-800 px-6 py-3 rounded-full shadow-sm border border-gray-200 dark:border-gray-700 transition-colors">
                  <span className="text-purple-600 dark:text-purple-400 font-semibold">24/7</span>
                  <span className="text-gray-600 dark:text-gray-300 mr-2 transition-colors">متاح دائماً</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Infinite Slider Section */}
        <SupportedSitesInfiniteSlider />
        
        {/* How It Works Section */}
        <section className="py-16 bg-gradient-to-br from-gray-50 to-blue-50 dark:from-gray-900 dark:to-gray-800 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4 transition-colors">
                كيف يعمل DMOSMM؟
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto transition-colors">
                عملية بسيطة وسريعة للحصول على ملفاتك التصميمية من أي موقع مدعوم
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
                  <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">1</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 transition-colors">
                  انسخ الرابط
                </h3>
                <p className="text-gray-600 dark:text-gray-300 transition-colors">
                  انسخ رابط الملف من أي موقع مدعوم (Shutterstock, Adobe Stock، إلخ)
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
                  <span className="text-2xl font-bold text-green-600 dark:text-green-400">2</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 transition-colors">
                  اختر خطتك
                </h3>
                <p className="text-gray-600 dark:text-gray-300 transition-colors">
                  اختر الخطة المناسبة لك واستمتع بسرعة التحميل وجودة الملفات
                </p>
              </div>
              
              <div className="text-center">
                <div className="w-16 h-16 bg-purple-100 dark:bg-purple-900/30 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
                  <span className="text-2xl font-bold text-purple-600 dark:text-purple-400">3</span>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3 transition-colors">
                  احصل على ملفك
                </h3>
                <p className="text-gray-600 dark:text-gray-300 transition-colors">
                  احصل على ملفك بأفضل جودة وبدون علامات مائية في ثوانٍ معدودة
                </p>
              </div>
            </div>
            
            <div className="text-center mt-10">
              <a
                href="/pricing"
                className="bg-blue-600 text-white px-8 py-4 rounded-lg font-medium hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 transition-colors inline-flex items-center gap-2 shadow-lg hover:shadow-xl"
              >
                ابدأ الآن
                <span className="text-xl">←</span>
              </a>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="py-16 bg-white dark:bg-gray-900 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-4 transition-colors">
                لماذا تختار DMOSMM؟
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto transition-colors">
                مميزات فريدة تجعلنا الخيار الأول للمصممين والمبدعين
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-gray-800 dark:to-gray-700 rounded-2xl transition-colors">
                <div className="w-12 h-12 bg-blue-500 dark:bg-blue-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-white dark:text-gray-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2 transition-colors">
                  سرعة فائقة
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm transition-colors">
                  تحميل فوري للملفات بأقصى سرعة ممكنة
                </p>
              </div>
              
              <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 dark:from-gray-800 dark:to-gray-700 rounded-2xl transition-colors">
                <div className="w-12 h-12 bg-green-500 dark:bg-green-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-white dark:text-gray-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2 transition-colors">
                  جودة أصلية
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm transition-colors">
                  ملفات بدون علامات مائية وبأعلى دقة
                </p>
              </div>
              
              <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-gray-800 dark:to-gray-700 rounded-2xl transition-colors">
                <div className="w-12 h-12 bg-purple-500 dark:bg-purple-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-white dark:text-gray-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2 transition-colors">
                  آمان 100%
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm transition-colors">
                  خدمة آمنة ومشفرة لحماية بياناتك
                </p>
              </div>
              
              <div className="text-center p-6 bg-gradient-to-br from-orange-50 to-orange-100 dark:from-gray-800 dark:to-gray-700 rounded-2xl transition-colors">
                <div className="w-12 h-12 bg-orange-500 dark:bg-orange-600 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-6 h-6 text-white dark:text-gray-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192L5.636 18.364M12 2v20M2 12h20" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-2 transition-colors">
                  دعم شامل
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm transition-colors">
                  دعم فني على مدار الساعة لجميع المواقع
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
