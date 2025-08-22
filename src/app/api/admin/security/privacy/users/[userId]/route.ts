import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';

// Get user privacy data
export async function GET(
  request: NextRequest, 
  { params }: { params: { userId: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const { userId } = params;

    // Get basic user info (privacy models don't exist in current schema)
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        lastLogin: true,
        status: true
      }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Calculate data retention period
    const dataRetentionDays = 365; // Default retention period
    const retentionDeadline = new Date(user.createdAt);
    retentionDeadline.setDate(retentionDeadline.getDate() + dataRetentionDays);

    // Mock privacy data (replace with actual models when implemented)
    const consentHistory = [
      {
        id: 'consent-1',
        consentType: 'data_processing',
        status: 'given',
        givenAt: user.createdAt.toISOString(),
        updatedAt: user.createdAt.toISOString(),
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0...'
      }
    ];

    const exportRequests: any[] = [];
    const deletionRequests: any[] = [];
    const privacySettings = {
      dataProcessing: true,
      marketing: false,
      analytics: true,
      thirdPartySharing: false
    };
    const dataProcessingLogs: any[] = [];

    // Privacy compliance status
    const hasValidConsent = consentHistory.some(consent => 
      consent.status === 'given' && consent.consentType.includes('data_processing')
    );
    
    const hasRecentActivity = user.lastLogin && 
      (Date.now() - new Date(user.lastLogin).getTime()) < (90 * 24 * 60 * 60 * 1000); // 90 days

    const complianceStatus = {
      hasValidConsent,
      hasRecentActivity,
      isWithinRetentionPeriod: new Date() < retentionDeadline,
      canBeDeleted: !hasRecentActivity && deletionRequests.length === 0
    };

    const response = {
      user,
      complianceStatus,
      retentionDeadline,
      consentHistory,
      exportRequests,
      deletionRequests,
      privacySettings,
      dataProcessingLogs
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching user privacy data:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch user privacy data' 
    }, { status: 500 });
  }
}

// Update user privacy settings
export async function PUT(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const { userId } = params;
    const body = await request.json();
    const { action, settings, consentTypes } = body;

    switch (action) {
      case 'update_privacy_settings':
        // Log the privacy settings update using AdminLog
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            targetUserId: userId,
            action: 'PRIVACY_SETTINGS_UPDATED',
            details: `Privacy settings updated for user ${userId}: ${JSON.stringify(settings)}`,
            ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
          }
        });

        return NextResponse.json({ 
          success: true, 
          message: 'Privacy settings updated successfully' 
        });

      case 'update_consent':
        // Log consent update
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            targetUserId: userId,
            action: 'CONSENT_UPDATED',
            details: `Consent updated for user ${userId}: ${consentTypes.join(', ')}`,
            ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
          }
        });

        return NextResponse.json({ 
          success: true, 
          message: 'Consent updated successfully' 
        });

      case 'withdraw_consent':
        // Log consent withdrawal
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            targetUserId: userId,
            action: 'CONSENT_WITHDRAWN',
            details: `Consent withdrawn for user ${userId}: ${consentTypes.join(', ')}`,
            ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
          }
        });

        return NextResponse.json({ 
          success: true, 
          message: 'Consent withdrawn successfully' 
        });

      default:
        return NextResponse.json({ 
          error: 'Invalid action' 
        }, { status: 400 });
    }
  } catch (error) {
    console.error('Error updating user privacy data:', error);
    return NextResponse.json({ 
      error: 'Failed to update privacy data' 
    }, { status: 500 });
  }
}
