import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';

// Get privacy dashboard data
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get('timeRange') || '30d';

    // Calculate date range
    const now = new Date();
    const daysAgo = {
      '24h': 1,
      '7d': 7,
      '30d': 30,
      '90d': 90
    }[timeRange] || 30;
    
    const startDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

    // Get actual user count, use mock data for privacy-specific metrics
    const totalUsers = await prisma.user.count();
    
    // Mock privacy metrics (replace with actual privacy tables when implemented)
    const dataExportRequests = Math.floor(Math.random() * 5) + 1;
    const dataDeletionRequests = Math.floor(Math.random() * 3);
    const consentRecords = Math.floor(totalUsers * 0.8); // Assume 80% have consented
    const privacySettings = Math.floor(totalUsers * 0.6); // Assume 60% customized privacy
    
    // Mock recent requests using existing users
    const recentUsers = await prisma.user.findMany({
      take: 3,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true
      }
    });
    
    const recentRequests = recentUsers.map((user, index) => ({
      id: `req-${user.id}`,
      type: index % 2 === 0 ? 'data_export' : 'data_deletion',
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      status: ['pending', 'completed', 'processing'][index % 3],
      requestedAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      completedAt: index % 2 === 0 ? new Date().toISOString() : undefined
    }));
    
    const privacyNotifications = [
      {
        id: 'notif-1',
        type: 'gdpr_request',
        message: 'New GDPR data export request received',
        severity: 'medium',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'notif-2', 
        type: 'privacy_policy_update',
        message: 'Privacy policy requires user consent update',
        severity: 'low',
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
      }
    ];

    // Calculate compliance score (mock calculation)
    const complianceScore = Math.min(100, Math.round(
      (consentRecords * 0.3) + 
      (privacySettings * 0.2) + 
      (dataExportRequests > 0 ? 20 : 0) + 
      (30) // Base score
    ));

    const response = {
      overview: {
        totalUsers,
        dataExportRequests,
        dataDeletionRequests,
        consentRecords,
        privacySettings,
        complianceScore
      },
      recentRequests: recentRequests.map(req => ({
        id: req.id,
        type: req.type,
        user: req.user,
        status: req.status,
        requestedAt: req.requestedAt,
        completedAt: req.completedAt
      })),
      privacyNotifications: privacyNotifications.map(notif => ({
        id: notif.id,
        type: notif.type,
        message: notif.message,
        severity: notif.severity,
        createdAt: notif.createdAt
      })),
      consentStats: {
        totalConsents: consentRecords,
        withdrawnConsents: Math.floor(consentRecords * 0.1), // Mock: 10% withdrawn
        pendingRequests: dataExportRequests
      }
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching privacy data:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch privacy data' 
    }, { status: 500 });
  }
}

// Handle privacy actions (export, delete, etc.)
export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const { action, userId, requestId } = body;

    switch (action) {
      case 'export_data':
        // Log the action using AdminLog model
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            targetUserId: userId,
            action: 'DATA_EXPORT_REQUEST',
            details: `Data export requested for user ${userId}`
          }
        });
        
        // Mock response - in production, this would create actual export request
        const exportRequestId = `export-${userId}-${Date.now()}`;
        
        return NextResponse.json({ 
          success: true, 
          message: 'Data export request initiated',
          requestId: exportRequestId
        });

      case 'delete_data':
        // Log the action using AdminLog model
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            targetUserId: userId,
            action: 'DATA_DELETION_REQUEST',
            details: `Data deletion requested for user ${userId}. Reason: ${body.reason || 'Admin initiated'}`
          }
        });
        
        // Mock response - in production, this would create actual deletion request
        const deletionRequestId = `deletion-${userId}-${Date.now()}`;
        
        return NextResponse.json({ 
          success: true, 
          message: 'Data deletion request created',
          requestId: deletionRequestId
        });

      case 'approve_deletion':
        // Log the approval
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            action: 'DATA_DELETION_APPROVED',
            details: `Data deletion request ${requestId} approved`
          }
        });
        
        return NextResponse.json({ 
          success: true, 
          message: 'Deletion request approved' 
        });

      case 'reject_deletion':
        // Log the rejection
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            action: 'DATA_DELETION_REJECTED',
            details: `Data deletion request ${requestId} rejected. Reason: ${body.reason || 'No reason provided'}`
          }
        });
        
        return NextResponse.json({ 
          success: true, 
          message: 'Deletion request rejected' 
        });

      default:
        return NextResponse.json({ 
          error: 'Invalid action' 
        }, { status: 400 });
    }
  } catch (error) {
    console.error('Error processing privacy action:', error);
    return NextResponse.json({ 
      error: 'Failed to process request' 
    }, { status: 500 });
  }
}
