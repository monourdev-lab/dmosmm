'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useSession } from 'next-auth/react';

export interface SitePermission {
  id: string;
  name: string;
  domain: string;
  category: string;
  status: 'online' | 'offline' | 'maintenance';
  premium: boolean;
  description: string;
  descriptionAr: string;
  enabled: boolean; // Permission status for the user
  cost: number;
}

interface UserSitePermissionsContextType {
  enabledSites: SitePermission[];
  loading: boolean;
  error: string | null;
  refreshSites: () => Promise<void>;
  isRefreshing: boolean;
  lastUpdated: Date | null;
  stats: {
    totalSites: number;
    enabledCount: number;
    disabledCount: number;
    premiumCount: number;
    freeCount: number;
    categoryBreakdown: Record<string, number>;
  } | null;
}

const UserSitePermissionsContext = createContext<UserSitePermissionsContextType | undefined>(undefined);

export const useUserSitePermissions = () => {
  const context = useContext(UserSitePermissionsContext);
  if (context === undefined) {
    throw new Error('useUserSitePermissions must be used within a UserSitePermissionsProvider');
  }
  return context;
};

interface UserSitePermissionsProviderProps {
  children: React.ReactNode;
  refreshInterval?: number; // Optional auto-refresh interval in milliseconds
}

export const UserSitePermissionsProvider: React.FC<UserSitePermissionsProviderProps> = ({ 
  children,
  refreshInterval = 5 * 60 * 1000 // Default 5 minutes
}) => {
  const { data: session } = useSession();
  const [enabledSites, setEnabledSites] = useState<SitePermission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [stats, setStats] = useState<UserSitePermissionsContextType['stats']>(null);

  const fetchEnabledSites = useCallback(async (isRefresh = false) => {
    if (!session?.user) return;

    if (isRefresh) {
      setIsRefreshing(true);
    } else {
      setLoading(true);
    }
    
    setError(null);

    try {
      console.log('🔄 Fetching user enabled sites...');
      const response = await fetch('/api/user-enabled-sites');
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.success || !Array.isArray(data.sites)) {
        throw new Error('Invalid response format from server');
      }

      // Transform API response to expected format
      const transformedSites: SitePermission[] = data.sites.map((site: any) => ({
        id: site.id,
        name: site.name,
        domain: site.domain,
        category: site.category,
        status: site.status,
        premium: site.premium,
        description: site.description,
        descriptionAr: site.descriptionAr,
        enabled: true, // These are already filtered enabled sites
        cost: site.cost || 1
      }));

      setEnabledSites(transformedSites);
      
      // Calculate stats
      const totalSites = transformedSites.length;
      const enabledCount = transformedSites.filter(s => s.enabled).length;
      const disabledCount = totalSites - enabledCount;
      const premiumCount = transformedSites.filter(s => s.premium).length;
      const freeCount = totalSites - premiumCount;
      
      const categoryBreakdown: Record<string, number> = {};
      transformedSites.forEach(site => {
        categoryBreakdown[site.category] = (categoryBreakdown[site.category] || 0) + 1;
      });

      setStats({
        totalSites,
        enabledCount,
        disabledCount,
        premiumCount,
        freeCount,
        categoryBreakdown
      });

      setLastUpdated(new Date());
      console.log('✅ Successfully loaded', totalSites, 'enabled sites');
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'خطأ في تحميل المواقع المدعومة';
      console.error('❌ Error fetching enabled sites:', err);
      setError(errorMessage);
      setEnabledSites([]);
      setStats(null);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [session?.user]);

  const refreshSites = useCallback(async () => {
    await fetchEnabledSites(true);
  }, [fetchEnabledSites]);

  // Initial load
  useEffect(() => {
    if (session?.user) {
      fetchEnabledSites();
    }
  }, [session?.user, fetchEnabledSites]);

  // Auto-refresh interval
  useEffect(() => {
    if (!refreshInterval || !session?.user) return;

    const interval = setInterval(() => {
      console.log('🔄 Auto-refreshing site permissions...');
      refreshSites();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval, session?.user, refreshSites]);

  // Listen for focus events to refresh when user comes back to tab
  useEffect(() => {
    const handleFocus = () => {
      if (session?.user && lastUpdated) {
        const timeSinceUpdate = Date.now() - lastUpdated.getTime();
        // Refresh if more than 2 minutes have passed
        if (timeSinceUpdate > 2 * 60 * 1000) {
          console.log('🔄 Refreshing on focus after', Math.round(timeSinceUpdate / 1000), 'seconds');
          refreshSites();
        }
      }
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [session?.user, lastUpdated, refreshSites]);

  const contextValue: UserSitePermissionsContextType = {
    enabledSites,
    loading,
    error,
    refreshSites,
    isRefreshing,
    lastUpdated,
    stats
  };

  return (
    <UserSitePermissionsContext.Provider value={contextValue}>
      {children}
    </UserSitePermissionsContext.Provider>
  );
};
