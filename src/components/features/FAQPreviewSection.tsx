'use client';

import { useState } from 'react';
import { Plus, Minus, HelpCircle, ArrowRight } from 'lucide-react';
import Link from 'next/link';

const faqs = [
  {
    question: 'كيف يمكنني تحميل ملف من موقع مدعوم؟',
    answer: 'ببساطة انسخ رابط الملف من الموقع المدعوم، والصقه في خانة البحث في موقعنا، واضغط على "معاينة الملف". بعدها اختر باقة الاعتمادات المناسبة وادفع بأمان، وستحصل على ملفك فوراً.'
  },
  {
    question: 'هل التحميل آمن وقانوني؟',
    answer: 'نعم، نحن نحترم حقوق الملكية الفكرية بالكامل. جميع الملفات يتم تحميلها من مصادرها الأصلية باستخدام اشتراكات قانونية، ونحن نقوم بتوزيع التكلفة على جميع المستخدمين لتوفير أسعار مناسبة.'
  },
  {
    question: 'ما هي أسعار الاعتمادات؟',
    answer: 'نوفر باقات متنوعة تبدأ من 50 اعتماد بـ 10 دولار وتصل إلى 1000 اعتماد بـ 100 دولار. كل ملف يكلف ما بين 1-3 اعتمادات حسب نوعه وحجمه. يمكنك مراجعة جميع الباقات في صفحة الأسعار.'
  },
  {
    question: 'كم من الوقت يستغرق التحميل؟',
    answer: 'في معظم الحالات، ستحصل على ملفك في أقل من 30 ثانية. قد يستغرق الأمر دقيقة أو دقيقتين للملفات الكبيرة أو في أوقات الذروة، لكن الانتظار يستحق الجودة العالية التي تحصل عليها.'
  },
  {
    question: 'ماذا لو لم يعمل رابط الملف؟',
    answer: 'إذا واجهت أي مشكلة، تواصل معنا فوراً عبر الدعم الفني وسنقوم بحل المشكلة أو استرداد الاعتمادات المستخدمة. نحن نضمن رضاك 100% أو استرداد أموالك.'
  }
];

export default function FAQPreviewSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="py-16 md:py-24 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center mb-16">
          <div className="w-16 h-16 bg-primary-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
            <HelpCircle className="w-8 h-8 text-primary-600" />
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-accent-900 mb-6">
            أسئلة
            <span className="text-primary-600"> شائعة</span>
          </h2>
          <p className="text-xl text-accent-600 max-w-3xl mx-auto">
            إجابات سريعة على أكثر الأسئلة شيوعاً لمساعدتك في البدء
          </p>
        </div>

        {/* FAQ Accordion */}
        <div className="space-y-4 mb-12">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="bg-accent-50 border border-accent-200 rounded-2xl overflow-hidden hover:shadow-lg transition-all duration-300"
            >
              <button
                onClick={() => toggleFAQ(index)}
                className="w-full px-6 py-6 text-right flex items-center justify-between hover:bg-accent-100 transition-colors"
              >
                <h3 className="text-lg font-semibold text-accent-900 flex-1">
                  {faq.question}
                </h3>
                <div className="mr-4">
                  {openIndex === index ? (
                    <Minus className="w-5 h-5 text-primary-600" />
                  ) : (
                    <Plus className="w-5 h-5 text-accent-500" />
                  )}
                </div>
              </button>
              
              {openIndex === index && (
                <div className="px-6 pb-6">
                  <div className="pt-4 border-t border-accent-200">
                    <p className="text-accent-700 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* More Questions CTA */}
        <div className="text-center">
          <div className="bg-gradient-to-r from-primary-50 to-secondary-50 rounded-3xl p-8 border border-primary-100">
            <h3 className="text-2xl font-bold text-accent-900 mb-4">
              لديك سؤال آخر؟
            </h3>
            <p className="text-accent-600 mb-6">
              تصفح جميع الأسئلة الشائعة أو تواصل معنا مباشرة
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/faq"
                className="inline-flex items-center gap-2 px-8 py-4 bg-primary-500 text-white font-semibold rounded-xl hover:bg-primary-600 transition-colors"
              >
                <span>جميع الأسئلة الشائعة</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-8 py-4 border-2 border-accent-300 text-accent-700 font-semibold rounded-xl hover:bg-accent-50 transition-colors"
              >
                <span>تواصل معنا</span>
                <HelpCircle className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
