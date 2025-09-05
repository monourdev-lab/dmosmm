# نظام البريد الإلكتروني - DokanMosmm Email System

نظام شامل للإشعارات البريدية باللغة العربية مع دعم RTL والتصميم المتجاوب.

## المكونات الرئيسية

### 1. خدمة البريد الإلكتروني (`emailService.ts`)
خدمة رئيسية لإرسال البريد الإلكتروني مع:
- قوالب احترافية باللغة العربية
- دعم HTML و Text
- معالج القوالب والمتغيرات
- تسجيل البريد الإلكتروني
- اختبار إعدادات SMTP

### 2. إشعارات الأمان (`securityNotifications.ts`)
نظام متكامل لإشعارات الأمان:
- تنبيهات فورية للأحداث الأمنية
- تقارير أمنية يومية وأسبوعية
- تصنيف حسب مستوى الخطورة
- تكامل مع نظام المراقبة الأمنية

### 3. React Hook (`useEmailNotifications.ts`)
Hook للتفاعل مع نظام البريد الإلكتروني:
- اختبار إعدادات البريد
- إرسال رسائل الترحيب
- تأكيدات الطلبات
- إعادة تعيين كلمة المرور

## القوالب المتاحة

### 1. قالب الترحيب (WELCOME)
- رسالة ترحيب للمستخدمين الجدد
- معلومات النقاط المجانية
- روابط لوحة التحكم
- إرشادات البداية

### 2. تأكيد الطلب (ORDER_CONFIRMATION)
- تفاصيل الطلب
- معلومات الدفع
- روابط التحميل
- معلومات الدعم

### 3. إعادة تعيين كلمة المرور (PASSWORD_RESET)
- رابط آمن لإعادة التعيين
- تنبيه أمني
- تعليمات الاستخدام
- انتهاء صلاحية الرابط

### 4. تنبيه إداري (ADMIN_ALERT)
- تنبيهات الأمان
- تقارير النظام
- تفاصيل الأحداث
- روابط لوحة الإدارة

## إعداد النظام

### 1. متغيرات البيئة
```env
# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM=noreply@dmosmm.com

# Admin Emails
ADMIN_EMAILS=admin@dmosmm.com,security@dmosmm.com

# Internal API Key
INTERNAL_API_KEY=your-secure-internal-api-key

# Site URL
NEXT_PUBLIC_SITE_URL=https://dmosmm.com
```

### 2. مقدمي SMTP المدعومين
- **Gmail**: SMTP مجاني مع App Password
- **SendGrid**: خدمة احترافية للبريد الإلكتروني
- **Mailgun**: API قوي للمطورين
- **Office 365**: للشركات
- **خوادم SMTP مخصصة**

## استخدام النظام

### 1. إرسال رسالة ترحيب
```typescript
import { emailService } from '@/lib/email/emailService';

await emailService.sendWelcomeEmail(
  'user@example.com',
  'اسم المستخدم',
  50 // النقاط المجانية
);
```

### 2. تأكيد الطلب
```typescript
await emailService.sendOrderConfirmation('user@example.com', {
  orderId: 'ORDER-123',
  productName: 'حزمة الصور الاحترافية',
  amount: 99.99,
  currency: 'SAR',
  orderDate: new Date().toLocaleDateString('ar-SA')
});
```

### 3. تنبيه أمني
```typescript
import { securityNotifications } from '@/lib/email/securityNotifications';

await securityNotifications.sendSecurityAlert({
  type: 'SUSPICIOUS_LOGIN',
  severity: 'HIGH',
  message: 'محاولة دخول مشبوهة من عنوان IP غير معروف',
  details: { ip: '192.168.1.1', userAgent: 'Chrome...' },
  timestamp: new Date()
});
```

### 4. استخدام React Hook
```typescript
import { useEmailNotifications } from '@/hooks/useEmailNotifications';

function AdminPanel() {
  const { testEmailConfig, loading, error } = useEmailNotifications();

  const handleTestEmail = async () => {
    const result = await testEmailConfig('test@example.com');
    if (result.success) {
      console.log('Email sent successfully!');
    }
  };

  return (
    <button onClick={handleTestEmail} disabled={loading}>
      اختبار البريد الإلكتروني
    </button>
  );
}
```

## APIs المتاحة

### 1. اختبار إعدادات البريد
```
POST /api/email/test
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "testEmail": "test@example.com"
}
```

### 2. إرسال رسالة ترحيب
```
POST /api/email/welcome
X-Internal-API-Key: <internal-key>
Content-Type: application/json

{
  "userId": "user123",
  "userEmail": "user@example.com",
  "userName": "اسم المستخدم",
  "freeCredits": 50
}
```

### 3. تأكيد الطلب
```
POST /api/email/order-confirmation
Authorization: Bearer <user-token>
Content-Type: application/json

{
  "orderId": "order123",
  "userEmail": "user@example.com",
  "orderData": {
    "orderId": "order123",
    "productName": "منتج",
    "amount": 99.99,
    "currency": "SAR",
    "orderDate": "2024-01-01"
  }
}
```

## الأمان والخصوصية

### 1. حماية APIs
- استخدام JWT tokens للمصادقة
- Internal API Keys للعمليات الداخلية
- التحقق من صلاحيات المستخدم
- Rate limiting للحماية من الإساءة

### 2. حماية البيانات
- تشفير اتصالات SMTP
- عدم تخزين كلمات المرور في قاعدة البيانات
- تسجيل آمن للعمليات
- انتهاء صلاحية الروابط الحساسة

### 3. مراقبة النظام
- تسجيل جميع العمليات
- مراقبة فشل الإرسال
- تنبيهات إدارية للأخطاء
- إحصائيات الاستخدام

## استكشاف الأخطاء

### 1. أخطاء SMTP الشائعة
- **Authentication failed**: تحقق من بيانات SMTP
- **Connection timeout**: تحقق من الشبكة والمنافذ
- **Invalid recipient**: تحقق من صحة عناوين البريد
- **Rate limit exceeded**: تقليل معدل الإرسال

### 2. أخطاء القوالب
- **Missing variables**: تحقق من متغيرات القالب
- **Encoding issues**: تأكد من دعم UTF-8
- **Broken links**: تحقق من متغيرات URLs

### 3. تشخيص المشاكل
```typescript
// اختبار إعدادات البريد
const result = await emailService.testEmailConfig();
console.log(result);

// تفعيل التسجيل التفصيلي
process.env.NODE_ENV = 'development';
```

## التطوير المستقبلي

### 1. ميزات مخطط لها
- قوالب إضافية للإشعارات
- دعم المرفقات
- إرسال مجدول
- تحليلات البريد الإلكتروني

### 2. تحسينات الأداء
- تخزين مؤقت للقوالب
- إرسال مجمع للرسائل
- ضغط الصور في القوالب
- تحسين قاعدة البيانات

### 3. دعم متعدد اللغات
- قوالب بالإنجليزية
- اكتشاف لغة المستخدم
- ترجمة ديناميكية
- RTL/LTR تلقائي

## الدعم

للدعم الفني أو الاستفسارات:
- البريد الإلكتروني: support@dmosmm.com  
- الوثائق الفنية: `/docs`
- اختبار النظام: `/api/email/test`
