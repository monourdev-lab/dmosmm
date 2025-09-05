import { NextRequest } from 'next/server';
import { SecurityEvent, SecurityEventType, SecuritySeverity } from './monitoring';
import { SecurityIncident } from './incident-response';

/**
 * Forensic Logging and Audit Trail System for DMOSMM
 * Provides comprehensive forensic capabilities for security investigation
 */

export interface ForensicEntry {
  id: string;
  timestamp: Date;
  type: ForensicEntryType;
  category: ForensicCategory;
  severity: SecuritySeverity;
  source: ForensicSource;
  evidence: EvidenceData;
  metadata: ForensicMetadata;
  chainOfCustody: ChainOfCustodyEntry[];
  tags: string[];
  status: ForensicStatus;
}

export enum ForensicEntryType {
  SECURITY_EVENT = 'security_event',
  INCIDENT_EVIDENCE = 'incident_evidence',
  SYSTEM_LOG = 'system_log',
  USER_ACTIVITY = 'user_activity',
  NETWORK_TRAFFIC = 'network_traffic',
  FILE_ACTIVITY = 'file_activity',
  DATABASE_ACTIVITY = 'database_activity',
  AUTHENTICATION_LOG = 'authentication_log',
  CONFIGURATION_CHANGE = 'configuration_change'
}

export enum ForensicCategory {
  EVIDENCE = 'evidence',
  LOG = 'log',
  ARTIFACT = 'artifact',
  TIMELINE = 'timeline',
  CORRELATION = 'correlation'
}

export enum ForensicStatus {
  ACTIVE = 'active',
  ARCHIVED = 'archived',
  DELETED = 'deleted',
  SEALED = 'sealed'
}

export interface ForensicSource {
  system: string;
  component: string;
  version?: string;
  ipAddress: string;
  userId?: string;
  sessionId?: string;
  processId?: string;
}

export interface EvidenceData {
  content: any;
  contentType: string;
  size: number;
  hash: string;
  encoding?: string;
  compression?: string;
  encrypted: boolean;
}

export interface ForensicMetadata {
  investigation_id?: string;
  incident_id?: string;
  case_number?: string;
  investigator?: string;
  priority: ForensicPriority;
  retention_period: number; // days
  compliance_tags: string[];
  related_entries: string[];
  external_references: ExternalReference[];
}

export enum ForensicPriority {
  CRITICAL = 'critical',
  HIGH = 'high',
  MEDIUM = 'medium',
  LOW = 'low'
}

export interface ExternalReference {
  type: 'url' | 'document' | 'case' | 'ticket';
  reference: string;
  description?: string;
}

export interface ChainOfCustodyEntry {
  timestamp: Date;
  action: CustodyAction;
  actor: string;
  details: string;
  signature?: string;
}

export enum CustodyAction {
  CREATED = 'created',
  ACCESSED = 'accessed',
  MODIFIED = 'modified',
  COPIED = 'copied',
  TRANSFERRED = 'transferred',
  SEALED = 'sealed',
  DELETED = 'deleted'
}

/**
 * Forensic Logger
 * Central system for forensic data collection and management
 */
export class ForensicLogger {
  private static instance: ForensicLogger;
  private forensicEntries: Map<string, ForensicEntry> = new Map();
  private auditTrail: AuditTrailEntry[] = [];
  
  private constructor() {
    this.startRetentionManager();
  }
  
  public static getInstance(): ForensicLogger {
    if (!ForensicLogger.instance) {
      ForensicLogger.instance = new ForensicLogger();
    }
    return ForensicLogger.instance;
  }
  
  /**
   * Log forensic evidence
   */
  async logEvidence(
    type: ForensicEntryType,
    category: ForensicCategory,
    severity: SecuritySeverity,
    source: ForensicSource,
    evidence: any,
    metadata: Partial<ForensicMetadata> = {}
  ): Promise<ForensicEntry> {
    const entry: ForensicEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date(),
      type,
      category,
      severity,
      source,
      evidence: await this.processEvidence(evidence),
      metadata: {
        priority: this.mapSeverityToPriority(severity),
        retention_period: this.getRetentionPeriod(category),
        compliance_tags: [],
        related_entries: [],
        external_references: [],
        ...metadata
      },
      chainOfCustody: [
        {
          timestamp: new Date(),
          action: CustodyAction.CREATED,
          actor: 'forensic_system',
          details: 'Evidence automatically collected by forensic logging system'
        }
      ],
      tags: this.generateTags(type, category, severity, source),
      status: ForensicStatus.ACTIVE
    };
    
    // Store forensic entry
    this.forensicEntries.set(entry.id, entry);
    
    // Add to audit trail
    this.auditTrail.push({
      timestamp: new Date(),
      action: 'forensic_evidence_logged',
      user: 'system',
      resource: entry.id,
      details: {
        type,
        category,
        severity,
        source: source.system
      }
    });
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔍 Forensic Evidence Logged [${severity.toUpperCase()}]: ${type}`, {
        id: entry.id,
        source: source.system,
        size: entry.evidence.size
      });
    }
    
    return entry;
  }
  
  /**
   * Log security event for forensic purposes
   */
  async logSecurityEvent(event: SecurityEvent): Promise<ForensicEntry> {
    return await this.logEvidence(
      ForensicEntryType.SECURITY_EVENT,
      ForensicCategory.LOG,
      event.severity,
      {
        system: event.source,
        component: 'security_monitor',
        ipAddress: event.ipAddress,
        userId: event.userId,
        sessionId: event.sessionId
      },
      {
        event_type: event.type,
        event_details: event.details,
        threat_score: event.threat_score,
        automated_action: event.automated_action
      },
      {
        incident_id: event.details.incident_id,
        compliance_tags: this.getComplianceTags(event.type)
      }
    );
  }
  
  /**
   * Log incident evidence
   */
  async logIncidentEvidence(incident: SecurityIncident): Promise<ForensicEntry[]> {
    const entries: ForensicEntry[] = [];
    
    // Log main incident
    const mainEntry = await this.logEvidence(
      ForensicEntryType.INCIDENT_EVIDENCE,
      ForensicCategory.EVIDENCE,
      this.mapIncidentSeverity(incident.severity),
      {
        system: 'incident_response',
        component: 'incident_manager',
        ipAddress: incident.sourceEvents[0]?.ipAddress || 'unknown'
      },
      {
        incident: {
          title: incident.title,
          description: incident.description,
          category: incident.category,
          affected_systems: incident.affectedSystems,
          estimated_impact: incident.estimatedImpact
        }
      },
      {
        incident_id: incident.id,
        case_number: `INC-${incident.id.substring(0, 8)}`,
        priority: this.mapIncidentSeverityToPriority(incident.severity),
        compliance_tags: incident.estimatedImpact.complianceImpact
      }
    );
    
    entries.push(mainEntry);
    
    // Log forensic timeline
    for (const timelineEntry of incident.forensicData.timeline) {
      const evidenceEntry = await this.logEvidence(
        ForensicEntryType.SYSTEM_LOG,
        ForensicCategory.TIMELINE,
        SecuritySeverity.LOW,
        {
          system: timelineEntry.source,
          component: 'timeline',
          ipAddress: 'system'
        },
        timelineEntry,
        {
          incident_id: incident.id,
          related_entries: [mainEntry.id]
        }
      );
      entries.push(evidenceEntry);
    }
    
    return entries;
  }
  
  /**
   * Log user activity for behavioral analysis
   */
  async logUserActivity(
    userId: string,
    action: string,
    resource: string,
    request?: NextRequest
  ): Promise<ForensicEntry> {
    return await this.logEvidence(
      ForensicEntryType.USER_ACTIVITY,
      ForensicCategory.LOG,
      SecuritySeverity.LOW,
      {
        system: 'user_activity_monitor',
        component: 'activity_tracker',
        ipAddress: request?.ip || request?.headers.get('x-forwarded-for') || 'unknown',
        userId,
        sessionId: request?.headers.get('x-session-id') || undefined
      },
      {
        action,
        resource,
        timestamp: new Date(),
        user_agent: request?.headers.get('user-agent'),
        referrer: request?.headers.get('referer'),
        request_id: request?.headers.get('x-request-id')
      },
      {
        priority: ForensicPriority.LOW,
        retention_period: 90 // 90 days for user activity
      }
    );
  }
  
  /**
   * Process and secure evidence data
   */
  private async processEvidence(evidence: any): Promise<EvidenceData> {
    const content = JSON.stringify(evidence);
    const encoder = new TextEncoder();
    const data = encoder.encode(content);
    
    // Generate hash for integrity
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return {
      content: evidence,
      contentType: 'application/json',
      size: data.length,
      hash,
      encoding: 'utf-8',
      encrypted: false // In production, this should be encrypted
    };
  }
  
  /**
   * Generate relevant tags for forensic entry
   */
  private generateTags(
    type: ForensicEntryType,
    category: ForensicCategory,
    severity: SecuritySeverity,
    source: ForensicSource
  ): string[] {
    const tags: string[] = [];
    
    tags.push(type, category, severity, source.system);
    
    if (source.userId) tags.push(`user:${source.userId}`);
    if (source.component) tags.push(`component:${source.component}`);
    
    // Add time-based tags
    const now = new Date();
    tags.push(
      `year:${now.getFullYear()}`,
      `month:${now.getMonth() + 1}`,
      `day:${now.getDate()}`
    );
    
    return tags;
  }
  
  /**
   * Get compliance tags based on event type
   */
  private getComplianceTags(eventType: SecurityEventType): string[] {
    const complianceMap: Partial<Record<SecurityEventType, string[]>> = {
      [SecurityEventType.SENSITIVE_DATA_ACCESS]: ['GDPR', 'HIPAA'],
      [SecurityEventType.LOGIN_FAILED]: ['SOX'],
      [SecurityEventType.UNAUTHORIZED_ACCESS]: ['SOX', 'ISO27001'],
      [SecurityEventType.API_ABUSE]: ['PCI-DSS'],
      [SecurityEventType.ADMIN_ACTION]: ['SOX'],
      [SecurityEventType.FILE_ACCESS_VIOLATION]: ['GDPR']
    };
    
    return complianceMap[eventType] || [];
  }
  
  /**
   * Get retention period based on category
   */
  private getRetentionPeriod(category: ForensicCategory): number {
    const retentionMap = {
      [ForensicCategory.EVIDENCE]: 2555, // 7 years
      [ForensicCategory.LOG]: 1095,     // 3 years
      [ForensicCategory.ARTIFACT]: 2555, // 7 years
      [ForensicCategory.TIMELINE]: 1095, // 3 years
      [ForensicCategory.CORRELATION]: 365 // 1 year
    };
    
    return retentionMap[category] || 365;
  }
  
  /**
   * Map severity to forensic priority
   */
  private mapSeverityToPriority(severity: SecuritySeverity): ForensicPriority {
    const priorityMap: Record<SecuritySeverity, ForensicPriority> = {
      [SecuritySeverity.CRITICAL]: ForensicPriority.CRITICAL,
      [SecuritySeverity.HIGH]: ForensicPriority.HIGH,
      [SecuritySeverity.MEDIUM]: ForensicPriority.MEDIUM,
      [SecuritySeverity.LOW]: ForensicPriority.LOW,
      [SecuritySeverity.INFO]: ForensicPriority.LOW  // Map INFO to LOW
    };
    
    return priorityMap[severity] || ForensicPriority.LOW;
  }
  
  /**
   * Map incident severity to security severity
   */
  private mapIncidentSeverity(severity: any): SecuritySeverity {
    const severityMap: any = {
      'critical': SecuritySeverity.CRITICAL,
      'high': SecuritySeverity.HIGH,
      'medium': SecuritySeverity.MEDIUM,
      'low': SecuritySeverity.LOW
    };
    
    return severityMap[severity] || SecuritySeverity.MEDIUM;
  }
  
  /**
   * Map incident severity to forensic priority
   */
  private mapIncidentSeverityToPriority(severity: any): ForensicPriority {
    const priorityMap: any = {
      'critical': ForensicPriority.CRITICAL,
      'high': ForensicPriority.HIGH,
      'medium': ForensicPriority.MEDIUM,
      'low': ForensicPriority.LOW
    };
    
    return priorityMap[severity] || ForensicPriority.MEDIUM;
  }
  
  /**
   * Search forensic entries
   */
  searchEntries(criteria: ForensicSearchCriteria): ForensicEntry[] {
    let entries = Array.from(this.forensicEntries.values());
    
    // Filter by date range
    if (criteria.startDate) {
      entries = entries.filter(e => e.timestamp >= criteria.startDate!);
    }
    if (criteria.endDate) {
      entries = entries.filter(e => e.timestamp <= criteria.endDate!);
    }
    
    // Filter by type
    if (criteria.types && criteria.types.length > 0) {
      entries = entries.filter(e => criteria.types!.includes(e.type));
    }
    
    // Filter by severity
    if (criteria.severities && criteria.severities.length > 0) {
      entries = entries.filter(e => criteria.severities!.includes(e.severity));
    }
    
    // Filter by tags
    if (criteria.tags && criteria.tags.length > 0) {
      entries = entries.filter(e => 
        criteria.tags!.some(tag => e.tags.includes(tag))
      );
    }
    
    // Filter by source system
    if (criteria.sourceSystem) {
      entries = entries.filter(e => e.source.system === criteria.sourceSystem);
    }
    
    // Filter by user
    if (criteria.userId) {
      entries = entries.filter(e => e.source.userId === criteria.userId);
    }
    
    // Filter by incident
    if (criteria.incidentId) {
      entries = entries.filter(e => e.metadata.incident_id === criteria.incidentId);
    }
    
    // Sort by timestamp (newest first)
    entries.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    
    // Apply limit
    if (criteria.limit) {
      entries = entries.slice(0, criteria.limit);
    }
    
    return entries;
  }
  
  /**
   * Get forensic statistics
   */
  getStatistics(): ForensicStatistics {
    const entries = Array.from(this.forensicEntries.values());
    const now = Date.now();
    const last24Hours = entries.filter(e => now - e.timestamp.getTime() < 24 * 60 * 60 * 1000);
    const last7Days = entries.filter(e => now - e.timestamp.getTime() < 7 * 24 * 60 * 60 * 1000);
    
    // Count by type
    const typeCounts = entries.reduce((acc, entry) => {
      acc[entry.type] = (acc[entry.type] || 0) + 1;
      return acc;
    }, {} as Record<ForensicEntryType, number>);
    
    // Count by severity
    const severityCounts = entries.reduce((acc, entry) => {
      acc[entry.severity] = (acc[entry.severity] || 0) + 1;
      return acc;
    }, {} as Record<SecuritySeverity, number>);
    
    return {
      totalEntries: entries.length,
      entries24h: last24Hours.length,
      entries7d: last7Days.length,
      typeCounts,
      severityCounts,
      storageSize: entries.reduce((sum, e) => sum + e.evidence.size, 0),
      oldestEntry: entries.length > 0 ? 
        new Date(Math.min(...entries.map(e => e.timestamp.getTime()))) : 
        null,
      newestEntry: entries.length > 0 ? 
        new Date(Math.max(...entries.map(e => e.timestamp.getTime()))) : 
        null
    };
  }
  
  /**
   * Start retention management
   */
  private startRetentionManager(): void {
    // Check retention policies every 24 hours
    setInterval(() => {
      this.enforceRetentionPolicies();
    }, 24 * 60 * 60 * 1000);
  }
  
  /**
   * Enforce data retention policies
   */
  private enforceRetentionPolicies(): void {
    const now = Date.now();
    let deletedCount = 0;
    
    for (const [id, entry] of Array.from(this.forensicEntries.entries())) {
      const retentionMs = entry.metadata.retention_period * 24 * 60 * 60 * 1000;
      const age = now - entry.timestamp.getTime();
      
      if (age > retentionMs && entry.status !== ForensicStatus.SEALED) {
        // Archive or delete based on category
        if (entry.category === ForensicCategory.EVIDENCE) {
          entry.status = ForensicStatus.ARCHIVED;
        } else {
          this.forensicEntries.delete(id);
          deletedCount++;
        }
      }
    }
    
    if (deletedCount > 0 && process.env.NODE_ENV === 'development') {
      console.log(`🗂️ Forensic retention: Cleaned up ${deletedCount} expired entries`);
    }
  }
}

// Supporting interfaces
export interface ForensicSearchCriteria {
  startDate?: Date;
  endDate?: Date;
  types?: ForensicEntryType[];
  severities?: SecuritySeverity[];
  tags?: string[];
  sourceSystem?: string;
  userId?: string;
  incidentId?: string;
  limit?: number;
}

export interface ForensicStatistics {
  totalEntries: number;
  entries24h: number;
  entries7d: number;
  typeCounts: Record<ForensicEntryType, number>;
  severityCounts: Record<SecuritySeverity, number>;
  storageSize: number; // in bytes
  oldestEntry: Date | null;
  newestEntry: Date | null;
}

interface AuditTrailEntry {
  timestamp: Date;
  action: string;
  user: string;
  resource: string;
  details: Record<string, any>;
}

// Singleton instance
export const forensicLogger = ForensicLogger.getInstance();

// Utility functions
export const logEvidence = async (
  type: ForensicEntryType,
  category: ForensicCategory,
  severity: SecuritySeverity,
  source: ForensicSource,
  evidence: any,
  metadata?: Partial<ForensicMetadata>
) => {
  return await forensicLogger.logEvidence(type, category, severity, source, evidence, metadata);
};

export default forensicLogger;
