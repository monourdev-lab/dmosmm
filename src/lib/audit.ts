import { prisma } from './prisma';
import { ActivityType } from '@/types/activity';

/**
 * Security audit logging system
 */

export enum AuditEventType {
  // Authentication events
  USER_LOGIN_SUCCESS = 'USER_LOGIN_SUCCESS',
  USER_LOGIN_FAILED = 'USER_LOGIN_FAILED',
  USER_LOGOUT = 'USER_LOGOUT',
  USER_REGISTRATION = 'USER_REGISTRATION',
  
  // Marketplace events
  PRODUCT_VIEWED = 'PRODUCT_VIEWED',
  PRODUCT_PURCHASED = 'PRODUCT_PURCHASED',
  PURCHASE_FAILED = 'PURCHASE_FAILED',
  
  // Security events
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  INVALID_INPUT_DETECTED = 'INVALID_INPUT_DETECTED',
  CSRF_TOKEN_INVALID = 'CSRF_TOKEN_INVALID',
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
  
  // Administrative events
  ADMIN_ACTION = 'ADMIN_ACTION',
  USER_STATUS_CHANGED = 'USER_STATUS_CHANGED',
}

export interface AuditLogEntry {
  eventType: AuditEventType;
  userId?: string;
  sessionId?: string;
  ipAddress?: string;
  userAgent?: string;
  details: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
}

/**
 * Log security event to audit trail
 */
export async function logAuditEvent(entry: Omit<AuditLogEntry, 'timestamp'>): Promise<void> {
  try {
    // In production, this could go to a dedicated logging service
    // For now, we'll use the database UserActivity table
    await prisma.userActivity.create({
      data: {
        userId: entry.userId || 'system',
        activityType: ActivityType.SYSTEM_NOTIFICATION,
        metadata: {
          eventType: entry.eventType,
          sessionId: entry.sessionId,
          ipAddress: entry.ipAddress,
          userAgent: entry.userAgent,
          details: entry.details,
          severity: entry.severity,
        },
        description: `Security Event: ${entry.eventType}`,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent,
      },
    });

    // For critical events, also log to console in development
    if (entry.severity === 'critical' && process.env.NODE_ENV === 'development') {
      console.warn('🚨 CRITICAL SECURITY EVENT:', {
        eventType: entry.eventType,
        userId: entry.userId,
        details: entry.details,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (error) {
    // Fallback logging if database is unavailable
    console.error('Failed to log audit event:', error);
    console.warn('AUDIT EVENT (FALLBACK):', {
      ...entry,
      timestamp: new Date().toISOString(),
    });
  }
}

/**
 * Log rate limiting event
 */
export async function logRateLimitExceeded(
  ipAddress: string,
  endpoint: string,
  userAgent?: string
): Promise<void> {
  await logAuditEvent({
    eventType: AuditEventType.RATE_LIMIT_EXCEEDED,
    ipAddress,
    userAgent,
    details: {
      endpoint,
      action: 'rate_limit_exceeded',
    },
    severity: 'medium',
  });
}

/**
 * Log suspicious marketplace activity
 */
export async function logSuspiciousActivity(
  eventType: string,
  userId?: string,
  sessionId?: string,
  ipAddress?: string,
  details?: Record<string, any>
): Promise<void> {
  await logAuditEvent({
    eventType: AuditEventType.SUSPICIOUS_ACTIVITY,
    userId,
    sessionId,
    ipAddress,
    details: {
      originalEventType: eventType,
      ...details,
    },
    severity: 'high',
  });
}

/**
 * Log marketplace purchase event
 */
export async function logPurchaseEvent(
  success: boolean,
  userId: string,
  productId: string,
  amount: number,
  paymentMethod: string,
  ipAddress?: string,
  details?: Record<string, any>
): Promise<void> {
  await logAuditEvent({
    eventType: success ? AuditEventType.PRODUCT_PURCHASED : AuditEventType.PURCHASE_FAILED,
    userId,
    ipAddress,
    details: {
      productId,
      amount,
      paymentMethod,
      success,
      ...details,
    },
    severity: success ? 'low' : 'medium',
  });
}

/**
 * Log authentication event
 */
export async function logAuthEvent(
  eventType: AuditEventType.USER_LOGIN_SUCCESS | AuditEventType.USER_LOGIN_FAILED | AuditEventType.USER_LOGOUT,
  userId?: string,
  email?: string,
  ipAddress?: string,
  userAgent?: string,
  details?: Record<string, any>
): Promise<void> {
  await logAuditEvent({
    eventType,
    userId,
    ipAddress,
    userAgent,
    details: {
      email: email ? email.replace(/(.{2})(.*)(@.*)/, '$1***$3') : undefined, // Mask email for privacy
      ...details,
    },
    severity: eventType === AuditEventType.USER_LOGIN_FAILED ? 'medium' : 'low',
  });
}

/**
 * Get security events for monitoring dashboard
 */
export async function getRecentSecurityEvents(
  limit: number = 100,
  severity?: 'low' | 'medium' | 'high' | 'critical'
): Promise<any[]> {
  const where = {
    activityType: ActivityType.SYSTEM_NOTIFICATION,
    description: {
      startsWith: 'Security Event:',
    },
    ...(severity && {
      metadata: {
        path: ['severity'],
        equals: severity,
      },
    }),
  };

  return await prisma.userActivity.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
        },
      },
    },
  });
}

/**
 * Check for anomalous patterns in user activity
 */
export async function detectAnomalousActivity(userId: string): Promise<boolean> {
  const recentActivity = await prisma.userActivity.findMany({
    where: {
      userId,
      createdAt: {
        gte: new Date(Date.now() - 60 * 60 * 1000), // Last hour
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Simple anomaly detection rules
  const activityCount = recentActivity.length;
  const uniqueIPs = new Set(recentActivity.map(a => a.ipAddress)).size;

  // Flag as anomalous if:
  // 1. More than 100 activities in the last hour
  // 2. Activities from more than 5 different IPs in the last hour
  if (activityCount > 100 || uniqueIPs > 5) {
    await logSuspiciousActivity(
      'anomalous_activity_detected',
      userId,
      undefined,
      recentActivity[0]?.ipAddress || undefined,
      {
        activityCount,
        uniqueIPCount: uniqueIPs,
        timeWindow: '1_hour',
      }
    );
    return true;
  }

  return false;
}
