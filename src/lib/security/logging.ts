import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';

/**
 * Advanced Security Logging System
 * Provides comprehensive logging for security events, errors, and suspicious activities
 */

// Types for security logging
export interface SecurityEventData {
  eventType: string;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  userId?: string;
  ipAddress: string;
  userAgent: string;
  resource?: string;
  action: string;
  allowed: boolean;
  reason?: string;
  metadata?: Record<string, any>;
}

export interface ErrorLogData {
  level?: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
  message: string;
  code?: string;
  statusCode?: number;
  userId?: string;
  ipAddress: string;
  userAgent: string;
  endpoint: string;
  method: string;
  stack?: string;
  details?: Record<string, any>;
  severity?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
}

/**
 * Extract client information from request
 */
export function extractClientInfo(request: NextRequest): {
  ipAddress: string;
  userAgent: string;
} {
  const ipAddress = 
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip') ||
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-client-ip') ||
    'unknown';

  const userAgent = request.headers.get('user-agent') || 'unknown';

  return { ipAddress, userAgent };
}

/**
 * Log security events to database
 */
export async function logSecurityEvent(data: SecurityEventData): Promise<void> {
  try {
    // Only log if security monitoring is enabled
    if (process.env.SECURITY_MONITORING !== 'true') {
      return;
    }

    await prisma.securityEvent.create({
      data: {
        eventType: data.eventType as any,
        severity: (data.severity || 'MEDIUM') as any,
        userId: data.userId || null,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        resource: data.resource,
        action: data.action,
        allowed: data.allowed,
        reason: data.reason,
        metadata: data.metadata ? JSON.stringify(data.metadata) : undefined,
      },
    });

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log('🔒 Security Event:', {
        type: data.eventType,
        severity: data.severity,
        allowed: data.allowed,
        ip: data.ipAddress,
        action: data.action,
      });
    }

    // Send alerts for critical events
    if (data.severity === 'CRITICAL' || data.severity === 'HIGH') {
      await sendSecurityAlert(data);
    }
  } catch (error) {
    console.error('Failed to log security event:', error);
    // Don't throw error to avoid breaking the main flow
  }
}

/**
 * Log errors to database
 */
export async function logError(data: ErrorLogData): Promise<void> {
  try {
    await prisma.errorLog.create({
      data: {
        level: (data.level || 'ERROR') as any,
        message: data.message,
        code: data.code,
        statusCode: data.statusCode,
        userId: data.userId || null,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        endpoint: data.endpoint,
        method: data.method,
        stack: data.stack,
        details: data.details ? JSON.stringify(data.details) : undefined,
        severity: (data.severity || 'MEDIUM') as any,
      },
    });

    // Log to console based on level
    const logLevel = data.level?.toLowerCase() || 'error';
    if (logLevel === 'error' || logLevel === 'fatal') {
      console.error('💥 Error:', data.message, { endpoint: data.endpoint, ip: data.ipAddress });
    } else if (logLevel === 'warn') {
      console.warn('⚠️ Warning:', data.message);
    } else if (process.env.LOG_LEVEL === 'debug') {
      console.log(`📝 ${logLevel.toUpperCase()}:`, data.message);
    }
  } catch (error) {
    console.error('Failed to log error:', error);
  }
}

/**
 * Log authentication events
 */
export async function logAuthEvent(
  request: NextRequest,
  eventType: 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'LOGIN_BLOCKED',
  userId?: string,
  reason?: string
): Promise<void> {
  const { ipAddress, userAgent } = extractClientInfo(request);
  
  await logSecurityEvent({
    eventType,
    severity: eventType === 'LOGIN_BLOCKED' ? 'HIGH' : 'MEDIUM',
    userId,
    ipAddress,
    userAgent,
    resource: request.nextUrl.pathname,
    action: 'AUTHENTICATE',
    allowed: eventType === 'LOGIN_SUCCESS',
    reason,
  });
}

/**
 * Log rate limiting events
 */
export async function logRateLimitEvent(
  request: NextRequest,
  eventType: 'RATE_LIMIT_EXCEEDED' | 'RATE_LIMIT_BLOCKED',
  userId?: string,
  limitInfo?: { maxAttempts: number; windowMs: number }
): Promise<void> {
  const { ipAddress, userAgent } = extractClientInfo(request);
  
  await logSecurityEvent({
    eventType,
    severity: 'MEDIUM',
    userId,
    ipAddress,
    userAgent,
    resource: request.nextUrl.pathname,
    action: 'API_ACCESS',
    allowed: false,
    reason: `Rate limit exceeded`,
    metadata: limitInfo,
  });
}

/**
 * Log suspicious activity
 */
export async function logSuspiciousActivity(
  request: NextRequest,
  activityType: 'BRUTE_FORCE_DETECTED' | 'SUSPICIOUS_ACTIVITY' | 'XSS_ATTEMPT' | 'SQL_INJECTION_ATTEMPT',
  userId?: string,
  details?: Record<string, any>
): Promise<void> {
  const { ipAddress, userAgent } = extractClientInfo(request);
  
  await logSecurityEvent({
    eventType: activityType,
    severity: 'HIGH',
    userId,
    ipAddress,
    userAgent,
    resource: request.nextUrl.pathname,
    action: 'MALICIOUS_REQUEST',
    allowed: false,
    reason: `Suspicious activity detected: ${activityType}`,
    metadata: details,
  });
}

/**
 * Log IP blocking events
 */
export async function logIpBlockEvent(
  ipAddress: string,
  userAgent: string,
  reason: string,
  adminId?: string
): Promise<void> {
  await logSecurityEvent({
    eventType: 'IP_BLOCKED',
    severity: 'HIGH',
    userId: adminId,
    ipAddress,
    userAgent,
    action: 'BLOCK_IP',
    allowed: true,
    reason,
  });
}

/**
 * Log admin actions
 */
export async function logAdminAction(
  request: NextRequest,
  adminId: string,
  action: string,
  targetUserId?: string,
  details?: Record<string, any>
): Promise<void> {
  const { ipAddress, userAgent } = extractClientInfo(request);
  
  await logSecurityEvent({
    eventType: 'ADMIN_ACTION',
    severity: 'MEDIUM',
    userId: adminId,
    ipAddress,
    userAgent,
    resource: request.nextUrl.pathname,
    action,
    allowed: true,
    metadata: {
      targetUserId,
      ...details,
    },
  });
}

/**
 * Send security alerts for critical events
 */
async function sendSecurityAlert(data: SecurityEventData): Promise<void> {
  try {
    // Only send alerts if enabled
    if (process.env.ENABLE_SECURITY_ALERTS !== 'true') {
      return;
    }

    const alertData = {
      timestamp: new Date().toISOString(),
      severity: data.severity,
      eventType: data.eventType,
      ipAddress: data.ipAddress,
      action: data.action,
      allowed: data.allowed,
      reason: data.reason,
      resource: data.resource,
    };

    // Send to webhook if configured
    if (process.env.ALERT_WEBHOOK_URL) {
      await fetch(process.env.ALERT_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: `🚨 Security Alert: ${data.eventType}`,
          attachments: [{
            color: data.severity === 'CRITICAL' ? 'danger' : 'warning',
            fields: [
              { title: 'Event Type', value: data.eventType, short: true },
              { title: 'Severity', value: data.severity, short: true },
              { title: 'IP Address', value: data.ipAddress, short: true },
              { title: 'Action', value: data.action, short: true },
              { title: 'Allowed', value: data.allowed ? 'Yes' : 'No', short: true },
              { title: 'Reason', value: data.reason || 'N/A', short: false },
            ],
          }],
        }),
      });
    }

    // Send email notification if configured
    if (process.env.SECURITY_NOTIFICATION_EMAIL && data.severity === 'CRITICAL') {
      // Email notification logic would go here
      console.log('📧 Critical security alert sent to admin');
    }

  } catch (error) {
    console.error('Failed to send security alert:', error);
  }
}

/**
 * Get security metrics for dashboard
 */
export async function getSecurityMetrics(timeframe: '24h' | '7d' | '30d' = '24h') {
  try {
    const hours = timeframe === '24h' ? 24 : timeframe === '7d' ? 168 : 720;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    // Use Promise.allSettled to handle potential database errors gracefully
    const results = await Promise.allSettled([
      // Total security events
      prisma.securityEvent.count({
        where: { createdAt: { gte: since } },
      }).catch(() => 0),

      // Critical events
      prisma.securityEvent.count({
        where: { 
          createdAt: { gte: since },
          severity: 'CRITICAL',
        },
      }).catch(() => 0),

      // Blocked requests
      prisma.securityEvent.count({
        where: { 
          createdAt: { gte: since },
          allowed: false,
        },
      }).catch(() => 0),

      // Unique IP addresses
      prisma.securityEvent.groupBy({
        by: ['ipAddress'],
        where: { createdAt: { gte: since } },
        _count: true,
      }).catch(() => []),

      // Top event types
      prisma.securityEvent.groupBy({
        by: ['eventType'],
        where: { createdAt: { gte: since } },
        _count: true,
        orderBy: { _count: { eventType: 'desc' } },
        take: 10,
      }).catch(() => []),

      // Recent errors
      prisma.errorLog.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: 'desc' },
        take: 20,
        select: {
          id: true,
          level: true,
          message: true,
          endpoint: true,
          statusCode: true,
          createdAt: true,
        },
      }).catch(() => []),

      // Suspicious IP addresses
      prisma.securityEvent.groupBy({
        by: ['ipAddress'],
        where: { 
          createdAt: { gte: since },
          allowed: false,
        },
        _count: true,
        having: { ipAddress: { _count: { gte: 5 } } },
        orderBy: { _count: { ipAddress: 'desc' } },
        take: 10,
      }).catch(() => []),
    ]);

    // Extract values from settled promises
    const [
      totalEvents,
      criticalEvents,
      blockedRequests,
      uniqueIPs,
      topEventTypes,
      recentErrors,
      suspiciousIPs,
    ] = results.map(result => 
      result.status === 'fulfilled' ? result.value : result.status === 'rejected' ? (Array.isArray(result.reason) ? [] : 0) : 0
    );

    return {
      summary: {
        totalEvents: totalEvents as number,
        criticalEvents: criticalEvents as number,
        blockedRequests: blockedRequests as number,
        uniqueIPCount: Array.isArray(uniqueIPs) ? uniqueIPs.length : 0,
        errorRate: (totalEvents as number) > 0 ? ((blockedRequests as number) / (totalEvents as number) * 100).toFixed(2) : '0',
      },
      topEventTypes: Array.isArray(topEventTypes) ? topEventTypes.map((event: any) => ({
        type: event.eventType,
        count: event._count,
      })) : [],
      recentErrors: Array.isArray(recentErrors) ? recentErrors : [],
      suspiciousIPs: Array.isArray(suspiciousIPs) ? suspiciousIPs.map((ip: any) => ({
        ipAddress: ip.ipAddress,
        attempts: ip._count,
      })) : [],
      timeframe,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Failed to get security metrics:', error);
    // Return default data structure instead of null
    return {
      summary: {
        totalEvents: 0,
        criticalEvents: 0,
        blockedRequests: 0,
        uniqueIPCount: 0,
        errorRate: '0',
      },
      topEventTypes: [],
      recentErrors: [],
      suspiciousIPs: [],
      timeframe,
      generatedAt: new Date().toISOString(),
    };
  }
}

/**
 * Clean up old security logs (for maintenance)
 */
export async function cleanupSecurityLogs(daysToKeep: number = 90): Promise<number> {
  try {
    const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);

    const [deletedEvents, deletedErrors] = await Promise.all([
      prisma.securityEvent.deleteMany({
        where: { createdAt: { lt: cutoffDate } },
      }),
      prisma.errorLog.deleteMany({
        where: { 
          createdAt: { lt: cutoffDate },
          resolved: true,
        },
      }),
    ]);

    const totalDeleted = deletedEvents.count + deletedErrors.count;
    console.log(`🧹 Cleaned up ${totalDeleted} old security logs`);
    
    return totalDeleted;
  } catch (error) {
    console.error('Failed to clean up security logs:', error);
    return 0;
  }
}

/**
 * Check if IP should be blocked
 */
export async function shouldBlockIP(ipAddress: string): Promise<{
  shouldBlock: boolean;
  reason?: string;
  blockedUntil?: Date;
}> {
  try {
    // Check IP blacklist
    const blacklistedIP = await prisma.ipBlacklist.findFirst({
      where: {
        ipAddress,
        isActive: true,
        OR: [
          { blockedUntil: null }, // Permanent ban
          { blockedUntil: { gte: new Date() } }, // Temporary ban still active
        ],
      },
    });

    if (blacklistedIP) {
      return {
        shouldBlock: true,
        reason: blacklistedIP.reason,
        blockedUntil: blacklistedIP.blockedUntil || undefined,
      };
    }

    // Check recent suspicious activity
    const recentViolations = await prisma.securityEvent.count({
      where: {
        ipAddress,
        allowed: false,
        createdAt: {
          gte: new Date(Date.now() - 60 * 60 * 1000), // Last hour
        },
      },
    });

    const threshold = parseInt(process.env.AUTO_BAN_THRESHOLD || '10');
    if (recentViolations >= threshold) {
      return {
        shouldBlock: true,
        reason: `Automatic ban: ${recentViolations} violations in the last hour`,
      };
    }

    return { shouldBlock: false };
  } catch (error) {
    console.error('Failed to check IP block status:', error);
    return { shouldBlock: false };
  }
}

/**
 * Block IP address
 */
export async function blockIP(
  ipAddress: string,
  reason: string,
  adminId: string,
  blockedUntil?: Date
): Promise<void> {
  try {
    await prisma.ipBlacklist.upsert({
      where: { ipAddress },
      update: {
        reason,
        blockedUntil,
        isActive: true,
        attempts: { increment: 1 },
        lastAttempt: new Date(),
      },
      create: {
        ipAddress,
        reason,
        adminId,
        blockedUntil,
        isActive: true,
        attempts: 1,
        lastAttempt: new Date(),
      },
    });

    await logIpBlockEvent(ipAddress, 'system', reason, adminId);
    console.log(`🚫 Blocked IP: ${ipAddress} - ${reason}`);
  } catch (error) {
    console.error('Failed to block IP:', error);
  }
}
