import { PrismaClient } from '@prisma/client';
import { supportedSites } from '@/data/supportedSites';

const prisma = new PrismaClient();

const API_BASE_URL = process.env.MAIN_API_URL || 'https://nehtw.com/api';
const API_KEY = process.env.MAIN_API_KEY;

// Use ONLY curated supportedSites.ts - never fetch from external API
async function fetchCuratedSites() {
  try {
    console.log('🔒 SitePricingService: Using ONLY curated supportedSites.ts (40 legitimate design sites)');
    
    // Always use curated supportedSites.ts - ignore external API completely
    const curatedSites = supportedSites.filter(site => {
      // Only return legitimate design sites, never upload/cloud/file hosting sites
      return site.category === 'design' && site.status === 'online';
    });
    
    console.log(`✅ SitePricingService: Loaded ${curatedSites.length} legitimate design sites only`);
    return curatedSites;
  } catch (error) {
    console.warn('Error loading curated sites:', error);
    // Even on error, return only curated sites, never external API
    return supportedSites.filter(site => site.category === 'design' && site.status === 'online');
  }
}

export class SitePricingService {
  /**
   * Get the credit cost for a specific site
   */
  async getSiteCredits(siteId: string): Promise<number> {
    try {
      // Check if we have custom pricing for this site
      const sitePricing = await prisma.sitePricing.findFirst({
        where: {
          siteId,
          isActive: true,
          effectiveFrom: {
            lte: new Date()
          }
        },
        orderBy: {
          effectiveFrom: 'desc'
        }
      });

      if (sitePricing) {
        return sitePricing.creditsRequired;
      }

      // Fall back to default pricing based on site category
      const site = supportedSites.find(s => s.id === siteId);
      if (!site) {
        throw new Error(`Site with ID ${siteId} not found`);
      }

      // Default pricing based on category and premium status
      return this.getDefaultCredits(site.category, site.premium);

    } catch (error) {
      console.error(`Error getting site credits for ${siteId}:`, error);
      throw error;
    }
  }

  /**
   * Get pricing for multiple sites at once
   */
  async getMultipleSiteCredits(siteIds: string[]): Promise<Map<string, number>> {
    try {
      const pricingMap = new Map<string, number>();

      // Get all custom pricing for the requested sites
      const customPricing = await prisma.sitePricing.findMany({
        where: {
          siteId: { in: siteIds },
          isActive: true,
          effectiveFrom: {
            lte: new Date()
          }
        }
      });

      // Create a map of custom pricing
      const customPricingMap = new Map(
        customPricing.map(p => [p.siteId, p.creditsRequired])
      );

      // Process each site
      for (const siteId of siteIds) {
        if (customPricingMap.has(siteId)) {
          pricingMap.set(siteId, customPricingMap.get(siteId)!);
        } else {
          // Use default pricing
          const site = supportedSites.find(s => s.id === siteId);
          if (site) {
            pricingMap.set(siteId, this.getDefaultCredits(site.category, site.premium));
          }
        }
      }

      return pricingMap;

    } catch (error) {
      console.error('Error getting multiple site credits:', error);
      throw error;
    }
  }

  /**
   * Get all sites with their current pricing
   */
  async getAllSitePricing(): Promise<Array<{
    siteId: string;
    siteName: string;
    creditsRequired: number;
    isCustomPricing: boolean;
    category: string;
    premium: boolean;
    status: string;
  }>> {
    try {
      // Get all custom pricing
      const customPricing = await prisma.sitePricing.findMany({
        where: {
          isActive: true,
          effectiveFrom: {
            lte: new Date()
          }
        }
      });

      const customPricingMap = new Map(
        customPricing.map(p => [p.siteId, p])
      );

      // Fetch sites from curated supportedSites.ts only (no external API)
      const allSites = await fetchCuratedSites();
      
      // Process all sites from external API
      return allSites.map(site => {
        const customPrice = customPricingMap.get(site.id);
        
        return {
          siteId: site.id,
          siteName: site.name,
          creditsRequired: customPrice 
            ? customPrice.creditsRequired 
            : this.getDefaultCredits(site.category, site.premium),
          isCustomPricing: !!customPrice,
          category: site.category,
          premium: site.premium,
          status: site.status
        };
      });

    } catch (error) {
      console.error('Error getting all site pricing:', error);
      throw error;
    }
  }

  /**
   * Calculate total cost for multiple downloads
   */
  async calculateTotalCost(downloads: Array<{ siteId: string; quantity?: number }>): Promise<{
    totalCredits: number;
    breakdown: Array<{
      siteId: string;
      siteName: string;
      quantity: number;
      creditsPerDownload: number;
      totalCredits: number;
    }>;
  }> {
    try {
      const siteIds = downloads.map(d => d.siteId);
      const pricingMap = await this.getMultipleSiteCredits(siteIds);

      let totalCredits = 0;
      const breakdown = downloads.map(download => {
        const quantity = download.quantity || 1;
        const creditsPerDownload = pricingMap.get(download.siteId) || 1;
        const itemTotalCredits = creditsPerDownload * quantity;
        
        totalCredits += itemTotalCredits;

        const site = supportedSites.find(s => s.id === download.siteId);
        
        return {
          siteId: download.siteId,
          siteName: site?.name || 'Unknown Site',
          quantity,
          creditsPerDownload,
          totalCredits: itemTotalCredits
        };
      });

      return {
        totalCredits,
        breakdown
      };

    } catch (error) {
      console.error('Error calculating total cost:', error);
      throw error;
    }
  }

  /**
   * Check if user has enough credits for a download
   */
  async canUserAfford(userId: string, siteId: string, quantity: number = 1): Promise<{
    canAfford: boolean;
    userCredits: number;
    requiredCredits: number;
    shortfall: number;
  }> {
    try {
      // Get user's current credits
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { credits: true }
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Get site pricing
      const creditsPerDownload = await this.getSiteCredits(siteId);
      const requiredCredits = creditsPerDownload * quantity;

      const canAfford = user.credits >= requiredCredits;
      const shortfall = canAfford ? 0 : requiredCredits - user.credits;

      return {
        canAfford,
        userCredits: user.credits,
        requiredCredits,
        shortfall
      };

    } catch (error) {
      console.error('Error checking if user can afford:', error);
      throw error;
    }
  }

  /**
   * Get default credits based on site category and premium status
   */
  private getDefaultCredits(category: string, premium: boolean): number {
    // Default pricing matrix
    const defaultPricing = {
      design: premium ? 3 : 2,
      filehost: 1,
      cloud: premium ? 2 : 1,
      torrent: 1
    };

    return defaultPricing[category as keyof typeof defaultPricing] || 1;
  }

  /**
   * Get pricing statistics for admin dashboard
   */
  async getPricingStatistics(): Promise<{
    totalSites: number;
    sitesWithCustomPricing: number;
    averageCredits: number;
    priceDistribution: { [credits: number]: number };
    categoryBreakdown: { [category: string]: { sites: number; avgCredits: number } };
  }> {
    try {
      const allPricing = await this.getAllSitePricing();

      const totalSites = allPricing.length;
      const sitesWithCustomPricing = allPricing.filter(p => p.isCustomPricing).length;
      const averageCredits = Math.round(
        allPricing.reduce((sum, p) => sum + p.creditsRequired, 0) / totalSites
      );

      // Price distribution
      const priceDistribution: { [credits: number]: number } = {};
      allPricing.forEach(p => {
        priceDistribution[p.creditsRequired] = (priceDistribution[p.creditsRequired] || 0) + 1;
      });

      // Category breakdown
      const categoryBreakdown: { [category: string]: { sites: number; avgCredits: number } } = {};
      const categoriesData = allPricing.reduce((acc, p) => {
        if (!acc[p.category]) {
          acc[p.category] = [];
        }
        acc[p.category].push(p.creditsRequired);
        return acc;
      }, {} as { [category: string]: number[] });

      Object.entries(categoriesData).forEach(([category, credits]) => {
        categoryBreakdown[category] = {
          sites: credits.length,
          avgCredits: Math.round(credits.reduce((sum, c) => sum + c, 0) / credits.length)
        };
      });

      return {
        totalSites,
        sitesWithCustomPricing,
        averageCredits,
        priceDistribution,
        categoryBreakdown
      };

    } catch (error) {
      console.error('Error getting pricing statistics:', error);
      throw error;
    }
  }
}
