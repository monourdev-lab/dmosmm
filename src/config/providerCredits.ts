/**
 * Provider credit costs configuration
 * Now uses database pricing with fallback to static configuration
 */

import { SitePricingService } from '@/services/pricing/SitePricingService';

export interface ProviderCreditConfig {
  [key: string]: {
    credits: number;
    displayName: string;
    displayNameAr: string;
  };
}

// Static fallback configuration (only used when database is unavailable)
const FALLBACK_PROVIDER_COSTS: ProviderCreditConfig = {
  // Premium providers
  'shutterstock': {
    credits: 3,
    displayName: 'Shutterstock',
    displayNameAr: 'شاتر ستوك'
  },
  'adobestock': {
    credits: 3,
    displayName: 'Adobe Stock',
    displayNameAr: 'أدوبي ستوك'
  },
  'adobe': {
    credits: 3,
    displayName: 'Adobe Stock',
    displayNameAr: 'أدوبي ستوك'
  },
  'istockphoto': {
    credits: 2,
    displayName: 'iStock',
    displayNameAr: 'آي ستوك'
  },
  'istock': {
    credits: 2,
    displayName: 'iStock',
    displayNameAr: 'آي ستوك'
  },
  'gettyimages': {
    credits: 4,
    displayName: 'Getty Images',
    displayNameAr: 'جيتي إيمجز'
  },
  'depositphotos': {
    credits: 2,
    displayName: 'Depositphotos',
    displayNameAr: 'ديبوزيت فوتوس'
  },
  
  // Standard providers
  'freepik': {
    credits: 2,
    displayName: 'Freepik',
    displayNameAr: 'فريبيك'
  },
  'pngtree': {
    credits: 1,
    displayName: 'PNGTree',
    displayNameAr: 'بي إن جي تري'
  },
  'vecteezy': {
    credits: 1,
    displayName: 'Vecteezy',
    displayNameAr: 'فيكتيزي'
  },
  '123rf': {
    credits: 2,
    displayName: '123RF',
    displayNameAr: '123 آر إف'
  },
  
  // Default fallback
  'default': {
    credits: 1,
    displayName: 'Unknown Provider',
    displayNameAr: 'مزود غير معروف'
  }
};

// Cache for database pricing (to avoid excessive DB calls)
let pricingCache: Map<string, number> | null = null;
let cacheLastUpdate: number = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Get credit cost for a specific provider (now uses database pricing)
 */
export async function getProviderCreditCost(provider: string): Promise<number> {
  try {
    const pricingService = new SitePricingService();
    return await pricingService.getSiteCredits(provider);
  } catch (error) {
    console.error(`Error getting provider credit cost for ${provider}:`, error);
    // Fallback to static configuration
    return getProviderCreditCostSync(provider);
  }
}

/**
 * Synchronous version for backward compatibility (uses cache or fallback)
 */
export function getProviderCreditCostSync(provider: string): number {
  const normalizedProvider = provider.toLowerCase();
  
  // Check cache first
  if (pricingCache && Date.now() - cacheLastUpdate < CACHE_DURATION) {
    const cachedPrice = pricingCache.get(normalizedProvider);
    if (cachedPrice !== undefined) {
      return cachedPrice;
    }
  }
  
  // Fallback to static configuration
  const config = FALLBACK_PROVIDER_COSTS[normalizedProvider];
  return config?.credits ?? FALLBACK_PROVIDER_COSTS.default.credits;
}

/**
 * Update pricing cache from database
 */
export async function updatePricingCache(): Promise<void> {
  try {
    const pricingService = new SitePricingService();
    const allPricing = await pricingService.getAllSitePricing();
    
    pricingCache = new Map();
    allPricing.forEach(site => {
      pricingCache!.set(site.siteId.toLowerCase(), site.creditsRequired);
    });
    cacheLastUpdate = Date.now();
    
    console.log('Pricing cache updated with', pricingCache.size, 'entries');
  } catch (error) {
    console.error('Error updating pricing cache:', error);
  }
}

/**
 * Get provider display information
 */
export function getProviderInfo(provider: string): {
  credits: number;
  displayName: string;
  displayNameAr: string;
} {
  const normalizedProvider = provider.toLowerCase();
  const config = FALLBACK_PROVIDER_COSTS[normalizedProvider];
  return config ?? FALLBACK_PROVIDER_COSTS.default;
}

/**
 * Get all available providers with their credit costs (synchronous version)
 */
export function getAllProviders(): Array<{
  key: string;
  credits: number;
  displayName: string;
  displayNameAr: string;
}> {
  return Object.entries(FALLBACK_PROVIDER_COSTS)
    .filter(([key]) => key !== 'default')
    .map(([key, config]) => ({
      key,
      ...config
    }));
}

/**
 * Get all providers with database pricing (async version)
 */
export async function getAllProvidersWithDbPricing(): Promise<Array<{
  key: string;
  credits: number;
  displayName: string;
  displayNameAr: string;
}>> {
  try {
    const pricingService = new SitePricingService();
    const allPricing = await pricingService.getAllSitePricing();
    
    return allPricing.map(site => {
      const fallbackInfo = getProviderInfo(site.siteId);
      return {
        key: site.siteId,
        credits: site.creditsRequired,
        displayName: fallbackInfo.displayName,
        displayNameAr: fallbackInfo.displayNameAr
      };
    });
  } catch (error) {
    console.error('Error getting providers with DB pricing:', error);
    return getAllProviders();
  }
}
