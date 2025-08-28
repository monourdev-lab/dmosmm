#!/usr/bin/env node

/**
 * DMOSMM Security Health Monitor Demo
 * Demonstrates the health monitoring capabilities
 */

import { healthMonitor, getSecurityHealth, getHealthSummary } from '../src/lib/security/health-monitor';

async function demonstrateHealthMonitoring() {
  console.log('🏥 DMOSMM Security Health Monitor Demo');
  console.log('=====================================\n');
  
  try {
    // Get comprehensive health status
    console.log('📊 Performing comprehensive health check...');
    const healthStatus = await getSecurityHealth();
    
    console.log(`\n🎯 Overall System Status: ${healthStatus.overall.toUpperCase()}`);
    console.log(`📈 Security Score: ${healthStatus.metrics.securityScore}/100`);
    console.log(`📋 Compliance Score: ${healthStatus.metrics.complianceScore}/100`);
    console.log(`⏰ Last Checked: ${healthStatus.lastChecked.toLocaleString()}\n`);
    
    // Display component health
    console.log('🔧 Component Health Status:');
    console.log('============================');
    
    Object.entries(healthStatus.components).forEach(([name, health]) => {
      const statusEmoji: { [key: string]: string } = {
        healthy: '✅',
        warning: '⚠️',
        critical: '🚨',
        unknown: '❓'
      };
      
      const emoji = statusEmoji[health.status] || '❓';
      console.log(`${emoji} ${name.padEnd(20)} | Status: ${health.status.padEnd(8)} | Uptime: ${health.uptime.toFixed(2)}% | Response: ${health.responseTime}ms`);
    });
    
    // Display key metrics
    console.log('\n📈 Security Metrics (24h):');
    console.log('===========================');
    console.log(`Total Events: ${healthStatus.metrics.totalEvents24h}`);
    console.log(`Critical Events: ${healthStatus.metrics.criticalEvents24h}`);
    console.log(`Active Incidents: ${healthStatus.metrics.incidentsActive}`);
    console.log(`Active Alerts: ${healthStatus.metrics.alertsActive}`);
    console.log(`System Load: ${healthStatus.metrics.systemLoad}%`);
    
    // Display recommendations
    if (healthStatus.recommendations.length > 0) {
      console.log('\n💡 Health Recommendations:');
      console.log('===========================');
      
      healthStatus.recommendations.slice(0, 5).forEach((rec, index) => {
        const priorityEmoji: { [key: string]: string } = {
          critical: '🚨',
          high: '🔥',
          medium: '⚠️',
          low: '💡'
        };
        
        const emoji = priorityEmoji[rec.priority] || '💡';
        console.log(`${emoji} [${rec.priority.toUpperCase()}] ${rec.title}`);
        console.log(`   Component: ${rec.component}`);
        console.log(`   Action: ${rec.action}`);
        console.log(`   Impact: ${rec.estimatedImpact} | Complexity: ${rec.complexity}\n`);
      });
      
      if (healthStatus.recommendations.length > 5) {
        console.log(`   ... and ${healthStatus.recommendations.length - 5} more recommendations`);
      }
    } else {
      console.log('\n✨ No health recommendations at this time - system is running optimally!');
    }
    
    // Display summary for dashboard
    console.log('\n📊 Dashboard Summary:');
    console.log('====================');
    
    const summary = await getHealthSummary();
    
    console.log(`Overall Status: ${summary.overall}`);
    console.log(`Healthy Components: ${summary.components.filter(c => c.status === 'healthy').length}/${summary.components.length}`);
    console.log(`Critical Recommendations: ${summary.criticalRecommendations}`);
    console.log(`Security Score: ${summary.securityScore}/100`);
    console.log(`Compliance Score: ${summary.complianceScore}/100`);
    
    // Component-specific health check demo
    console.log('\n🔍 Component-Specific Health Check:');
    console.log('===================================');
    
    const monitoringHealth = await healthMonitor.getComponentHealth('monitoring');
    console.log('Monitoring System:');
    console.log(`  Status: ${monitoringHealth.status}`);
    console.log(`  Throughput: ${monitoringHealth.throughput} events/min`);
    console.log(`  Response Time: ${monitoringHealth.responseTime}ms`);
    console.log(`  Resource Usage: CPU ${monitoringHealth.details.resourceUsage.cpu}%, Memory ${monitoringHealth.details.resourceUsage.memory}%`);
    
    if (monitoringHealth.details.customMetrics) {
      console.log(`  Events Processed: ${monitoringHealth.details.customMetrics.eventsProcessed}`);
      console.log(`  Threat Score: ${monitoringHealth.details.customMetrics.threatScore}/10`);
    }
    
  } catch (error) {
    console.error('❌ Error during health monitoring demo:', error);
  }
}

// Run the demonstration
if (require.main === module) {
  demonstrateHealthMonitoring().then(() => {
    console.log('\n✅ Health monitoring demo completed!');
    console.log('\n📝 Note: This is a simulated demonstration.');
    console.log('   In production, the health monitor runs continuously');
    console.log('   and integrates with your actual security infrastructure.');
    
    // Stop the monitoring to clean exit
    setTimeout(() => {
      healthMonitor.stopMonitoring();
      process.exit(0);
    }, 1000);
  });
}

export { demonstrateHealthMonitoring };
