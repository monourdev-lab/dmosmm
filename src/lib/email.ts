import nodemailer from 'nodemailer';

// Email configuration
const EMAIL_CONFIG = {
  service: process.env.EMAIL_SERVICE || 'smtp', // 'gmail', 'outlook', 'smtp'
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD, // For Gmail, use App Password
  },
  from: {
    name: process.env.EMAIL_FROM_NAME || 'دكان مصمم',
    address: process.env.EMAIL_FROM_ADDRESS || process.env.EMAIL_USER || 'noreply@dmosmm.com'
  }
};

// Create transporter
let transporter: nodemailer.Transporter | null = null;

const createTransporter = () => {
  if (!EMAIL_CONFIG.auth.user || !EMAIL_CONFIG.auth.pass) {
    console.warn('Email credentials not configured. Email sending will be mocked.');
    return null;
  }

  return nodemailer.createTransport({
    service: EMAIL_CONFIG.service === 'smtp' ? undefined : EMAIL_CONFIG.service,
    host: EMAIL_CONFIG.service === 'smtp' ? EMAIL_CONFIG.host : undefined,
    port: EMAIL_CONFIG.port,
    secure: EMAIL_CONFIG.secure,
    auth: EMAIL_CONFIG.auth,
    tls: {
      rejectUnauthorized: false // For development only
    }
  });
};

// Initialize transporter
const initializeEmailService = () => {
  if (!transporter) {
    transporter = createTransporter();
  }
  return transporter;
};

// Email templates
export const emailTemplates = {
  orderConfirmation: {
    subject: {
      ar: 'تأكيد طلبك - دكان مصمم',
      en: 'Order Confirmation - DMOSMM'
    },
    getHtml: (data: any, lang: 'ar' | 'en' = 'ar') => {
      if (lang === 'ar') {
        return `
          <!DOCTYPE html>
          <html dir="rtl" lang="ar">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>تأكيد الطلب</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; direction: rtl; margin: 0; padding: 0; background-color: #f5f5f5; }
              .container { max-width: 600px; margin: 0 auto; background-color: white; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
              .content { padding: 30px; }
              .order-details { background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
              .product-info { border: 1px solid #e9ecef; border-radius: 8px; padding: 15px; margin: 10px 0; }
              .footer { background-color: #343a40; color: white; padding: 20px; text-align: center; }
              .btn { background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; }
              .status-badge { padding: 5px 15px; border-radius: 20px; font-size: 12px; font-weight: bold; }
              .status-pending { background-color: #fff3cd; color: #856404; }
              .status-confirmed { background-color: #d4edda; color: #155724; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎉 تأكيد طلبك</h1>
                <p>شكراً لك على اختيار دكان مصمم</p>
              </div>
              <div class="content">
                <h2>مرحباً ${data.customerName}،</h2>
                <p>تم تأكيد طلبك بنجاح! إليك تفاصيل طلبك:</p>
                
                <div class="order-details">
                  <h3>تفاصيل الطلب</h3>
                  <p><strong>رقم الطلب:</strong> #${data.orderNumber}</p>
                  <p><strong>تاريخ الطلب:</strong> ${data.orderDate}</p>
                  <p><strong>الحالة:</strong> <span class="status-badge status-${data.status.toLowerCase()}">${data.statusAr}</span></p>
                  <p><strong>إجمالي المبلغ:</strong> ${data.totalAmount}</p>
                </div>

                <div class="product-info">
                  <h4>📦 ${data.productName}</h4>
                  <p><strong>الكمية:</strong> ${data.quantity}</p>
                  <p><strong>السعر:</strong> ${data.price}</p>
                  <p><strong>وقت التسليم المتوقع:</strong> ${data.deliveryTime}</p>
                  ${data.instructions ? `<p><strong>التعليمات:</strong> ${data.instructions}</p>` : ''}
                </div>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="${data.orderUrl}" class="btn">عرض تفاصيل الطلب</a>
                </div>

                <div style="background-color: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <h4>📞 تحتاج مساعدة؟</h4>
                  <p>إذا كان لديك أي أسئلة حول طلبك، لا تتردد في التواصل معنا:</p>
                  <p>📧 البريد الإلكتروني: support@dmosmm.com</p>
                  <p>💬 الدعم الفني: متوفر على مدار الساعة</p>
                </div>
              </div>
              <div class="footer">
                <p>شكراً لاختيارك دكان مصمم - منصة المصممين المبدعين</p>
                <p>© 2025 دكان مصمم. جميع الحقوق محفوظة.</p>
              </div>
            </div>
          </body>
          </html>
        `;
      } else {
        return `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Order Confirmation</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5; }
              .container { max-width: 600px; margin: 0 auto; background-color: white; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
              .content { padding: 30px; }
              .order-details { background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
              .product-info { border: 1px solid #e9ecef; border-radius: 8px; padding: 15px; margin: 10px 0; }
              .footer { background-color: #343a40; color: white; padding: 20px; text-align: center; }
              .btn { background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; }
              .status-badge { padding: 5px 15px; border-radius: 20px; font-size: 12px; font-weight: bold; }
              .status-pending { background-color: #fff3cd; color: #856404; }
              .status-confirmed { background-color: #d4edda; color: #155724; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎉 Order Confirmation</h1>
                <p>Thank you for choosing DMOSMM</p>
              </div>
              <div class="content">
                <h2>Hello ${data.customerName},</h2>
                <p>Your order has been confirmed successfully! Here are your order details:</p>
                
                <div class="order-details">
                  <h3>Order Details</h3>
                  <p><strong>Order Number:</strong> #${data.orderNumber}</p>
                  <p><strong>Order Date:</strong> ${data.orderDate}</p>
                  <p><strong>Status:</strong> <span class="status-badge status-${data.status.toLowerCase()}">${data.status}</span></p>
                  <p><strong>Total Amount:</strong> ${data.totalAmount}</p>
                </div>

                <div class="product-info">
                  <h4>📦 ${data.productNameEn || data.productName}</h4>
                  <p><strong>Quantity:</strong> ${data.quantity}</p>
                  <p><strong>Price:</strong> ${data.price}</p>
                  <p><strong>Expected Delivery:</strong> ${data.deliveryTimeEn || data.deliveryTime}</p>
                  ${data.instructionsEn ? `<p><strong>Instructions:</strong> ${data.instructionsEn}</p>` : ''}
                </div>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="${data.orderUrl}" class="btn">View Order Details</a>
                </div>

                <div style="background-color: #e3f2fd; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <h4>📞 Need Help?</h4>
                  <p>If you have any questions about your order, feel free to contact us:</p>
                  <p>📧 Email: support@dmosmm.com</p>
                  <p>💬 Support: Available 24/7</p>
                </div>
              </div>
              <div class="footer">
                <p>Thank you for choosing DMOSMM - Creative Designers Platform</p>
                <p>© 2025 DMOSMM. All rights reserved.</p>
              </div>
            </div>
          </body>
          </html>
        `;
      }
    }
  },

  welcomeEmail: {
    subject: {
      ar: 'مرحباً بك في دكان مصمم',
      en: 'Welcome to DMOSMM'
    },
    getHtml: (data: any, lang: 'ar' | 'en' = 'ar') => {
      if (lang === 'ar') {
        return `
          <!DOCTYPE html>
          <html dir="rtl" lang="ar">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>مرحباً بك</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; direction: rtl; margin: 0; padding: 0; background-color: #f5f5f5; }
              .container { max-width: 600px; margin: 0 auto; background-color: white; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
              .content { padding: 30px; }
              .feature-box { background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 15px 0; }
              .footer { background-color: #343a40; color: white; padding: 20px; text-align: center; }
              .btn { background-color: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎨 مرحباً بك في دكان مصمم</h1>
                <p>منصتك المفضلة للحصول على تصاميم احترافية</p>
              </div>
              <div class="content">
                <h2>أهلاً وسهلاً ${data.userName}! 👋</h2>
                <p>نحن سعداء جداً بانضمامك إلى مجتمع دكان مصمم. الآن يمكنك الاستفادة من جميع خدماتنا:</p>
                
                <div class="feature-box">
                  <h3>🛍️ سوق المصمم</h3>
                  <p>تصفح مئات التصاميم الجاهزة من أفضل المصممين وقم بشرائها بضغطة زر واحدة.</p>
                </div>

                <div class="feature-box">
                  <h3>📊 لوحة التحكم</h3>
                  <p>تتبع طلباتك، راقب استهلاك النقاط، وأدِر ملفك الشخصي بكل سهولة.</p>
                </div>

                <div class="feature-box">
                  <h3>💎 نظام النقاط</h3>
                  <p>احصل على نقاط مع كل عملية شراء واستبدلها بخصومات وعروض خاصة.</p>
                </div>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="${data.dashboardUrl}" class="btn">ادخل لوحة التحكم</a>
                  <a href="${data.marketplaceUrl}" class="btn">تصفح السوق</a>
                </div>

                <div style="background-color: #d4edda; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <h4>💡 نصائح للبداية:</h4>
                  <ul>
                    <li>أكمل ملفك الشخصي للحصول على تجربة مخصصة</li>
                    <li>تصفح الفئات المختلفة لاكتشاف تصاميم جديدة</li>
                    <li>اشترك في النشرة البريدية لتلقي العروض الخاصة</li>
                    <li>تواصل معنا إذا كنت تحتاج أي مساعدة</li>
                  </ul>
                </div>
              </div>
              <div class="footer">
                <p>مرحباً بك في عائلة دكان مصمم</p>
                <p>📧 support@dmosmm.com | 💬 الدعم الفني متاح 24/7</p>
                <p>© 2025 دكان مصمم. جميع الحقوق محفوظة.</p>
              </div>
            </div>
          </body>
          </html>
        `;
      } else {
        return `
          <!DOCTYPE html>
          <html lang="en">
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Welcome</title>
            <style>
              body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 0; background-color: #f5f5f5; }
              .container { max-width: 600px; margin: 0 auto; background-color: white; }
              .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
              .content { padding: 30px; }
              .feature-box { background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 15px 0; }
              .footer { background-color: #343a40; color: white; padding: 20px; text-align: center; }
              .btn { background-color: #28a745; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block; margin: 10px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1>🎨 Welcome to DMOSMM</h1>
                <p>Your favorite platform for professional designs</p>
              </div>
              <div class="content">
                <h2>Welcome ${data.userName}! 👋</h2>
                <p>We're thrilled to have you join the DMOSMM community. Now you can take advantage of all our services:</p>
                
                <div class="feature-box">
                  <h3>🛍️ Designer Marketplace</h3>
                  <p>Browse hundreds of ready-made designs from the best designers and purchase them with one click.</p>
                </div>

                <div class="feature-box">
                  <h3>📊 Dashboard</h3>
                  <p>Track your orders, monitor point consumption, and manage your profile with ease.</p>
                </div>

                <div class="feature-box">
                  <h3>💎 Points System</h3>
                  <p>Earn points with every purchase and redeem them for discounts and special offers.</p>
                </div>

                <div style="text-align: center; margin: 30px 0;">
                  <a href="${data.dashboardUrl}" class="btn">Go to Dashboard</a>
                  <a href="${data.marketplaceUrl}" class="btn">Browse Marketplace</a>
                </div>

                <div style="background-color: #d4edda; padding: 15px; border-radius: 8px; margin: 20px 0;">
                  <h4>💡 Getting Started Tips:</h4>
                  <ul>
                    <li>Complete your profile for a personalized experience</li>
                    <li>Browse different categories to discover new designs</li>
                    <li>Subscribe to our newsletter for special offers</li>
                    <li>Contact us if you need any assistance</li>
                  </ul>
                </div>
              </div>
              <div class="footer">
                <p>Welcome to the DMOSMM family</p>
                <p>📧 support@dmosmm.com | 💬 24/7 Support Available</p>
                <p>© 2025 DMOSMM. All rights reserved.</p>
              </div>
            </div>
          </body>
          </html>
        `;
      }
    }
  },

  adminNotification: {
    subject: {
      ar: 'طلب جديد - دكان مصمم',
      en: 'New Order - DMOSMM'
    },
    getHtml: (data: any, lang: 'ar' | 'en' = 'ar') => {
      if (lang === 'ar') {
        return `
          <div style="font-family: Arial, sans-serif; direction: rtl;">
            <h2>🔔 طلب جديد في المنصة</h2>
            <p><strong>رقم الطلب:</strong> #${data.orderNumber}</p>
            <p><strong>العميل:</strong> ${data.customerName} (${data.customerEmail})</p>
            <p><strong>المنتج:</strong> ${data.productName}</p>
            <p><strong>المبلغ:</strong> ${data.totalAmount}</p>
            <p><strong>التاريخ:</strong> ${data.orderDate}</p>
            <hr>
            <p><a href="${data.adminUrl}">عرض الطلب في لوحة الإدارة</a></p>
          </div>
        `;
      } else {
        return `
          <div style="font-family: Arial, sans-serif;">
            <h2>🔔 New Order on Platform</h2>
            <p><strong>Order Number:</strong> #${data.orderNumber}</p>
            <p><strong>Customer:</strong> ${data.customerName} (${data.customerEmail})</p>
            <p><strong>Product:</strong> ${data.productNameEn || data.productName}</p>
            <p><strong>Amount:</strong> ${data.totalAmount}</p>
            <p><strong>Date:</strong> ${data.orderDate}</p>
            <hr>
            <p><a href="${data.adminUrl}">View Order in Admin Panel</a></p>
          </div>
        `;
      }
    }
  }
};

// Email service functions
export const emailService = {
  // Send email function
  async sendEmail({
    to,
    subject,
    html,
    text
  }: {
    to: string | string[];
    subject: string;
    html: string;
    text?: string;
  }) {
    const emailTransporter = initializeEmailService();
    
    if (!emailTransporter) {
      console.log('📧 EMAIL MOCK - Would send email:', {
        to,
        subject,
        html: html.substring(0, 100) + '...'
      });
      return { success: true, mock: true };
    }

    try {
      const result = await emailTransporter.sendMail({
        from: `${EMAIL_CONFIG.from.name} <${EMAIL_CONFIG.from.address}>`,
        to: Array.isArray(to) ? to.join(', ') : to,
        subject,
        html,
        text: text || undefined
      });

      console.log('✅ Email sent successfully:', result.messageId);
      return { success: true, messageId: result.messageId };
    } catch (error) {
      console.error('❌ Error sending email:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  },

  // Send order confirmation email
  async sendOrderConfirmation(orderData: any) {
    const template = emailTemplates.orderConfirmation;
    const html = template.getHtml(orderData, 'ar');
    
    return this.sendEmail({
      to: orderData.customerEmail,
      subject: template.subject.ar,
      html
    });
  },

  // Send welcome email
  async sendWelcomeEmail(userData: any) {
    const template = emailTemplates.welcomeEmail;
    const html = template.getHtml(userData, 'ar');
    
    return this.sendEmail({
      to: userData.userEmail,
      subject: template.subject.ar,
      html
    });
  },

  // Send admin notification
  async sendAdminNotification(orderData: any) {
    const adminEmails = process.env.ADMIN_EMAILS?.split(',') || ['admin@dmosmm.com'];
    const template = emailTemplates.adminNotification;
    const html = template.getHtml(orderData, 'ar');
    
    return this.sendEmail({
      to: adminEmails,
      subject: template.subject.ar,
      html
    });
  },

  // Test email function
  async testEmailConnection() {
    const transporter = initializeEmailService();
    
    if (!transporter) {
      return { success: false, error: 'Email not configured - using mock mode' };
    }

    try {
      const result = await transporter.verify();
      return { success: result, message: 'Email connection verified successfully' };
    } catch (error) {
      console.error('Email connection test failed:', error);
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
};

export default emailService;
