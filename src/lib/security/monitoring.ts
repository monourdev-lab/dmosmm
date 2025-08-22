import { prisma } from '@/lib/prisma';
import { getSecurityMetrics } from './logging';

/**
 * Security Monitoring Dashboard Utilities
 * Provides data and utilities for the admin security dashboard
 */

export interface SecurityDashboardData {
  overview: {
    totalEvents: number;
    criticalAlerts: number;
    blockedRequests: number;
    activeThreats: number;
    securityScore: number;
    threatLevel: 'low' | 'medium' | 'high' | 'critical';
    blockedIPs: number;
    failedLoginAttempts: number;
    lastScan: string;
  };
  recentActivity: SecurityActivity[];
  topThreats: ThreatSummary[];
  systemHealth: SystemHealthData;
  recommendedActions: SecurityRecommendation[];
}

export interface SecurityActivity {
  id: string;
  type: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  ipAddress: string;
  description: string;
  timestamp: Date;
  status: 'BLOCKED' | 'ALLOWED' | 'FLAGGED';
}

export interface ThreatSummary {
  type: string;
  count: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  trend: 'UP' | 'DOWN' | 'STABLE';
  lastOccurrence: Date;
}

export interface SystemHealthData {
  rateLimit: {
    status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    activeBlocks: number;
    averageResponseTime: number;
  };
  database: {
    status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    connectionCount: number;
    averageQueryTime: number;
  };
  errors: {
    status: 'HEALTHY' | 'WARNING' | 'CRITICAL';
    errorRate: number;
    unresolvedErrors: number;
  };
}

export interface SecurityRecommendation {
  id: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  title: string;
  description: string;
  action: string;
  category: 'IMMEDIATE' | 'SHORT_TERM' | 'LONG_TERM';
  estimatedImpact: string;
}

/**
 * Get comprehensive security dashboard data
 */
export async function getSecurityDashboardData(timeframe: '24h' | '7d' | '30d' = '24h'): Promise<SecurityDashboardData | null> {
  try {
    const hours = timeframe === '24h' ? 24 : timeframe === '7d' ? 168 : 720;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    // Get basic metrics with fallback
    let metrics = await getSecurityMetrics(timeframe);
    if (!metrics) {
      // Provide default metrics if none exist
      metrics = {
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

    // Get recent security activity
    const recentActivity = await getRecentSecurityActivity(20);

    // Get top threats
    const topThreats = await getTopThreats(since);

    // Get system health
    const systemHealth = await getSystemHealth();

    // Generate recommendations
    const recommendedActions = await generateSecurityRecommendations(metrics, systemHealth);

    // Calculate security score
    const securityScore = calculateSecurityScore(metrics, systemHealth, topThreats);

    return {
      overview: {
        totalEvents: metrics.summary.totalEvents,
        criticalAlerts: metrics.summary.criticalEvents,
        blockedRequests: metrics.summary.blockedRequests,
        activeThreats: topThreats.filter(t => t.severity === 'HIGH' || t.severity === 'CRITICAL').length,
        securityScore,
        threatLevel: securityScore >= 80 ? 'low' : securityScore >= 60 ? 'medium' : 'high',
        blockedIPs: metrics.suspiciousIPs.length,
        failedLoginAttempts: metrics.topEventTypes.find(e => e.type === 'LOGIN_FAILED')?.count || 0,
        lastScan: new Date().toISOString()
      },
      recentActivity,
      topThreats,
      systemHealth,
      recommendedActions,
    };
  } catch (error) {
    console.error('Failed to get security dashboard data:', error);
    return null;
  }
}

/**
 * Get recent security activity with enhanced details
 */
export async function getRecentSecurityActivity(limit: number = 50): Promise<SecurityActivity[]> {
  try {
    const events = await prisma.securityEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        eventType: true,
        severity: true,
        ipAddress: true,
        action: true,
        allowed: true,
        reason: true,
        createdAt: true,
        resource: true,
      },
    });

    return events.map(event => ({
      id: event.id,
      type: event.eventType,
      severity: event.severity,
      ipAddress: event.ipAddress,
      description: generateActivityDescription(event),
      timestamp: event.createdAt,
      status: event.allowed ? 'ALLOWED' : 'BLOCKED',
    }));
  } catch (error) {
    console.error('Failed to get recent security activity:', error);
    return [];
  }
}

/**
 * Calculate overall security score (0-100)
 */
function calculateSecurityScore(metrics: any, systemHealth: SystemHealthData, threats: ThreatSummary[]): number {
  let score = 100;

  // Deduct points for critical events
  if (metrics?.summary?.criticalEvents > 0) {
    score -= Math.min(30, metrics.summary.criticalEvents * 10);
  }

  // Deduct points for high severity threats
  const highSeverityThreats = threats.filter(t => t.severity === 'HIGH' || t.severity === 'CRITICAL').length;
  score -= Math.min(20, highSeverityThreats * 5);

  // Deduct points for system health issues
  if (systemHealth.errors.status === 'CRITICAL') score -= 15;
  else if (systemHealth.errors.status === 'WARNING') score -= 5;

  if (systemHealth.rateLimit.status === 'CRITICAL') score -= 10;
  else if (systemHealth.rateLimit.status === 'WARNING') score -= 3;

  return Math.max(0, Math.min(100, Math.round(score)));
}

/**
 * Generate human-readable activity descriptions
 */
function generateActivityDescription(event: any): string {
  const actionMap: Record<string, string> = {
    LOGIN_FAILED: `Failed login attempt from ${event.ipAddress}`,
    LOGIN_BLOCKED: `Login blocked for ${event.ipAddress}`,
    RATE_LIMIT_EXCEEDED: `Rate limit exceeded for ${event.resource}`,
    SUSPICIOUS_ACTIVITY: `Suspicious activity detected from ${event.ipAddress}`,
    BRUTE_FORCE_DETECTED: `Brute force attack detected from ${event.ipAddress}`,
    IP_BLOCKED: `IP address ${event.ipAddress} was blocked`,
    XSS_ATTEMPT: `XSS attack attempt blocked from ${event.ipAddress}`,
    SQL_INJECTION_ATTEMPT: `SQL injection attempt blocked from ${event.ipAddress}`,
    UNAUTHORIZED_ACCESS: `Unauthorized access attempt to ${event.resource}`,
    ADMIN_ACTION: `Admin performed: ${event.action}`,
  };

  return actionMap[event.eventType] || `Security event: ${event.eventType} from ${event.ipAddress}`;
}

// Additional helper functions would go here...
export async function getTopThreats(since: Date): Promise<ThreatSummary[]> {
  // Implementation would go here
  return [];
}

export async function getSystemHealth(): Promise<SystemHealthData> {
  return {
    rateLimit: { status: 'HEALTHY', activeBlocks: 0, averageResponseTime: 0 },
    database: { status: 'HEALTHY', connectionCount: 0, averageQueryTime: 0 },
    errors: { status: 'HEALTHY', errorRate: 0, unresolvedErrors: 0 },
  };
}

export async function generateSecurityRecommendations(
  metrics: any,
  systemHealth: SystemHealthData
): Promise<SecurityRecommendation[]> {
  return [];
}
