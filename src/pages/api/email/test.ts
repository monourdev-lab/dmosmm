import { NextApiRequest, NextApiResponse } from 'next';
import { emailService } from '@/lib/email/emailService';
import { validateAuth } from '@/lib/auth/middleware';

/**
 * Test Email Configuration API
 * POST /api/email/test
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      error: 'Method not allowed' 
    });
  }

  try {
    // Only allow admins to test email configuration
    const authResult = await validateAuth(req, res, { requireAdmin: true });
    if (!authResult.success) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    // Test email configuration
    const configTest = await emailService.testEmailConfig();
    if (!configTest.success) {
      return res.status(500).json({
        success: false,
        error: `Email configuration error: ${configTest.error}`
      });
    }

    // Send a test email to the admin
    const { testEmail } = req.body;
    const adminEmail = testEmail || authResult.user?.email;
    
    if (!adminEmail) {
      return res.status(400).json({
        success: false,
        error: 'No email address provided for test'
      });
    }

    const testResult = await emailService.sendEmail({
      to: adminEmail,
      subject: '✅ اختبار نظام البريد الإلكتروني - دكان مصمم',
      template: {
        name: 'email_test',
        htmlTemplate: `
          <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #f7f8fc; padding: 20px;">
            <div style="background: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
              <h1 style="color: #059669; text-align: center; margin-bottom: 20px;">
                ✅ نجح اختبار البريد الإلكتروني!
              </h1>
              
              <p style="color: #4b5563; font-size: 16px; line-height: 1.6; text-align: center;">
                تم تكوين نظام البريد الإلكتروني بنجاح في دكان مصمم
              </p>
              
              <div style="background: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #047857; margin-top: 0;">تفاصيل الاختبار</h3>
                <p><strong>الوقت:</strong> {{timestamp}}</p>
                <p><strong>البيئة:</strong> {{environment}}</p>
                <p><strong>الحالة:</strong> يعمل بشكل صحيح</p>
              </div>
              
              <div style="text-align: center; color: #9ca3af; font-size: 14px; margin-top: 30px;">
                <p>فريق دكان مصمم التقني</p>
              </div>
            </div>
          </div>
        `,
        textTemplate: `
          ✅ نجح اختبار البريد الإلكتروني!
          
          تم تكوين نظام البريد الإلكتروني بنجاح في دكان مصمم
          
          تفاصيل الاختبار:
          الوقت: {{timestamp}}
          البيئة: {{environment}}
          الحالة: يعمل بشكل صحيح
          
          فريق دكان مصمم التقني
        `
      },
      data: {
        timestamp: new Date().toLocaleString('ar-SA'),
        environment: process.env.NODE_ENV || 'development'
      },
      priority: 'high'
    });

    if (testResult.success) {
      return res.status(200).json({
        success: true,
        message: 'Email test successful',
        messageId: testResult.messageId,
        sentTo: adminEmail
      });
    } else {
      return res.status(500).json({
        success: false,
        error: `Email test failed: ${testResult.error}`
      });
    }

  } catch (error) {
    console.error('Email test API error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
