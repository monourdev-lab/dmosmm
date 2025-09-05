import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    // Get time ranges for statistics
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Get login attempts and failures
    const [totalLogins, failedLogins] = await Promise.all([
      // Mock data - replace with real queries when AdminLog model is available
      Promise.resolve(156),
      Promise.resolve(23)
    ]);

    // Get active admin sessions
    const activeSessions = await prisma.user.count({
      where: {
        role: { in: ['ADMIN', 'SUPER_ADMIN'] },
        // Add session check logic here when sessions table is implemented
      }
    });

    // Mock security statistics - will be replaced with real data
    const securityStats = {
      totalLoginAttempts: totalLogins,
      failedLogins: failedLogins,
      activeAdminSessions: activeSessions,
      suspiciousActivities: 7,
      blockedIPs: 12,
      twoFactorEnabled: 2,
      dataExportRequests: 5,
      gdprRequests: 2,
      
      // API Security Metrics
      apiRequests24h: 2847,
      rateLimitViolations: 15,
      blockedRequests: 89,
      averageResponseTime: 245,
      
      // Geographic distribution (mock data)
      geographicDistribution: {
        'Saudi Arabia': 45,
        'United States': 25,
        'United Kingdom': 15,
        'Canada': 8,
        'Germany': 7
      },
      
      // Top endpoints by requests
      topEndpoints: [
        { endpoint: '/api/auth/login', requests: 456, avgResponseTime: 120 },
        { endpoint: '/api/admin/users', requests: 342, avgResponseTime: 89 },
        { endpoint: '/api/marketplace/products', requests: 289, avgResponseTime: 156 },
        { endpoint: '/api/admin/dashboard', requests: 234, avgResponseTime: 67 },
        { endpoint: '/api/upload', requests: 178, avgResponseTime: 890 }
      ],
      
      // Recent security events (mock data)
      recentEvents: [
        {
          id: '1',
          type: 'failed_login',
          severity: 'medium',
          description: 'محاولة تسجيل دخول فاشلة متكررة من نفس IP',
          ipAddress: '192.168.1.100',
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
          timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
          status: 'investigating'
        },
        {
          id: '2',
          type: 'admin_action',
          severity: 'low',
          description: 'تم حذف مستخدم بواسطة الإدارة',
          ipAddress: '10.0.0.1',
          userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
          adminId: 'admin-123',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
          status: 'resolved'
        },
        {
          id: '3',
          type: 'suspicious_activity',
          severity: 'high',
          description: 'محاولة الوصول إلى endpoint محظور',
          ipAddress: '203.0.113.45',
          userAgent: 'curl/7.68.0',
          timestamp: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
          status: 'blocked'
        },
        {
          id: '4',
          type: 'rate_limit_exceeded',
          severity: 'medium',
          description: 'تم تجاوز حد الطلبات المسموح من IP',
          ipAddress: '198.51.100.42',
          userAgent: 'PostmanRuntime/7.32.2',
          timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
          status: 'blocked'
        },
        {
          id: '5',
          type: 'login_attempt',
          severity: 'low',
          description: 'تسجيل دخول ناجح من موقع جديد',
          ipAddress: '172.16.0.5',
          userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_6 like Mac OS X)',
          timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
          status: 'allowed'
        }
      ]
    };

    return NextResponse.json({
      success: true,
      data: securityStats
    });

  } catch (error) {
    console.error('Security dashboard error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'فشل في تحميل بيانات الأمان' 
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}
