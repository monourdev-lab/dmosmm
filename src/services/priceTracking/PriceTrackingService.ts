import { PrismaClient } from '@prisma/client';
import { supportedSites } from '@/data/supportedSites';
import { NotificationService } from '../notifications/NotificationService';

const prisma = new PrismaClient();

export interface PriceData {
  siteId: string;
  siteName: string;
  price: number; // in credits
  metadata?: any;
}

export class PriceTrackingService {
  private notificationService: NotificationService;

  constructor() {
    this.notificationService = new NotificationService();
  }

  /**
   * Main method to check prices for all active sites and trigger alerts
   */
  async checkAllSitePrices(): Promise<void> {
    console.log('🔍 Starting price tracking check...');
    
    try {
      const onlineSites = supportedSites.filter(site => site.status === 'online');
      console.log(`📊 Checking prices for ${onlineSites.length} online sites`);

      for (const site of onlineSites) {
        try {
          await this.checkSitePrice(site.id, site.name);
        } catch (error) {
          console.error(`❌ Error checking price for ${site.name}:`, error);
        }
      }

      console.log('✅ Price tracking check completed');
    } catch (error) {
      console.error('❌ Fatal error in price tracking:', error);
      throw error;
    }
  }

  /**
   * Check price for a specific site
   */
  async checkSitePrice(siteId: string, siteName: string): Promise<void> {
    try {
      // Get current price from provider API (for now, we'll use mock data)
      const currentPrice = await this.getCurrentPrice(siteId);
      
      if (currentPrice === null) {
        console.log(`⚠️  No price data available for ${siteName}`);
        return;
      }

      // Store price history
      await this.storePriceHistory(siteId, siteName, currentPrice);

      // Check for alerts that should be triggered
      await this.checkPriceAlerts(siteId, siteName, currentPrice);

      console.log(`✅ Price check completed for ${siteName}: ${currentPrice} credits`);
    } catch (error) {
      console.error(`❌ Error checking price for ${siteName}:`, error);
      throw error;
    }
  }

  /**
   * Get current price from external API or database
   * TODO: Replace with actual API integration
   */
  private async getCurrentPrice(siteId: string): Promise<number | null> {
    // Mock price data - replace with real API integration
    const mockPrices: Record<string, number> = {
      'shutterstock': Math.floor(Math.random() * 3) + 2, // 2-4 credits
      'freepik': Math.floor(Math.random() * 2) + 1, // 1-2 credits
      'envato': Math.floor(Math.random() * 4) + 3, // 3-6 credits
      'adobe-stock': Math.floor(Math.random() * 3) + 3, // 3-5 credits
      'vectorstock': Math.floor(Math.random() * 2) + 2, // 2-3 credits
      'getty-images': Math.floor(Math.random() * 5) + 4, // 4-8 credits
    };

    // Simulate 5% chance of no price data (API failure, etc.)
    if (Math.random() < 0.05) {
      return null;
    }

    return mockPrices[siteId] || Math.floor(Math.random() * 3) + 1;
  }

  /**
   * Store price history in database
   */
  private async storePriceHistory(siteId: string, siteName: string, price: number): Promise<void> {
    try {
      // Check if we already have a recent price record (within last hour)
      const recentPrice = await prisma.sitePriceHistory.findFirst({
        where: {
          siteId,
          recordedAt: {
            gte: new Date(Date.now() - 60 * 60 * 1000) // 1 hour ago
          }
        },
        orderBy: {
          recordedAt: 'desc'
        }
      });

      // Only store if price has changed or if it's been more than an hour
      if (!recentPrice || recentPrice.price !== price) {
        await prisma.sitePriceHistory.create({
          data: {
            siteId,
            siteName,
            price,
            recordedAt: new Date(),
            isActive: true,
            metadata: {
              source: 'price_tracking_service',
              timestamp: new Date().toISOString()
            }
          }
        });

        console.log(`💾 Stored price history for ${siteName}: ${price} credits`);
      }
    } catch (error) {
      console.error(`❌ Error storing price history for ${siteName}:`, error);
      throw error;
    }
  }

  /**
   * Check for price alerts that should be triggered
   */
  private async checkPriceAlerts(siteId: string, siteName: string, currentPrice: number): Promise<void> {
    try {
      // Get all active alerts for this site
      const alerts = await prisma.priceAlert.findMany({
        where: {
          siteId,
          isActive: true,
          isTriggered: false
        },
        include: {
          user: true,
          notifications: true
        }
      });

      console.log(`🔔 Found ${alerts.length} active alerts for ${siteName}`);

      for (const alert of alerts) {
        const shouldTrigger = this.shouldTriggerAlert(alert, currentPrice);
        
        if (shouldTrigger) {
          await this.triggerAlert(alert, currentPrice);
        }
      }
    } catch (error) {
      console.error(`❌ Error checking alerts for ${siteName}:`, error);
      throw error;
    }
  }

  /**
   * Determine if an alert should be triggered based on current price
   */
  private shouldTriggerAlert(alert: any, currentPrice: number): boolean {
    switch (alert.alertType) {
      case 'PRICE_DROP':
        return currentPrice <= alert.targetPrice;
      case 'PRICE_INCREASE':
        return currentPrice >= alert.targetPrice;
      case 'PRICE_EXACT':
        return currentPrice === alert.targetPrice;
      default:
        return false;
    }
  }

  /**
   * Trigger an alert and send notifications
   */
  private async triggerAlert(alert: any, currentPrice: number): Promise<void> {
    try {
      // Update alert as triggered
      await prisma.priceAlert.update({
        where: { id: alert.id },
        data: {
          isTriggered: true,
          triggeredAt: new Date(),
          currentPrice: currentPrice
        }
      });

      // Send notifications
      await this.notificationService.sendPriceAlertNotification(alert, currentPrice);

      console.log(`🚨 Alert triggered for ${alert.siteName}: ${currentPrice} credits (target: ${alert.targetPrice})`);
    } catch (error) {
      console.error(`❌ Error triggering alert for ${alert.siteName}:`, error);
      throw error;
    }
  }

  /**
   * Get price history for a site
   */
  async getPriceHistory(siteId: string, days: number = 30): Promise<any[]> {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const history = await prisma.sitePriceHistory.findMany({
        where: {
          siteId,
          recordedAt: {
            gte: startDate
          },
          isActive: true
        },
        orderBy: {
          recordedAt: 'asc'
        },
        select: {
          price: true,
          recordedAt: true,
          metadata: true
        }
      });

      return history;
    } catch (error) {
      console.error(`❌ Error fetching price history for ${siteId}:`, error);
      throw error;
    }
  }

  /**
   * Get current price for a site
   */
  async getSiteCurrentPrice(siteId: string): Promise<number | null> {
    try {
      const latestPrice = await prisma.sitePriceHistory.findFirst({
        where: {
          siteId,
          isActive: true
        },
        orderBy: {
          recordedAt: 'desc'
        },
        select: {
          price: true,
          recordedAt: true
        }
      });

      return latestPrice?.price || null;
    } catch (error) {
      console.error(`❌ Error fetching current price for ${siteId}:`, error);
      throw error;
    }
  }

  /**
   * Cleanup old price history records
   */
  async cleanupOldPriceHistory(daysToKeep: number = 90): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

      const result = await prisma.sitePriceHistory.deleteMany({
        where: {
          recordedAt: {
            lt: cutoffDate
          }
        }
      });

      console.log(`🗑️  Cleaned up ${result.count} old price history records`);
    } catch (error) {
      console.error('❌ Error cleaning up old price history:', error);
      throw error;
    }
  }
}
