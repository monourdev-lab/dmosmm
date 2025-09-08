import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { SiteCategory, SiteStatus, DownloadSpeed } from '@prisma/client';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/sites/cleanup - Direct cleanup endpoint
 * Removes all non-curated sites and ensures all 40 curated sites are synced
 */
export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const adminUser = authResponse.user;
    console.log('🚀 Starting direct database cleanup...');

    // Import curated sites
    const { supportedSites } = await import('@/data/supportedSites');
    const curatedSiteIds = supportedSites.map(site => site.id);
    
    console.log(`📋 Curated sites list: ${curatedSiteIds.length} sites`);
    console.log('🔍 Site IDs:', curatedSiteIds);

    // Step 1: Get current database sites
    const currentSites = await prisma.siteManagement.findMany({
      select: { siteId: true, name: true }
    });
    console.log(`📊 Current database sites: ${currentSites.length}`);
    console.log('🗂️ Current site IDs:', currentSites.map(s => s.siteId));

    // Step 2: Delete unwanted sites
    const sitesToDelete = currentSites.filter(s => !curatedSiteIds.includes(s.siteId));
    console.log(`🗑️ Sites to delete: ${sitesToDelete.length}`, sitesToDelete.map(s => s.siteId));

    const deleteResult = await prisma.siteManagement.deleteMany({
      where: {
        siteId: {
          notIn: curatedSiteIds
        }
      }
    });

    // Also clean up corresponding site pricing records
    await prisma.sitePricing.deleteMany({
      where: {
        siteId: {
          notIn: curatedSiteIds
        }
      }
    });

    console.log(`✅ Deleted ${deleteResult.count} unwanted sites`);

    // Step 3: Sync all curated sites
    const syncResults = {
      created: 0,
      updated: 0,
      removed: deleteResult.count,
      errors: [] as string[],
      details: [] as string[]
    };

    for (const site of supportedSites) {
      try {
        console.log(`🔄 Processing site: ${site.id} (${site.name})`);

        // Check if site exists
        const existingSite = await prisma.siteManagement.findUnique({
          where: { siteId: site.id },
        });

        // Map downloadSpeed properly
        const mapDownloadSpeed = (speed: string): DownloadSpeed => {
          switch (speed.toLowerCase()) {
            case 'premium': return DownloadSpeed.VERY_FAST;
            case 'fast': return DownloadSpeed.FAST;
            case 'medium': return DownloadSpeed.MEDIUM;
            case 'slow': return DownloadSpeed.SLOW;
            default: return DownloadSpeed.FAST;
          }
        };

        // Map status properly
        const mapStatus = (status: string): SiteStatus => {
          switch (status.toLowerCase()) {
            case 'online': return SiteStatus.ONLINE;
            case 'offline': return SiteStatus.OFFLINE;
            case 'maintenance': return SiteStatus.MAINTENANCE;
            case 'limited': return SiteStatus.MAINTENANCE;
            default: return SiteStatus.ONLINE;
          }
        };

        // Map category properly
        const mapCategory = (category: string): SiteCategory => {
          switch (category.toLowerCase()) {
            case 'design': return SiteCategory.DESIGN;
            case 'filehost': return SiteCategory.FILEHOST;
            case 'cloud': return SiteCategory.CLOUD;
            case 'torrent': return SiteCategory.TORRENT;
            default: return SiteCategory.DESIGN;
          }
        };

        const siteData = {
          name: site.name,
          domain: site.domain,
          category: mapCategory(site.category),
          status: mapStatus(site.status),
          isActive: site.status === 'online',
          isPremium: site.premium,
          description: site.description,
          descriptionAr: site.descriptionAr,
          features: site.features || [],
          icon: site.icon,
          downloadSpeed: mapDownloadSpeed(site.downloadSpeed),
          creditsRequired: 1.0, // Default credit cost
          lastUpdatedBy: adminUser.id,
        };

        if (existingSite) {
          await prisma.siteManagement.update({
            where: { siteId: site.id },
            data: siteData,
          });
          syncResults.updated++;
          syncResults.details.push(`Updated: ${site.name}`);
          console.log(`✅ Updated: ${site.name}`);
        } else {
          await prisma.siteManagement.create({
            data: {
              siteId: site.id,
              ...siteData,
              createdBy: adminUser.id,
            },
          });
          syncResults.created++;
          syncResults.details.push(`Created: ${site.name}`);
          console.log(`✅ Created: ${site.name}`);
        }

        // Also create/update pricing record
        await prisma.sitePricing.upsert({
          where: { siteId: site.id },
          update: {
            siteName: site.name,
            creditsRequired: 1.0,
            updatedBy: adminUser.id,
          },
          create: {
            siteId: site.id,
            siteName: site.name,
            creditsRequired: 1.0,
            updatedBy: adminUser.id,
          },
        });

      } catch (error) {
        console.error(`❌ Error syncing site ${site.id}:`, error);
        syncResults.errors.push(`Failed to sync ${site.id}: ${error}`);
      }
    }

    // Final verification
    const finalCount = await prisma.siteManagement.count({
      where: { isActive: true }
    });

    console.log(`🎉 Cleanup complete! Final active site count: ${finalCount}`);
    console.log(`📊 Results: ${syncResults.created} created, ${syncResults.updated} updated, ${syncResults.removed} removed`);

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'DATABASE_CLEANUP',
        details: `Database cleanup: ${syncResults.created} created, ${syncResults.updated} updated, ${syncResults.removed} removed. Final count: ${finalCount}`,
        ipAddress: request.ip || 'unknown',
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Database cleanup completed successfully',
      data: {
        syncResults,
        finalCount,
        curatedCount: supportedSites.length,
        summary: `Successfully synced ${supportedSites.length} curated sites. Database now contains ${finalCount} active sites.`
      },
    });

  } catch (error) {
    console.error('💥 Database cleanup failed:', error);
    return NextResponse.json(
      { 
        error: 'Database cleanup failed', 
        details: error instanceof Error ? error.message : 'Unknown error',
        success: false 
      },
      { status: 500 }
    );
  }
}
