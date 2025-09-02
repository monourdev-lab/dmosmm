import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's security settings
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Cast securitySettings from JSON to expected format
    const securitySettings = user.securitySettings as any;

    return NextResponse.json({
      success: true,
      data: {
        sessionTimeout: securitySettings?.sessionTimeout || 30,
        suspiciousActivityMonitoring: securitySettings?.suspiciousActivityMonitoring ?? true,
        securityNotifications: securitySettings?.securityNotifications ?? true,
        loginNotifications: securitySettings?.loginNotifications ?? true,
        apiKeyVisible: securitySettings?.apiKeyVisible ?? false,
        twoFactorEnabled: user.twoFactorEnabled || false,
        lastPasswordChange: user.lastPasswordChange?.toISOString() || null,
        accountCreated: user.createdAt?.toISOString() || null
      }
    });

  } catch (error) {
    console.error('Failed to fetch security settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch security settings' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      sessionTimeout, 
      suspiciousActivityMonitoring, 
      securityNotifications,
      loginNotifications,
      apiKeyVisible
    } = body;

    // Validate session timeout
    if (sessionTimeout && (sessionTimeout < 5 || sessionTimeout > 480)) {
      return NextResponse.json(
        { success: false, error: 'Session timeout must be between 5 and 480 minutes' },
        { status: 400 }
      );
    }

    // Update security settings using Prisma
    await prisma.user.update({
      where: { email: session.user.email },
      data: {
        securitySettings: {
          sessionTimeout: sessionTimeout || 30,
          suspiciousActivityMonitoring: suspiciousActivityMonitoring ?? true,
          securityNotifications: securityNotifications ?? true,
          loginNotifications: loginNotifications ?? true,
          apiKeyVisible: apiKeyVisible ?? false,
          lastUpdated: new Date()
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Security settings updated successfully'
    });

  } catch (error) {
    console.error('Failed to update security settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update security settings' },
      { status: 500 }
    );
  }
}
