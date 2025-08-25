import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';

// Get audit logs
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const timeRange = searchParams.get('timeRange') || '7d';
    const eventType = searchParams.get('eventType') || 'all';
    const severity = searchParams.get('severity') || 'all';
    const adminId = searchParams.get('adminId');
    const search = searchParams.get('search');

    // Calculate date range
    const now = new Date();
    const daysAgo = {
      '24h': 1,
      '7d': 7,
      '30d': 30,
      '90d': 90,
      'all': 365 // Show up to 1 year for 'all'
    }[timeRange] || 7;
    
    const startDate = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);

    // Build where clause for AdminLog model
    const where: any = {
      createdAt: { gte: startDate }
    };

    if (adminId) {
      where.adminId = adminId;
    }

    if (search) {
      where.OR = [
        { action: { contains: search, mode: 'insensitive' } },
        { details: { contains: search, mode: 'insensitive' } },
        { ipAddress: { contains: search } }
      ];
    }

    // Get audit logs with pagination
    const [auditLogs, totalCount, adminsList] = await Promise.all([
      prisma.adminLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          admin: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          targetUser: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      }),
      
      prisma.adminLog.count({ where }),
      
      // Get list of admins for filtering
      prisma.user.findMany({
        where: {
          role: { in: ['ADMIN', 'SUPER_ADMIN'] }
        },
        select: {
          id: true,
          name: true,
          email: true
        },
        orderBy: { name: 'asc' }
      })
    ]);

    // Get summary statistics based on AdminLog model structure
    const summaryStats = await Promise.all([
      // Total events by action type
      prisma.adminLog.groupBy({
        by: ['action'],
        where: {
          createdAt: { gte: startDate }
        },
        _count: true
      }),
      
      // Events by admin
      prisma.adminLog.groupBy({
        by: ['adminId'],
        where: {
          createdAt: { gte: startDate }
        },
        _count: true
      }),
      
      // Top active admins
      prisma.adminLog.groupBy({
        by: ['adminId'],
        where: {
          createdAt: { gte: startDate }
        },
        _count: true,
        orderBy: {
          _count: {
            adminId: 'desc'
          }
        },
        take: 5
      }),
      
      // Recent important events
      prisma.adminLog.findMany({
        where: {
          createdAt: { gte: startDate }
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          admin: {
            select: { name: true, email: true }
          }
        }
      }),
      
      // Critical events (security violations, etc.)
      prisma.adminLog.findMany({
        where: {
          createdAt: { gte: startDate },
          action: { in: ['security_violation', 'data_deletion', 'permission_changed', 'system_config_changed'] }
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          admin: {
            select: { id: true, name: true, email: true }
          }
        }
      })
    ]);

    // Format the data for AdminLog model structure
    const actionStats = summaryStats[0].reduce((acc, item) => {
      acc[item.action] = item._count;
      return acc;
    }, {} as Record<string, number>);

    // Process admin activity data
    const adminActivityStats = summaryStats[1].reduce((acc, item) => {
      if (item.adminId) {
        acc[item.adminId] = item._count;
      }
      return acc;
    }, {} as Record<string, number>);

    const topAdmins = await Promise.all(
      summaryStats[2].map(async (stat) => {
        // Find user with admin role by ID
        const admin = await prisma.user.findUnique({
          where: { id: stat.adminId! },
          select: { id: true, name: true, email: true }
        });
        return {
          admin,
          eventCount: stat._count
        };
      })
    );

    const response = {
      success: true,
      data: {
        auditLogs: auditLogs.map(log => ({
          id: log.id,
          action: log.action,
          details: log.details,
          ipAddress: log.ipAddress || 'unknown',
          adminId: log.adminId,
          targetUserId: log.targetUserId,
          admin: log.admin,
          targetUser: log.targetUser,
          createdAt: log.createdAt
        })),
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          hasNext: page * limit < totalCount,
          hasPrev: page > 1
        },
        summary: {
          totalEvents: totalCount,
          actionStats,
          adminActivityStats,
          topAdmins: topAdmins.filter(t => t.admin),
          recentEvents: summaryStats[3],
          criticalEvents: summaryStats[4].map(event => ({
            id: event.id,
            eventType: event.action,
            severity: 'critical',
            description: event.details,
            admin: event.admin,
            createdAt: event.createdAt
          }))
        },
        filters: {
          availableAdmins: adminsList,
          eventTypes: [
            'admin_login',
            'admin_logout',
            'user_created',
            'user_updated',
            'user_deleted',
            'user_status_changed',
            'password_changed',
            'permission_changed',
            'data_export',
            'data_deletion',
            'system_config_changed',
            'security_violation',
            'api_key_generated',
            'backup_created',
            'backup_restored'
          ],
          severityLevels: ['low', 'medium', 'high', 'critical']
        }
      }
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to fetch audit logs' 
    }, { status: 500 });
  }
}

// Create new audit log entry
export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const { 
      action,
      details, 
      targetUserId
    } = body;

    // Get request info
    const ipAddress = request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown';

    // Create admin log entry
    const adminLog = await prisma.adminLog.create({
      data: {
        action,
        details: details || '',
        adminId: adminUser.id,
        targetUserId: targetUserId || null,
        ipAddress
      },
      include: {
        admin: {
          select: { name: true, email: true }
        },
        targetUser: {
          select: { name: true, email: true }
        }
      }
    });

    return NextResponse.json({
      success: true,
      message: 'Admin log entry created successfully',
      data: adminLog
    });
  } catch (error) {
    console.error('Error creating admin log:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to create admin log' 
    }, { status: 500 });
  }
}
