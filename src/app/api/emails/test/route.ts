import { NextRequest, NextResponse } from 'next/server';
import { emailService } from '@/lib/email';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Test email connection
    const connectionTest = await emailService.testEmailConnection();
    
    if (!connectionTest.success) {
      return NextResponse.json({
        success: false,
        error: connectionTest.error,
        message: 'Email service is in mock mode. Configure EMAIL_USER and EMAIL_PASSWORD in environment variables to enable real emails.'
      });
    }

    // Send test email
    const testResult = await emailService.sendEmail({
      to: session.user?.email || 'test@example.com',
      subject: 'تست الإيميل - دكان مصمم',
      html: `
        <div style="font-family: Arial, sans-serif; direction: rtl; text-align: center; padding: 20px;">
          <h2>🎉 تم تشغيل خدمة الإيميل بنجاح!</h2>
          <p>هذا إيميل تجريبي للتأكد من أن الخدمة تعمل بشكل صحيح.</p>
          <p><strong>المستخدم:</strong> ${session.user?.name}</p>
          <p><strong>الإيميل:</strong> ${session.user?.email}</p>
          <p><strong>التاريخ:</strong> ${new Date().toLocaleString('ar-SA')}</p>
          <hr>
          <p style="color: green;">✅ خدمة الإيميل تعمل بشكل صحيح!</p>
        </div>
      `
    });

    return NextResponse.json({
      success: true,
      connectionTest,
      emailTest: testResult,
      message: 'Email service is working correctly'
    });

  } catch (error) {
    console.error('Email test error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    // Just test connection without sending email
    const result = await emailService.testEmailConnection();
    
    return NextResponse.json({
      success: result.success,
      message: result.success ? 'Email service is configured and ready' : result.error,
      configured: result.success,
      mockMode: !result.success
    });
  } catch (error) {
    console.error('Email status check error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      configured: false,
      mockMode: true
    }, { status: 500 });
  }
}
