import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

/**
 * Email Service for DMOSMM
 * Handles all email notifications with Arabic support and professional templates
 */

export interface EmailOptions {
  to: string | string[];
  subject: string;
  template: EmailTemplate;
  data: Record<string, any>;
  priority?: 'high' | 'normal' | 'low';
  replyTo?: string;
}

export interface EmailTemplate {
  name: string;
  htmlTemplate: string;
  textTemplate: string;
}

export interface EmailLog {
  id: string;
  recipient: string;
  subject: string;
  template: string;
  status: 'sent' | 'failed' | 'pending';
  sentAt?: Date;
  errorMessage?: string;
  data: any;
}

// Email templates
const EMAIL_TEMPLATES = {
  // User Registration
  WELCOME: {
    name: 'welcome',
    subject: 'مرحباً بك في دكان مصمم - DokanMosmm',
    htmlTemplate: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f7f8fc; padding: 20px;">
        <div style="background: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <div style="text-align: center; margin-bottom: 30px;">
            <img src="{{logo_url}}" alt="دكان مصمم" style="max-width: 200px; height: auto;">
          </div>
          
          <h1 style="color: #2563eb; text-align: center; margin-bottom: 20px; font-size: 28px;">
            مرحباً {{user_name}}! 🎉
          </h1>
          
          <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
            نرحب بك في <strong>دكان مصمم</strong> - أول منصة عربية لتحميل الملفات التصميمية بأفضل الأسعار!
          </p>
          
          <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #1d4ed8; margin-top: 0;">🎁 هدية الترحيب</h3>
            <p style="color: #374151; margin-bottom: 0;">
              تم إضافة <strong>{{free_credits}} نقطة مجانية</strong> إلى حسابك لتبدأ رحلتك معنا!
            </p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{dashboard_url}}" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold;">
              ابدأ التحميل الآن
            </a>
          </div>
          
          <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 30px;">
            <h4 style="color: #374151; margin-bottom: 15px;">ماذا يمكنك فعله الآن؟</h4>
            <ul style="color: #6b7280; padding-right: 20px;">
              <li>تصفح آلاف الملفات من Shutterstock و Freepik</li>
              <li>تحميل الصور عالية الجودة بأسعار منافسة</li>
              <li>استخدام الإضافة المجانية للمتصفح</li>
              <li>الاستفادة من النقاط المجانية</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin-top: 30px; color: #9ca3af; font-size: 14px;">
            <p>إذا كانت لديك أي أسئلة، فلا تتردد في <a href="mailto:support@dmosmm.com" style="color: #2563eb;">التواصل معنا</a></p>
            <p>فريق دكان مصمم</p>
          </div>
        </div>
      </div>
    `,
    textTemplate: `
      مرحباً {{user_name}}!
      
      نرحب بك في دكان مصمم - أول منصة عربية لتحميل الملفات التصميمية بأفضل الأسعار!
      
      🎁 هدية الترحيب:
      تم إضافة {{free_credits}} نقطة مجانية إلى حسابك لتبدأ رحلتك معنا!
      
      ابدأ التحميل الآن: {{dashboard_url}}
      
      ماذا يمكنك فعله الآن؟
      • تصفح آلاف الملفات من Shutterstock و Freepik
      • تحميل الصور عالية الجودة بأسعار منافسة
      • استخدام الإضافة المجانية للمتصفح
      • الاستفادة من النقاط المجانية
      
      إذا كانت لديك أي أسئلة، فلا تتردد في التواصل معنا: support@dmosmm.com
      
      فريق دكان مصمم
    `
  },

  // Order Confirmation
  ORDER_CONFIRMATION: {
    name: 'order_confirmation',
    subject: 'تأكيد الطلب #{{order_id}} - دكان مصمم',
    htmlTemplate: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f7f8fc; padding: 20px;">
        <div style="background: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <div style="text-align: center; margin-bottom: 30px;">
            <img src="{{logo_url}}" alt="دكان مصمم" style="max-width: 200px; height: auto;">
          </div>
          
          <h1 style="color: #059669; text-align: center; margin-bottom: 20px; font-size: 28px;">
            ✅ تم تأكيد طلبك!
          </h1>
          
          <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #047857; margin-top: 0;">تفاصيل الطلب</h3>
            <p><strong>رقم الطلب:</strong> #{{order_id}}</p>
            <p><strong>المنتج:</strong> {{product_name}}</p>
            <p><strong>المبلغ المدفوع:</strong> {{amount}} {{currency}}</p>
            <p><strong>تاريخ الطلب:</strong> {{order_date}}</p>
            <p><strong>حالة الدفع:</strong> تم بنجاح</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{order_url}}" style="display: inline-block; background: #059669; color: white; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold; margin: 0 10px;">
              عرض الطلب
            </a>
            <a href="{{download_url}}" style="display: inline-block; background: #2563eb; color: white; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold; margin: 0 10px;">
              تحميل الملفات
            </a>
          </div>
          
          <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 30px; text-align: center; color: #9ca3af; font-size: 14px;">
            <p>شكراً لثقتكم بـ دكان مصمم</p>
            <p>للدعم الفني: <a href="mailto:support@dmosmm.com" style="color: #2563eb;">support@dmosmm.com</a></p>
          </div>
        </div>
      </div>
    `,
    textTemplate: `
      ✅ تم تأكيد طلبك!
      
      تفاصيل الطلب:
      رقم الطلب: #{{order_id}}
      المنتج: {{product_name}}
      المبلغ المدفوع: {{amount}} {{currency}}
      تاريخ الطلب: {{order_date}}
      حالة الدفع: تم بنجاح
      
      عرض الطلب: {{order_url}}
      تحميل الملفات: {{download_url}}
      
      شكراً لثقتكم بـ دكان مصمم
      للدعم الفني: support@dmosmm.com
    `
  },

  // Password Reset
  PASSWORD_RESET: {
    name: 'password_reset',
    subject: 'إعادة تعيين كلمة المرور - دكان مصمم',
    htmlTemplate: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f7f8fc; padding: 20px;">
        <div style="background: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <div style="text-align: center; margin-bottom: 30px;">
            <img src="{{logo_url}}" alt="دكان مصمم" style="max-width: 200px; height: auto;">
          </div>
          
          <h1 style="color: #dc2626; text-align: center; margin-bottom: 20px; font-size: 24px;">
            🔒 إعادة تعيين كلمة المرور
          </h1>
          
          <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
            مرحباً {{user_name}},
          </p>
          
          <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
            تلقينا طلباً لإعادة تعيين كلمة المرور لحسابك في دكان مصمم.
          </p>
          
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <p style="color: #991b1b; margin: 0; font-weight: bold;">
              ⚠️ هذا الرابط صالح لمدة 15 دقيقة فقط
            </p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{reset_url}}" style="display: inline-block; background: #dc2626; color: white; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold;">
              إعادة تعيين كلمة المرور
            </a>
          </div>
          
          <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">
            إذا لم تطلب إعادة تعيين كلمة المرور، يرجى تجاهل هذه الرسالة. حسابك آمن ولم يتم تغيير أي شيء.
          </p>
          
          <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 30px; text-align: center; color: #9ca3af; font-size: 14px;">
            <p>إذا لم يعمل الرابط، انسخ والصق هذا العنوان في متصفحك:</p>
            <p style="word-break: break-all; color: #2563eb;">{{reset_url}}</p>
            <p>للدعم الفني: <a href="mailto:support@dmosmm.com" style="color: #2563eb;">support@dmosmm.com</a></p>
          </div>
        </div>
      </div>
    `,
    textTemplate: `
      🔒 إعادة تعيين كلمة المرور
      
      مرحباً {{user_name}},
      
      تلقينا طلباً لإعادة تعيين كلمة المرور لحسابك في دكان مصمم.
      
      ⚠️ هذا الرابط صالح لمدة 15 دقيقة فقط
      
      لإعادة تعيين كلمة المرور، اضغط على الرابط التالي:
      {{reset_url}}
      
      إذا لم تطلب إعادة تعيين كلمة المرور، يرجى تجاهل هذه الرسالة. حسابك آمن ولم يتم تغيير أي شيء.
      
      للدعم الفني: support@dmosmm.com
      
      فريق دكان مصمم
    `
  },

  // Admin Alert
  ADMIN_ALERT: {
    name: 'admin_alert',
    subject: '🚨 تنبيه إداري - {{alert_type}}',
    htmlTemplate: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f7f8fc; padding: 20px;">
        <div style="background: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
          <h1 style="color: #dc2626; text-align: center; margin-bottom: 20px; font-size: 24px;">
            🚨 تنبيه إداري
          </h1>
          
          <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #991b1b; margin-top: 0;">{{alert_type}}</h3>
            <p style="color: #991b1b; margin-bottom: 10px;"><strong>الوقت:</strong> {{timestamp}}</p>
            <p style="color: #991b1b; margin-bottom: 0;"><strong>التفاصيل:</strong> {{message}}</p>
          </div>
          
          {{#if action_required}}
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{admin_url}}" style="display: inline-block; background: #dc2626; color: white; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold;">
              مراجعة لوحة التحكم
            </a>
          </div>
          {{/if}}
          
          <div style="background: #f3f4f6; border-radius: 6px; padding: 15px; margin-top: 20px;">
            <pre style="color: #374151; font-size: 12px; overflow-x: auto; margin: 0;">{{details}}</pre>
          </div>
        </div>
      </div>
    `,
    textTemplate: `
      🚨 تنبيه إداري
      
      نوع التنبيه: {{alert_type}}
      الوقت: {{timestamp}}
      
      التفاصيل:
      {{message}}
      
      {{#if action_required}}
      مراجعة لوحة التحكم: {{admin_url}}
      {{/if}}
      
      تفاصيل إضافية:
      {{details}}
    `
  }
};

class EmailService {
  private transporter?: nodemailer.Transporter;
  private isConfigured = false;

  constructor() {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const emailConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    };

    if (!emailConfig.auth.user || !emailConfig.auth.pass) {
      console.warn('📧 Email service not configured - missing SMTP credentials');
      this.isConfigured = false;
      return;
    }

    this.transporter = nodemailer.createTransport(emailConfig);
    this.isConfigured = true;

    // Verify connection configuration
    this.transporter.verify((error, success) => {
      if (error) {
        console.error('📧 Email service configuration error:', error);
        this.isConfigured = false;
      } else {
        console.log('📧 Email service ready for messages');
        this.isConfigured = true;
      }
    });
  }

  /**
   * Send email using template
   */
  async sendEmail(options: EmailOptions): Promise<{ success: boolean; messageId?: string; error?: string }> {
    if (!this.isConfigured || !this.transporter) {
      console.warn('📧 Email service not configured - email not sent');
      return {
        success: false,
        error: 'Email service not configured'
      };
    }

    try {
      // Process template
      const { htmlContent, textContent } = this.processTemplate(options.template, options.data);

      // Prepare email options
      const mailOptions = {
        from: {
          name: 'دكان مصمم - DokanMosmm',
          address: process.env.SMTP_FROM || process.env.SMTP_USER || 'noreply@dmosmm.com'
        },
        to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
        subject: this.processString(options.subject, options.data),
        html: htmlContent,
        text: textContent,
        replyTo: options.replyTo,
        priority: options.priority || 'normal',
        headers: {
          'X-Mailer': 'DokanMosmm Email Service',
          'X-Priority': options.priority === 'high' ? '1' : options.priority === 'low' ? '5' : '3'
        }
      };

      // Send email
      const info = await this.transporter.sendMail(mailOptions);

      // Log successful send
      await this.logEmail({
        recipient: Array.isArray(options.to) ? options.to[0] : options.to,
        subject: mailOptions.subject,
        template: options.template.name,
        status: 'sent',
        sentAt: new Date(),
        data: options.data
      });

      console.log('📧 Email sent successfully:', {
        messageId: info.messageId,
        recipients: mailOptions.to,
        template: options.template.name
      });

      return {
        success: true,
        messageId: info.messageId
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      console.error('📧 Email send error:', error);

      // Log failed send
      await this.logEmail({
        recipient: Array.isArray(options.to) ? options.to[0] : options.to,
        subject: this.processString(options.subject, options.data),
        template: options.template.name,
        status: 'failed',
        errorMessage,
        data: options.data
      });

      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Process template with data
   */
  private processTemplate(template: EmailTemplate, data: Record<string, any>): { htmlContent: string; textContent: string } {
    const baseData = {
      logo_url: process.env.NEXT_PUBLIC_SITE_URL + '/icons/logo.png',
      site_url: process.env.NEXT_PUBLIC_SITE_URL || 'https://dmosmm.com',
      dashboard_url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://dmosmm.com') + '/dashboard',
      admin_url: (process.env.NEXT_PUBLIC_SITE_URL || 'https://dmosmm.com') + '/admin',
      support_email: 'support@dmosmm.com',
      current_year: new Date().getFullYear().toString(),
      ...data
    };

    return {
      htmlContent: this.processString(template.htmlTemplate, baseData),
      textContent: this.processString(template.textTemplate, baseData)
    };
  }

  /**
   * Process string template with data
   */
  private processString(template: string, data: Record<string, any>): string {
    let processed = template;
    
    // Replace {{variable}} placeholders
    Object.entries(data).forEach(([key, value]) => {
      const regex = new RegExp(`{{${key}}}`, 'g');
      processed = processed.replace(regex, String(value || ''));
    });

    // Handle conditional blocks {{#if condition}}...{{/if}}
    processed = processed.replace(/{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g, (match, condition, content) => {
      return data[condition] ? content : '';
    });

    return processed;
  }

  /**
   * Log email to database
   */
  private async logEmail(emailLog: Omit<EmailLog, 'id'>): Promise<void> {
    try {
      // In a real implementation, you'd save to your email logs table
      // For now, we'll just log to console in development
      if (process.env.NODE_ENV === 'development') {
        console.log('📧 Email Log:', {
          recipient: emailLog.recipient,
          subject: emailLog.subject,
          template: emailLog.template,
          status: emailLog.status,
          sentAt: emailLog.sentAt?.toISOString(),
          error: emailLog.errorMessage
        });
      }
    } catch (error) {
      console.error('Failed to log email:', error);
    }
  }

  /**
   * Send welcome email to new user
   */
  async sendWelcomeEmail(userEmail: string, userName: string, freeCredits: number = 50): Promise<boolean> {
    const result = await this.sendEmail({
      to: userEmail,
      subject: EMAIL_TEMPLATES.WELCOME.subject,
      template: EMAIL_TEMPLATES.WELCOME,
      data: {
        user_name: userName,
        free_credits: freeCredits
      }
    });

    return result.success;
  }

  /**
   * Send order confirmation email
   */
  async sendOrderConfirmation(
    userEmail: string, 
    orderData: {
      orderId: string;
      productName: string;
      amount: number;
      currency: string;
      orderDate: string;
      downloadUrl?: string;
    }
  ): Promise<boolean> {
    const result = await this.sendEmail({
      to: userEmail,
      subject: EMAIL_TEMPLATES.ORDER_CONFIRMATION.subject,
      template: EMAIL_TEMPLATES.ORDER_CONFIRMATION,
      data: {
        order_id: orderData.orderId,
        product_name: orderData.productName,
        amount: orderData.amount,
        currency: orderData.currency,
        order_date: orderData.orderDate,
        order_url: (process.env.NEXT_PUBLIC_SITE_URL || '') + `/dashboard/orders/${orderData.orderId}`,
        download_url: orderData.downloadUrl || (process.env.NEXT_PUBLIC_SITE_URL || '') + '/dashboard/downloads'
      }
    });

    return result.success;
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(userEmail: string, userName: string, resetToken: string): Promise<boolean> {
    const resetUrl = `${process.env.NEXT_PUBLIC_SITE_URL || ''}/auth/reset-password?token=${resetToken}`;
    
    const result = await this.sendEmail({
      to: userEmail,
      subject: EMAIL_TEMPLATES.PASSWORD_RESET.subject,
      template: EMAIL_TEMPLATES.PASSWORD_RESET,
      data: {
        user_name: userName,
        reset_url: resetUrl
      },
      priority: 'high'
    });

    return result.success;
  }

  /**
   * Send admin alert email
   */
  async sendAdminAlert(
    alertType: string,
    message: string,
    details?: string,
    actionRequired = false
  ): Promise<boolean> {
    const adminEmails = process.env.ADMIN_EMAILS?.split(',') || ['admin@dmosmm.com'];
    
    const result = await this.sendEmail({
      to: adminEmails,
      subject: `🚨 تنبيه إداري - ${alertType}`,
      template: EMAIL_TEMPLATES.ADMIN_ALERT,
      data: {
        alert_type: alertType,
        message,
        details: details || 'لا توجد تفاصيل إضافية',
        timestamp: new Date().toLocaleString('ar-SA'),
        action_required: actionRequired
      },
      priority: 'high'
    });

    return result.success;
  }

  /**
   * Test email configuration
   */
  async testEmailConfig(): Promise<{ success: boolean; error?: string }> {
    if (!this.isConfigured || !this.transporter) {
      return {
        success: false,
        error: 'Email service not configured'
      };
    }

    try {
      await this.transporter.verify();
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
}

// Create singleton instance
export const emailService = new EmailService();

// Export templates for use in API routes
export { EMAIL_TEMPLATES };

export default emailService;
