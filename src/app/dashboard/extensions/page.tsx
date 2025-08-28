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

  const chromeFeatures: ExtensionFeature[] = [
    {
      icon: <Download className="h-5 w-5" />,
      title: 'تحميل مباشر',
      description: 'تحميل الملفات مباشرة من المواقع بنقرة واحدة',
      status: 'available'
    },
    {
      icon: <Shield className="h-5 w-5" />,
      title: 'تصفح آمن',
      description: 'حماية متقدمة من المواقع المشبوهة والملفات الضارة',
      status: 'available'
    },
    {
      icon: <Zap className="h-5 w-5" />,
      title: 'سرعة فائقة',
      description: 'تسريع عمليات التحميل وتحسين الأداء',
      status: 'available'
    },
    {
      icon: <Globe className="h-5 w-5" />,
      title: 'دعم متعدد المواقع',
      description: 'يعمل مع أكثر من 50 موقع للصور والفيديوهات',
      status: 'available'
    },
    {
      icon: <Users className="h-5 w-5" />,
      title: 'مزامنة الحساب',
      description: 'مزامنة تلقائية مع حسابك ونقاطك',
      status: 'available'
    },
    {
      icon: <TrendingUp className="h-5 w-5" />,
      title: 'إحصائيات متقدمة',
      description: 'تتبع تحميلاتك واستهلاك النقاط',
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
                    onClick={() => window.open('https://chrome.google.com/webstore/search/dmosmm', '_blank')}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-3 space-x-reverse"
                  >
                    <Download className="h-6 w-6" />
                    <span>تحميل الإضافة</span>
                  </button>
                  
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

            {/* Installation Guide */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border border-accent-200 dark:border-gray-700">
              <h3 className="text-2xl font-bold text-accent-900 dark:text-gray-100 mb-6 text-center">
                طريقة التثبيت
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="bg-blue-100 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">1</span>
                  </div>
                  <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-2">
                    اضغط على تحميل الإضافة
                  </h4>
                  <p className="text-accent-600 dark:text-gray-400 text-sm">
                    سيتم توجيهك إلى متجر Chrome الرسمي
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-blue-100 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">2</span>
                  </div>
                  <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-2">
                    اضغط "Add to Chrome"
                  </h4>
                  <p className="text-accent-600 dark:text-gray-400 text-sm">
                    وافق على الصلاحيات المطلوبة
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="bg-blue-100 dark:bg-blue-900/30 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-2xl font-bold text-blue-600 dark:text-blue-400">3</span>
                  </div>
                  <h4 className="font-bold text-accent-900 dark:text-gray-100 mb-2">
                    ابدأ التحميل
                  </h4>
                  <p className="text-accent-600 dark:text-gray-400 text-sm">
                    اذهب لأي موقع وابدأ التحميل بسهولة
                  </p>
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
