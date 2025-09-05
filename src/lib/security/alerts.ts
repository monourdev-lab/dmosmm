import { SecurityEvent, SecurityEventType, SecuritySeverity } from './monitoring';
import { SecurityIncident, IncidentSeverity } from './incident-response';

/**
 * Alert Management System for DMOSMM
 * Handles multi-channel alerting with severity-based escalation and throttling
 */

export interface Alert {
  id: string;
  timestamp: Date;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  source: AlertSource;
  metadata: AlertMetadata;
  channels: AlertChannel[];
  status: AlertStatus;
  escalationLevel: number;
  nextEscalation?: Date;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolvedBy?: string;
  resolvedAt?: Date;
}

export enum AlertType {
  SECURITY_INCIDENT = 'security_incident',
  SYSTEM_HEALTH = 'system_health',
  THRESHOLD_BREACH = 'threshold_breach',
  COMPLIANCE_VIOLATION = 'compliance_violation',
  PERFORMANCE_DEGRADATION = 'performance_degradation',
  MAINTENANCE_REQUIRED = 'maintenance_required',
  INTEGRATION_FAILURE = 'integration_failure',
  DATA_ANOMALY = 'data_anomaly'
}

export enum AlertSeverity {
  CRITICAL = 'critical',
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low',
  INFO = 'info'
}

export enum AlertStatus {
  NEW = 'new',
  ACKNOWLEDGED = 'acknowledged',
  IN_PROGRESS = 'in_progress',
  ESCALATED = 'escalated',
  RESOLVED = 'resolved',
  SUPPRESSED = 'suppressed'
}

export interface AlertSource {
  system: string;
  component: string;
  event_id?: string;
  incident_id?: string;
}

export interface AlertMetadata {
  affected_systems: string[];
  affected_users?: number;
  estimated_impact: string;
  remediation_steps: string[];
  related_alerts: string[];
  compliance_frameworks: string[];
  threat_indicators: ThreatIndicator[];
}

export interface ThreatIndicator {
  type: string;
  value: string;
  confidence: number;
  source: string;
}

export interface AlertChannel {
  type: ChannelType;
  target: string;
  priority: number;
  status: DeliveryStatus;
  attempts: number;
  lastAttempt?: Date;
  delivered?: Date;
  error?: string;
}

export enum ChannelType {
  EMAIL = 'email',
  SMS = 'sms',
  SLACK = 'slack',
  WEBHOOK = 'webhook',
  PUSH_NOTIFICATION = 'push_notification',
  DASHBOARD = 'dashboard',
  PHONE_CALL = 'phone_call'
}

export enum DeliveryStatus {
  PENDING = 'pending',
  SENT = 'sent',
  DELIVERED = 'delivered',
  FAILED = 'failed',
  THROTTLED = 'throttled'
}

export interface EscalationPolicy {
  levels: EscalationLevel[];
  maxEscalations: number;
  escalationDelay: number; // minutes
  autoResolve: boolean;
  autoResolveDelay?: number; // minutes
}

export interface EscalationLevel {
  level: number;
  channels: ChannelType[];
  recipients: string[];
  requireAcknowledgment: boolean;
  timeout: number; // minutes
}

/**
 * Alert Manager
 * Central system for managing alerts, notifications, and escalations
 */
export class AlertManager {
  private static instance: AlertManager;
  private activeAlerts: Map<string, Alert> = new Map();
  private throttleCache: Map<string, ThrottleEntry> = new Map();
  private notificationProviders: Map<ChannelType, NotificationProvider> = new Map();
  
  private constructor() {
    this.initializeNotificationProviders();
    this.startAlertProcessor();
  }
  
  public static getInstance(): AlertManager {
    if (!AlertManager.instance) {
      AlertManager.instance = new AlertManager();
    }
    return AlertManager.instance;
  }
  
  /**
   * Create a new alert
   */
  async createAlert(
    type: AlertType,
    severity: AlertSeverity,
    title: string,
    message: string,
    source: AlertSource,
    metadata: Partial<AlertMetadata> = {}
  ): Promise<Alert> {
    const alert: Alert = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      type,
      severity,
      title,
      message,
      source,
      metadata: {
        affected_systems: [],
        estimated_impact: 'unknown',
        remediation_steps: [],
        related_alerts: [],
        compliance_frameworks: [],
        threat_indicators: [],
        ...metadata
      },
      channels: [],
      status: AlertStatus.NEW,
      escalationLevel: 0
    };
    
    // Check if alert should be throttled
    if (await this.shouldThrottleAlert(alert)) {
      alert.status = AlertStatus.SUPPRESSED;
      console.log(`🔇 Alert throttled: ${alert.title}`);
      return alert;
    }
    
    // Store alert
    this.activeAlerts.set(alert.id, alert);
    
    // Add default notification channels based on severity
    this.addDefaultChannels(alert);
    
    // Send initial notifications
    await this.sendNotifications(alert);
    
    // Schedule escalation if needed
    await this.scheduleEscalation(alert);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🚨 Alert Created [${severity.toUpperCase()}]: ${title}`, {
        id: alert.id,
        type,
        source: source.system
      });
    }
    
    return alert;
  }
  
  /**
   * Create alert from security event
   */
  async createAlertFromEvent(event: SecurityEvent): Promise<Alert | null> {
    // Map security event types to alert types
    const eventToAlertMap: Partial<Record<SecurityEventType, AlertType>> = {
      [SecurityEventType.LOGIN_SUCCESS]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.LOGIN_FAILED]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.LOGIN_BLOCKED]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.ACCOUNT_LOCKED]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.PASSWORD_CHANGED]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.UNAUTHORIZED_ACCESS]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.RATE_LIMIT_EXCEEDED]: AlertType.THRESHOLD_BREACH,
      [SecurityEventType.RATE_LIMIT_BLOCKED]: AlertType.THRESHOLD_BREACH,
      [SecurityEventType.SUSPICIOUS_ACTIVITY]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.BRUTE_FORCE_DETECTED]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.IP_BLOCKED]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.CSRF_VIOLATION]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.XSS_ATTEMPT]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.SQL_INJECTION_ATTEMPT]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.SENSITIVE_DATA_ACCESS]: AlertType.COMPLIANCE_VIOLATION,
      [SecurityEventType.FILE_ACCESS_VIOLATION]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.ADMIN_ACTION]: AlertType.SYSTEM_HEALTH,
      [SecurityEventType.SESSION_HIJACK_ATTEMPT]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.API_ABUSE]: AlertType.SECURITY_INCIDENT,
      [SecurityEventType.MALICIOUS_REQUEST]: AlertType.SECURITY_INCIDENT
    };
    
    // Map security severity to alert severity
    const severityMap: Record<SecuritySeverity, AlertSeverity> = {
      [SecuritySeverity.CRITICAL]: AlertSeverity.CRITICAL,
      [SecuritySeverity.HIGH]: AlertSeverity.HIGH,
      [SecuritySeverity.MEDIUM]: AlertSeverity.MEDIUM,
      [SecuritySeverity.LOW]: AlertSeverity.LOW,
      [SecuritySeverity.INFO]: AlertSeverity.LOW  // Map INFO to LOW
    };
    
    const alertType = eventToAlertMap[event.type];
    const alertSeverity = severityMap[event.severity];
    
    if (!alertType) return null;
    
    return await this.createAlert(
      alertType,
      alertSeverity,
      this.generateAlertTitle(event),
      this.generateAlertMessage(event),
      {
        system: 'security_monitor',
        component: event.source,
        event_id: event.id
      },
      {
        affected_systems: event.target ? [event.target] : ['web_application'],
        threat_indicators: event.details.threat_score ? [
          {
            type: 'threat_score',
            value: event.details.threat_score.toString(),
            confidence: Math.min(event.details.threat_score * 10, 100),
            source: event.source
          }
        ] : []
      }
    );
  }
  
  /**
   * Create alert from security incident
   */
  async createAlertFromIncident(incident: SecurityIncident): Promise<Alert> {
    // Map incident severity to alert severity
    const severityMap: Record<IncidentSeverity, AlertSeverity> = {
      [IncidentSeverity.CRITICAL]: AlertSeverity.CRITICAL,
      [IncidentSeverity.HIGH]: AlertSeverity.HIGH,
      [IncidentSeverity.MEDIUM]: AlertSeverity.MEDIUM,
      [IncidentSeverity.LOW]: AlertSeverity.LOW
    };
    
    return await this.createAlert(
      AlertType.SECURITY_INCIDENT,
      severityMap[incident.severity],
      `Security Incident: ${incident.title}`,
      incident.description,
      {
        system: 'incident_response',
        component: 'incident_manager',
        incident_id: incident.id
      },
      {
        affected_systems: incident.affectedSystems,
        affected_users: incident.estimatedImpact.affectedUsers,
        estimated_impact: `${incident.estimatedImpact.estimatedCost} USD`,
        remediation_steps: incident.forensicData.timeline.map(t => `${t.event}: ${t.source}`),
        compliance_frameworks: incident.estimatedImpact.complianceImpact
      }
    );
  }
  
  /**
   * Add default notification channels based on alert severity
   */
  private addDefaultChannels(alert: Alert): void {
    const channels: AlertChannel[] = [];
    
    switch (alert.severity) {
      case AlertSeverity.CRITICAL:
        channels.push(
          {
            type: ChannelType.EMAIL,
            target: 'security-team@company.com',
            priority: 1,
            status: DeliveryStatus.PENDING,
            attempts: 0
          },
          {
            type: ChannelType.SMS,
            target: '+1234567890',
            priority: 1,
            status: DeliveryStatus.PENDING,
            attempts: 0
          },
          {
            type: ChannelType.SLACK,
            target: '#security-critical',
            priority: 1,
            status: DeliveryStatus.PENDING,
            attempts: 0
          }
        );
        break;
        
      case AlertSeverity.HIGH:
        channels.push(
          {
            type: ChannelType.EMAIL,
            target: 'security-team@company.com',
            priority: 2,
            status: DeliveryStatus.PENDING,
            attempts: 0
          },
          {
            type: ChannelType.SLACK,
            target: '#security-alerts',
            priority: 2,
            status: DeliveryStatus.PENDING,
            attempts: 0
          }
        );
        break;
        
      case AlertSeverity.MEDIUM:
        channels.push(
          {
            type: ChannelType.EMAIL,
            target: 'security-team@company.com',
            priority: 3,
            status: DeliveryStatus.PENDING,
            attempts: 0
          },
          {
            type: ChannelType.DASHBOARD,
            target: 'security-dashboard',
            priority: 3,
            status: DeliveryStatus.PENDING,
            attempts: 0
          }
        );
        break;
        
      default:
        channels.push(
          {
            type: ChannelType.DASHBOARD,
            target: 'security-dashboard',
            priority: 4,
            status: DeliveryStatus.PENDING,
            attempts: 0
          }
        );
        break;
    }
    
    alert.channels = channels;
  }
  
  /**
   * Send notifications through configured channels
   */
  private async sendNotifications(alert: Alert): Promise<void> {
    const channels = alert.channels.filter(c => c.status === DeliveryStatus.PENDING);
    
    for (const channel of channels) {
      try {
        const provider = this.notificationProviders.get(channel.type);
        if (!provider) {
          channel.status = DeliveryStatus.FAILED;
          channel.error = `No provider configured for ${channel.type}`;
          continue;
        }
        
        channel.attempts++;
        channel.lastAttempt = new Date();
        
        const result = await provider.sendNotification(alert, channel);
        
        if (result.success) {
          channel.status = DeliveryStatus.SENT;
          channel.delivered = new Date();
        } else {
          channel.status = DeliveryStatus.FAILED;
          channel.error = result.error;
        }
      } catch (error) {
        channel.status = DeliveryStatus.FAILED;
        channel.error = error instanceof Error ? error.message : 'Unknown error';
      }
    }
  }
  
  /**
   * Schedule alert escalation
   */
  private async scheduleEscalation(alert: Alert): Promise<void> {
    // Only escalate critical and high severity alerts
    if (alert.severity === AlertSeverity.CRITICAL || alert.severity === AlertSeverity.HIGH) {
      const escalationDelay = alert.severity === AlertSeverity.CRITICAL ? 5 : 15; // minutes
      
      setTimeout(async () => {
        await this.escalateAlert(alert.id);
      }, escalationDelay * 60 * 1000);
    }
  }
  
  /**
   * Escalate an alert to the next level
   */
  async escalateAlert(alertId: string): Promise<void> {
    const alert = this.activeAlerts.get(alertId);
    if (!alert || alert.status === AlertStatus.RESOLVED || alert.status === AlertStatus.ACKNOWLEDGED) {
      return;
    }
    
    alert.escalationLevel++;
    alert.status = AlertStatus.ESCALATED;
    
    // Add escalation channels
    const escalationChannels: AlertChannel[] = [];
    
    if (alert.escalationLevel === 1) {
      // First escalation - notify team leads
      escalationChannels.push(
        {
          type: ChannelType.EMAIL,
          target: 'security-lead@company.com',
          priority: alert.escalationLevel,
          status: DeliveryStatus.PENDING,
          attempts: 0
        },
        {
          type: ChannelType.SMS,
          target: '+1234567891',
          priority: alert.escalationLevel,
          status: DeliveryStatus.PENDING,
          attempts: 0
        }
      );
    } else if (alert.escalationLevel === 2) {
      // Second escalation - notify executives
      escalationChannels.push(
        {
          type: ChannelType.PHONE_CALL,
          target: '+1234567892',
          priority: alert.escalationLevel,
          status: DeliveryStatus.PENDING,
          attempts: 0
        },
        {
          type: ChannelType.EMAIL,
          target: 'ciso@company.com',
          priority: alert.escalationLevel,
          status: DeliveryStatus.PENDING,
          attempts: 0
        }
      );
    }
    
    alert.channels.push(...escalationChannels);
    
    // Send escalated notifications
    await this.sendNotifications(alert);
    
    // Schedule next escalation (max 3 levels)
    if (alert.escalationLevel < 3) {
      setTimeout(async () => {
        await this.escalateAlert(alertId);
      }, 10 * 60 * 1000); // 10 minutes
    }
    
    console.warn(`📈 Alert escalated to level ${alert.escalationLevel}: ${alert.title}`);
  }
  
  /**
   * Acknowledge an alert
   */
  async acknowledgeAlert(alertId: string, acknowledgedBy: string): Promise<boolean> {
    const alert = this.activeAlerts.get(alertId);
    if (!alert) return false;
    
    alert.status = AlertStatus.ACKNOWLEDGED;
    alert.acknowledgedBy = acknowledgedBy;
    alert.acknowledgedAt = new Date();
    
    console.log(`✅ Alert acknowledged by ${acknowledgedBy}: ${alert.title}`);
    return true;
  }
  
  /**
   * Resolve an alert
   */
  async resolveAlert(alertId: string, resolvedBy: string, resolution?: string): Promise<boolean> {
    const alert = this.activeAlerts.get(alertId);
    if (!alert) return false;
    
    alert.status = AlertStatus.RESOLVED;
    alert.resolvedBy = resolvedBy;
    alert.resolvedAt = new Date();
    
    if (resolution) {
      alert.metadata.remediation_steps.push(`Resolved: ${resolution}`);
    }
    
    console.log(`✅ Alert resolved by ${resolvedBy}: ${alert.title}`);
    return true;
  }
  
  /**
   * Check if alert should be throttled
   */
  private async shouldThrottleAlert(alert: Alert): Promise<boolean> {
    const throttleKey = `${alert.type}_${alert.source.system}_${alert.source.component}`;
    const now = Date.now();
    
    const throttleEntry = this.throttleCache.get(throttleKey);
    
    if (!throttleEntry) {
      // First alert of this type, create throttle entry
      this.throttleCache.set(throttleKey, {
        count: 1,
        firstAlert: now,
        lastAlert: now
      });
      return false;
    }
    
    // Check if we're within the throttle window
    const windowMs = 5 * 60 * 1000; // 5 minutes
    if (now - throttleEntry.firstAlert > windowMs) {
      // Reset throttle window
      this.throttleCache.set(throttleKey, {
        count: 1,
        firstAlert: now,
        lastAlert: now
      });
      return false;
    }
    
    // Increment count and check throttle limits
    throttleEntry.count++;
    throttleEntry.lastAlert = now;
    
    const maxAlertsPerWindow = this.getThrottleLimitForSeverity(alert.severity);
    
    if (throttleEntry.count > maxAlertsPerWindow) {
      return true; // Throttle the alert
    }
    
    return false;
  }
  
  /**
   * Get throttle limit based on severity
   */
  private getThrottleLimitForSeverity(severity: AlertSeverity): number {
    const limits = {
      [AlertSeverity.CRITICAL]: 10, // Allow more critical alerts
      [AlertSeverity.HIGH]: 8,
      [AlertSeverity.MEDIUM]: 5,
      [AlertSeverity.LOW]: 3,
      [AlertSeverity.INFO]: 2
    };
    
    return limits[severity] || 5;
  }
  
  /**
   * Generate alert title from security event
   */
  private generateAlertTitle(event: SecurityEvent): string {
    const titleMap: Partial<Record<SecurityEventType, string>> = {
      [SecurityEventType.LOGIN_SUCCESS]: 'Successful Login',
      [SecurityEventType.LOGIN_FAILED]: 'Failed Login Attempt',
      [SecurityEventType.LOGIN_BLOCKED]: 'Login Blocked',
      [SecurityEventType.ACCOUNT_LOCKED]: 'Account Locked',
      [SecurityEventType.PASSWORD_CHANGED]: 'Password Changed',
      [SecurityEventType.UNAUTHORIZED_ACCESS]: 'Unauthorized Access Attempt',
      [SecurityEventType.RATE_LIMIT_EXCEEDED]: 'Rate Limit Exceeded',
      [SecurityEventType.RATE_LIMIT_BLOCKED]: 'Request Blocked by Rate Limit',
      [SecurityEventType.SUSPICIOUS_ACTIVITY]: 'Suspicious Activity Detected',
      [SecurityEventType.BRUTE_FORCE_DETECTED]: 'Brute Force Attack Detected',
      [SecurityEventType.IP_BLOCKED]: 'IP Address Blocked',
      [SecurityEventType.CSRF_VIOLATION]: 'CSRF Token Violation',
      [SecurityEventType.XSS_ATTEMPT]: 'Cross-Site Scripting Attempt',
      [SecurityEventType.SQL_INJECTION_ATTEMPT]: 'SQL Injection Attempt',
      [SecurityEventType.SENSITIVE_DATA_ACCESS]: 'Sensitive Data Access',
      [SecurityEventType.FILE_ACCESS_VIOLATION]: 'File Access Violation',
      [SecurityEventType.ADMIN_ACTION]: 'Administrative Action',
      [SecurityEventType.SESSION_HIJACK_ATTEMPT]: 'Session Hijacking Attempt',
      [SecurityEventType.API_ABUSE]: 'API Abuse Detected',
      [SecurityEventType.MALICIOUS_REQUEST]: 'Malicious Request Detected'
    };
    
    return titleMap[event.type] || `Security Event: ${event.type}`;
  }
  
  /**
   * Generate alert message from security event
   */
  private generateAlertMessage(event: SecurityEvent): string {
    const base = `Security event detected from ${event.ipAddress} at ${event.timestamp.toISOString()}`;
    const details = Object.entries(event.details)
      .map(([key, value]) => `${key}: ${value}`)
      .join(', ');
    
    return details ? `${base}. Details: ${details}` : base;
  }
  
  /**
   * Initialize notification providers
   */
  private initializeNotificationProviders(): void {
    // Email provider
    this.notificationProviders.set(ChannelType.EMAIL, {
      sendNotification: async (alert: Alert, channel: AlertChannel) => {
        // In a real implementation, this would use an email service like SendGrid, SES, etc.
        console.log(`📧 Email notification sent to ${channel.target} for alert: ${alert.title}`);
        return { success: true };
      }
    });
    
    // SMS provider
    this.notificationProviders.set(ChannelType.SMS, {
      sendNotification: async (alert: Alert, channel: AlertChannel) => {
        // In a real implementation, this would use SMS service like Twilio, AWS SNS, etc.
        console.log(`📱 SMS notification sent to ${channel.target} for alert: ${alert.title}`);
        return { success: true };
      }
    });
    
    // Slack provider
    this.notificationProviders.set(ChannelType.SLACK, {
      sendNotification: async (alert: Alert, channel: AlertChannel) => {
        // In a real implementation, this would use Slack Webhook API
        console.log(`💬 Slack notification sent to ${channel.target} for alert: ${alert.title}`);
        return { success: true };
      }
    });
    
    // Webhook provider
    this.notificationProviders.set(ChannelType.WEBHOOK, {
      sendNotification: async (alert: Alert, channel: AlertChannel) => {
        // In a real implementation, this would make HTTP POST requests
        console.log(`🔗 Webhook notification sent to ${channel.target} for alert: ${alert.title}`);
        return { success: true };
      }
    });
    
    // Dashboard provider (in-app notifications)
    this.notificationProviders.set(ChannelType.DASHBOARD, {
      sendNotification: async (alert: Alert, channel: AlertChannel) => {
        console.log(`🖥️ Dashboard notification created for alert: ${alert.title}`);
        return { success: true };
      }
    });
    
    // Phone call provider
    this.notificationProviders.set(ChannelType.PHONE_CALL, {
      sendNotification: async (alert: Alert, channel: AlertChannel) => {
        // In a real implementation, this would use voice call service
        console.log(`📞 Phone call initiated to ${channel.target} for alert: ${alert.title}`);
        return { success: true };
      }
    });
  }
  
  /**
   * Start alert processing background tasks
   */
  private startAlertProcessor(): void {
    // Process alert escalations every minute
    setInterval(() => {
      this.processEscalations();
    }, 60000);
    
    // Clean up old throttle entries every 10 minutes
    setInterval(() => {
      this.cleanupThrottleCache();
    }, 10 * 60 * 1000);
    
    // Auto-resolve low priority alerts after 24 hours
    setInterval(() => {
      this.processAutoResolve();
    }, 60 * 60 * 1000); // Every hour
  }
  
  /**
   * Process pending escalations
   */
  private processEscalations(): void {
    for (const alert of Array.from(this.activeAlerts.values())) {
      if (alert.status === AlertStatus.ESCALATED && alert.escalationLevel < 3) {
        // Continue monitoring escalated alerts
        console.log(`⚠️ Alert ${alert.id} is at escalation level ${alert.escalationLevel}`);
      }
    }
  }
  
  /**
   * Clean up old throttle cache entries
   */
  private cleanupThrottleCache(): void {
    const now = Date.now();
    const maxAge = 60 * 60 * 1000; // 1 hour
    
    for (const [key, entry] of Array.from(this.throttleCache.entries())) {
      if (now - entry.lastAlert > maxAge) {
        this.throttleCache.delete(key);
      }
    }
  }
  
  /**
   * Process auto-resolve policies
   */
  private processAutoResolve(): void {
    const now = Date.now();
    const autoResolveAge = 24 * 60 * 60 * 1000; // 24 hours
    
    for (const alert of Array.from(this.activeAlerts.values())) {
      if ((alert.severity === AlertSeverity.LOW || alert.severity === AlertSeverity.INFO) &&
          alert.status === AlertStatus.NEW &&
          now - alert.timestamp.getTime() > autoResolveAge) {
        this.resolveAlert(alert.id, 'system', 'Auto-resolved after 24 hours');
      }
    }
  }
  
  /**
   * Get active alerts
   */
  getActiveAlerts(): Alert[] {
    return Array.from(this.activeAlerts.values())
      .filter(alert => alert.status !== AlertStatus.RESOLVED)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }
  
  /**
   * Get alert by ID
   */
  getAlert(id: string): Alert | undefined {
    return this.activeAlerts.get(id);
  }
  
  /**
   * Get alert statistics
   */
  getAlertStatistics(): AlertStatistics {
    const alerts = Array.from(this.activeAlerts.values());
    const now = Date.now();
    const last24Hours = alerts.filter(a => now - a.timestamp.getTime() < 24 * 60 * 60 * 1000);
    
    return {
      total: alerts.length,
      active: alerts.filter(a => a.status !== AlertStatus.RESOLVED).length,
      critical: alerts.filter(a => a.severity === AlertSeverity.CRITICAL).length,
      acknowledged: alerts.filter(a => a.status === AlertStatus.ACKNOWLEDGED).length,
      escalated: alerts.filter(a => a.status === AlertStatus.ESCALATED).length,
      last24h: last24Hours.length,
      avgResolutionTime: this.calculateAverageResolutionTime(alerts),
      topAlertTypes: this.getTopAlertTypes(last24Hours)
    };
  }
  
  private calculateAverageResolutionTime(alerts: Alert[]): number {
    const resolvedAlerts = alerts.filter(a => a.resolvedAt);
    if (resolvedAlerts.length === 0) return 0;
    
    const totalTime = resolvedAlerts.reduce((sum, alert) => {
      return sum + (alert.resolvedAt!.getTime() - alert.timestamp.getTime());
    }, 0);
    
    return totalTime / resolvedAlerts.length / (60 * 1000); // Return in minutes
  }
  
  private getTopAlertTypes(alerts: Alert[]): Array<{ type: AlertType; count: number }> {
    const typeCounts = alerts.reduce((acc, alert) => {
      acc[alert.type] = (acc[alert.type] || 0) + 1;
      return acc;
    }, {} as Record<AlertType, number>);
    
    return Object.entries(typeCounts)
      .map(([type, count]) => ({ type: type as AlertType, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }
}

// Supporting interfaces
interface ThrottleEntry {
  count: number;
  firstAlert: number;
  lastAlert: number;
}

interface NotificationProvider {
  sendNotification(alert: Alert, channel: AlertChannel): Promise<{ success: boolean; error?: string }>;
}

interface AlertStatistics {
  total: number;
  active: number;
  critical: number;
  acknowledged: number;
  escalated: number;
  last24h: number;
  avgResolutionTime: number; // in minutes
  topAlertTypes: Array<{ type: AlertType; count: number }>;
}

// Singleton instance
export const alertManager = AlertManager.getInstance();

// Utility functions
export const createAlert = async (
  type: AlertType,
  severity: AlertSeverity,
  title: string,
  message: string,
  source: AlertSource,
  metadata?: Partial<AlertMetadata>
) => {
  return await alertManager.createAlert(type, severity, title, message, source, metadata);
};

export const createAlertFromEvent = async (event: SecurityEvent) => {
  return await alertManager.createAlertFromEvent(event);
};

export default alertManager;
