import { prisma } from '@/lib/prisma';
import { supportedSites, type SupportedSite } from '@/data/supportedSites';

export interface UserSitePermissionData {
  siteId: string;
  status: 'ENABLED' | 'DISABLED';
  note?: string;
  updatedAt: Date;
}

/**
 * Get sites that are enabled for a specific user
 * @param userId - The user ID
 * @returns Array of enabled sites
 */
export async function getUserEnabledSites(userId: string): Promise<SupportedSite[]> {
  if (!userId) {
    // Return all sites if no user ID (fallback)
    return supportedSites;
  }

  try {
    // Get user's site permissions from database
    const permissions = await prisma.userSitePermission.findMany({
      where: { userId }
    });

    // Create a map of site permissions
    const permissionMap = new Map(permissions.map(p => [p.siteId, p.status]));

    // Filter supported sites based on permissions
    // If no permission exists for a site, default to ENABLED
    const enabledSites = supportedSites.filter(site => {
      const permission = permissionMap.get(site.id);
      return permission === undefined || permission === 'ENABLED';
    });

    return enabledSites;
  } catch (error) {
    console.error('Error fetching user site permissions:', error);
    // Return all sites as fallback
    return supportedSites;
  }
}

/**
 * Check if a specific site is enabled for a user
 * @param userId - The user ID
 * @param siteId - The site ID to check
 * @returns Boolean indicating if the site is enabled
 */
export async function isSiteEnabledForUser(userId: string, siteId: string): Promise<boolean> {
  if (!userId || !siteId) {
    return true; // Default to enabled
  }

  try {
    const permission = await prisma.userSitePermission.findUnique({
      where: {
        userId_siteId: {
          userId,
          siteId
        }
      }
    });

    // If no permission record exists, default to enabled
    // If permission exists, check if it's enabled
    return permission?.status !== 'DISABLED';
  } catch (error) {
    console.error('Error checking site permission:', error);
    return true; // Default to enabled on error
  }
}

/**
 * Get user's site permissions with details
 * @param userId - The user ID
 * @returns Array of user site permission data
 */
export async function getUserSitePermissions(userId: string): Promise<UserSitePermissionData[]> {
  if (!userId) {
    return [];
  }

  try {
    const permissions = await prisma.userSitePermission.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' }
    });

    return permissions.map(p => ({
      siteId: p.siteId,
      status: p.status as 'ENABLED' | 'DISABLED',
      note: p.note || undefined,
      updatedAt: p.updatedAt
    }));
  } catch (error) {
    console.error('Error fetching user site permissions:', error);
    return [];
  }
}

/**
 * Filter sites based on user permissions and additional criteria
 * @param userId - The user ID
 * @param filters - Additional filtering options
 * @returns Filtered array of sites
 */
export async function getFilteredSitesForUser(
  userId: string,
  filters?: {
    category?: string;
    status?: string;
    premium?: boolean;
    searchQuery?: string;
  }
): Promise<SupportedSite[]> {
  // First get user-enabled sites
  let sites = await getUserEnabledSites(userId);

  // Apply additional filters if provided
  if (filters) {
    if (filters.category) {
      sites = sites.filter(site => site.category === filters.category);
    }

    if (filters.status) {
      sites = sites.filter(site => site.status === filters.status);
    }

    if (typeof filters.premium === 'boolean') {
      sites = sites.filter(site => site.premium === filters.premium);
    }

    if (filters.searchQuery) {
      const query = filters.searchQuery.toLowerCase();
      sites = sites.filter(site => 
        site.name.toLowerCase().includes(query) ||
        site.domain.toLowerCase().includes(query) ||
        site.description.toLowerCase().includes(query) ||
        site.descriptionAr.toLowerCase().includes(query)
      );
    }
  }

  return sites;
}

/**
 * Get site statistics for a user
 * @param userId - The user ID
 * @returns Statistics about user's site access
 */
export async function getUserSiteStatistics(userId: string): Promise<{
  totalSites: number;
  enabledSites: number;
  disabledSites: number;
  premiumSites: number;
  freeSites: number;
  categoryCounts: Record<string, number>;
}> {
  const enabledSites = await getUserEnabledSites(userId);
  const allSites = supportedSites;
  
  const disabledCount = allSites.length - enabledSites.length;
  const premiumCount = enabledSites.filter(site => site.premium).length;
  const freeCount = enabledSites.filter(site => !site.premium).length;
  
  // Count sites by category
  const categoryCounts: Record<string, number> = {};
  enabledSites.forEach(site => {
    categoryCounts[site.category] = (categoryCounts[site.category] || 0) + 1;
  });

  return {
    totalSites: allSites.length,
    enabledSites: enabledSites.length,
    disabledSites: disabledCount,
    premiumSites: premiumCount,
    freeSites: freeCount,
    categoryCounts
  };
}
