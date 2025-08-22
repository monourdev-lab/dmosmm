import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Shield, Scale, FileText, AlertTriangle } from 'lucide-react';

export default function TermsPage() {
  return (
    <>
      <Header />
      
      <main className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="w-16 h-16 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Scale className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              شروط الخدمة
            </h1>
            <p className="text-lg text-gray-600">
              آخر تحديث: 1 يناير 2024
            </p>
          </div>

          {/* Content */}
          <div className="prose prose-lg max-w-none">
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 mb-8">
              <div className="flex items-start">
                <AlertTriangle className="w-6 h-6 text-amber-500 ml-3 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold text-amber-800 mb-2">إشعار مهم</h3>
                  <p className="text-amber-700">
                    باستخدام خدمات دكان مصمم، فإنك توافق على جميع الشروط والأحكام المذكورة أدناه. 
                    يرجى قراءة هذه الشروط بعناية قبل استخدام الخدمة.
                  </p>
                </div>
              </div>
            </div>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <FileText className="w-6 h-6 ml-3 text-blue-500" />
                1. تعريف الخدمة
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <p className="text-gray-700 leading-relaxed mb-4">
                  دكان مصمم هو منصة إلكترونية تتيح للمستخدمين تحميل الملفات التصميمية من مواقع متعددة 
                  مثل Shutterstock، Getty Images، Adobe Stock وغيرها من المواقع المدعومة.
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>نوفر خدمة وساطة لتحميل الملفات من المواقع الأصلية</li>
                  <li>لا نقوم بتخزين أو استضافة الملفات المحمية بحقوق الطبع والنشر</li>
                  <li>جميع الملفات محمية بتراخيص المواقع الأصلية</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                2. حقوق والتزامات المستخدم
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">حقوقك:</h3>
                <ul className="list-disc list-inside text-gray-700 space-y-2 mb-6">
                  <li>استخدام الملفات المحملة حسب رخصة الموقع الأصلي</li>
                  <li>الحصول على دعم فني حسب نوع الاشتراك</li>
                  <li>إلغاء الاشتراك في أي وقت</li>
                  <li>طلب استرداد الأموال خلال 30 يوماً</li>
                </ul>

                <h3 className="text-lg font-semibold text-gray-900 mb-3">التزاماتك:</h3>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>استخدام الخدمة للأغراض القانونية فقط</li>
                  <li>عدم مشاركة بيانات الحساب مع أطراف أخرى</li>
                  <li>عدم إساءة استخدام الخدمة أو محاولة اختراقها</li>
                  <li>دفع رسوم الاشتراك في مواعيدها المحددة</li>
                  <li>احترام حقوق الطبع والنشر للملفات المحملة</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                3. الدفع والرسوم
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <ul className="list-disc list-inside text-gray-700 space-y-3">
                  <li>جميع الأسعار معروضة بالريال السعودي أو الدولار الأمريكي</li>
                  <li>الرسوم قابلة للتجديد تلقائياً ما لم يتم إلغاء الاشتراك</li>
                  <li>لا توجد رسوم خفية أو إضافية غير معلنة</li>
                  <li>يمكن تغيير الأسعار مع إشعار مسبق 30 يوماً</li>
                  <li>استرداد الأموال متاح خلال 30 يوماً من تاريخ الشراء</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                4. حقوق الملكية الفكرية
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <h4 className="font-semibold text-red-800 mb-2">تنبيه مهم:</h4>
                  <p className="text-red-700">
                    جميع الملفات المحملة محمية بحقوق الطبع والنشر الخاصة بالمواقع الأصلية. 
                    دكان مصمم يعمل كوسيط فقط ولا يملك حقوق الملفات.
                  </p>
                </div>
                
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>جميع الملفات تحمل تراخيص المواقع الأصلية</li>
                  <li>يجب عليك الالتزام بشروط استخدام كل موقع</li>
                  <li>لا يحق لك إعادة بيع أو توزيع الملفات المحملة</li>
                  <li>استخدام الملفات يجب أن يكون حسب نوع الرخصة المرفقة</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                5. إخلاء المسؤولية
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <ul className="list-disc list-inside text-gray-700 space-y-3">
                  <li>لا نضمن توفر الخدمة 24/7 وقد تحدث انقطاعات للصيانة</li>
                  <li>لا نتحمل مسؤولية أي أضرار ناتجة عن سوء استخدام الخدمة</li>
                  <li>جودة الملفات تعتمد على المصدر الأصلي</li>
                  <li>لا نتحمل مسؤولية مشاكل حقوق الطبع والنشر</li>
                  <li>المستخدم مسؤول عن استخدام الملفات بطريقة قانونية</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                6. إنهاء الخدمة
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <p className="text-gray-700 leading-relaxed mb-4">
                  يحق لأي من الطرفين إنهاء هذه الاتفاقية في أي وقت:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>يمكن للمستخدم إلغاء الاشتراك من لوحة التحكم</li>
                  <li>نحتفظ بحق إيقاف الحسابات التي تنتهك الشروط</li>
                  <li>عند الإنهاء، يفقد المستخدم الوصول للخدمة فوراً</li>
                  <li>البيانات الشخصية تُحذف حسب سياسة الخصوصية</li>
                </ul>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                7. التعديل على الشروط
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <p className="text-gray-700 leading-relaxed">
                  نحتفظ بحق تعديل هذه الشروط في أي وقت. سيتم إشعار المستخدمين بالتعديلات قبل 30 يوماً 
                  من تطبيقها عبر البريد الإلكتروني أو الموقع. استمرار استخدام الخدمة بعد التعديل 
                  يعني الموافقة على الشروط الجديدة.
                </p>
              </div>
            </section>

            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                8. القانون المطبق وحل النزاعات
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>تحكم هذه الاتفاقية قوانين المملكة العربية السعودية</li>
                  <li>أي نزاع يُحل عبر التحكيم التجاري السعودي</li>
                  <li>محاولة الحل الودي قبل اللجوء للتحكيم</li>
                  <li>لغة التحكيم هي العربية</li>
                </ul>
              </div>
            </section>

            {/* Contact Section */}
            <section className="bg-gradient-to-r from-blue-50 to-indigo-100 rounded-2xl p-8 text-center">
              <Shield className="w-12 h-12 text-blue-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                هل لديك استفسار حول الشروط؟
              </h3>
              <p className="text-gray-600 mb-6">
                فريق الدعم الفني متاح للإجابة على أي استفسارات قانونية
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="mailto:legal@dmosmm.com"
                  className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition-colors"
                >
                  تواصل معنا
                </a>
                <a
                  href="/contact"
                  className="border border-blue-500 text-blue-500 px-6 py-3 rounded-lg hover:bg-blue-50 transition-colors"
                >
                  نموذج الاتصال
                </a>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
