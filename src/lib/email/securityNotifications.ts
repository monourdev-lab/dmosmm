import { emailService } from './emailService';
import { SecurityEventType, SecuritySeverity } from '@/lib/security/monitoring';

/**
 * Security Email Notifications
 * Integrates with security monitoring to send alerts
 */

export interface SecurityNotificationData {
  type: SecurityEventType;
  severity: SecuritySeverity;
  message: string;
  details: any;
  timestamp: Date;
  userAgent?: string;
  ipAddress?: string;
  userId?: string;
  username?: string;
}

export class SecurityNotifications {
  private adminEmails: string[];

  constructor() {
    this.adminEmails = process.env.ADMIN_EMAILS?.split(',').map(email => email.trim()) || ['admin@dmosmm.com'];
  }

  /**
   * Send security alert email based on event type and severity
   */
  async sendSecurityAlert(data: SecurityNotificationData): Promise<boolean> {
    try {
      // Only send emails for high severity events or critical security events
      if (!this.shouldSendEmail(data)) {
        return true; // Consider it successful but don't send
      }

      const alertType = this.getAlertTypeText(data.type);
      const severityEmoji = this.getSeverityEmoji(data.severity);
      const actionRequired = this.isActionRequired(data);

      const details = this.formatSecurityDetails(data);

      const success = await emailService.sendAdminAlert(
        `${severityEmoji} ${alertType}`,
        data.message,
        details,
        actionRequired
      );

      if (success) {
        console.log(`📧 Security alert email sent: ${data.type} (${data.severity})`);
      }

      return success;
    } catch (error) {
      console.error('Failed to send security alert email:', error);
      return false;
    }
  }

  /**
   * Send bulk security report email (daily/weekly summary)
   */
  async sendSecurityReport(
    reportType: 'daily' | 'weekly',
    events: SecurityNotificationData[]
  ): Promise<boolean> {
    try {
      if (events.length === 0) {
        return true; // No events to report
      }

      const reportTitle = reportType === 'daily' ? 'التقرير الأمني اليومي' : 'التقرير الأمني الأسبوعي';
      const dateRange = reportType === 'daily' 
        ? new Date().toLocaleDateString('ar-SA')
        : `${new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toLocaleDateString('ar-SA')} - ${new Date().toLocaleDateString('ar-SA')}`;

      // Group events by severity
      const groupedEvents = this.groupEventsBySeverity(events);
      const summary = this.generateReportSummary(groupedEvents);

      const success = await emailService.sendEmail({
        to: this.adminEmails,
        subject: `${reportTitle} - دكان مصمم`,
        template: {
          name: 'security_report',
          htmlTemplate: `
            <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 800px; margin: 0 auto; background: #f7f8fc; padding: 20px;">
              <div style="background: white; border-radius: 10px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <h1 style="color: #dc2626; text-align: center; margin-bottom: 20px; font-size: 24px;">
                  🛡️ {{report_title}}
                </h1>
                
                <div style="background: #f3f4f6; border-radius: 8px; padding: 20px; margin: 20px 0;">
                  <h3 style="color: #374151; margin-top: 0;">📊 ملخص التقرير</h3>
                  <p><strong>الفترة:</strong> {{date_range}}</p>
                  <p><strong>إجمالي الأحداث:</strong> {{total_events}}</p>
                  <div style="margin-top: 15px;">
                    {{summary}}
                  </div>
                </div>
                
                <div style="margin-top: 30px;">
                  <h3 style="color: #374151;">🔍 تفاصيل الأحداث</h3>
                  {{events_details}}
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                  <a href="{{admin_url}}/security" style="display: inline-block; background: #dc2626; color: white; text-decoration: none; padding: 12px 30px; border-radius: 6px; font-weight: bold;">
                    مراجعة لوحة الأمان
                  </a>
                </div>
              </div>
            </div>
          `,
          textTemplate: `
            🛡️ {{report_title}}
            
            📊 ملخص التقرير
            الفترة: {{date_range}}
            إجمالي الأحداث: {{total_events}}
            
            {{summary_text}}
            
            🔍 تفاصيل الأحداث:
            {{events_details_text}}
            
            مراجعة لوحة الأمان: {{admin_url}}/security
          `
        },
        data: {
          report_title: reportTitle,
          date_range: dateRange,
          total_events: events.length,
          summary: summary.html,
          summary_text: summary.text,
          events_details: this.formatEventsHTML(events.slice(0, 20)), // Limit to 20 most recent
          events_details_text: this.formatEventsText(events.slice(0, 20))
        },
        priority: 'normal'
      });

      return success.success;
    } catch (error) {
      console.error('Failed to send security report email:', error);
      return false;
    }
  }

  /**
   * Check if email should be sent based on severity and type
   */
  private shouldSendEmail(data: SecurityNotificationData): boolean {
    // Always send for HIGH and CRITICAL severity
    if (data.severity === 'HIGH' || data.severity === 'CRITICAL') {
      return true;
    }

    // Send for specific medium severity events
    if (data.severity === 'MEDIUM') {
      const criticalMediumEvents = [
        'BRUTE_FORCE_DETECTED',
        'SUSPICIOUS_ACTIVITY',
        'SQL_INJECTION_ATTEMPT',
        'XSS_ATTEMPT',
        'API_ABUSE'
      ];
      return criticalMediumEvents.includes(data.type);
    }

    return false;
  }

  /**
   * Get alert type text in Arabic
   */
  private getAlertTypeText(type: SecurityEventType): string {
    const typeMap: Partial<Record<SecurityEventType, string>> = {
      UNAUTHORIZED_ACCESS: 'محاولة دخول غير مصرح',
      BRUTE_FORCE_DETECTED: 'هجوم القوة الغاشمة',
      SUSPICIOUS_ACTIVITY: 'نشاط مشبوه',
      MALICIOUS_REQUEST: 'طلب ضار',
      RATE_LIMIT_EXCEEDED: 'تجاوز حدود الطلبات',
      INJECTION_ATTEMPT: 'محاولة حقن',
      VULNERABILITY_DETECTED: 'اكتشاف ثغرة أمنية',
      INVALID_INPUT: 'إدخال غير صحيح',
      SQL_INJECTION_ATTEMPT: 'محاولة حقن SQL',
      XSS_ATTEMPT: 'محاولة XSS',
      CSRF_VIOLATION: 'انتهاك CSRF',
      API_ABUSE: 'إساءة استخدام API'
    };

    return typeMap[type] || type;
  }

  /**
   * Get severity emoji
   */
  private getSeverityEmoji(severity: SecuritySeverity): string {
    const emojiMap: Record<SecuritySeverity, string> = {
      [SecuritySeverity.INFO]: 'ℹ️',
      [SecuritySeverity.LOW]: '🟡',
      [SecuritySeverity.MEDIUM]: '🟠',
      [SecuritySeverity.HIGH]: '🔴',
      [SecuritySeverity.CRITICAL]: '🚨'
    };

    return emojiMap[severity] || '⚠️';
  }

  /**
   * Check if action is required based on event data
   */
  private isActionRequired(data: SecurityNotificationData): boolean {
    return data.severity === 'HIGH' || data.severity === 'CRITICAL' || 
           ['BRUTE_FORCE_DETECTED', 'SQL_INJECTION_ATTEMPT', 'XSS_ATTEMPT'].includes(data.type);
  }

  /**
   * Format security event details for email
   */
  private formatSecurityDetails(data: SecurityNotificationData): string {
    const details = [
      `الوقت: ${data.timestamp.toLocaleString('ar-SA')}`,
      `نوع الحدث: ${this.getAlertTypeText(data.type)}`,
      `مستوى الخطورة: ${data.severity}`,
    ];

    if (data.ipAddress) {
      details.push(`عنوان IP: ${data.ipAddress}`);
    }

    if (data.username) {
      details.push(`اسم المستخدم: ${data.username}`);
    }

    if (data.userAgent) {
      details.push(`المتصفح: ${data.userAgent}`);
    }

    if (data.details) {
      details.push(`تفاصيل إضافية: ${JSON.stringify(data.details, null, 2)}`);
    }

    return details.join('\n');
  }

  /**
   * Group events by severity for reporting
   */
  private groupEventsBySeverity(events: SecurityNotificationData[]): Record<SecuritySeverity, SecurityNotificationData[]> {
    const groups: Record<SecuritySeverity, SecurityNotificationData[]> = {
      [SecuritySeverity.INFO]: [],
      [SecuritySeverity.LOW]: [],
      [SecuritySeverity.MEDIUM]: [],
      [SecuritySeverity.HIGH]: [],
      [SecuritySeverity.CRITICAL]: []
    };

    events.forEach(event => {
      groups[event.severity].push(event);
    });

    return groups;
  }

  /**
   * Generate report summary
   */
  private generateReportSummary(groupedEvents: Record<SecuritySeverity, SecurityNotificationData[]>): { html: string; text: string } {
    const severities: SecuritySeverity[] = [SecuritySeverity.CRITICAL, SecuritySeverity.HIGH, SecuritySeverity.MEDIUM, SecuritySeverity.LOW, SecuritySeverity.INFO];
    let html = '';
    let text = '';

    severities.forEach(severity => {
      const count = groupedEvents[severity].length;
      if (count > 0) {
        const emoji = this.getSeverityEmoji(severity);
        html += `<p><strong>${emoji} ${severity}:</strong> ${count} حدث</p>`;
        text += `${emoji} ${severity}: ${count} حدث\n`;
      }
    });

    return { html, text };
  }

  /**
   * Format events for HTML email
   */
  private formatEventsHTML(events: SecurityNotificationData[]): string {
    return events.map(event => {
      const emoji = this.getSeverityEmoji(event.severity);
      return `
        <div style="border: 1px solid #e5e7eb; border-radius: 6px; padding: 15px; margin: 10px 0; background: #fafafa;">
          <h4 style="margin: 0 0 10px 0; color: #374151;">${emoji} ${this.getAlertTypeText(event.type)}</h4>
          <p style="margin: 5px 0; font-size: 14px; color: #6b7280;">
            <strong>الوقت:</strong> ${event.timestamp.toLocaleString('ar-SA')}<br>
            <strong>الخطورة:</strong> ${event.severity}<br>
            ${event.ipAddress ? `<strong>IP:</strong> ${event.ipAddress}<br>` : ''}
            <strong>الرسالة:</strong> ${event.message}
          </p>
        </div>
      `;
    }).join('');
  }

  /**
   * Format events for text email
   */
  private formatEventsText(events: SecurityNotificationData[]): string {
    return events.map(event => {
      const emoji = this.getSeverityEmoji(event.severity);
      return `
${emoji} ${this.getAlertTypeText(event.type)}
الوقت: ${event.timestamp.toLocaleString('ar-SA')}
الخطورة: ${event.severity}
${event.ipAddress ? `IP: ${event.ipAddress}` : ''}
الرسالة: ${event.message}
---
      `.trim();
    }).join('\n\n');
  }
}

// Create singleton instance
export const securityNotifications = new SecurityNotifications();

export default securityNotifications;
