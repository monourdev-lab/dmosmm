# نظام المصادقة الثنائية (2FA) للإداريين

## 📋 نظرة عامة

تم تنفيذ نظام المصادقة الثنائية الكامل للحسابات الإدارية في DMOSMM وفقاً لخطة تعزيز الأمان. هذا النظام يوفر طبقة حماية إضافية للحسابات الإدارية ويتطلب تطبيق مصادقة على الهاتف المحمول بالإضافة إلى كلمة المرور.

## 🔐 الميزات المنفذة

### ✅ الميزات الأساسية
- **إعداد 2FA كامل**: QR Code وإدخال يدوي
- **التشفير المتقدم**: جميع الأسرار مشفرة باستخدام AES-256-GCM
- **رموز النسخ الاحتياطي**: 10 رموز احتياطي مشفرة
- **حماية من القوة الغاشمة**: قفل مؤقت بعد 5 محاولات فاشلة
- **تسجيل أمني كامل**: جميع العمليات مسجلة في SecurityEvent

### ✅ الميزات الأمنية
- **Middleware للإجبار على 2FA**: فحص تلقائي للمسارات الإدارية
- **انتهاء الصلاحية**: 8 ساعات للجلسات الإدارية
- **حماية APIs**: جميع الـ APIs الإدارية محمية بـ 2FA
- **صلاحيات محدودة**: النظام متاح للإداريين و Super Admins فقط
- **إعادة تعيين طارئة**: Super Admin يمكنه إعادة تعيين 2FA للآخرين

## 🏗️ البنية التقنية

### قاعدة البيانات
```sql
-- جدول AdminTwoFactor في schema.prisma
model AdminTwoFactor {
  id          String   @id @default(cuid())
  userId      String   @unique
  secret      String   // مشفر باستخدام AES-256-GCM
  enabled     Boolean  @default(false)
  backupCodes String[] // مشفرة
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  lastUsed    DateTime?
  failedAttempts Int   @default(0)
  lockedUntil DateTime?
  
  user        User     @relation(fields: [userId], references: [id])
}
```

### الخدمات الأساسية
- **TwoFactorService**: `/src/lib/two-factor-service.ts`
- **Middleware الحماية**: `/middleware.ts`
- **APIs الإداري**: `/src/app/api/admin/2fa/`

### واجهات المستخدم
- **إعداد 2FA**: `/admin/2fa-setup`
- **التحقق المطلوب**: `/admin/2fa-required`

## 🚀 كيفية الاستخدام

### للمطورين

#### 1. تشغيل الاختبارات
```bash
node scripts/test-2fa-system.js
```

#### 2. إدارة 2FA للحسابات الموجودة
```bash
node scripts/enable-2fa-for-admin.js
```

### للإداريين

#### 1. إعداد 2FA لأول مرة
1. سجل دخول كإداري
2. اذهب إلى `/admin/2fa-setup`
3. امسح رمز QR بتطبيق المصادقة (Google Authenticator, Authy, etc.)
4. أدخل الرمز للتأكيد
5. احفظ رموز النسخ الاحتياطي في مكان آمن

#### 2. تسجيل الدخول مع 2FA
1. سجل دخول بالإيميل وكلمة المرور
2. أدخل رمز 2FA من تطبيق المصادقة
3. أو استخدم رمز النسخ الاحتياطي إذا لزم الأمر

## 🔧 APIs المتاحة

### POST `/api/admin/2fa/setup`
```typescript
// إعداد جديد
{
  "action": "setup"
}

// تفعيل بعد الإعداد
{
  "action": "enable",
  "token": "123456"
}

// إلغاء التفعيل
{
  "action": "disable",
  "token": "123456"
}

// إنشاء رموز احتياطي جديدة
{
  "action": "regenerate-backup",
  "token": "123456"
}
```

### GET `/api/admin/2fa/setup`
```typescript
// فحص حالة 2FA
// Response:
{
  "success": true,
  "data": {
    "configured": true,
    "enabled": true,
    "remainingBackupCodes": 8,
    "lastUsed": "2025-09-08T11:30:00Z"
  }
}
```

### POST `/api/admin/2fa/verify`
```typescript
// التحقق من رمز 2FA
{
  "token": "123456"
}

// Response:
{
  "success": true,
  "message": "تم التحقق بنجاح",
  "data": {
    "verified": true,
    "usedBackupCode": false
  }
}
```

## 🛡️ الحماية المنفذة

### في Middleware
1. **فحص الصلاحيات**: التأكد من أن المستخدم إداري
2. **فحص 2FA**: التأكد من تفعيل وتحقق 2FA
3. **انتهاء الصلاحية**: فحص صلاحية الـ verification (8 ساعات)
4. **إعادة التوجيه**: توجيه تلقائي لصفحة 2FA إذا لزم

### في APIs
1. **Rate Limiting**: حدود استخدام مشددة للـ APIs الحساسة
2. **تسجيل الأحداث**: جميع محاولات 2FA مسجلة
3. **حماية من القوة الغاشمة**: قفل مؤقت بعد المحاولات الفاشلة

## ⚠️ اعتبارات الأمان

### مفاتيح التشفير
تأكد من تعيين متغير البيئة `ENCRYPTION_KEY` بمفتاح قوي:
```bash
# إنشاء مفتاح آمن
openssl rand -base64 32
```

### النسخ الاحتياطي
- احتفظ برموز النسخ الاحتياطي في مكان آمن منفصل
- كل رمز يُستخدم مرة واحدة فقط
- أنشئ رموز جديدة عندما تنفد القديمة

### الطوارئ
في حالة فقدان الوصول لـ 2FA:
1. Super Admin يمكنه إعادة تعيين 2FA لأي إداري
2. استخدم الـ script: `node scripts/enable-2fa-for-admin.js`
3. أو مباشرة من قاعدة البيانات (كحل أخير)

## 📊 المراقبة والتسجيل

### الأحداث المسجلة
- `2FA_ENABLED`: تفعيل 2FA
- `2FA_DISABLED`: إلغاء 2FA
- `2FA_SUCCESS`: تحقق ناجح
- `2FA_FAILED`: تحقق فاشل
- `2FA_RESET`: إعادة تعيين بواسطة Super Admin
- `2FA_BACKUP_CODES_REGENERATED`: إنشاء رموز احتياطي جديدة

### المراقبة
تحقق دورياً من:
- نسبة تفعيل 2FA للإداريين
- محاولات التحقق الفاشلة
- استخدام رموز النسخ الاحتياطي

## 🔄 الصيانة

### شهرياً
- فحص رموز النسخ الاحتياطي المتبقية
- مراجعة سجلات الأمان
- التأكد من تفعيل 2FA لجميع الإداريين الجدد

### سنوياً
- تحديث مفاتيح التشفير
- مراجعة وتحديث السياسات الأمنية
- اختبار إجراءات الطوارئ

## 🧪 الاختبار

### اختبار وحدة
```bash
node scripts/test-2fa-system.js
```

### اختبار يدوي
1. إنشاء حساب إداري جديد
2. تفعيل 2FA
3. تسجيل خروج ودخول مع 2FA
4. اختبار backup codes
5. اختبار إعادة التعيين

## 📝 تسجيل المتغيرات

### متغيرات البيئة المطلوبة
```env
ENCRYPTION_KEY=your-256-bit-key-here
NEXTAUTH_SECRET=your-nextauth-secret
DATABASE_URL=your-database-url
```

### إعدادات النظام
```sql
-- جعل 2FA إجبارية لجميع الإداريين
INSERT INTO SystemConfig (key, value, description)
VALUES ('FORCE_2FA_FOR_ADMINS', 'true', 'إجبار المصادقة الثنائية للإداريين');
```

---

## 🆘 الدعم

إذا واجهت مشاكل مع نظام 2FA:

1. تحقق من سجلات SecurityEvent في قاعدة البيانات
2. تأكد من صحة متغيرات البيئة
3. استخدم scripts التشخيص المرفقة
4. في الطوارئ: استخدم Super Admin لإعادة تعيين 2FA

---

**تاريخ التحديث**: 8 سبتمبر 2025  
**الإصدار**: 1.0  
**الحالة**: ✅ مكتمل ومختبر
