import { NextRequest, NextResponse } from 'next/server';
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

    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get('timeRange') || '24h';
    const endpoint = searchParams.get('endpoint');
    const ipAddress = searchParams.get('ip');

    // Calculate time range
    const now = new Date();
    let startTime: Date;
    
    switch (timeRange) {
      case '1h':
        startTime = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case '24h':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startTime = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    // Mock API security monitoring data
    const apiSecurityData = {
      overview: {
        totalRequests: 15847,
        blockedRequests: 298,
        rateLimitViolations: 45,
        averageResponseTime: 156,
        errorRate: 2.3,
        uniqueIPs: 234,
        suspiciousIPs: 12,
        geographicSpread: 23
      },
      
      // Real-time metrics (last hour)
      realTimeMetrics: {
        requestsPerMinute: 47,
        averageLatency: 142,
        errorRate: 1.8,
        activeConnections: 89,
        rateLimitHits: 3,
        blockedAttacks: 2
      },
      
      // Top endpoints by volume
      topEndpoints: [
        {
          endpoint: '/api/auth/login',
          method: 'POST',
          requests: 2847,
          blocked: 89,
          avgResponseTime: 245,
          errorRate: 5.2,
          riskScore: 'medium'
        },
        {
          endpoint: '/api/admin/users',
          method: 'GET',
          requests: 1956,
          blocked: 12,
          avgResponseTime: 89,
          errorRate: 1.1,
          riskScore: 'low'
        },
        {
          endpoint: '/api/marketplace/products',
          method: 'GET',
          requests: 1743,
          blocked: 34,
          avgResponseTime: 167,
          errorRate: 2.8,
          riskScore: 'low'
        },
        {
          endpoint: '/api/upload',
          method: 'POST',
          requests: 892,
          blocked: 156,
          avgResponseTime: 1245,
          errorRate: 8.9,
          riskScore: 'high'
        },
        {
          endpoint: '/api/admin/security/dashboard',
          method: 'GET',
          requests: 456,
          blocked: 2,
          avgResponseTime: 67,
          errorRate: 0.4,
          riskScore: 'low'
        }
      ],
      
      // Suspicious IPs
      suspiciousIPs: [
        {
          ipAddress: '203.0.113.45',
          country: 'Unknown',
          requestCount: 1245,
          blockedRequests: 892,
          riskScore: 95,
          threats: ['SQL Injection', 'Brute Force', 'Rate Limiting'],
          firstSeen: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
          lastSeen: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
          status: 'blocked'
        },
        {
          ipAddress: '198.51.100.42',
          country: 'United States',
          requestCount: 567,
          blockedRequests: 234,
          riskScore: 78,
          threats: ['Rate Limiting', 'Scanner Activity'],
          firstSeen: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
          lastSeen: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
          status: 'monitoring'
        },
        {
          ipAddress: '192.0.2.146',
          country: 'Germany',
          requestCount: 345,
          blockedRequests: 123,
          riskScore: 65,
          threats: ['Unusual Patterns'],
          firstSeen: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
          lastSeen: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
          status: 'investigating'
        }
      ],
      
      // Geographic distribution
      geographicDistribution: [
        { country: 'Saudi Arabia', requests: 6789, percentage: 42.8, blocked: 45 },
        { country: 'United States', requests: 3245, percentage: 20.5, blocked: 78 },
        { country: 'United Kingdom', requests: 2134, percentage: 13.5, blocked: 34 },
        { country: 'Canada', requests: 1456, percentage: 9.2, blocked: 23 },
        { country: 'Germany', requests: 987, percentage: 6.2, blocked: 67 },
        { country: 'France', requests: 654, percentage: 4.1, blocked: 12 },
        { country: 'Unknown', requests: 582, percentage: 3.7, blocked: 234 }
      ],
      
      // Rate limiting status
      rateLimiting: {
        enabled: true,
        defaultLimit: 1000,
        windowSize: '1h',
        currentViolations: 23,
        topViolators: [
          { ipAddress: '203.0.113.45', violations: 89, limit: 1000 },
          { ipAddress: '198.51.100.42', violations: 34, limit: 1000 },
          { ipAddress: '192.0.2.146', violations: 12, limit: 1000 }
        ]
      },
      
      // Attack patterns
      attackPatterns: [
        {
          type: 'Brute Force',
          count: 156,
          trend: 'increasing',
          targetEndpoints: ['/api/auth/login', '/api/admin/login'],
          mitigations: ['Rate Limiting', 'IP Blocking', 'CAPTCHA']
        },
        {
          type: 'SQL Injection',
          count: 89,
          trend: 'stable',
          targetEndpoints: ['/api/admin/users', '/api/marketplace/products'],
          mitigations: ['Input Validation', 'Parameterized Queries']
        },
        {
          type: 'XSS Attempts',
          count: 45,
          trend: 'decreasing',
          targetEndpoints: ['/api/upload', '/api/marketplace/products'],
          mitigations: ['Output Encoding', 'CSP Headers']
        },
        {
          type: 'DDoS',
          count: 34,
          trend: 'stable',
          targetEndpoints: ['All Endpoints'],
          mitigations: ['Rate Limiting', 'CDN', 'Load Balancer']
        }
      ],
      
      // Response time analytics
      responseTimeAnalytics: {
        average: 156,
        p50: 89,
        p95: 456,
        p99: 1245,
        slowestEndpoints: [
          { endpoint: '/api/upload', avgTime: 1245 },
          { endpoint: '/api/admin/logs', avgTime: 567 },
          { endpoint: '/api/marketplace/orders', avgTime: 345 }
        ]
      }
    };

    return NextResponse.json({
      success: true,
      data: apiSecurityData,
      timeRange,
      generatedAt: now.toISOString()
    });

  } catch (error) {
    console.error('API monitoring error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'فشل في تحميل بيانات مراقبة API' 
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}

// Block/Unblock IP endpoint
export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const body = await request.json();
    const { action, ipAddress, reason, duration } = body;

    if (!action || !ipAddress) {
      return NextResponse.json(
        { success: false, error: 'مطلوب إجراء وعنوان IP' },
        { status: 400 }
      );
    }

    // Mock implementation - will be replaced with real IP blocking logic
    if (action === 'block') {
      // Add IP to blacklist
      console.log(`Blocking IP: ${ipAddress}, Reason: ${reason}, Duration: ${duration}`);
      
      return NextResponse.json({
        success: true,
        message: `تم حظر عنوان IP ${ipAddress} بنجاح`,
        data: {
          ipAddress,
          blockedAt: new Date().toISOString(),
          reason,
          duration
        }
      });
    } else if (action === 'unblock') {
      // Remove IP from blacklist
      console.log(`Unblocking IP: ${ipAddress}`);
      
      return NextResponse.json({
        success: true,
        message: `تم إلغاء حظر عنوان IP ${ipAddress} بنجاح`,
        data: {
          ipAddress,
          unblockedAt: new Date().toISOString()
        }
      });
    }

    return NextResponse.json(
      { success: false, error: 'إجراء غير صحيح' },
      { status: 400 }
    );

  } catch (error) {
    console.error('IP blocking error:', error);
    return NextResponse.json(
      { success: false, error: 'فشل في تنفيذ الإجراء' },
      { status: 500 }
    );
  }
}
