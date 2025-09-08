import { PrismaClient } from '@prisma/client';
import nodemailer from 'nodemailer';
import { format } from 'date-fns';

const prisma = new PrismaClient();

export class NotificationService {
  private emailTransporter: nodemailer.Transporter;

  constructor() {
    // Initialize email transporter
    this.emailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    });
  }

  /**
   * Send price alert notification to user
   */
  async sendPriceAlertNotification(alert: any, currentPrice: number): Promise<void> {
    try {
      // Get user notification preferences
      const preferences = await this.getUserNotificationPreferences(alert.userId);
      
      // Check if we're in quiet hours
      if (this.isInQuietHours(preferences)) {
        console.log(`🔇 Skipping notification for ${alert.user.name} - in quiet hours`);
        return;
      }

      // Send email notification if enabled
      if (preferences.emailAlerts) {
        await this.sendEmailNotification(alert, currentPrice);
      }

      // Send in-app notification if enabled
      if (preferences.inAppAlerts) {
        await this.sendInAppNotification(alert, currentPrice);
      }

      console.log(`📧 Notifications sent for ${alert.siteName} price alert`);
    } catch (error) {
      console.error('❌ Error sending price alert notifications:', error);
      throw error;
    }
  }

  /**
   * Send email notification
   */
  private async sendEmailNotification(alert: any, currentPrice: number): Promise<void> {
    try {
      const alertType = this.getAlertTypeText(alert.alertType);
      const subject = `🚨 Price Alert: ${alert.siteName} - ${currentPrice} credits`;
      
      const htmlContent = this.generateEmailHTML(alert, currentPrice);
      const textContent = this.generateEmailText(alert, currentPrice);

      const mailOptions = {
        from: process.env.SMTP_FROM || 'noreply@yoursite.com',
        to: alert.user.email,
        subject: subject,
        text: textContent,
        html: htmlContent
      };

      await this.emailTransporter.sendMail(mailOptions);

      // Log the notification
      await this.logNotification(alert.id, alert.userId, 'EMAIL', 'SENT');
      
      console.log(`📧 Email sent to ${alert.user.email} for ${alert.siteName} alert`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      await this.logNotification(alert.id, alert.userId, 'EMAIL', 'FAILED', errorMessage);
      console.error('❌ Error sending email notification:', error);
      throw error;
    }
  }

  /**
   * Send in-app notification
   */
  private async sendInAppNotification(alert: any, currentPrice: number): Promise<void> {
    try {
      const message = this.generateInAppMessage(alert, currentPrice);
      
      // Log the notification in database
      await this.logNotification(alert.id, alert.userId, 'IN_APP', 'SENT', undefined, {
        message,
        siteId: alert.siteId,
        siteName: alert.siteName,
        targetPrice: alert.targetPrice,
        currentPrice: currentPrice,
        alertType: alert.alertType
      });

      console.log(`📱 In-app notification created for ${alert.user.name}`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      await this.logNotification(alert.id, alert.userId, 'IN_APP', 'FAILED', errorMessage);
      console.error('❌ Error sending in-app notification:', error);
      throw error;
    }
  }

  /**
   * Get user notification preferences
   */
  private async getUserNotificationPreferences(userId: string): Promise<any> {
    try {
      let preferences = await prisma.userNotificationPreference.findUnique({
        where: { userId }
      });

      // Create default preferences if none exist
      if (!preferences) {
        preferences = await prisma.userNotificationPreference.create({
          data: {
            userId,
            emailAlerts: true,
            inAppAlerts: true,
            pushAlerts: false,
            alertFrequency: 'IMMEDIATE',
            timezone: 'UTC'
          }
        });
      }

      return preferences;
    } catch (error) {
      console.error('❌ Error fetching user notification preferences:', error);
      // Return default preferences if error
      return {
        emailAlerts: true,
        inAppAlerts: true,
        pushAlerts: false,
        alertFrequency: 'IMMEDIATE',
        quietHoursStart: null,
        quietHoursEnd: null,
        timezone: 'UTC'
      };
    }
  }

  /**
   * Check if current time is in user's quiet hours
   */
  private isInQuietHours(preferences: any): boolean {
    if (!preferences.quietHoursStart || !preferences.quietHoursEnd) {
      return false;
    }

    const now = new Date();
    const currentHour = now.getHours();
    
    const startHour = preferences.quietHoursStart;
    const endHour = preferences.quietHoursEnd;

    // Handle case where quiet hours span midnight
    if (startHour > endHour) {
      return currentHour >= startHour || currentHour <= endHour;
    } else {
      return currentHour >= startHour && currentHour <= endHour;
    }
  }

  /**
   * Generate email HTML content
   */
  private generateEmailHTML(alert: any, currentPrice: number): string {
    const alertType = this.getAlertTypeText(alert.alertType);
    const alertEmoji = this.getAlertEmoji(alert.alertType);
    
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Price Alert Triggered</title>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px; }
    .content { background: #f9f9f9; padding: 30px; border-radius: 10px; margin-top: 20px; }
    .alert-box { background: #fff; border-left: 4px solid #4CAF50; padding: 20px; margin: 20px 0; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
    .price-info { background: #e3f2fd; padding: 15px; border-radius: 5px; margin: 15px 0; }
    .cta-button { display: inline-block; background: #4CAF50; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
    .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${alertEmoji} Price Alert Triggered!</h1>
    <p>Great news! A price change you're tracking has occurred.</p>
  </div>
  
  <div class="content">
    <div class="alert-box">
      <h2>${alert.siteName}</h2>
      <div class="price-info">
        <p><strong>Alert Type:</strong> ${alertType}</p>
        <p><strong>Target Price:</strong> ${alert.targetPrice} credits</p>
        <p><strong>Current Price:</strong> <span style="font-size: 1.2em; color: #4CAF50; font-weight: bold;">${currentPrice} credits</span></p>
        <p><strong>Triggered:</strong> ${format(new Date(), 'PPpp')}</p>
      </div>
      
      <p>Your price alert for <strong>${alert.siteName}</strong> has been triggered!</p>
      
      ${alert.alertType === 'PRICE_DROP' ? 
        `<p style="color: #4CAF50;">🎉 The price has dropped to <strong>${currentPrice} credits</strong>, which is ${alert.targetPrice >= currentPrice ? 'at or below' : 'below'} your target price of <strong>${alert.targetPrice} credits</strong>.</p>` :
        `<p style="color: #2196F3;">📈 The price is now <strong>${currentPrice} credits</strong>, meeting your alert criteria.</p>`
      }
      
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/price-alerts" class="cta-button">
        View All Alerts
      </a>
    </div>
    
    <p>This alert has been automatically disabled since it was triggered. You can create a new alert from your dashboard if you want to continue monitoring this site.</p>
  </div>
  
  <div class="footer">
    <p>You're receiving this because you have price alerts enabled.</p>
    <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/notifications">Manage notification preferences</a></p>
  </div>
</body>
</html>`;
  }

  /**
   * Generate email text content
   */
  private generateEmailText(alert: any, currentPrice: number): string {
    const alertType = this.getAlertTypeText(alert.alertType);
    
    return `
Price Alert Triggered!

Site: ${alert.siteName}
Alert Type: ${alertType}
Target Price: ${alert.targetPrice} credits
Current Price: ${currentPrice} credits
Triggered: ${format(new Date(), 'PPpp')}

Your price alert for ${alert.siteName} has been triggered!

${alert.alertType === 'PRICE_DROP' ? 
  `The price has dropped to ${currentPrice} credits, which is ${alert.targetPrice >= currentPrice ? 'at or below' : 'below'} your target price.` :
  `The price is now ${currentPrice} credits, meeting your alert criteria.`
}

View all your alerts: ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/price-alerts

This alert has been automatically disabled since it was triggered. You can create a new alert if you want to continue monitoring this site.

Manage notification preferences: ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/notifications
`;
  }

  /**
   * Generate in-app notification message
   */
  private generateInAppMessage(alert: any, currentPrice: number): string {
    const alertEmoji = this.getAlertEmoji(alert.alertType);
    
    if (alert.alertType === 'PRICE_DROP') {
      return `${alertEmoji} ${alert.siteName} price dropped to ${currentPrice} credits! (Target: ${alert.targetPrice})`;
    } else if (alert.alertType === 'PRICE_INCREASE') {
      return `${alertEmoji} ${alert.siteName} price increased to ${currentPrice} credits! (Target: ${alert.targetPrice})`;
    } else {
      return `${alertEmoji} ${alert.siteName} reached your target price of ${currentPrice} credits!`;
    }
  }

  /**
   * Get alert type display text
   */
  private getAlertTypeText(alertType: string): string {
    switch (alertType) {
      case 'PRICE_DROP':
        return 'Price Drop Alert';
      case 'PRICE_INCREASE':
        return 'Price Increase Alert';
      case 'PRICE_EXACT':
        return 'Exact Price Alert';
      default:
        return 'Price Alert';
    }
  }

  /**
   * Get alert emoji
   */
  private getAlertEmoji(alertType: string): string {
    switch (alertType) {
      case 'PRICE_DROP':
        return '📉';
      case 'PRICE_INCREASE':
        return '📈';
      case 'PRICE_EXACT':
        return '🎯';
      default:
        return '🔔';
    }
  }

  /**
   * Log notification in database
   */
  private async logNotification(
    priceAlertId: string, 
    userId: string, 
    type: 'EMAIL' | 'IN_APP' | 'PUSH', 
    status: 'SENT' | 'FAILED' | 'PENDING' | 'DELIVERED' | 'READ',
    errorMessage?: string,
    metadata?: any
  ): Promise<void> {
    try {
      await prisma.alertNotification.create({
        data: {
          priceAlertId,
          userId,
          type,
          status,
          sentAt: status === 'SENT' ? new Date() : null,
          metadata: {
            ...metadata,
            errorMessage,
            timestamp: new Date().toISOString()
          }
        }
      });
    } catch (error) {
      console.error('❌ Error logging notification:', error);
    }
  }

  /**
   * Get in-app notifications for a user
   */
  async getInAppNotifications(userId: string, limit: number = 50): Promise<any[]> {
    try {
      const notifications = await prisma.alertNotification.findMany({
        where: {
          userId,
          type: 'IN_APP'
        },
        include: {
          priceAlert: {
            select: {
              siteName: true,
              siteId: true,
              targetPrice: true,
              alertType: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        take: limit
      });

      return notifications;
    } catch (error) {
      console.error('❌ Error fetching in-app notifications:', error);
      throw error;
    }
  }

  /**
   * Mark notification as read
   */
  async markNotificationAsRead(notificationId: string, userId: string): Promise<void> {
    try {
      await prisma.alertNotification.updateMany({
        where: {
          id: notificationId,
          userId,
          type: 'IN_APP'
        },
        data: {
          status: 'READ',
          readAt: new Date()
        }
      });
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      throw error;
    }
  }
}
