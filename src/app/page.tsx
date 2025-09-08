import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import HeroSection from '@/components/features/HeroSection';
import SimpleSupportedSites from '@/components/features/SimpleSupportedSites';
import FeaturesSection from '@/components/features/FeaturesSection';
import HowItWorksSection from '@/components/features/HowItWorksSection';
import TrustSection from '@/components/features/TrustSection';
import TestimonialsSection from '@/components/features/TestimonialsSection';
import Link from 'next/link';
import { ArrowRight, Sparkles, Gift, Zap } from 'lucide-react';

export default function HomePage() {
  return (
    <>
      <Header />
      <main>
        {/* Enhanced Hero Section */}
        <HeroSection />
        
        {/* Supported Sites with improved styling */}
        <section className="py-20 bg-gradient-to-br from-primary-50 via-white to-secondary-50/30 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900/90 relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary-100/20 to-secondary-100/20 dark:from-primary-900/20 dark:to-secondary-900/20" />
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-96 h-96 bg-gradient-to-br from-primary-200/30 to-secondary-200/30 dark:from-primary-800/20 dark:to-secondary-800/20 rounded-full blur-3xl" />
          
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <SimpleSupportedSites />
          </div>
        </section>

        {/* How It Works with enhanced background */}
        <section className="relative overflow-hidden">
          {/* Enhanced background */}
          <div className="absolute inset-0 bg-gradient-to-br from-white via-blue-50/30 to-purple-50/20 dark:from-gray-800 dark:via-gray-900 dark:to-gray-800" />
          <div className="absolute top-1/2 left-0 w-72 h-72 bg-gradient-to-br from-blue-200/30 to-purple-200/30 dark:from-blue-800/20 dark:to-purple-800/20 rounded-full blur-3xl transform -translate-y-1/2 -translate-x-1/2" />
          <div className="absolute top-1/4 right-0 w-96 h-96 bg-gradient-to-br from-purple-200/20 to-pink-200/30 dark:from-purple-800/15 dark:to-pink-800/20 rounded-full blur-3xl transform translate-x-1/2" />
          
          <div className="relative">
            <HowItWorksSection />
          </div>
        </section>

        {/* Trust Section */}
        <TrustSection />

        {/* Features with enhanced styling */}
        <section className="relative overflow-hidden">
          {/* Enhanced background */}
          <div className="absolute inset-0 bg-gradient-to-br from-white to-blue-50/30 dark:from-gray-900 dark:to-gray-800/50" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-gradient-to-br from-primary-200/20 to-secondary-200/20 dark:from-primary-800/15 dark:to-secondary-800/15 rounded-full blur-3xl" />
          
          <div className="relative">
            <FeaturesSection />
          </div>
        </section>

        {/* Testimonials Section */}
        <TestimonialsSection />

        {/* Call to Action Section */}
        <section className="py-20 bg-gradient-to-br from-primary-600 via-primary-700 to-secondary-600 dark:from-primary-700 dark:via-primary-800 dark:to-secondary-700 relative overflow-hidden">
          {/* Background effects */}
          <div className="absolute inset-0 bg-black/10 dark:bg-black/30" />
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-white/10 dark:bg-white/5 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/3 w-80 h-80 bg-secondary-400/20 dark:bg-secondary-300/10 rounded-full blur-3xl" />
          
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            {/* Sparkle decoration */}
            <div className="flex justify-center mb-6">
              <div className="flex items-center gap-2 px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full">
                <Sparkles className="w-5 h-5 text-yellow-300" />
                <span className="text-white/90 font-medium text-sm">ابدأ رحلتك اليوم</span>
              </div>
            </div>

            <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
              جاهز لتوفير 80% من تكاليف التصميم؟
            </h2>
            <p className="text-xl text-white/90 mb-8 max-w-3xl mx-auto leading-relaxed">
              انضم إلى أكثر من 12,000 مصمم ومطور يثقون بخدماتنا واحصل على ملفاتك المفضلة بأفضل الأسعار
            </p>

            {/* Special offer badge */}
            <div className="inline-flex items-center gap-2 px-6 py-3 bg-yellow-400 text-yellow-900 rounded-full font-bold text-lg mb-8 shadow-2xl">
              <Gift className="w-6 h-6" />
              <span>عرض خاص: 50 اعتماد مجاني عند التسجيل الأول!</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/register"
                className="group inline-flex items-center gap-3 px-8 py-4 bg-white text-primary-700 font-bold text-lg rounded-xl hover:bg-gray-50 transition-all duration-300 hover:scale-105 shadow-2xl"
              >
                <Zap className="w-6 h-6 group-hover:text-yellow-500 transition-colors" />
                <span>ابدأ مجاناً الآن</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              
              <Link
                href="/pricing"
                className="inline-flex items-center gap-2 px-8 py-4 border-2 border-white/30 text-white font-semibold text-lg rounded-xl hover:bg-white/10 backdrop-blur-sm transition-all duration-300"
              >
                <span>عرض الأسعار</span>
              </Link>
            </div>

            {/* Trust indicators */}
            <div className="mt-12 flex flex-wrap justify-center items-center gap-8 text-white/70">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                <span className="text-sm">دفع آمن 100%</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-400 rounded-full"></div>
                <span className="text-sm">تحميل فوري</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-purple-400 rounded-full"></div>
                <span className="text-sm">دعم 24/7</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
                <span className="text-sm">ضمان استرداد</span>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
