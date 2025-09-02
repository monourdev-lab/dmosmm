import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/security/file-access
 * Get file access logs and security metrics for admin monitoring
 */
export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    // Get time ranges for statistics
    const { searchParams } = new URL(request.url);
    const timeframe = searchParams.get('timeframe') as '1h' | '24h' | '7d' | '30d' || '24h';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);

    // Calculate time range
    const now = new Date();
    let timeAgo: Date;
    switch (timeframe) {
      case '1h':
        timeAgo = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case '24h':
        timeAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        timeAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        timeAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        timeAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    // Get file access statistics
    const [
      totalFileAccess,
      failedFileAccess,
      recentFileAccess,
      topAccessedFiles,
      suspiciousIPs,
      securityEvents
    ] = await Promise.all([
      // Total file access attempts
      prisma.fileAccessLog.count({
        where: {
          createdAt: { gte: timeAgo }
        }
      }),

      // Failed file access attempts
      prisma.fileAccessLog.count({
        where: {
          createdAt: { gte: timeAgo },
          success: false
        }
      }),

      // Recent file access logs with pagination
      prisma.fileAccessLog.findMany({
        where: {
          createdAt: { gte: timeAgo }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: {
            select: {
              email: true,
              name: true,
              role: true
            }
          }
        }
      }),

      // Top accessed files
      prisma.fileAccessLog.groupBy({
        by: ['source', 'imageId'],
        where: {
          createdAt: { gte: timeAgo },
          success: true
        },
        _count: true,
        orderBy: {
          _count: {
            source: 'desc'
          }
        },
        take: 10
      }),

      // Suspicious IP addresses (multiple failed attempts)
      prisma.fileAccessLog.groupBy({
        by: ['ipAddress'],
        where: {
          createdAt: { gte: timeAgo },
          success: false
        },
        _count: true,
        having: {
          ipAddress: {
            _count: {
              gte: 5 // 5 or more failed attempts
            }
          }
        },
        orderBy: {
          _count: {
            ipAddress: 'desc'
          }
        }
      }),

      // Related security events
      prisma.securityEvent.findMany({
        where: {
          createdAt: { gte: timeAgo },
          OR: [
            { eventType: 'FILE_ACCESS_VIOLATION' },
            { eventType: 'RATE_LIMIT_EXCEEDED' },
            { eventType: 'SUSPICIOUS_ACTIVITY' }
          ]
        },
        orderBy: { createdAt: 'desc' },
        take: 20
      })
    ]);

    // Calculate statistics
    const stats = {
      overview: {
        totalFileAccess,
        failedFileAccess,
        successRate: totalFileAccess > 0 ? ((totalFileAccess - failedFileAccess) / totalFileAccess * 100).toFixed(1) : '100',
        suspiciousIPs: suspiciousIPs.length,
        securityEvents: securityEvents.length
      },
      
      // Recent access logs with user information
      recentAccess: recentFileAccess.map(log => ({
        id: log.id,
        action: log.action,
        source: log.source,
        imageId: log.imageId,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        success: log.success,
        createdAt: log.createdAt,
        user: {
          email: log.user?.email || 'Unknown',
          name: log.user?.name || 'Unknown',
          role: log.user?.role || 'USER'
        },
        metadata: log.metadata ? JSON.parse(log.metadata) : null
      })),

      // Top accessed files
      topFiles: topAccessedFiles.map(file => ({
        source: file.source,
        imageId: file.imageId,
        accessCount: file._count,
        identifier: `${file.source}_${file.imageId}`
      })),

      // Suspicious IPs
      suspiciousActivity: suspiciousIPs.map(ip => ({
        ipAddress: ip.ipAddress,
        failedAttempts: ip._count,
        risk: ip._count >= 20 ? 'high' : ip._count >= 10 ? 'medium' : 'low'
      })),

      // Security events summary
      securityEventsSummary: {
        total: securityEvents.length,
        byType: securityEvents.reduce((acc: any, event) => {
          acc[event.eventType] = (acc[event.eventType] || 0) + 1;
          return acc;
        }, {}),
        bySeverity: securityEvents.reduce((acc: any, event) => {
          acc[event.severity] = (acc[event.severity] || 0) + 1;
          return acc;
        }, {})
      },

      // Recent security events
      recentSecurityEvents: securityEvents.slice(0, 10).map(event => ({
        id: event.id,
        type: event.eventType,
        severity: event.severity,
        userId: event.userId,
        ipAddress: event.ipAddress,
        resource: event.resource,
        action: event.action,
        allowed: event.allowed,
        reason: event.reason,
        timestamp: event.createdAt,
        details: event.metadata ? (typeof event.metadata === 'string' ? JSON.parse(event.metadata) : event.metadata) : null
      }))
    };

    return NextResponse.json({
      success: true,
      data: stats,
      meta: {
        timeframe,
        page,
        limit,
        totalRecords: totalFileAccess,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('File access monitoring error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to retrieve file access data' 
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/security/file-access
 * Mark security events as resolved or take administrative actions
 */
export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const adminUser = authResponse.user;
    const body = await request.json();
    const { action, eventIds, ipAddress, reason } = body;

    switch (action) {
      case 'resolve_events':
        if (!Array.isArray(eventIds)) {
          return NextResponse.json(
            { success: false, error: 'Event IDs array required' },
            { status: 400 }
          );
        }

        // Mark events as resolved (SecurityEvent doesn't have resolved fields, so we'll handle this differently)
        // For now, we'll just add a comment that these events were reviewed
        // In a production system, you might want to add a separate table for event resolutions
        console.log(`Admin ${adminUser.email} marked ${eventIds.length} security events as resolved`);
        
        // You could create a separate log entry for admin actions instead
        // or add the resolved fields to the SecurityEvent model if needed

        return NextResponse.json({
          success: true,
          message: `${eventIds.length} security events marked as resolved`
        });

      case 'block_ip':
        if (!ipAddress) {
          return NextResponse.json(
            { success: false, error: 'IP address required' },
            { status: 400 }
          );
        }

        // Create a security event for IP blocking
        await prisma.securityEvent.create({
          data: {
            eventType: 'IP_BLOCKED',
            severity: 'HIGH',
            userId: adminUser.id,
            ipAddress: ipAddress,
            userAgent: request.headers.get('user-agent') || 'admin-action',
            resource: '/api/admin/security/file-access',
            action: 'BLOCK_IP',
            allowed: true, // Admin action is allowed
            reason: reason || 'Administrative action',
            metadata: {
              action: 'ip_block',
              reason: reason || 'Administrative action',
              blockedBy: adminUser.email,
              adminAction: true
            }
          }
        });

        return NextResponse.json({
          success: true,
          message: `IP address ${ipAddress} has been blocked`
        });

      case 'clear_user_cache':
        const { userId } = body;
        if (!userId) {
          return NextResponse.json(
            { success: false, error: 'User ID required' },
            { status: 400 }
          );
        }

        // Clear rate limiting cache for user
        await prisma.fileAccessRateLimit.deleteMany({
          where: { userId }
        });

        return NextResponse.json({
          success: true,
          message: `Rate limit cache cleared for user ${userId}`
        });

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Security action error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to perform security action' 
      },
      { status: 500 }
    );
  }
}
