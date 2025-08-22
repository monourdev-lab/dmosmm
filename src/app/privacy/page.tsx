import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { Shield, Lock, Eye, Database, UserCheck, Globe } from 'lucide-react';

export default function PrivacyPage() {
  return (
    <>
      <Header />
      
      <main className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              سياسة الخصوصية
            </h1>
            <p className="text-lg text-gray-600">
              آخر تحديث: 1 يناير 2024
            </p>
          </div>

          <div className="prose prose-lg max-w-none">
            {/* Introduction */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-8">
              <div className="flex items-start">
                <UserCheck className="w-6 h-6 text-green-500 ml-3 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="text-lg font-semibold text-green-800 mb-2">التزامنا بخصوصيتك</h3>
                  <p className="text-green-700">
                    في دكان مصمم، نؤمن بأهمية حماية خصوصيتك. هذه السياسة توضح كيفية جمع واستخدام 
                    وحماية بياناتك الشخصية عند استخدام خدماتنا.
                  </p>
                </div>
              </div>
            </div>

            {/* Data Collection */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Database className="w-6 h-6 ml-3 text-blue-500" />
                1. البيانات التي نجمعها
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">البيانات الشخصية:</h3>
                <ul className="list-disc list-inside text-gray-700 space-y-2 mb-6">
                  <li>الاسم الكامل</li>
                  <li>عنوان البريد الإلكتروني</li>
                  <li>رقم الهاتف (اختياري)</li>
                  <li>معلومات الفوترة والدفع</li>
                  <li>عنوان IP</li>
                </ul>

                <h3 className="text-lg font-semibold text-gray-900 mb-3">بيانات الاستخدام:</h3>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>سجل التحميلات والملفات المطلوبة</li>
                  <li>أوقات استخدام الخدمة</li>
                  <li>نوع المتصفح وإصداره</li>
                  <li>نظام التشغيل المستخدم</li>
                  <li>الصفحات التي تم زيارتها</li>
                </ul>
              </div>
            </section>

            {/* How We Use Data */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Eye className="w-6 h-6 ml-3 text-purple-500" />
                2. كيفية استخدام البيانات
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-3">نستخدم بياناتك لـ:</h3>
                <ul className="list-disc list-inside text-gray-700 space-y-2 mb-6">
                  <li>تقديم وتحسين خدماتنا</li>
                  <li>معالجة الطلبات والدفع</li>
                  <li>إرسال إشعارات مهمة حول حسابك</li>
                  <li>تقديم الدعم الفني</li>
                  <li>تحليل أنماط الاستخدام لتحسين الخدمة</li>
                  <li>منع الاحتيال وضمان الأمان</li>
                  <li>الامتثال للمتطلبات القانونية</li>
                </ul>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-800 mb-2">التسويق والإشعارات:</h4>
                  <p className="text-blue-700">
                    قد نرسل لك رسائل تسويقية فقط إذا وافقت على ذلك. يمكنك إلغاء الاشتراك في أي وقت.
                  </p>
                </div>
              </div>
            </section>

            {/* Data Protection */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Lock className="w-6 h-6 ml-3 text-red-500" />
                3. حماية البيانات
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <p className="text-gray-700 leading-relaxed mb-4">
                  نطبق أعلى معايير الأمان لحماية بياناتك:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>تشفير SSL/TLS لجميع البيانات المنقولة</li>
                  <li>تشفير البيانات الحساسة في قواعد البيانات</li>
                  <li>وصول محدود للموظفين المعتمدين فقط</li>
                  <li>مراقبة أمنية على مدار الساعة</li>
                  <li>نسخ احتياطية آمنة ومنتظمة</li>
                  <li>اختبارات أمان دورية</li>
                </ul>
              </div>
            </section>

            {/* Data Sharing */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                4. مشاركة البيانات
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <h4 className="font-semibold text-red-800 mb-2">مبدأ عدم البيع:</h4>
                  <p className="text-red-700">
                    لا نبيع أو نؤجر أو نتاجر في بياناتك الشخصية مع أي طرف ثالث.
                  </p>
                </div>
                
                <h3 className="text-lg font-semibold text-gray-900 mb-3">قد نشارك البيانات في الحالات التالية:</h3>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>مع مقدمي الخدمات الموثوقين (معالجة الدفع، استضافة السيرفرات)</li>
                  <li>عند الطلب القانوني من السلطات المختصة</li>
                  <li>لحماية حقوقنا أو حقوق المستخدمين</li>
                  <li>في حالة اندماج أو بيع الشركة (بعد إشعار المستخدمين)</li>
                </ul>
              </div>
            </section>

            {/* User Rights */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                5. حقوقك في البيانات
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">حقوقك تشمل:</h3>
                    <ul className="list-disc list-inside text-gray-700 space-y-2">
                      <li>الوصول لبياناتك الشخصية</li>
                      <li>تعديل أو تحديث البيانات</li>
                      <li>حذف بياناتك (حق النسيان)</li>
                      <li>نقل البيانات لخدمة أخرى</li>
                      <li>إيقاف معالجة البيانات</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 mb-3">كيفية ممارسة حقوقك:</h3>
                    <ul className="list-disc list-inside text-gray-700 space-y-2">
                      <li>من خلال لوحة التحكم</li>
                      <li>إرسال طلب عبر البريد الإلكتروني</li>
                      <li>الاتصال بخدمة العملاء</li>
                      <li>استخدام نموذج طلب البيانات</li>
                    </ul>
                  </div>
                </div>
              </div>
            </section>

            {/* Cookies */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                6. ملفات تعريف الارتباط (Cookies)
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <p className="text-gray-700 leading-relaxed mb-4">
                  نستخدم ملفات تعريف الارتباط لتحسين تجربتك:
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li><strong>ضرورية:</strong> لتشغيل الموقع الأساسي</li>
                  <li><strong>وظيفية:</strong> لحفظ تفضيلاتك</li>
                  <li><strong>تحليلية:</strong> لفهم كيفية استخدام الموقع</li>
                  <li><strong>تسويقية:</strong> لعرض إعلانات مخصصة (بموافقتك)</li>
                </ul>
              </div>
            </section>

            {/* International Transfers */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 flex items-center">
                <Globe className="w-6 h-6 ml-3 text-indigo-500" />
                7. النقل الدولي للبيانات
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <p className="text-gray-700 leading-relaxed mb-4">
                  قد نقل بياناتك خارج المملكة العربية السعودية فقط لمقدمي خدمات موثوقين 
                  يلتزمون بمعايير حماية البيانات المماثلة.
                </p>
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>خوادم الاستضافة السحابية الآمنة</li>
                  <li>خدمات معالجة الدفع</li>
                  <li>أدوات التحليل والمراقبة</li>
                  <li>خدمات الدعم التقني</li>
                </ul>
              </div>
            </section>

            {/* Data Retention */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                8. مدة الاحتفاظ بالبيانات
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <ul className="list-disc list-inside text-gray-700 space-y-2">
                  <li>بيانات الحساب: طوال فترة نشاط الحساب + 12 شهر</li>
                  <li>سجلات التحميل: 24 شهر للأغراض التحليلية</li>
                  <li>بيانات الدفع: 7 سنوات للمتطلبات المحاسبية</li>
                  <li>سجلات الدعم: 3 سنوات لضمان الجودة</li>
                  <li>يمكن طلب حذف البيانات في أي وقت</li>
                </ul>
              </div>
            </section>

            {/* Children Privacy */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                9. خصوصية الأطفال
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <p className="text-orange-700">
                    خدماتنا غير مخصصة للأطفال دون سن 18 عاماً. لا نجمع عمداً بيانات شخصية 
                    من الأطفال. إذا علمنا بجمع بيانات طفل، سنحذفها فوراً.
                  </p>
                </div>
              </div>
            </section>

            {/* Updates */}
            <section className="mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">
                10. تحديثات السياسة
              </h2>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <p className="text-gray-700 leading-relaxed">
                  قد نحدث هذه السياسة من وقت لآخر. سنشعرك بأي تغييرات مهمة عبر البريد الإلكتروني 
                  أو إشعار في الموقع قبل 30 يوماً من التطبيق. تاريخ آخر تحديث معروض في أعلى الصفحة.
                </p>
              </div>
            </section>

            {/* Contact Section */}
            <section className="bg-gradient-to-r from-green-50 to-blue-100 rounded-2xl p-8 text-center">
              <Shield className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-4">
                أسئلة حول خصوصيتك؟
              </h3>
              <p className="text-gray-600 mb-6">
                فريق حماية البيانات متاح للإجابة على استفساراتك
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a
                  href="mailto:privacy@dmosmm.com"
                  className="bg-green-500 text-white px-6 py-3 rounded-lg hover:bg-green-600 transition-colors"
                >
                  privacy@dmosmm.com
                </a>
                <a
                  href="/contact"
                  className="border border-green-500 text-green-500 px-6 py-3 rounded-lg hover:bg-green-50 transition-colors"
                >
                  نموذج الاتصال
                </a>
              </div>
              
              <div className="mt-6 text-sm text-gray-500">
                <p>مسؤول حماية البيانات: team@dmosmm.com</p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
