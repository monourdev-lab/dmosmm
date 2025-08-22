'use client';

import { useState, useEffect } from 'react';
import { supportedSites, type SupportedSite } from '@/data/supportedSites';

interface SiteStatusUpdate {
  siteId: string;
  status: SupportedSite['status'];
  lastChecked: Date;
}

export function useSiteStatus() {
  const [siteStatuses, setSiteStatuses] = useState<Map<string, SiteStatusUpdate>>(new Map());
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [isChecking, setIsChecking] = useState(false);

  // Initialize statuses
  useEffect(() => {
    const initialStatuses = new Map();
    supportedSites.forEach(site => {
      initialStatuses.set(site.id, {
        siteId: site.id,
        status: site.status,
        lastChecked: new Date()
      });
    });
    setSiteStatuses(initialStatuses);
  }, []);

  // Simulate periodic status checking
  useEffect(() => {
    const checkInterval = setInterval(() => {
      checkSiteStatuses();
    }, 30000); // Check every 30 seconds

    return () => clearInterval(checkInterval);
  }, []);

  const checkSiteStatuses = async () => {
    setIsChecking(true);
    
    // Simulate status checking with random changes
    const updatedStatuses = new Map(siteStatuses);
    const now = new Date();
    
    supportedSites.forEach(site => {
      // Simulate occasional status changes (5% chance)
      if (Math.random() < 0.05) {
        const possibleStatuses: SupportedSite['status'][] = ['online', 'offline', 'maintenance', 'limited'];
        const currentStatus = siteStatuses.get(site.id)?.status || site.status;
        
        // Bias towards 'online' status (80% chance)
        let newStatus: SupportedSite['status'];
        if (Math.random() < 0.8) {
          newStatus = 'online';
        } else {
          newStatus = possibleStatuses[Math.floor(Math.random() * possibleStatuses.length)];
        }
        
        // Don't change if already the same
        if (newStatus !== currentStatus) {
          updatedStatuses.set(site.id, {
            siteId: site.id,
            status: newStatus,
            lastChecked: now
          });
        }
      } else {
        // Update last checked time
        const existing = updatedStatuses.get(site.id);
        if (existing) {
          updatedStatuses.set(site.id, {
            ...existing,
            lastChecked: now
          });
        }
      }
    });
    
    setSiteStatuses(updatedStatuses);
    setLastUpdate(now);
    setIsChecking(false);
  };

  const getSiteStatus = (siteId: string): SupportedSite['status'] => {
    return siteStatuses.get(siteId)?.status || 'offline';
  };

  const getSiteLastChecked = (siteId: string): Date => {
    return siteStatuses.get(siteId)?.lastChecked || new Date();
  };

  const getOnlineSitesCount = (): number => {
    return Array.from(siteStatuses.values()).filter(status => status.status === 'online').length;
  };

  const getStatusCounts = () => {
    const counts = {
      online: 0,
      offline: 0,
      maintenance: 0,
      limited: 0
    };

    Array.from(siteStatuses.values()).forEach(status => {
      counts[status.status]++;
    });

    return counts;
  };

  const manualRefresh = () => {
    checkSiteStatuses();
  };

  return {
    getSiteStatus,
    getSiteLastChecked,
    getOnlineSitesCount,
    getStatusCounts,
    lastUpdate,
    isChecking,
    manualRefresh
  };
}
