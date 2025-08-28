'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import {
  Download,
  Chrome,
  Firefox,
  Globe,
  Shield,
  Zap,
  Star,
  Users,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  ExternalLink,
  Puzzle,
  Layers,
  Code,
  Package,
  Settings,
} from 'lucide-react';

type ExtensionTab = 'chrome' | 'adobe';

interface ExtensionFeature {
  icon: React.ReactNode;
  title: string;
  description: string;
  status: 'available' | 'coming-soon';
}

export default function ExtensionsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ExtensionTab>('chrome');

  useEffect(() => {
    if (status === 'loading') return;
    if (!session) router.push('/login');
  }, [session, status, router]);

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!session) {
    return null;
  }

  // Function to handle extension download
  const handleExtensionDownload = async () => {
    try {
      // Track download analytics
      await fetch('/api/extension/download', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userAgent: navigator.userAgent,
          userId: session?.user?.id || 'anonymous'
        })
      });
      
      // Trigger download
      const link = document.createElement('a');
      link.href = '/api/extension/download';
      link.download = 'dmosmm-chrome-extension.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Download failed:', error);
      alert('حدث خطأ في التحميل. يرجى المحاولة مرة أخرى.');
    }
  };

  const chromeFeatures: ExtensionFeature[] = [
    {
      icon: <Download className="h-5 w-5" />,
      title: 'تحميل مباشر فوري',
      description: 'تحميل الصور والفيديوهات مباشرة من Shutterstock و Freepik بنقرة واحدة دون الحاجة للاشتراك',
      status: 'available'
    },
    {
      icon: <Shield className="h-5 w-5" />,
      title: 'الأمان والحماية',
      description: 'تشفير متقدم وحماية كاملة لبياناتك مع عدم جمع أي معلومات شخصية',
      status: 'available'
    },
    {
      icon: <Zap className="h-5 w-5" />,
      title: 'سرعة البرق',
      description: 'تقنية تحميل متطورة توفر أسرع طريقة للحصول على الملفات عالية الجودة',
      status: 'available'
    },
    {
      icon: <Globe className="h-5 w-5" />,
      title: 'دعم شامل للمواقع',
      description: 'يدعم Shutterstock و Freepik و Adobe Stock و Getty Images وأكثر من 50 موقع آخر',
      status: 'available'
    },
    {
      icon: <Users className="h-5 w-5" />,
      title: 'نظام النقاط الذكي',
      description: 'ربط تلقائي مع حسابك في دموسمم واستخدام نقاطك المكتسبة للتحميل',
      status: 'available'
    },
    {
      icon: <TrendingUp className="h-5 w-5" />,
      title: 'تحليلات وإحصائيات',
      description: 'تتبع تحميلاتك وإحصائيات الاستخدام مع تقارير مفصلة عن نشاطك',
      status: 'available'
    },
    {
      icon: <Star className="h-5 w-5" />,
      title: 'جودة أصلية 100%',
      description: 'تحميل الملفات بالجودة الأصلية الكاملة بدون ضغط أو فقدان في الجودة',
      status: 'available'
    },
    {
      icon: <Settings className="h-5 w-5" />,
      title: 'إعدادات متقدمة',
      description: 'تحكم كامل في مجلد التحميل، أنواع الملفات، والتفضيلات الشخصية',
      status: 'available'
    },
    {
      icon: <Puzzle className="h-5 w-5" />,
      title: 'واجهة سهلة',
      description: 'تصميم بسيط وسهل الاستخدام متوافق مع جميع إصدارات Chrome الحديثة',
      status: 'available'
    }
  ];

  const adobeFeatures: ExtensionFeature[] = [
    {
      icon: <Layers className="h-5 w-5" />,
      title: 'تكامل مع Creative Cloud',
      description: 'تحميل مباشر إلى مكتبة Adobe Creative Cloud',
      status: 'coming-soon'
    },
    {
      icon: <Code className="h-5 w-5" />,
      title: 'معاينة مباشرة',
      description: 'معاينة الملفات قبل التحميل داخل Adobe',
      status: 'coming-soon'
    },
    {
      icon: <Package className="h-5 w-5" />,
      title: 'إدارة المشاريع',
      description: 'تنظيم الملفات حسب المشاريع تلقائياً',
      status: 'coming-soon'
    },
    {
      icon: <Settings className="h-5 w-5" />,
      title: 'تخصيص متقدم',
      description: 'إعدادات مخصصة لكل برنامج Adobe',
      status: 'coming-soon'
    },
    {
      icon: <Puzzle className="h-5 w-5" />,
      title: 'أدوات التصميم',
      description: 'أدوات إضافية لتحسين سير العمل',
      status: 'coming-soon'
    },
    {
      icon: <Star className="h-5 w-5" />,
      title: 'مزايا حصرية',
      description: 'مزايا خاصة لمستخدمي Adobe Creative Suite',
      status: 'coming-soon'
    }
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-accent-900 dark:text-gray-100 mb-4">
            اضافات الدكان
          </h1>
          <p className="text-lg text-accent-600 dark:text-gray-400 max-w-2xl mx-auto">
            اضافات المتصفح المخصصة لتحسين تجربة التحميل والاستخدام مع جميع المواقع المدعومة
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-center">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-2">
            <div className="flex space-x-2 space-x-reverse">
              <button
                onClick={() => setActiveTab('chrome')}
                className={`flex items-center space-x-3 space-x-reverse px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                  activeTab === 'chrome'
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                    : 'text-accent-700 dark:text-gray-300 hover:bg-accent-100 dark:hover:bg-gray-700'
                }`}
              >
                <Chrome className="h-5 w-5" />
                <span>إضافة Chrome</span>
                <div className="bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                  متاح
                </div>
              </button>
              
              <button
                onClick={() => setActiveTab('adobe')}
                className={`flex items-center space-x-3 space-x-reverse px-6 py-3 rounded-lg font-medium transition-all duration-300 ${
                  activeTab === 'adobe'
                    ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg'
                    : 'text-accent-700 dark:text-gray-300 hover:bg-accent-100 dark:hover:bg-gray-700'
                }`}
              >
                <Package className="h-5 w-5" />
                <span>إضافة Adobe</span>
                <div className="bg-orange-500 text-white text-xs px-2 py-1 rounded-full">
                  قريباً
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Chrome Extension Content */}
        {activeTab === 'chrome' && (
          <div className="space-y-8">
            {/* Download Section */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl p-8 border border-blue-200 dark:border-blue-800">
              <div className="flex flex-col lg:flex-row items-center justify-between">
                <div className="flex-1 mb-6 lg:mb-0">
                  <div className="flex items-center space-x-3 space-x-reverse mb-4">
                    <div className="bg-blue-500 p-3 rounded-xl">
                      <Chrome className="h-8 w-8 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                        إضافة Chrome الرسمية
                      </h2>
                      <p className="text-blue-700 dark:text-blue-300">
                        النسخة الأحدث • مجانية • آمنة
                      </p>
                    </div>
                  </div>
                  
                  <p className="text-accent-700 dark:text-gray-300 mb-6 text-lg leading-relaxed">
                    احصل على أفضل تجربة تحميل مع إضافة Chrome المطورة خصيصاً لموقع دموسمم. 
                    تحميل مباشر، حماية متقدمة، وسرعة فائقة في التحميل.
                  </p>
                  
                  <div className="flex items-center space-x-4 space-x-reverse text-sm text-blue-600 dark:text-blue-400 mb-6">
                    <div className="flex items-center space-x-1 space-x-reverse">
                      <Users className="h-4 w-4" />
                      <span>+10,000 مستخدم</span>
                    </div>
                    <div className="flex items-center space-x-1 space-x-reverse">
                      <Star className="h-4 w-4" />
                      <span>4.8/5 تقييم</span>
                    </div>
                    <div className="flex items-center space-x-1 space-x-reverse">
                      <Shield className="h-4 w-4" />
                      <span>آمن 100%</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center space-y-4">
                  <button
                    onClick={handleExtensionDownload}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-3 space-x-reverse"
                  >
                    <Download className="h-6 w-6" />
                    <span>تحميل الإضافة</span>
                  </button>
                  
                  <div className="text-center text-sm text-gray-600 dark:text-gray-400">
                    <p>ملف ZIP • حجم صغير • تثبيت يدوي</p>
                  </div>
                  
                  <a
                    href="#chrome-features"
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center space-x-2 space-x-reverse"
                  >
                    <span>عرض المزايا</span>
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>

            {/* Features Grid */}
            <div id="chrome-features" className="space-y-6">
              <h3 className="text-2xl font-bold text-center text-accent-900 dark:text-gray-100">
                مزايا إضافة Chrome
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {chromeFeatures.map((feature, index) => (
                  <div
                    key={index}
                    className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-accent-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600"
                  >
                    <div className="flex items-center space-x-3 space-x-reverse mb-4">
                      <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg text-blue-600 dark:text-blue-400">
                        {feature.icon}
                      </div>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <h4 className="font-bold text-accent-900 dark:text-gray-100">
                          {feature.title}
                        </h4>
                        {feature.status === 'available' && (
                          <CheckCircle className="h-4 w-4 text-green-500" />
                        )}
                      </div>
                    </div>
                    <p className="text-accent-600 dark:text-gray-400">
                      {feature.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Token Setup Guide - IMPORTANT FIRST STEP */}
            <div className="bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-900/20 dark:to-red-900/20 rounded-2xl p-8 shadow-lg border-2 border-orange-200 dark:border-orange-800">
              <div className="flex items-center justify-center mb-6">
                <div className="bg-orange-500 p-3 rounded-xl">
                  <Settings className="h-8 w-8 text-white" />
                </div>
                <div className="mr-4">
                  <h3 className="text-2xl font-bold text-orange-900 dark:text-orange-100">
                    خطوة مهمة: إنشاء رمز الإضافة
                  </h3>
                  <p className="text-orange-700 dark:text-orange-300">
                    يجب إنشاء رمز أولاً قبل استخدام الإضافة
                  </p>
                </div>
              </div>
              
              <div className="bg-white dark:bg-gray-800 rounded-xl p-6 border border-orange-300 dark:border-orange-700 mb-6">
                <div className="flex items-center space-x-3 space-x-reverse mb-4">
                  <div className="bg-orange-100 dark:bg-orange-900/30 p-2 rounded-lg">
                    <AlertCircle className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <h4 className="font-bold text-accent-900 dark:text-gray-100">
                    ⚠️ لن تعمل الإضافة بدون رمز!
                  </h4>
                </div>
                <p className="text-accent-600 dark:text-gray-400 mb-4">
                  الإضافة تحتاج رمز خاص بك للاتصال بحسابك وتحميل الملفات. هذا الرمز آمن ومشفر.
                </p>
                
                <div className="bg-blue-50 dark:bg-blue-900/30 p-4 rounded-lg border border-blue-200 dark:border-blue-600">
                  <h5 className="font-medium text-blue-900 dark:text-blue-200 mb-2">خطوات إنشاء الرمز:</h5>
                  <ol className="text-sm text-blue-800 dark:text-blue-300 space-y-1 list-decimal list-inside">
                    <li>اذهب إلى <strong>الإعدادات → إضافة المتصفح</strong></li>
                    <li>اضغط على <strong>"إنشاء رمز جديد"</strong></li>
                    <li>اختر اسماً للرمز (مثل: "جهاز المكتب")</li>
                    <li><strong>انسخ الرمز فوراً</strong> - لن تراه مرة أخرى!</li>
                    <li>احفظ الرمز في مكان آمن</li>
                  </ol>
                </div>
              </div>
              
              <div className="text-center">
                <button
                  onClick={() => router.push('/dashboard/settings?tab=extension')}
                  className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-3 space-x-reverse mx-auto"
                >
                  <Settings className="h-6 w-6" />
                  <span>إنشاء رمز الإضافة الآن</span>
                  <ExternalLink className="h-5 w-5" />
                </button>
                <p className="text-sm text-orange-600 dark:text-orange-400 mt-3">
                  ✨ بعد إنشاء الرمز، ارجع هنا لتحميل وتثبيت الإضافة
                </p>
              </div>
            </div>

            {/* Installation Guide */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border border-accent-200 dark:border-gray-700">
              <h3 className="text-2xl font-bold text-accent-900 dark:text-gray-100 mb-6 text-center">
                طريقة التثبيت اليدوي
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="bg-blue-100 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">1</span>
                  </div>
                  <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-2">
                    تحميل الملف
                  </h4>
                  <p className="text-accent-600 dark:text-gray-400 text-sm">
                    اضغط على زر "تحميل الإضافة" أعلاه
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-blue-100 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">2</span>
                  </div>
                  <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-2">
                    استخراج الملفات
                  </h4>
                  <p className="text-accent-600 dark:text-gray-400 text-sm">
                    فك ضغط ملف ZIP في مجلد منفصل
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-blue-100 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">3</span>
                  </div>
                  <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-2">
                    وضع المطور
                  </h4>
                  <p className="text-accent-600 dark:text-gray-400 text-sm">
                    فعّل "Developer mode" في Chrome
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-blue-100 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">4</span>
                  </div>
                  <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-2">
                    تحميل الإضافة
                  </h4>
                  <p className="text-accent-600 dark:text-gray-400 text-sm">
                    اضغط "Load unpacked" واختر المجلد
                  </p>
                </div>
              </div>
              
              {/* Detailed Steps */}
              <div className="mt-8 bg-gray-50 dark:bg-gray-700 rounded-xl p-6">
                <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-4 text-center">
                  خطوات مفصلة للتثبيت
                </h4>
                
                <div className="space-y-4 text-sm text-accent-700 dark:text-gray-300">
                  <div className="flex items-start space-x-3 space-x-reverse">
                    <div className="bg-blue-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      1
                    </div>
                    <div>
                      <strong>افتح Chrome وانتقل إلى:</strong>
                      <code className="bg-gray-200 dark:bg-gray-600 px-2 py-1 rounded mx-2">chrome://extensions/</code>
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3 space-x-reverse">
                    <div className="bg-blue-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      2
                    </div>
                    <div>
                      <strong>فعّل "وضع المطور" (Developer mode)</strong> في أعلى يمين الصفحة
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3 space-x-reverse">
                    <div className="bg-blue-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      3
                    </div>
                    <div>
                      اضغط على <strong>"Load unpacked"</strong> واختر المجلد الذي استخرجت إليه ملفات الإضافة
                    </div>
                  </div>
                  
                  <div className="flex items-start space-x-3 space-x-reverse">
                    <div className="bg-green-500 text-white w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                      ✓
                    </div>
                    <div>
                      <strong>تم!</strong> الآن يمكنك زيارة Shutterstock أو Freepik والبدء بالتحميل
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Adobe Extension Content */}
        {activeTab === 'adobe' && (
          <div className="space-y-8">
            {/* Coming Soon Section */}
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-2xl p-8 border border-purple-200 dark:border-purple-800">
              <div className="text-center">
                <div className="bg-gradient-to-r from-purple-500 to-pink-500 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6">
                  <Package className="h-10 w-10 text-white" />
                </div>
                
                <h2 className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-4">
                  إضافة Adobe Creative Suite
                </h2>
                
                <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-2 rounded-full inline-block mb-6">
                  <span className="font-bold">قريباً جداً</span>
                </div>
                
                <p className="text-lg text-purple-700 dark:text-purple-300 mb-8 max-w-2xl mx-auto leading-relaxed">
                  نعمل حالياً على تطوير إضافة متخصصة لبرامج Adobe Creative Suite ستوفر 
                  تكاملاً مباشراً مع Photoshop وIllustrator وInDesign وبقية البرامج.
                </p>
                
                <button className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-3 space-x-reverse mx-auto">
                  <AlertCircle className="h-6 w-6" />
                  <span>إبلاغي عند الإطلاق</span>
                </button>
              </div>
            </div>

            {/* Future Features */}
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-center text-accent-900 dark:text-gray-100">
                المزايا المستقبلية لإضافة Adobe
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {adobeFeatures.map((feature, index) => (
                  <div
                    key={index}
                    className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-accent-200 dark:border-gray-700 relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 bg-gradient-to-l from-orange-500 to-transparent w-20 h-20 opacity-10 rounded-bl-full"></div>
                    
                    <div className="flex items-center space-x-3 space-x-reverse mb-4">
                      <div className="bg-purple-100 dark:bg-purple-900/30 p-2 rounded-lg text-purple-600 dark:text-purple-400">
                        {feature.icon}
                      </div>
                      <div className="flex items-center space-x-2 space-x-reverse">
                        <h4 className="font-bold text-accent-900 dark:text-gray-100">
                          {feature.title}
                        </h4>
                        <div className="bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 text-xs px-2 py-1 rounded-full">
                          قريباً
                        </div>
                      </div>
                    </div>
                    <p className="text-accent-600 dark:text-gray-400">
                      {feature.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Development Timeline */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border border-accent-200 dark:border-gray-700">
              <h3 className="text-2xl font-bold text-accent-900 dark:text-gray-100 mb-6 text-center">
                جدول التطوير
              </h3>
              
              <div className="space-y-6">
                <div className="flex items-center space-x-4 space-x-reverse">
                  <div className="bg-green-500 w-4 h-4 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <h4 className="font-bold text-accent-900 dark:text-gray-100">المرحلة الأولى - التخطيط</h4>
                    <p className="text-accent-600 dark:text-gray-400 text-sm">مكتملة ✓</p>
                  </div>
                  <span className="text-green-500 font-bold text-sm">100%</span>
                </div>
                
                <div className="flex items-center space-x-4 space-x-reverse">
                  <div className="bg-blue-500 w-4 h-4 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <h4 className="font-bold text-accent-900 dark:text-gray-100">المرحلة الثانية - التطوير</h4>
                    <p className="text-accent-600 dark:text-gray-400 text-sm">قيد التنفيذ...</p>
                  </div>
                  <span className="text-blue-500 font-bold text-sm">60%</span>
                </div>
                
                <div className="flex items-center space-x-4 space-x-reverse">
                  <div className="bg-gray-300 dark:bg-gray-600 w-4 h-4 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <h4 className="font-bold text-accent-900 dark:text-gray-100">المرحلة الثالثة - الاختبار</h4>
                    <p className="text-accent-600 dark:text-gray-400 text-sm">قريباً</p>
                  </div>
                  <span className="text-gray-400 font-bold text-sm">0%</span>
                </div>
                
                <div className="flex items-center space-x-4 space-x-reverse">
                  <div className="bg-gray-300 dark:bg-gray-600 w-4 h-4 rounded-full flex-shrink-0"></div>
                  <div className="flex-1">
                    <h4 className="font-bold text-accent-900 dark:text-gray-100">المرحلة الرابعة - الإطلاق</h4>
                    <p className="text-accent-600 dark:text-gray-400 text-sm">2025 Q2</p>
                  </div>
                  <span className="text-gray-400 font-bold text-sm">0%</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
