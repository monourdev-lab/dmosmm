import { NextRequest } from 'next/server';
import { logSecurityEvent } from './logging';
import { prisma } from '@/lib/prisma';

/**
 * Security Monitoring Infrastructure for DMOSMM
 * Provides real-time security event monitoring, threat detection, and alerting
 */

export interface SecurityEvent {
  id: string;
  timestamp: Date;
  type: SecurityEventType;
  severity: SecuritySeverity;
  source: string;
  target?: string;
  details: Record<string, any>;
  userAgent?: string;
  ipAddress: string;
  userId?: string;
  sessionId?: string;
  requestId?: string;
  resource?: string;
  action?: string;
  allowed?: boolean;
  reason?: string;
  geolocation?: {
    country?: string;
    region?: string;
    city?: string;
  };
  threat_score?: number;
  automated_action?: string;
}

export enum SecurityEventType {
  // Authentication Events
  LOGIN_SUCCESS = 'LOGIN_SUCCESS',
  LOGIN_FAILED = 'LOGIN_FAILED',
  LOGIN_BLOCKED = 'LOGIN_BLOCKED',
  ACCOUNT_LOCKED = 'ACCOUNT_LOCKED',
  PASSWORD_CHANGED = 'PASSWORD_CHANGED',
  
  // Authorization Events
  UNAUTHORIZED_ACCESS = 'UNAUTHORIZED_ACCESS',
  
  // Rate Limiting & Abuse
  RATE_LIMIT_EXCEEDED = 'RATE_LIMIT_EXCEEDED',
  RATE_LIMIT_BLOCKED = 'RATE_LIMIT_BLOCKED',
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
  BRUTE_FORCE_DETECTED = 'BRUTE_FORCE_DETECTED',
  IP_BLOCKED = 'IP_BLOCKED',
  
  // Content Security
  CSRF_VIOLATION = 'CSRF_VIOLATION',
  XSS_ATTEMPT = 'XSS_ATTEMPT',
  SQL_INJECTION_ATTEMPT = 'SQL_INJECTION_ATTEMPT',
  INJECTION_ATTEMPT = 'INJECTION_ATTEMPT',
  VULNERABILITY_DETECTED = 'VULNERABILITY_DETECTED',
  INVALID_INPUT = 'INVALID_INPUT',
  
  // Data Protection
  SENSITIVE_DATA_ACCESS = 'SENSITIVE_DATA_ACCESS',
  FILE_ACCESS_VIOLATION = 'FILE_ACCESS_VIOLATION',
  
  // System Security
  ADMIN_ACTION = 'ADMIN_ACTION',
  SESSION_HIJACK_ATTEMPT = 'SESSION_HIJACK_ATTEMPT',
  
  // Application Security
  API_ABUSE = 'API_ABUSE',
  MALICIOUS_REQUEST = 'MALICIOUS_REQUEST',
}

export enum SecuritySeverity {
  CRITICAL = 'CRITICAL',
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
  INFO = 'INFO'
}

// Legacy interfaces for compatibility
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
        failedLoginAttempts: metrics.topEventTypes.find((e: any) => e.type === 'LOGIN_FAILED')?.count || 0,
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

// Add missing getSecurityMetrics function
async function getSecurityMetrics(timeframe: string): Promise<any> {
  // Implementation for compatibility
  return null;
}

/**
 * Security Event Monitor
 * Central monitoring system for all security events
 */
export class SecurityEventMonitor {
  private static instance: SecurityEventMonitor;
  private eventQueue: SecurityEvent[] = [];
  private threatPatterns: Map<string, ThreatPattern> = new Map();
  private alertThresholds: Map<SecurityEventType, AlertThreshold> = new Map();
  
  private constructor() {
    this.initializeThreatPatterns();
    this.initializeAlertThresholds();
    this.startEventProcessor();
  }
  
  public static getInstance(): SecurityEventMonitor {
    if (!SecurityEventMonitor.instance) {
      SecurityEventMonitor.instance = new SecurityEventMonitor();
    }
    return SecurityEventMonitor.instance;
  }
  
  /**
   * Log a security event for monitoring
   */
  async logSecurityEvent(event: Omit<SecurityEvent, 'id' | 'timestamp'>): Promise<void> {
    const securityEvent: SecurityEvent = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      ...event
    };
    
    // Add to event queue for processing
    this.eventQueue.push(securityEvent);
    
    // Analyze threat level
    const threatScore = this.calculateThreatScore(securityEvent);
    securityEvent.threat_score = threatScore;
    
    // Check for immediate threats requiring action
    await this.processImmediateThreat(securityEvent);
    
    // Log to persistent storage
    await logSecurityEvent({
      eventType: event.type,
      severity: event.severity as 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL',
      userId: event.userId,
      ipAddress: event.ipAddress || 'unknown',
      userAgent: event.userAgent || 'unknown',
      resource: event.resource,
      action: event.action || 'security_event',
      allowed: event.allowed !== false, // Default to true if not specified
      reason: event.reason,
      metadata: {
        ...event.details,
        threat_score: threatScore,
        source: event.source,
        target: event.target
      }
    });
    
    // Log in development for debugging
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔒 Security Event [${event.severity.toUpperCase()}]: ${event.type}`, {
        source: event.source,
        threatScore,
        details: event.details
      });
    }
  }
  
  /**
   * Process immediate threats that require automated response
   */
  private async processImmediateThreat(event: SecurityEvent): Promise<void> {
    if (event.threat_score && event.threat_score >= 8) {
      // Critical threat - immediate action required
      await this.executeAutomatedResponse(event);
    } else if (event.threat_score && event.threat_score >= 6) {
      // High threat - alert administrators
      await this.triggerAlert(event);
    }
    
    // Check for specific threat patterns
    await this.detectThreatPatterns(event);
  }
  
  /**
   * Execute automated response to critical threats
   */
  private async executeAutomatedResponse(event: SecurityEvent): Promise<void> {
    const actions: string[] = [];
    
    switch (event.type) {
      case SecurityEventType.BRUTE_FORCE_DETECTED:
      case SecurityEventType.RATE_LIMIT_EXCEEDED:
        // Block IP immediately
        actions.push('ip_blocked');
        await this.blockIPAddress(event.ipAddress, 'Automated block due to critical threat');
        break;
        
      case SecurityEventType.SQL_INJECTION_ATTEMPT:
      case SecurityEventType.XSS_ATTEMPT:
        // Block IP and alert
        actions.push('ip_blocked', 'alert_sent');
        await this.blockIPAddress(event.ipAddress, 'Malicious code injection attempt');
        await this.triggerCriticalAlert(event);
        break;
        
      case SecurityEventType.SESSION_HIJACK_ATTEMPT:
        // Terminate session and alert
        actions.push('session_terminated', 'alert_sent');
        if (event.sessionId) {
          await this.terminateSession(event.sessionId);
        }
        await this.triggerCriticalAlert(event);
        break;
    }
    
    // Update event with automated actions taken
    event.automated_action = actions.join(', ');
    
    // Log automated response
    await this.logSecurityEvent({
      type: SecurityEventType.ADMIN_ACTION,
      severity: SecuritySeverity.HIGH,
      source: 'automated_response_system',
      details: {
        original_event: event.id,
        actions_taken: actions,
        reason: 'Automated response to critical threat'
      },
      ipAddress: 'system'
    });
  }
  
  /**
   * Calculate threat score for an event
   */
  private calculateThreatScore(event: SecurityEvent): number {
    let score = 0;
    
    // Base score by event type
    const typeScores: Record<SecurityEventType, number> = {
      [SecurityEventType.LOGIN_FAILED]: 2,
      [SecurityEventType.LOGIN_SUCCESS]: 0,
      [SecurityEventType.LOGIN_BLOCKED]: 8,
      [SecurityEventType.ACCOUNT_LOCKED]: 8,
      [SecurityEventType.PASSWORD_CHANGED]: 3,
      [SecurityEventType.UNAUTHORIZED_ACCESS]: 7,
      [SecurityEventType.RATE_LIMIT_EXCEEDED]: 6,
      [SecurityEventType.RATE_LIMIT_BLOCKED]: 7,
      [SecurityEventType.SUSPICIOUS_ACTIVITY]: 5,
      [SecurityEventType.BRUTE_FORCE_DETECTED]: 9,
      [SecurityEventType.IP_BLOCKED]: 7,
      [SecurityEventType.CSRF_VIOLATION]: 4,
      [SecurityEventType.XSS_ATTEMPT]: 8,
      [SecurityEventType.SQL_INJECTION_ATTEMPT]: 9,
      [SecurityEventType.INJECTION_ATTEMPT]: 8,
      [SecurityEventType.VULNERABILITY_DETECTED]: 7,
      [SecurityEventType.INVALID_INPUT]: 3,
      [SecurityEventType.SENSITIVE_DATA_ACCESS]: 6,
      [SecurityEventType.FILE_ACCESS_VIOLATION]: 6,
      [SecurityEventType.ADMIN_ACTION]: 4,
      [SecurityEventType.SESSION_HIJACK_ATTEMPT]: 10,
      [SecurityEventType.API_ABUSE]: 7,
      [SecurityEventType.MALICIOUS_REQUEST]: 8
    };
    
    score += typeScores[event.type] || 1;
    
    // Severity multiplier
    const severityMultipliers = {
      [SecuritySeverity.CRITICAL]: 2.0,
      [SecuritySeverity.HIGH]: 1.5,
      [SecuritySeverity.MEDIUM]: 1.0,
      [SecuritySeverity.LOW]: 0.7,
      [SecuritySeverity.INFO]: 0.5
    };
    
    score *= severityMultipliers[event.severity];
    
    // Source reputation (if known bad IP)
    if (event.details.is_known_threat) {
      score += 3;
    }
    
    // Frequency factor (recent similar events from same IP)
    const recentEvents = this.eventQueue.filter(e => 
      e.ipAddress === event.ipAddress && 
      e.timestamp > new Date(Date.now() - 5 * 60 * 1000) // Last 5 minutes
    );
    
    if (recentEvents.length > 5) {
      score += Math.min(recentEvents.length * 0.5, 3); // Cap at +3
    }
    
    return Math.min(Math.round(score), 10); // Cap at 10
  }
  
  /**
   * Detect threat patterns across multiple events
   */
  private async detectThreatPatterns(event: SecurityEvent): Promise<void> {
    const ip = event.ipAddress;
    const recentWindow = 10 * 60 * 1000; // 10 minutes
    const now = Date.now();
    
    const recentEvents = this.eventQueue.filter(e => 
      e.ipAddress === ip && 
      now - e.timestamp.getTime() < recentWindow
    );
    
    // Detect brute force patterns
    const loginFailures = recentEvents.filter(e => 
      e.type === SecurityEventType.LOGIN_FAILED
    );
    
    if (loginFailures.length >= 5) {
      await this.logSecurityEvent({
        type: SecurityEventType.BRUTE_FORCE_DETECTED,
        severity: SecuritySeverity.CRITICAL,
        source: 'threat_pattern_detector',
        details: {
          pattern: 'brute_force_login',
          failure_count: loginFailures.length,
          time_window: '10_minutes'
        },
        ipAddress: ip
      });
    }
    
    // Detect scanning patterns
    const accessDenied = recentEvents.filter(e => 
      e.type === SecurityEventType.UNAUTHORIZED_ACCESS
    );
    
    if (accessDenied.length >= 10) {
      await this.logSecurityEvent({
        type: SecurityEventType.SUSPICIOUS_ACTIVITY,
        severity: SecuritySeverity.HIGH,
        source: 'threat_pattern_detector',
        details: {
          pattern: 'resource_scanning',
          denied_requests: accessDenied.length,
          time_window: '10_minutes'
        },
        ipAddress: ip
      });
    }
  }
  
  /**
   * Initialize threat detection patterns
   */
  private initializeThreatPatterns(): void {
    // SQL Injection patterns
    this.threatPatterns.set('sql_injection', {
      name: 'SQL Injection',
      patterns: [
        /union.*select/i,
        /drop.*table/i,
        /1=1/i,
        /or.*1.*=/i,
        /';.*--/i
      ],
      severity: SecuritySeverity.CRITICAL
    });
    
    // XSS patterns
    this.threatPatterns.set('xss', {
      name: 'Cross-Site Scripting',
      patterns: [
        /<script/i,
        /javascript:/i,
        /onload=/i,
        /onerror=/i,
        /eval\(/i
      ],
      severity: SecuritySeverity.HIGH
    });
    
    // Path traversal patterns
    this.threatPatterns.set('path_traversal', {
      name: 'Path Traversal',
      patterns: [
        /\.\.\//, 
        /\.\.\\/,
        /etc\/passwd/,
        /windows\/system32/i
      ],
      severity: SecuritySeverity.HIGH
    });
  }
  
  /**
   * Initialize alert thresholds for different event types
   */
  private initializeAlertThresholds(): void {
    this.alertThresholds.set(SecurityEventType.LOGIN_FAILED, {
      count: 5,
      timeWindow: 10 * 60 * 1000, // 10 minutes
      severity: SecuritySeverity.HIGH
    });
    
    this.alertThresholds.set(SecurityEventType.RATE_LIMIT_EXCEEDED, {
      count: 3,
      timeWindow: 5 * 60 * 1000, // 5 minutes
      severity: SecuritySeverity.MEDIUM
    });
    
    this.alertThresholds.set(SecurityEventType.CSRF_VIOLATION, {
      count: 10,
      timeWindow: 30 * 60 * 1000, // 30 minutes
      severity: SecuritySeverity.LOW
    });
  }
  
  /**
   * Start the event processing loop
   */
  private startEventProcessor(): void {
    // Process event queue every 30 seconds
    setInterval(() => {
      this.processEventQueue();
    }, 30000);
    
    // Clean up old events every 5 minutes
    setInterval(() => {
      this.cleanupOldEvents();
    }, 5 * 60 * 1000);
  }
  
  /**
   * Process accumulated events for patterns and alerts
   */
  private processEventQueue(): void {
    // This method would typically:
    // 1. Aggregate events for trend analysis
    // 2. Generate periodic security reports
    // 3. Update threat intelligence
    // 4. Optimize detection patterns based on false positives
    
    if (process.env.NODE_ENV === 'development' && this.eventQueue.length > 0) {
      console.log(`📊 Processed ${this.eventQueue.length} security events`);
    }
  }
  
  /**
   * Clean up old events to prevent memory leaks
   */
  private cleanupOldEvents(): void {
    const cutoff = Date.now() - 60 * 60 * 1000; // 1 hour
    const initialCount = this.eventQueue.length;
    
    this.eventQueue = this.eventQueue.filter(event => 
      event.timestamp.getTime() > cutoff
    );
    
    if (process.env.NODE_ENV === 'development' && initialCount !== this.eventQueue.length) {
      console.log(`🧹 Cleaned up ${initialCount - this.eventQueue.length} old security events`);
    }
  }
  
  /**
   * Trigger standard security alert
   */
  private async triggerAlert(event: SecurityEvent): Promise<void> {
    // Implementation will be added in alert management system
    console.warn(`🚨 Security Alert: ${event.type} - ${event.severity}`);
  }
  
  /**
   * Trigger critical security alert with immediate notification
   */
  private async triggerCriticalAlert(event: SecurityEvent): Promise<void> {
    // Implementation will be added in alert management system
    console.error(`🚨🚨 CRITICAL Security Alert: ${event.type} from ${event.ipAddress}`);
  }
  
  /**
   * Block an IP address
   */
  private async blockIPAddress(ipAddress: string, reason: string): Promise<void> {
    // This would integrate with the IP security manager
    console.warn(`🚫 Blocking IP ${ipAddress}: ${reason}`);
  }
  
  /**
   * Terminate a user session
   */
  private async terminateSession(sessionId: string): Promise<void> {
    // This would integrate with session management
    console.warn(`🔒 Terminating session ${sessionId}`);
  }
  
  /**
   * Get security metrics for monitoring dashboard
   */
  getSecurityMetrics(): SecurityMetrics {
    const now = Date.now();
    const last24Hours = this.eventQueue.filter(e => 
      now - e.timestamp.getTime() < 24 * 60 * 60 * 1000
    );
    
    const last1Hour = this.eventQueue.filter(e => 
      now - e.timestamp.getTime() < 60 * 60 * 1000
    );
    
    // Count events by severity
    const severityCounts = last24Hours.reduce((acc, event) => {
      acc[event.severity] = (acc[event.severity] || 0) + 1;
      return acc;
    }, {} as Record<SecuritySeverity, number>);
    
    // Count events by type
    const typeCounts = last24Hours.reduce((acc, event) => {
      acc[event.type] = (acc[event.type] || 0) + 1;
      return acc;
    }, {} as Record<SecurityEventType, number>);
    
    // Top threat IPs
    const ipCounts = last24Hours.reduce((acc, event) => {
      acc[event.ipAddress] = (acc[event.ipAddress] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const topThreatIPs = Object.entries(ipCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([ip, count]) => ({ ip, eventCount: count }));
    
    return {
      totalEvents24h: last24Hours.length,
      totalEvents1h: last1Hour.length,
      severityCounts,
      typeCounts,
      topThreatIPs,
      threatScore: this.calculateOverallThreatLevel(last1Hour),
      timestamp: new Date()
    };
  }
  
  /**
   * Calculate overall threat level
   */
  private calculateOverallThreatLevel(events: SecurityEvent[]): number {
    if (events.length === 0) return 0;
    
    const avgThreatScore = events
      .filter(e => e.threat_score !== undefined)
      .reduce((sum, e) => sum + (e.threat_score || 0), 0) / events.length;
    
    // Factor in event frequency
    const eventFrequency = events.length / 60; // Events per minute
    const frequencyBonus = Math.min(eventFrequency * 0.5, 2); // Cap at +2
    
    return Math.min(Math.round(avgThreatScore + frequencyBonus), 10);
  }
}

// Interfaces for type safety
interface ThreatPattern {
  name: string;
  patterns: RegExp[];
  severity: SecuritySeverity;
}

interface AlertThreshold {
  count: number;
  timeWindow: number;
  severity: SecuritySeverity;
}

export interface SecurityMetrics {
  totalEvents24h: number;
  totalEvents1h: number;
  severityCounts: Record<SecuritySeverity, number>;
  typeCounts: Record<SecurityEventType, number>;
  topThreatIPs: Array<{ ip: string; eventCount: number }>;
  threatScore: number;
  timestamp: Date;
}

// Singleton instance
export const securityMonitor = SecurityEventMonitor.getInstance();

// Utility functions for easy logging
export const logEvent = async (
  type: SecurityEventType,
  severity: SecuritySeverity,
  details: Record<string, any>,
  request?: NextRequest
) => {
  await securityMonitor.logSecurityEvent({
    type,
    severity,
    source: 'application',
    details,
    ipAddress: request?.ip || request?.headers.get('x-forwarded-for') || 'unknown',
    userAgent: request?.headers.get('user-agent') || undefined,
    requestId: request?.headers.get('x-request-id') || undefined
  });
};

export default securityMonitor;
