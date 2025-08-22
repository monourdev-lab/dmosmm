/**
 * Provider credit costs configuration
 * Defines how many credits each provider costs per download
 */

export interface ProviderCreditConfig {
  [key: string]: {
    credits: number;
    displayName: string;
    displayNameAr: string;
  };
}

export const PROVIDER_CREDIT_COSTS: ProviderCreditConfig = {
  // Premium providers (based on actual API costs + reasonable margin)
  'shutterstock': {
    credits: 15, // User-facing cost (API cost is 0.37, this should never be shown to users)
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
  
  // Standard providers (medium cost)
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

/**
 * Get credit cost for a specific provider
 */
export function getProviderCreditCost(provider: string): number {
  const normalizedProvider = provider.toLowerCase();
  const config = PROVIDER_CREDIT_COSTS[normalizedProvider];
  return config?.credits ?? PROVIDER_CREDIT_COSTS.default.credits;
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
  const config = PROVIDER_CREDIT_COSTS[normalizedProvider];
  return config ?? PROVIDER_CREDIT_COSTS.default;
}

/**
 * Get all available providers with their credit costs
 */
export function getAllProviders(): Array<{
  key: string;
  credits: number;
  displayName: string;
  displayNameAr: string;
}> {
  return Object.entries(PROVIDER_CREDIT_COSTS)
    .filter(([key]) => key !== 'default')
    .map(([key, config]) => ({
      key,
      ...config
    }));
}
