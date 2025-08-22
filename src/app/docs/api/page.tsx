import { NextPage } from 'next';

const ApiDocsPage: NextPage = () => {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="bg-white rounded-lg shadow-sm p-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">وثائق API دكان مصمم</h1>
            <p className="text-lg text-gray-600">دليل شامل لاستخدام واجهة البرمجة الخاصة بنا</p>
          </div>

          {/* Authentication Section */}
          <div className="mb-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">المصادقة</h2>
            <div className="bg-blue-50 border-l-4 border-blue-400 p-4 mb-4">
              <p className="text-blue-800">
                جميع طلبات API تتطلب مصادقة باستخدام مفتاح API الخاص بك. يمكنك الحصول على مفتاحك من صفحة الإعدادات.
              </p>
            </div>
            
            <h3 className="text-lg font-medium text-gray-900 mb-3">طرق المصادقة</h3>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-gray-800 mb-2">1. رأس Authorization (مُوصى به)</h4>
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                  <code>Authorization: Bearer dms_your_api_key_here</code>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-800 mb-2">2. رأس X-API-Key</h4>
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                  <code>X-API-Key: dms_your_api_key_here</code>
                </div>
              </div>
            </div>
          </div>

          {/* Base URL */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">Base URL</h2>
            <div className="bg-gray-900 text-gray-100 p-4 rounded-lg">
              <code>https://your-domain.com/api/v1</code>
            </div>
          </div>

          {/* API Endpoints */}
          <div className="mb-12">
            <h2 className="text-2xl font-semibold text-gray-900 mb-6">نقاط النهاية المتاحة</h2>
            
            {/* Search Endpoint */}
            <div className="mb-8 border rounded-lg p-6">
              <h3 className="text-xl font-medium text-gray-900 mb-3">البحث في التصاميم</h3>
              
              <div className="mb-4">
                <span className="inline-block bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">GET</span>
                <code className="ml-3 text-lg font-mono">/search</code>
              </div>
              
              <p className="text-gray-600 mb-4">البحث في التصاميم عبر منصات متعددة</p>
              
              <div className="mb-4">
                <h4 className="font-medium text-gray-800 mb-2">المعاملات المطلوبة:</h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  <li><code>q</code> - نص البحث (مطلوب)</li>
                </ul>
              </div>
              
              <div className="mb-4">
                <h4 className="font-medium text-gray-800 mb-2">المعاملات الاختيارية:</h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  <li><code>platform</code> - المنصة (all, unsplash, pexels, shutterstock) - افتراضي: all</li>
                  <li><code>page</code> - رقم الصفحة - افتراضي: 1</li>
                  <li><code>limit</code> - عدد النتائج لكل صفحة (الحد الأقصى: 100) - افتراضي: 20</li>
                </ul>
              </div>
              
              <h4 className="font-medium text-gray-800 mb-2">مثال على الطلب:</h4>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto mb-4">
                <pre><code>{`curl -H "Authorization: Bearer dms_your_api_key_here" \\
     "https://your-domain.com/api/v1/search?q=landscape&platform=unsplash&page=1&limit=10"`}</code></pre>
              </div>
              
              <h4 className="font-medium text-gray-800 mb-2">مثال على الاستجابة:</h4>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg overflow-x-auto">
                <pre><code>{JSON.stringify({
                  success: true,
                  data: {
                    results: [
                      {
                        id: "dms_1234567890_0",
                        title: "Sample Design 1 - landscape",
                        description: "A beautiful design related to \"landscape\" from unsplash",
                        imageUrl: "https://images.unsplash.com/photo-1500000000000?w=400&h=300&fit=crop",
                        thumbnailUrl: "https://images.unsplash.com/photo-1500000000000?w=200&h=150&fit=crop",
                        platform: "unsplash",
                        tags: ["landscape", "design", "creative"],
                        downloads: 842,
                        likes: 267,
                        views: 3421,
                        author: {
                          name: "Designer 1",
                          profileUrl: "#",
                          avatar: "https://i.pravatar.cc/40?img=1"
                        },
                        license: "free",
                        premium: false,
                        createdAt: "2024-07-15T10:30:00.000Z"
                      }
                    ],
                    pagination: {
                      page: 1,
                      limit: 10,
                      total: 1500,
                      totalPages: 150,
                      hasNext: true,
                      hasPrev: false
                    },
                    query: {
                      text: "landscape",
                      platform: "unsplash",
                      filters: {}
                    },
                    metadata: {
                      searchTime: 127,
                      apiVersion: "v1",
                      userId: "user@example.com",
                      keyId: "api_key_id",
                      timestamp: "2024-08-21T10:30:00.000Z"
                    }
                  }
                }, null, 2)}</code></pre>
              </div>
            </div>
          </div>

          {/* Rate Limits */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">حدود المعدل</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-2">الخطة المجانية</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>10,000 طلب شهرياً</li>
                  <li>100 تحميل شهرياً</li>
                  <li>100 طلب/ساعة</li>
                </ul>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-2">الخطة المميزة</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>100,000 طلب شهرياً</li>
                  <li>1,000 تحميل شهرياً</li>
                  <li>1,000 طلب/ساعة</li>
                </ul>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <h3 className="font-medium text-gray-900 mb-2">خطة الشركات</h3>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>500,000 طلب شهرياً</li>
                  <li>10,000 تحميل شهرياً</li>
                  <li>5,000 طلب/ساعة</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Error Codes */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">رموز الخطأ</h2>
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse border border-gray-300">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="border border-gray-300 px-4 py-2 text-right">الرمز</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">الوصف</th>
                    <th className="border border-gray-300 px-4 py-2 text-right">السبب المحتمل</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-gray-300 px-4 py-2 font-mono">400</td>
                    <td className="border border-gray-300 px-4 py-2">طلب غير صحيح</td>
                    <td className="border border-gray-300 px-4 py-2">معاملات مفقودة أو غير صحيحة</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-2 font-mono">401</td>
                    <td className="border border-gray-300 px-4 py-2">غير مُصرح</td>
                    <td className="border border-gray-300 px-4 py-2">مفتاح API مفقود أو غير صحيح</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-2 font-mono">403</td>
                    <td className="border border-gray-300 px-4 py-2">ممنوع</td>
                    <td className="border border-gray-300 px-4 py-2">صلاحيات غير كافية</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-2 font-mono">429</td>
                    <td className="border border-gray-300 px-4 py-2">تجاوز الحد المسموح</td>
                    <td className="border border-gray-300 px-4 py-2">تم تجاوز حدود المعدل</td>
                  </tr>
                  <tr>
                    <td className="border border-gray-300 px-4 py-2 font-mono">500</td>
                    <td className="border border-gray-300 px-4 py-2">خطأ داخلي في الخادم</td>
                    <td className="border border-gray-300 px-4 py-2">خطأ في النظام</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Security Notes */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">ملاحظات أمنية</h2>
            <div className="bg-red-50 border-l-4 border-red-400 p-4">
              <ul className="text-red-800 space-y-2">
                <li>• لا تشارك مفتاح API الخاص بك مع أحد</li>
                <li>• احتفظ بمفتاح API في متغيرات البيئة، ولا تضعه في الكود المصدري</li>
                <li>• استخدم HTTPS دائماً عند إجراء طلبات API</li>
                <li>• قم بتجديد مفتاح API بانتظام لأسباب أمنية</li>
                <li>• راقب استخدام API الخاص بك من خلال لوحة التحكم</li>
              </ul>
            </div>
          </div>

          {/* Support */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-gray-900 mb-4">الدعم الفني</h2>
            <p className="text-gray-600 mb-4">
              إذا كنت تواجه أي مشاكل أو لديك أسئلة حول API، يرجى التواصل معنا:
            </p>
            <ul className="text-gray-600 space-y-2">
              <li>• البريد الإلكتروني: api-support@example.com</li>
              <li>• الدردشة المباشرة: متوفرة في لوحة التحكم</li>
              <li>• الوثائق التقنية: /docs/api</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiDocsPage;
