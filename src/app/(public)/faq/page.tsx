'use client';

import { useState } from 'react';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { 
  ChevronDown, 
  ChevronUp, 
  Search, 
  MessageCircle, 
  Phone, 
  Mail,
  Download,
  CreditCard,
  Shield,
  Clock,
  Users,
  Globe
} from 'lucide-react';

const faqCategories = [
  {
    id: 'general',
    name: 'أسئلة عامة',
    icon: MessageCircle,
    color: 'text-blue-600',
    bgColor: 'bg-blue-100'
  },
  {
    id: 'downloads',
    name: 'التحميل والملفات',
    icon: Download,
    color: 'text-green-600',
    bgColor: 'bg-green-100'
  },
  {
    id: 'billing',
    name: 'الفوترة والدفع',
    icon: CreditCard,
    color: 'text-purple-600',
    bgColor: 'bg-purple-100'
  },
  {
    id: 'security',
    name: 'الأمان والخصوصية',
    icon: Shield,
    color: 'text-red-600',
    bgColor: 'bg-red-100'
  },
  {
    id: 'support',
    name: 'الدعم الفني',
    icon: Phone,
    color: 'text-indigo-600',
    bgColor: 'bg-indigo-100'
  },
  {
    id: 'sites',
    name: 'المواقع المدعومة',
    icon: Globe,
    color: 'text-teal-600',
    bgColor: 'bg-teal-100'
  }
];

const faqData = {
  general: [
    {
      id: 1,
      question: 'ما هو دكان مصمم؟',
      answer: 'دكان مصمم هو أول منصة عربية متخصصة في تحميل الملفات التصميمية من أشهر المواقع العالمية مثل Shutterstock، Freepik، Getty Images وأكثر من 25 موقع آخر. نوفر لك الملفات بأفضل الأسعار وأعلى جودة.'
    },
    {
      id: 2,
      question: 'كيف يعمل الموقع؟',
      answer: 'ببساطة، قم بنسخ رابط الملف الذي تريد تحميله من أي موقع مدعوم، ثم ألصقه في موقعنا. سنقوم بمعالجة الرابط وعرض معاينة للملف مع السعر. بعد الدفع، ستحصل على رابط التحميل المباشر.'
    },
    {
      id: 3,
      question: 'هل يمكنني استخدام الملفات تجارياً؟',
      answer: 'نعم، جميع الملفات التي نوفرها تأتي مع الرخص التجارية الكاملة من المواقع الأصلية، مما يعني أنه يمكنك استخدامها في مشاريعك التجارية دون قيود.'
    },
    {
      id: 4,
      question: 'ما هي المواقع المدعومة؟',
      answer: 'نحن ندعم أكثر من 25 موقعاً منها: Shutterstock، Freepik، Getty Images، Adobe Stock، iStock، Depositphotos، 123RF، Pond5، Videohive، وغيرها الكثير. يمكنك مراجعة القائمة الكاملة في صفحة المواقع المدعومة.'
    }
  ],
  downloads: [
    {
      id: 5,
      question: 'كم من الوقت يستغرق التحميل؟',
      answer: 'عادة ما يتم توفير رابط التحميل خلال 1-5 دقائق من إتمام عملية الدفع. في الحالات النادرة قد يستغرق الأمر حتى 15 دقيقة خلال أوقات الذروة.'
    },
    {
      id: 6,
      question: 'ما هي جودة الملفات المتاحة؟',
      answer: 'نوفر الملفات بأعلى جودة متاحة في الموقع الأصلي. للصور: حتى 6000 بكسل، للفيديوهات: حتى 4K، للملفات الصوتية: حتى 320 kbps أو أعلى.'
    },
    {
      id: 7,
      question: 'هل يمكنني إعادة تحميل الملف؟',
      answer: 'نعم، يمكنك إعادة تحميل أي ملف اشتريته من خلال حسابك لمدة 30 يوماً من تاريخ الشراء. بعد ذلك، ستحتاج لشراء الملف مرة أخرى.'
    },
    {
      id: 8,
      question: 'ماذا لو فشل التحميل؟',
      answer: 'في حالة فشل التحميل، يرجى التواصل مع فريق الدعم الفني فوراً. سنقوم بحل المشكلة خلال ساعة واحدة أو استرداد المبلغ المدفوع بالكامل.'
    }
  ],
  billing: [
    {
      id: 9,
      question: 'ما هي طرق الدفع المتاحة؟',
      answer: 'نقبل جميع طرق الدفع الرئيسية: بطاقات الائتمان (Visa, Mastercard)، PayPal، التحويل البنكي، وقريباً العملات الرقمية. جميع المعاملات آمنة ومشفرة.'
    },
    {
      id: 10,
      question: 'كيف يتم تسعير الملفات؟',
      answer: 'تسعير الملفات يعتمد على نوع الملف والموقع الأصلي. الصور العادية تبدأ من 1$ والفيديوهات من 5$ والملفات المتحركة من 3$. نوفر خصومات للكميات الكبيرة.'
    },
    {
      id: 11,
      question: 'هل يمكنني الحصول على فاتورة؟',
      answer: 'نعم، نرسل فاتورة تفصيلية لكل عملية شراء على البريد الإلكتروني المسجل. كما يمكنك تحميل الفواتير من لوحة التحكم في حسابك.'
    },
    {
      id: 12,
      question: 'ما هي سياسة الاسترداد؟',
      answer: 'نوفر ضمان استرداد كامل خلال 24 ساعة من الشراء إذا لم تتمكن من تحميل الملف أو كان هناك خطأ من جانبنا. لا يمكن استرداد المبلغ بعد التحميل الناجح.'
    }
  ],
  security: [
    {
      id: 13,
      question: 'هل بياناتي آمنة؟',
      answer: 'نعم، نحن ملتزمون بأعلى معايير الأمان. جميع البيانات مشفرة بتقنية SSL، ولا نحتفظ بأي معلومات بطاقات ائتمانية. نتبع معايير PCI DSS للأمان المالي.'
    },
    {
      id: 14,
      question: 'هل تحتفظون بمعلوماتي الشخصية؟',
      answer: 'نحتفظ فقط بالمعلومات الضرورية لتشغيل الخدمة (البريد الإلكتروني وتاريخ المعاملات). لا نشارك بياناتك مع أي طرف ثالث ويمكنك حذف حسابك في أي وقت.'
    },
    {
      id: 15,
      question: 'كيف تحمون كلمات المرور؟',
      answer: 'جميع كلمات المرور مشفرة باستخدام خوارزميات التشفير المتقدمة. ننصح باستخدام كلمات مرور قوية وتفعيل المصادقة الثنائية لحماية إضافية.'
    }
  ],
  support: [
    {
      id: 16,
      question: 'كيف يمكنني التواصل مع الدعم الفني؟',
      answer: 'يمكنك التواصل معنا عبر: البريد الإلكتروني (support@dmosmm.com)، واتساب (+966 50 123 4567)، أو نموذج التواصل في الموقع. نحن متاحون 24/7.'
    },
    {
      id: 17,
      question: 'كم يستغرق الرد على الاستفسارات؟',
      answer: 'نهدف للرد خلال ساعة واحدة على الاستفسارات العاجلة و 6 ساعات كحد أقصى للاستفسارات العادية. في عطلات نهاية الأسبوع قد يستغرق الرد حتى 12 ساعة.'
    },
    {
      id: 18,
      question: 'هل يمكنني الحصول على مساعدة في اختيار الملفات؟',
      answer: 'نعم، فريق خدمة العملاء لدينا يمكنه مساعدتك في العثور على الملفات المناسبة لمشروعك. فقط أخبرنا عما تبحث عنه وسنقترح عليك أفضل الخيارات.'
    }
  ],
  sites: [
    {
      id: 19,
      question: 'هل تضيفون مواقع جديدة باستمرار؟',
      answer: 'نعم، نعمل باستمرار على إضافة مواقع جديدة بناءً على طلبات العملاء. إذا كان هناك موقع معين تريد دعمه، يرجى إعلامنا وسنعمل على إضافته.'
    },
    {
      id: 20,
      question: 'لماذا بعض المواقع غير متاحة أحياناً؟',
      answer: 'قد تكون بعض المواقع غير متاحة مؤقتاً بسبب صيانة أو تحديثات تقنية. عادة ما تعود الخدمة خلال ساعات قليلة. نرسل إشعارات للعملاء في حالة التوقف المتوقع.'
    },
    {
      id: 21,
      question: 'هل تدعمون جميع أنواع الملفات؟',
      answer: 'نحن ندعم الصور (JPG, PNG, SVG, PSD, AI, EPS)، الفيديوهات (MP4, MOV, AVI)، الملفات الصوتية (MP3, WAV)، والخطوط (TTF, OTF). إذا كان هناك نوع ملف غير مدعوم، أعلمنا.'
    }
  ]
};

export default function FAQPage() {
  const [activeCategory, setActiveCategory] = useState('general');
  const [openQuestions, setOpenQuestions] = useState<number[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const toggleQuestion = (questionId: number) => {
    setOpenQuestions(prev =>
      prev.includes(questionId)
        ? prev.filter(id => id !== questionId)
        : [...prev, questionId]
    );
  };

  // Filter questions based on search term
  const filterQuestions = (questions: any[]) => {
    if (!searchTerm.trim()) return questions;
    return questions.filter(
      q => 
        q.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.answer.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  // Get all questions for search
  const allQuestions = Object.values(faqData).flat();
  const filteredAllQuestions = filterQuestions(allQuestions);

  return (
    <>
      <Header />
      <main className="min-h-screen dark:bg-gray-900 transition-colors">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-primary-50 to-secondary-50 dark:from-gray-900 dark:to-gray-800 py-16 md:py-24 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h1 className="text-4xl md:text-6xl font-bold text-accent-900 dark:text-gray-100 mb-6 transition-colors">
                الأسئلة
                <span className="text-primary-500"> الشائعة</span>
              </h1>
              <p className="text-xl md:text-2xl text-accent-600 dark:text-gray-300 max-w-3xl mx-auto mb-8 transition-colors">
                إجابات شاملة لجميع أسئلتك حول منصة دكان مصمم
              </p>

              {/* Search Bar */}
              <div className="max-w-2xl mx-auto">
                <div className="relative">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="ابحث في الأسئلة الشائعة..."
                    className="w-full px-6 py-4 pr-14 border border-accent-300 dark:border-gray-600 rounded-2xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-right bg-white dark:bg-gray-800 dark:text-gray-100 shadow-lg transition-colors"
                  />
                  <Search className="absolute right-4 top-1/2 transform -translate-y-1/2 text-accent-400 dark:text-gray-400" size={24} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Content */}
        <section className="py-16 dark:bg-gray-900 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Show search results */}
            {searchTerm.trim() ? (
              <div>
                <div className="mb-8">
                  <h2 className="text-2xl font-bold text-accent-900 dark:text-gray-100 mb-4 transition-colors">
                    نتائج البحث ({filteredAllQuestions.length})
                  </h2>
                  <p className="text-accent-600 dark:text-gray-300 transition-colors">
                    البحث عن: "{searchTerm}"
                  </p>
                </div>

                {filteredAllQuestions.length > 0 ? (
                  <div className="space-y-4">
                    {filteredAllQuestions.map((faq) => (
                      <div
                        key={faq.id}
                        className="bg-white dark:bg-gray-800 rounded-2xl border border-accent-200 dark:border-gray-700 shadow-sm overflow-hidden transition-colors"
                      >
                        <button
                          onClick={() => toggleQuestion(faq.id)}
                          className="w-full px-6 py-6 text-right hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:bg-accent-50 dark:focus:bg-gray-700"
                        >
                          <div className="flex items-center justify-between">
                            <div className="text-accent-600 dark:text-gray-400 transition-colors">
                              {openQuestions.includes(faq.id) ? (
                                <ChevronUp size={20} />
                              ) : (
                                <ChevronDown size={20} />
                              )}
                            </div>
                            <h3 className="text-lg font-semibold text-accent-900 dark:text-gray-100 text-right flex-1 mr-4 transition-colors">
                              {faq.question}
                            </h3>
                          </div>
                        </button>
                        
                        {openQuestions.includes(faq.id) && (
                          <div className="px-6 pb-6 border-t border-accent-100 dark:border-gray-700 transition-colors">
                            <p className="text-accent-700 dark:text-gray-300 leading-relaxed pt-4 transition-colors">
                              {faq.answer}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="text-6xl text-accent-300 dark:text-gray-700 mb-4 transition-colors">🔍</div>
                    <h3 className="text-xl font-semibold text-accent-900 dark:text-gray-100 mb-2 transition-colors">
                      لا توجد نتائج
                    </h3>
                    <p className="text-accent-600 dark:text-gray-300 transition-colors">
                      جرب استخدام كلمات مختلفة أو تصفح الفئات أدناه
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Category Navigation */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-12">
                  {faqCategories.map((category) => {
                    const Icon = category.icon;
                    return (
                      <button
                        key={category.id}
                        onClick={() => setActiveCategory(category.id)}
                        className={`p-6 rounded-2xl border transition-all duration-300 ${
                          activeCategory === category.id
                            ? 'bg-white dark:bg-gray-800 border-primary-200 dark:border-gray-700 shadow-lg -translate-y-1'
                            : 'bg-white dark:bg-gray-800 border-accent-200 dark:border-gray-700 hover:border-accent-300 dark:hover:border-gray-600 hover:shadow-md'
                        }`}
                      >
                        <div className={`w-12 h-12 ${category.bgColor} dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors`}>
                          <Icon className={`${category.color} dark:text-gray-200`} size={24} />
                        </div>
                        <h3 className="font-semibold text-accent-900 dark:text-gray-100 text-sm text-center transition-colors">
                          {category.name}
                        </h3>
                      </button>
                    );
                  })}
                </div>

                {/* FAQ Questions for Active Category */}
                <div>
                  <h2 className="text-2xl font-bold text-accent-900 dark:text-gray-100 mb-8 transition-colors">
                    {faqCategories.find(cat => cat.id === activeCategory)?.name}
                  </h2>

                  <div className="space-y-4">
                    {faqData[activeCategory as keyof typeof faqData].map((faq) => (
                      <div
                        key={faq.id}
                        className="bg-white dark:bg-gray-800 rounded-2xl border border-accent-200 dark:border-gray-700 shadow-sm overflow-hidden hover:shadow-md transition-shadow transition-colors"
                      >
                        <button
                          onClick={() => toggleQuestion(faq.id)}
                          className="w-full px-6 py-6 text-right hover:bg-accent-50 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:bg-accent-50 dark:focus:bg-gray-700"
                        >
                          <div className="flex items-center justify-between">
                            <div className="text-accent-600 dark:text-gray-400 transition-colors">
                              {openQuestions.includes(faq.id) ? (
                                <ChevronUp size={20} />
                              ) : (
                                <ChevronDown size={20} />
                              )}
                            </div>
                            <h3 className="text-lg font-semibold text-accent-900 dark:text-gray-100 text-right flex-1 mr-4 transition-colors">
                              {faq.question}
                            </h3>
                          </div>
                        </button>
                        
                        {openQuestions.includes(faq.id) && (
                          <div className="px-6 pb-6 border-t border-accent-100 dark:border-gray-700 animate-slide-down transition-colors">
                            <p className="text-accent-700 dark:text-gray-300 leading-relaxed pt-4 transition-colors">
                              {faq.answer}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Contact Support */}
        <section className="py-16 bg-accent-50 dark:bg-gray-900 transition-colors">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-accent-900 dark:text-gray-100 mb-4 transition-colors">
                لم تجد إجابة لسؤالك؟
              </h2>
              <p className="text-xl text-accent-600 dark:text-gray-300 transition-colors">
                فريق الدعم الفني متاح 24/7 لمساعدتك
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-accent-100 dark:border-gray-700 text-center transition-colors">
                <div className="w-16 h-16 bg-blue-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
                  <MessageCircle className="text-blue-600 dark:text-blue-400" size={24} />
                </div>
                <h3 className="font-bold text-accent-900 dark:text-gray-100 mb-2 transition-colors">تواصل معنا</h3>
                <p className="text-accent-600 dark:text-gray-300 text-sm mb-4 transition-colors">
                  أرسل لنا رسالة وسنرد عليك خلال ساعة واحدة
                </p>
                <a
                  href="/contact"
                  className="inline-block px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  إرسال رسالة
                </a>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-accent-100 dark:border-gray-700 text-center transition-colors">
                <div className="w-16 h-16 bg-green-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
                  <MessageCircle className="text-green-600 dark:text-green-400" size={24} />
                </div>
                <h3 className="font-bold text-accent-900 dark:text-gray-100 mb-2 transition-colors">واتساب</h3>
                <p className="text-accent-600 dark:text-gray-300 text-sm mb-4 transition-colors">
                  دردشة مباشرة مع فريق الدعم الفني
                </p>
                <a
                  href="https://wa.me/966501234567"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-6 py-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
                >
                  فتح واتساب
                </a>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-accent-100 dark:border-gray-700 text-center transition-colors">
                <div className="w-16 h-16 bg-purple-100 dark:bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
                  <Mail className="text-purple-600 dark:text-purple-400" size={24} />
                </div>
                <h3 className="font-bold text-accent-900 dark:text-gray-100 mb-2 transition-colors">البريد الإلكتروني</h3>
                <p className="text-accent-600 dark:text-gray-300 text-sm mb-4 transition-colors">
                  أرسل استفسارك عبر البريد الإلكتروني
                </p>
                <a
                  href="mailto:support@dmosmm.com"
                  className="inline-block px-6 py-3 bg-purple-500 text-white rounded-lg hover:bg-purple-600 transition-colors"
                >
                  إرسال إيميل
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
