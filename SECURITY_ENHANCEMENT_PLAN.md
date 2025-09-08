# خطة تعزيز أمان موقع DMOSMM

## 📋 نظرة عامة
هذا المشروع يحتوي بالفعل على بنية أمان جيدة، لكن هناك تحسينات مهمة يجب تطبيقها لرفع مستوى الحماية إلى المعايير الإنتاجية.

---

## 🔴 أولوية عالية جداً - CRITICAL (يجب تنفيذها فوراً)

### 1. إدارة الأسرار والمفاتيح 🔐
**المدة المقدرة: 2-3 ساعات**

#### الوضع الحالي:
- متغيرات البيئة موجودة في ملفات .env مختلفة
- بعض المفاتيح قد تكون افتراضية أو ضعيفة

#### المطلوب:
- [ ] **تدقيق جميع الأسرار:**
  ```bash
  NEXTAUTH_SECRET=         # يجب أن يكون 32+ حرف عشوائي
  JWT_SECRET=              # مفتاح منفصل عن NEXTAUTH_SECRET  
  PASSWORD_HMAC_KEY=       # للطبقة الإضافية من الحماية
  ENCRYPTION_KEY=          # لتشفير البيانات الحساسة
  CSRF_SECRET=             # لحماية CSRF
  ```

- [ ] **إزالة جميع ملفات .env من المستودع:**
  ```bash
  git rm --cached .env*
  echo ".env*" >> .gitignore
  git add .gitignore && git commit -m "Remove env files from repo"
  ```

- [ ] **توليد مفاتيح جديدة آمنة:**
  ```bash
  # لكل مفتاح، استخدم:
  openssl rand -base64 32
  ```

- [ ] **نقل الأسرار إلى متغيرات البيئة الآمنة:**
  - للخوادم المحلية: استخدم الـ systemd أو process manager
  - للحاويات: استخدم Docker secrets أو Kubernetes secrets
  - للخوادم السحابية: استخدم المنصات المخصصة مثل AWS Secrets Manager

#### معايير النجاح:
- ✅ لا توجد أسرار في المستودع
- ✅ جميع المفاتيح قوية (32+ حرف)
- ✅ كل بيئة لها مفاتيح منفصلة

---

### 2. تأمين الجلسات والكوكيز 🍪
**المدة المقدرة: 1-2 ساعة**

#### الوضع الحالي:
- NextAuth مكون بإعدادات أساسية
- مدة الجلسة 30 يوم (طويلة جداً للإداريين)

#### المطلوب:
- [ ] **تحديث إعدادات NextAuth:**
  ```typescript
  // في src/lib/auth.ts
  export const authOptions: NextAuthOptions = {
    // ... existing config
    session: {
      strategy: 'jwt',
      maxAge: 24 * 60 * 60, // 24 ساعة للمستخدمين العاديين
    },
    cookies: {
      sessionToken: {
        name: 'dmosmm.session-token',
        options: {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'strict',
          path: '/',
          maxAge: 24 * 60 * 60 // 24 ساعة
        }
      }
    },
    // جلسات أقصر للإداريين
    callbacks: {
      async jwt({ token, user }) {
        if (user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') {
          token.maxAge = 8 * 60 * 60; // 8 ساعات للإداريين
        }
        return token;
      }
    }
  }
  ```

#### معايير النجاح:
- ✅ كوكيز آمنة (Secure, HttpOnly, SameSite)
- ✅ مدة جلسة مناسبة حسب الدور
- ✅ إنهاء تلقائي للجلسات المنتهية

---

### 3. تفعيل 2FA للحسابات الإدارية 🔒
**المدة المقدرة: 4-6 ساعات**

#### الوضع الحالي:
- يوجد مسار 2FA إداري لكنه mock
- الحسابات الإدارية معرضة لخطر اختراق الكلمة

#### المطلوب:
- [ ] **إنشاء جدول قاعدة بيانات للـ2FA:**
  ```sql
  -- إضافة إلى schema.prisma
  model AdminTwoFactor {
    id          String   @id @default(cuid())
    userId      String   @unique
    secret      String   // مشفر
    enabled     Boolean  @default(false)
    backupCodes String[] // مشفرة
    createdAt   DateTime @default(now())
    updatedAt   DateTime @updatedAt
    
    user        User     @relation(fields: [userId], references: [id])
  }
  ```

- [ ] **إكمال تنفيذ 2FA الحقيقي:**
  - تخزين السر المشفر في قاعدة البيانات
  - التحقق من الرموز باستخدام speakeasy
  - إنشاء وإدارة backup codes
  - إجبار 2FA لكل دخول إداري

- [ ] **إجبار 2FA على المسارات الإدارية:**
  ```typescript
  // في middleware الإداري
  if (user.role === 'ADMIN' && !user.twoFactorVerified) {
    return redirect('/admin/2fa-required');
  }
  ```

#### معايير النجاح:
- ✅ 2FA إجباري لجميع الحسابات الإدارية
- ✅ backup codes تعمل بشكل صحيح
- ✅ إعادة توجيه تلقائي عند عدم التحقق

---

## 🟠 أولوية عالية - HIGH (خلال أسبوع)

### 4. تحسين Rate Limiting 🚦
**المدة المقدرة: 3-4 ساعات**

#### الوضع الحالي:
- Rate limiting يعتمد على الذاكرة المحلية
- قابل للتجاوز في البيئات المتعددة

#### المطلوب:
- [ ] **نقل إلى Redis أو قاعدة البيانات:**
  ```typescript
  // إنشاء RateLimitService جديد
  export class RateLimitService {
    static async checkLimit(
      key: string, 
      limit: number, 
      windowMs: number
    ): Promise<{ allowed: boolean; remaining: number }> {
      // استخدام Redis أو DB بدل الذاكرة
    }
  }
  ```

- [ ] **حدود أكثر صرامة للمسارات الحساسة:**
  ```typescript
  const rateLimits = {
    '/api/auth/signin': { limit: 5, windowMs: 15 * 60 * 1000 },
    '/api/payments/*': { limit: 10, windowMs: 60 * 1000 },
    '/api/webhook/*': { limit: 100, windowMs: 60 * 1000 },
    '/api/admin/*': { limit: 50, windowMs: 60 * 1000 }
  };
  ```

#### معايير النجاح:
- ✅ Rate limiting يعمل عبر عدة خوادم
- ✅ حدود مناسبة للمسارات المختلفة
- ✅ تسجيل انتهاكات الحدود

---

### 5. تشديد Content Security Policy 🛡️
**المدة المقدرة: 2-3 ساعات**

#### الوضع الحالي:
- CSP تحتوي على 'unsafe-inline' و 'unsafe-eval'
- مناسبة للتطوير لكن غير آمنة للإنتاج

#### المطلوب:
- [ ] **إنشاء CSP آمن للإنتاج:**
  ```typescript
  const productionCSP = {
    'default-src': ["'self'"],
    'script-src': [
      "'self'",
      "'nonce-{NONCE}'", // بدل unsafe-inline
      "https://js.stripe.com",
      "https://www.recaptcha.net"
    ],
    'style-src': [
      "'self'",
      "'nonce-{NONCE}'", // بدل unsafe-inline
      "https://fonts.googleapis.com"
    ],
    'report-uri': ["/api/security/csp-report"],
    'require-trusted-types-for': ["'script'"]
  };
  ```

- [ ] **تطبيق نظام Nonce:**
  ```tsx
  // في كل صفحة
  export async function generateStaticParams() {
    return { nonce: crypto.randomBytes(16).toString('hex') };
  }
  ```

#### معايير النجاح:
- ✅ لا توجد 'unsafe-*' في CSP الإنتاج
- ✅ تقارير انتهاكات CSP تعمل
- ✅ جميع السكربتات والستايلات تستخدم nonce

---

### 6. تأمين مسارات الدفع 💳
**المدة المقدرة: 2-3 ساعات**

#### الوضع الحالي:
- مسارات الدفع محمية بشكل أساسي
- Webhooks قد تكون عرضة لهجمات

#### المطلوب:
- [ ] **التحقق من تواقيع Webhook:**
  ```typescript
  // للـ Stripe
  const signature = request.headers.get('stripe-signature');
  const payload = await request.text();
  const event = stripe.webhooks.constructEvent(
    payload, 
    signature, 
    process.env.STRIPE_WEBHOOK_SECRET
  );
  
  // للـ PayPal
  const verified = paypal.notification.webhookLookup.verify(
    headers, 
    payload, 
    process.env.PAYPAL_WEBHOOK_SECRET
  );
  ```

- [ ] **IP Allowlist للـ Webhooks:**
  ```typescript
  const allowedIPs = {
    stripe: ['54.187.174.169', '54.187.205.235', '54.187.216.72'],
    paypal: ['173.0.82.126', '173.0.82.127', '173.0.82.128']
  };
  ```

- [ ] **Rate limiting خاص بالدفع:**
  ```typescript
  '/api/payments/create': { limit: 5, windowMs: 60 * 1000 },
  '/api/payments/webhook/*': { limit: 1000, windowMs: 60 * 1000 }
  ```

#### معايير النجاح:
- ✅ جميع webhooks محققة التوقيع
- ✅ IP filtering للـ webhooks
- ✅ تسجيل كامل لمعاملات الدفع

---

## 🟡 أولوية متوسطة - MEDIUM (خلال أسبوعين)

### 7. تحسين حماية رفع الملفات 📁
**المدة المقدرة: 3-4 ساعات**

#### المطلوب:
- [ ] **فحص مضاد للبرمجيات الخبيثة:**
  ```typescript
  async function scanFileForMalware(file: File): Promise<boolean> {
    // تكامل مع ClamAV أو VirusTotal API
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await fetch('https://www.virustotal.com/vtapi/v2/file/scan', {
      method: 'POST',
      headers: { 'apikey': process.env.VIRUSTOTAL_API_KEY },
      body: formData
    });
    
    // تحليل النتيجة
    return response.data.positives === 0;
  }
  ```

- [ ] **قيود أكثر صرامة:**
  ```typescript
  const fileValidation = {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    quarantineSuspicious: true
  };
  ```

### 8. حماية من SSRF 🌐
**المدة المقدرة: 2-3 ساعات**

#### المطلوب:
- [ ] **فلترة الروابط الخارجية:**
  ```typescript
  const blockedNetworks = [
    '127.0.0.0/8',    // Loopback
    '10.0.0.0/8',     // Private
    '172.16.0.0/12',  // Private
    '192.168.0.0/16', // Private
    '169.254.0.0/16', // Link-local
    '224.0.0.0/4'     // Multicast
  ];
  
  function isAllowedURL(url: string): boolean {
    const parsed = new URL(url);
    return !blockedNetworks.some(network => 
      ipInRange(parsed.hostname, network)
    );
  }
  ```

### 9. مراقبة وتنبيهات 📊
**المدة المقدرة: 4-5 ساعات**

#### المطلوب:
- [ ] **تكامل مع خدمة مراقبة:**
  ```typescript
  // Sentry للأخطاء
  import * as Sentry from '@sentry/nextjs';
  
  // DataDog للمتريكس
  import { StatsD } from 'node-statsd';
  
  // تنبيهات فورية للوقائع الحرجة
  async function alertSecurityTeam(event: SecurityEvent) {
    if (event.severity === 'CRITICAL') {
      await sendSlackAlert(event);
      await sendEmailAlert(event);
    }
  }
  ```

---

## 🔵 أولوية منخفضة - LOW (خلال شهر)

### 10. تحسينات البنية التحتية 🏗️
**المدة المقدرة: 6-8 ساعات**

#### المطلوب:
- [ ] **إعدادات Nginx الأمنية:**
  ```nginx
  # إخفاء معلومات الخادم
  server_tokens off;
  more_set_headers "Server: secure-server";
  
  # حدود الطلبات
  client_max_body_size 10M;
  client_body_timeout 60;
  client_header_timeout 60;
  
  # Rate limiting على مستوى Nginx
  limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
  limit_req_zone $binary_remote_addr zone=auth:10m rate=1r/s;
  ```

- [ ] **جدار ناري تطبيقي:**
  ```bash
  # UFW rules
  ufw default deny incoming
  ufw default allow outgoing
  ufw allow ssh
  ufw allow 'Nginx Full'
  ufw enable
  ```

### 11. النسخ الاحتياطي والتعافي 💾
**المدة المقدرة: 4-6 ساعات**

#### المطلوب:
- [ ] **نسخ احتياطية مشفرة:**
  ```bash
  #!/bin/bash
  # backup-script.sh
  
  # قاعدة البيانات
  pg_dump $DATABASE_URL | gpg --cipher-algo AES256 --compress-algo 1 --symmetric --output backup-$(date +%Y%m%d).sql.gpg
  
  # الملفات
  tar czf - /app/uploads | gpg --cipher-algo AES256 --symmetric --output files-$(date +%Y%m%d).tar.gz.gpg
  
  # رفع إلى S3/Google Cloud
  aws s3 cp backup-$(date +%Y%m%d).sql.gpg s3://backups/database/
  ```

### 12. فحص التبعيات والثغرات 🔍
**المدة المقدرة: 2-3 ساعات**

#### المطلوب:
- [ ] **GitHub Actions للفحص التلقائي:**
  ```yaml
  # .github/workflows/security-scan.yml
  name: Security Scan
  on: [push, pull_request]
  jobs:
    security:
      runs-on: ubuntu-latest
      steps:
        - uses: actions/checkout@v3
        - name: Run Snyk Security Scan
          uses: snyk/actions/node@master
          env:
            SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        - name: Run npm audit
          run: npm audit --audit-level high
  ```

---

## 📅 جدولة التنفيذ

### الأسبوع الأول:
- **يوم 1-2**: إدارة الأسرار (البند 1)
- **يوم 3**: تأمين الجلسات (البند 2)  
- **يوم 4-5**: بداية 2FA (البند 3)

### الأسبوع الثاني:
- **يوم 1-2**: إكمال 2FA (البند 3)
- **يوم 3**: Rate Limiting (البند 4)
- **يوم 4-5**: CSP وأمان الدفع (البنود 5-6)

### الأسبوع الثالث والرابع:
- البنود متوسطة ومنخفضة الأولوية

---

## ✅ قائمة مراجعة سريعة

### قبل النشر في الإنتاج:
- [ ] جميع الأسرار خارج المستودع
- [ ] NODE_ENV=production
- [ ] 2FA إجباري للإداريين
- [ ] CSP صارم بدون unsafe-*
- [ ] HTTPS مع HSTS
- [ ] Rate limiting يعمل
- [ ] Webhooks محققة التوقيع
- [ ] النسخ الاحتياطية تعمل
- [ ] المراقبة والتنبيهات مفعلة

### اختبار دوري (شهرياً):
- [ ] محاكاة اختراق (penetration test)
- [ ] مراجعة السجلات الأمنية
- [ ] تحديث التبعيات
- [ ] اختبار النسخ الاحتياطي
- [ ] مراجعة الصلاحيات

---

## 📞 جهات الاتصال للطوارئ

في حال اكتشاف خرق أمني:
1. **فصل الخدمة فوراً** إذا لزم الأمر
2. **حفظ الأدلة** (السجلات، لقطات الشاشة)
3. **إخطار المستخدمين** إذا تأثرت بياناتهم
4. **تحليل السبب الجذري**
5. **تطبيق الإصلاحات**
6. **مراجعة وتحديث خطة الأمان**

---

## 📊 مؤشرات النجاح

### مؤشرات أمنية:
- معدل محاولات الدخول الفاشلة < 0.1%
- وقت استجابة للحوادث الأمنية < 15 دقيقة
- نسبة تحديث التبعيات > 95%
- تغطية الاختبارات الأمنية > 80%

### مؤشرات تشغيلية:
- وقت التعطل < 0.1% شهرياً
- نجاح النسخ الاحتياطية > 99.9%
- وقت التعافي من الكوارث < 4 ساعات

---

*آخر تحديث: 8 سبتمبر 2025*
