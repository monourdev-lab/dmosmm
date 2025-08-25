import { securityMonitor } from './monitoring';
import { incidentResponseManager } from './incident-response';
import { alertManager } from './alerts';
import { forensicLogger } from './forensics';

/**
 * Security Health Monitor for DMOSMM
 * Monitors the health and performance of security components
 */

export interface SecurityHealthStatus {
  overall: HealthStatus;
  components: ComponentHealthMap;
  metrics: SecurityHealthMetrics;
  recommendations: HealthRecommendation[];
  lastChecked: Date;
}

export enum HealthStatus {
  HEALTHY = 'healthy',
  WARNING = 'warning',
  CRITICAL = 'critical',
  UNKNOWN = 'unknown'
}

export interface ComponentHealth {
  status: HealthStatus;
  uptime: number; // percentage
  errorRate: number; // percentage
  responseTime: number; // milliseconds
  throughput: number; // operations per minute
  lastError?: Date;
  details: ComponentHealthDetails;
}

export interface ComponentHealthMap {
  monitoring: ComponentHealth;
  incidentResponse: ComponentHealth;
  alertManagement: ComponentHealth;
  forensicLogging: ComponentHealth;
  rateLimit: ComponentHealth;
  authentication: ComponentHealth;
  database: ComponentHealth;
  network: ComponentHealth;
}

export interface ComponentHealthDetails {
  version?: string;
  configStatus: 'valid' | 'invalid' | 'missing';
  dependencyStatus: 'available' | 'degraded' | 'unavailable';
  resourceUsage: {
    cpu?: number; // percentage
    memory?: number; // percentage
    disk?: number; // percentage
  };
  customMetrics?: Record<string, any>;
}

export interface SecurityHealthMetrics {
  totalEvents24h: number;
  criticalEvents24h: number;
  incidentsActive: number;
  incidentsResolved24h: number;
  alertsActive: number;
  alertsResolved24h: number;
  systemLoad: number; // 0-100 scale
  securityScore: number; // 0-100 scale
  complianceScore: number; // 0-100 scale
}

export interface HealthRecommendation {
  id: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  component: string;
  title: string;
  description: string;
  action: string;
  estimatedImpact: 'low' | 'medium' | 'high';
  complexity: 'easy' | 'moderate' | 'complex';
}

/**
 * Security Health Monitor
 * Provides continuous health monitoring of security components
 */
export class SecurityHealthMonitor {
  private static instance: SecurityHealthMonitor;
  private healthStatus: SecurityHealthStatus | null = null;
  private monitoringInterval: NodeJS.Timeout | null = null;
  
  private constructor() {
    this.startHealthMonitoring();
  }
  
  public static getInstance(): SecurityHealthMonitor {
    if (!SecurityHealthMonitor.instance) {
      SecurityHealthMonitor.instance = new SecurityHealthMonitor();
    }
    return SecurityHealthMonitor.instance;
  }
  
  /**
   * Get current health status
   */
  async getHealthStatus(): Promise<SecurityHealthStatus> {
    if (!this.healthStatus) {
      await this.performHealthCheck();
    }
    return this.healthStatus!;
  }
  
  /**
   * Perform comprehensive health check
   */
  async performHealthCheck(): Promise<SecurityHealthStatus> {
    const startTime = Date.now();
    
    // Check all components
    const components = await this.checkAllComponents();
    
    // Calculate overall metrics
    const metrics = await this.calculateMetrics();
    
    // Determine overall status
    const overall = this.calculateOverallStatus(components);
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(components);
    
    this.healthStatus = {
      overall,
      components,
      metrics,
      recommendations,
      lastChecked: new Date()
    };
    
    const checkDuration = Date.now() - startTime;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🏥 Security health check completed in ${checkDuration}ms - Status: ${overall}`);
    }
    
    return this.healthStatus;
  }
  
  /**
   * Check all security components
   */
  private async checkAllComponents(): Promise<ComponentHealthMap> {
    return {
      monitoring: await this.checkMonitoringHealth(),
      incidentResponse: await this.checkIncidentResponseHealth(),
      alertManagement: await this.checkAlertManagementHealth(),
      forensicLogging: await this.checkForensicLoggingHealth(),
      rateLimit: await this.checkRateLimitHealth(),
      authentication: await this.checkAuthenticationHealth(),
      database: await this.checkDatabaseHealth(),
      network: await this.checkNetworkHealth()
    };
  }
  
  /**
   * Check monitoring system health
   */
  private async checkMonitoringHealth(): Promise<ComponentHealth> {
    try {
      const metrics = securityMonitor.getSecurityMetrics();
      
      const status = metrics.threatScore > 8 ? HealthStatus.CRITICAL :
                    metrics.threatScore > 5 ? HealthStatus.WARNING :
                    HealthStatus.HEALTHY;
      
      return {
        status,
        uptime: 99.9, // Simulated - in production, track actual uptime
        errorRate: 0.1,
        responseTime: 50,
        throughput: metrics.totalEvents1h,
        details: {
          configStatus: 'valid',
          dependencyStatus: 'available',
          resourceUsage: {
            memory: 25,
            cpu: 15
          },
          customMetrics: {
            eventsProcessed: metrics.totalEvents24h,
            threatScore: metrics.threatScore,
            topThreatIPs: metrics.topThreatIPs.length
          }
        }
      };
    } catch (error) {
      return this.createErrorHealth('monitoring', error);
    }
  }
  
  /**
   * Check incident response system health
   */
  private async checkIncidentResponseHealth(): Promise<ComponentHealth> {
    try {
      const activeIncidents = incidentResponseManager.getActiveIncidents();
      
      const criticalIncidents = activeIncidents.filter(i => i.severity === 'critical').length;
      const status = criticalIncidents > 5 ? HealthStatus.CRITICAL :
                    criticalIncidents > 2 ? HealthStatus.WARNING :
                    HealthStatus.HEALTHY;
      
      return {
        status,
        uptime: 99.8,
        errorRate: 0.2,
        responseTime: 100,
        throughput: activeIncidents.length,
        details: {
          configStatus: 'valid',
          dependencyStatus: 'available',
          resourceUsage: {
            memory: 30,
            cpu: 20
          },
          customMetrics: {
            activeIncidents: activeIncidents.length,
            criticalIncidents,
            automatedResponses: activeIncidents.filter(i => i.automatedActions.length > 0).length
          }
        }
      };
    } catch (error) {
      return this.createErrorHealth('incident_response', error);
    }
  }
  
  /**
   * Check alert management system health
   */
  private async checkAlertManagementHealth(): Promise<ComponentHealth> {
    try {
      const activeAlerts = alertManager.getActiveAlerts();
      const statistics = alertManager.getAlertStatistics();
      
      const status = statistics.critical > 10 ? HealthStatus.CRITICAL :
                    statistics.critical > 5 ? HealthStatus.WARNING :
                    HealthStatus.HEALTHY;
      
      return {
        status,
        uptime: 99.9,
        errorRate: 0.1,
        responseTime: 75,
        throughput: statistics.last24h,
        details: {
          configStatus: 'valid',
          dependencyStatus: 'available',
          resourceUsage: {
            memory: 20,
            cpu: 10
          },
          customMetrics: {
            activeAlerts: statistics.active,
            criticalAlerts: statistics.critical,
            avgResolutionTime: statistics.avgResolutionTime
          }
        }
      };
    } catch (error) {
      return this.createErrorHealth('alert_management', error);
    }
  }
  
  /**
   * Check forensic logging system health
   */
  private async checkForensicLoggingHealth(): Promise<ComponentHealth> {
    try {
      const statistics = forensicLogger.getStatistics();
      
      const storageUsageGB = statistics.storageSize / (1024 * 1024 * 1024);
      const status = storageUsageGB > 50 ? HealthStatus.WARNING :
                    storageUsageGB > 100 ? HealthStatus.CRITICAL :
                    HealthStatus.HEALTHY;
      
      return {
        status,
        uptime: 99.95,
        errorRate: 0.05,
        responseTime: 25,
        throughput: statistics.entries24h,
        details: {
          configStatus: 'valid',
          dependencyStatus: 'available',
          resourceUsage: {
            memory: 35,
            disk: Math.min((storageUsageGB / 1000) * 100, 100) // Assume 1TB capacity
          },
          customMetrics: {
            totalEntries: statistics.totalEntries,
            storageSize: statistics.storageSize,
            oldestEntry: statistics.oldestEntry?.toISOString()
          }
        }
      };
    } catch (error) {
      return this.createErrorHealth('forensic_logging', error);
    }
  }
  
  /**
   * Check rate limiting system health
   */
  private async checkRateLimitHealth(): Promise<ComponentHealth> {
    // Simulated rate limit health check
    return {
      status: HealthStatus.HEALTHY,
      uptime: 99.99,
      errorRate: 0.01,
      responseTime: 5,
      throughput: 1000, // requests per minute being rate limited
      details: {
        configStatus: 'valid',
        dependencyStatus: 'available',
        resourceUsage: {
          memory: 10,
          cpu: 5
        },
        customMetrics: {
          activeBlocks: 25,
          rateLimitedRequests24h: 1500,
          blockedIPs: 12
        }
      }
    };
  }
  
  /**
   * Check authentication system health
   */
  private async checkAuthenticationHealth(): Promise<ComponentHealth> {
    // Simulated authentication health check
    return {
      status: HealthStatus.HEALTHY,
      uptime: 99.95,
      errorRate: 0.05,
      responseTime: 150,
      throughput: 500, // authentications per minute
      details: {
        configStatus: 'valid',
        dependencyStatus: 'available',
        resourceUsage: {
          memory: 40,
          cpu: 30
        },
        customMetrics: {
          successfulLogins24h: 2400,
          failedLogins24h: 120,
          activeSessions: 350
        }
      }
    };
  }
  
  /**
   * Check database health
   */
  private async checkDatabaseHealth(): Promise<ComponentHealth> {
    // Simulated database health check
    return {
      status: HealthStatus.HEALTHY,
      uptime: 99.9,
      errorRate: 0.1,
      responseTime: 25,
      throughput: 2000, // queries per minute
      details: {
        configStatus: 'valid',
        dependencyStatus: 'available',
        resourceUsage: {
          memory: 60,
          cpu: 40,
          disk: 35
        },
        customMetrics: {
          connectionCount: 50,
          slowQueries: 2,
          databaseSize: '2.5GB'
        }
      }
    };
  }
  
  /**
   * Check network health
   */
  private async checkNetworkHealth(): Promise<ComponentHealth> {
    // Simulated network health check
    return {
      status: HealthStatus.HEALTHY,
      uptime: 99.8,
      errorRate: 0.2,
      responseTime: 10,
      throughput: 5000, // requests per minute
      details: {
        configStatus: 'valid',
        dependencyStatus: 'available',
        resourceUsage: {
          memory: 15,
          cpu: 20
        },
        customMetrics: {
          bandwidth: '95% available',
          latency: '10ms avg',
          packetsDropped: 0
        }
      }
    };
  }
  
  /**
   * Create error health status for failed component checks
   */
  private createErrorHealth(component: string, error: any): ComponentHealth {
    return {
      status: HealthStatus.CRITICAL,
      uptime: 0,
      errorRate: 100,
      responseTime: 0,
      throughput: 0,
      lastError: new Date(),
      details: {
        configStatus: 'invalid',
        dependencyStatus: 'unavailable',
        resourceUsage: {},
        customMetrics: {
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    };
  }
  
  /**
   * Calculate overall metrics
   */
  private async calculateMetrics(): Promise<SecurityHealthMetrics> {
    try {
      const monitoringMetrics = securityMonitor.getSecurityMetrics();
      const activeIncidents = incidentResponseManager.getActiveIncidents();
      const alertStats = alertManager.getAlertStatistics();
      
      // Calculate security score based on various factors
      const securityScore = this.calculateSecurityScore(monitoringMetrics, activeIncidents, alertStats);
      
      return {
        totalEvents24h: monitoringMetrics.totalEvents24h,
        criticalEvents24h: Object.values(monitoringMetrics.severityCounts).reduce((sum, count) => sum + count, 0),
        incidentsActive: activeIncidents.length,
        incidentsResolved24h: 5, // Simulated - track resolved incidents in 24h
        alertsActive: alertStats.active,
        alertsResolved24h: alertStats.last24h - alertStats.active,
        systemLoad: 25, // Simulated system load
        securityScore,
        complianceScore: this.calculateComplianceScore()
      };
    } catch (error) {
      console.error('Error calculating security metrics:', error);
      return {
        totalEvents24h: 0,
        criticalEvents24h: 0,
        incidentsActive: 0,
        incidentsResolved24h: 0,
        alertsActive: 0,
        alertsResolved24h: 0,
        systemLoad: 0,
        securityScore: 0,
        complianceScore: 0
      };
    }
  }
  
  /**
   * Calculate overall security score
   */
  private calculateSecurityScore(monitoringMetrics: any, activeIncidents: any[], alertStats: any): number {
    let score = 100;
    
    // Deduct points for threats and incidents
    score -= Math.min(monitoringMetrics.threatScore * 5, 25);
    score -= Math.min(activeIncidents.length * 3, 15);
    score -= Math.min(alertStats.critical * 2, 10);
    
    // Bonus points for good performance
    if (monitoringMetrics.totalEvents24h > 0 && monitoringMetrics.threatScore < 3) {
      score += 5; // Bonus for active monitoring with low threat
    }
    
    return Math.max(0, Math.min(100, Math.round(score)));
  }
  
  /**
   * Calculate compliance score
   */
  private calculateComplianceScore(): number {
    // Simulated compliance score based on various factors
    let score = 100;
    
    // Deduct points for missing compliance features
    // In a real implementation, this would check actual compliance status
    
    return score;
  }
  
  /**
   * Calculate overall status from component statuses
   */
  private calculateOverallStatus(components: ComponentHealthMap): HealthStatus {
    const statuses = Object.values(components).map(c => c.status);
    
    if (statuses.includes(HealthStatus.CRITICAL)) {
      return HealthStatus.CRITICAL;
    }
    
    if (statuses.includes(HealthStatus.WARNING)) {
      return HealthStatus.WARNING;
    }
    
    if (statuses.some(s => s === HealthStatus.UNKNOWN)) {
      return HealthStatus.WARNING;
    }
    
    return HealthStatus.HEALTHY;
  }
  
  /**
   * Generate health recommendations
   */
  private generateRecommendations(components: ComponentHealthMap): HealthRecommendation[] {
    const recommendations: HealthRecommendation[] = [];
    
    Object.entries(components).forEach(([componentName, health]) => {
      if (health.status === HealthStatus.CRITICAL) {
        recommendations.push({
          id: `${componentName}_critical_${Date.now()}`,
          priority: 'critical',
          component: componentName,
          title: `Critical Issue in ${componentName}`,
          description: `The ${componentName} component is in critical state with ${health.errorRate}% error rate.`,
          action: `Investigate and resolve issues in ${componentName} component immediately.`,
          estimatedImpact: 'high',
          complexity: 'complex'
        });
      }
      
      if (health.status === HealthStatus.WARNING) {
        recommendations.push({
          id: `${componentName}_warning_${Date.now()}`,
          priority: 'medium',
          component: componentName,
          title: `Performance Warning in ${componentName}`,
          description: `The ${componentName} component shows degraded performance.`,
          action: `Monitor and optimize ${componentName} component performance.`,
          estimatedImpact: 'medium',
          complexity: 'moderate'
        });
      }
      
      // Resource usage recommendations
      if (health.details.resourceUsage.memory && health.details.resourceUsage.memory > 80) {
        recommendations.push({
          id: `${componentName}_memory_${Date.now()}`,
          priority: 'medium',
          component: componentName,
          title: `High Memory Usage in ${componentName}`,
          description: `Memory usage is at ${health.details.resourceUsage.memory}% for ${componentName}.`,
          action: 'Consider scaling up memory or optimizing memory usage.',
          estimatedImpact: 'medium',
          complexity: 'moderate'
        });
      }
      
      if (health.details.resourceUsage.cpu && health.details.resourceUsage.cpu > 80) {
        recommendations.push({
          id: `${componentName}_cpu_${Date.now()}`,
          priority: 'medium',
          component: componentName,
          title: `High CPU Usage in ${componentName}`,
          description: `CPU usage is at ${health.details.resourceUsage.cpu}% for ${componentName}.`,
          action: 'Consider scaling up CPU or optimizing processing efficiency.',
          estimatedImpact: 'medium',
          complexity: 'moderate'
        });
      }
    });
    
    // Sort recommendations by priority
    const priorityOrder = { 'critical': 0, 'high': 1, 'medium': 2, 'low': 3 };
    recommendations.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
    
    return recommendations;
  }
  
  /**
   * Start continuous health monitoring
   */
  private startHealthMonitoring(): void {
    // Perform health check every 5 minutes
    this.monitoringInterval = setInterval(async () => {
      try {
        await this.performHealthCheck();
        
        // Generate alerts for critical issues
        if (this.healthStatus?.overall === HealthStatus.CRITICAL) {
          console.error('🚨 CRITICAL: Security system health is critical!');
          // In production, this would trigger alerts
        }
      } catch (error) {
        console.error('Error during health monitoring:', error);
      }
    }, 5 * 60 * 1000);
    
    // Initial health check
    this.performHealthCheck();
  }
  
  /**
   * Stop health monitoring
   */
  stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }
  
  /**
   * Get component health by name
   */
  async getComponentHealth(componentName: keyof ComponentHealthMap): Promise<ComponentHealth> {
    const healthStatus = await this.getHealthStatus();
    return healthStatus.components[componentName];
  }
  
  /**
   * Get health summary for dashboard
   */
  async getHealthSummary(): Promise<HealthSummary> {
    const healthStatus = await this.getHealthStatus();
    
    const componentStatuses = Object.entries(healthStatus.components).map(([name, health]) => ({
      name,
      status: health.status,
      uptime: health.uptime,
      responseTime: health.responseTime
    }));
    
    return {
      overall: healthStatus.overall,
      components: componentStatuses,
      criticalRecommendations: healthStatus.recommendations.filter(r => r.priority === 'critical').length,
      securityScore: healthStatus.metrics.securityScore,
      complianceScore: healthStatus.metrics.complianceScore,
      lastChecked: healthStatus.lastChecked
    };
  }
}

// Supporting interfaces
export interface HealthSummary {
  overall: HealthStatus;
  components: Array<{
    name: string;
    status: HealthStatus;
    uptime: number;
    responseTime: number;
  }>;
  criticalRecommendations: number;
  securityScore: number;
  complianceScore: number;
  lastChecked: Date;
}

// Singleton instance
export const healthMonitor = SecurityHealthMonitor.getInstance();

// Utility functions
export const getSecurityHealth = async () => {
  return await healthMonitor.getHealthStatus();
};

export const getHealthSummary = async () => {
  return await healthMonitor.getHealthSummary();
};

export default healthMonitor;
