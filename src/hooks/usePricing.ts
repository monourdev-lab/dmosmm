'use client';

import { useState, useEffect, useCallback } from 'react';

interface SitePricing {
  siteId: string;
  siteName: string;
  credits: number;
  isCustomPricing: boolean;
  category: string;
  premium: boolean;
  status: string;
}

interface UsePricingReturn {
  pricing: Map<string, number>;
  loading: boolean;
  error: string | null;
  refreshPricing: () => Promise<void>;
  getSiteCredits: (siteId: string) => number;
}

/**
 * Custom hook to manage site pricing with real-time database updates
 */
export function usePricing(): UsePricingReturn {
  const [pricing, setPricing] = useState<Map<string, number>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshPricing = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/pricing', {
        method: 'GET',
        headers: {
          'Cache-Control': 'no-cache'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch pricing');
      }

      // Convert array to Map for fast lookups
      const pricingMap = new Map<string, number>();
      result.data.forEach((site: SitePricing) => {
        pricingMap.set(site.siteId.toLowerCase(), site.credits);
      });

      setPricing(pricingMap);
      
      console.log('Pricing updated:', pricingMap.size, 'sites loaded');

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      console.error('Error fetching pricing:', err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  // Get credits for a specific site with fallback
  const getSiteCredits = useCallback((siteId: string): number => {
    if (!siteId) return 1;
    
    const normalizedId = siteId.toLowerCase();
    const credits = pricing.get(normalizedId);
    
    if (credits !== undefined) {
      return credits;
    }

    // Fallback logic based on site category/type
    const fallbackPricing: Record<string, number> = {
      'shutterstock': 3,
      'adobe': 3,
      'adobestock': 3,
      'istock': 2,
      'istockphoto': 2,
      'freepik': 2,
      'gettyimages': 4,
      'depositphotos': 2,
      'pngtree': 1,
      'vecteezy': 1,
      '123rf': 2
    };

    return fallbackPricing[normalizedId] || 1;
  }, [pricing]);

  // Initial load
  useEffect(() => {
    refreshPricing();
  }, [refreshPricing]);

  // Auto-refresh every 30 seconds to catch admin changes quickly
  useEffect(() => {
    const interval = setInterval(() => {
      refreshPricing();
    }, 30 * 1000); // 30 seconds for near real-time updates

    return () => clearInterval(interval);
  }, [refreshPricing]);

  // Listen for focus events to refresh pricing when user returns to tab
  useEffect(() => {
    const handleFocus = () => {
      console.log('Window focused - refreshing pricing');
      refreshPricing();
    };

    window.addEventListener('focus', handleFocus);
    
    return () => {
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshPricing]);

  // Listen for storage events (if admin changes pricing in another tab)
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'pricing-updated') {
        console.log('Pricing update detected from another tab');
        refreshPricing();
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [refreshPricing]);

  return {
    pricing,
    loading,
    error,
    refreshPricing,
    getSiteCredits
  };
}
