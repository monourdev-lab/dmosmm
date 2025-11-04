import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const API_BASE_URL = process.env.MAIN_API_URL || 'https://nehtw.com/api';
const API_KEY = process.env.MAIN_API_KEY;

// Validation schemas
const createSiteSchema = z.object({
  siteId: z.string().min(1, 'Site ID is required'),
  name: z.string().min(1, 'Site name is required'),
  nameAr: z.string().optional(),
  domain: z.string().url().optional(),
  category: z.enum(['DESIGN', 'FILEHOST', 'CLOUD', 'TORRENT', 'VIDEO', 'AUDIO', 'GRAPHICS', 'PHOTOGRAPHY', 'TEMPLATES', 'ICONS', 'FONTS', 'OTHER']).default('DESIGN'),
  subcategory: z.string().optional(),
  description: z.string().optional(),
  descriptionAr: z.string().optional(),
  icon: z.string().optional(),
  iconType: z.enum(['IMAGE', 'EMOJI', 'SVG']).default('IMAGE'),
  status: z.enum(['ONLINE', 'OFFLINE', 'MAINTENANCE', 'DEPRECATED', 'TESTING']).default('ONLINE'),
  isActive: z.boolean().default(true),
  isPremium: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  creditsRequired: z.number().min(0.1).max(50).default(1.0),
  originalPrice: z.number().min(0).optional(),
  priceType: z.enum(['CREDITS', 'USD', 'FREE']).default('CREDITS'),
  sortOrder: z.number().int().default(0),
  popularity: z.number().int().default(0),
  quality: z.enum(['EXCELLENT', 'GOOD', 'FAIR', 'POOR']).default('GOOD'),
  features: z.array(z.string()).default([]),
  featuresAr: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
  supportedFormats: z.array(z.string()).default([]),
  downloadSpeed: z.enum(['VERY_FAST', 'FAST', 'MEDIUM', 'SLOW', 'VERY_SLOW']).default('FAST'),
  successRate: z.number().min(0).max(100).default(95.0),
  avgResponseTime: z.number().int().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  keywords: z.array(z.string()).default([]),
  notes: z.string().optional(),
});

const updateSiteSchema = createSiteSchema.partial().omit({ siteId: true });

const bulkUpdateSchema = z.object({
  siteIds: z.array(z.string()).min(1, 'At least one site ID is required'),
  updates: updateSiteSchema,
});

const reorderSchema = z.object({
  sites: z.array(z.object({
    siteId: z.string(),
    sortOrder: z.number().int(),
  })).min(1),
});

// DISABLED - Do not fetch from external API to prevent unwanted sites
// Use only curated supportedSites.ts or database sites
async function fetchExternalSites() {
  console.log('🔒 Admin Sites: External API disabled - using only curated sites');
  return {}; // Return empty object to prevent external site sync
}

// Helper function to clean up database and keep only curated sites
async function cleanupDatabaseSites(adminId: string) {
  const { supportedSites } = await import('@/data/supportedSites');
  const curatedSiteIds = supportedSites.map(site => site.id);
  
  console.log(`🧹 Cleaning up database - syncing all ${curatedSiteIds.length} curated sites`);
  
  // Delete sites that are not in the curated list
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
  
  console.log(`🗑️ Removed ${deleteResult.count} unwanted sites from database`);
  
  // Now sync ALL curated sites to ensure they exist in database (not just online ones)
  const syncResults = {
    created: 0,
    updated: 0,
    removed: deleteResult.count,
    errors: [] as string[],
  };
  
  // Use ALL supportedSites instead of just getOnlineSites()
  console.log(`🔄 Syncing ${supportedSites.length} curated sites to database...`);
  
  for (let i = 0; i < supportedSites.length; i++) {
    const site = supportedSites[i];
    try {
      // Check if site already exists
      const existingSite = await prisma.siteManagement.findUnique({
        where: { siteId: site.id },
      });

      const siteData = {
        name: site.name,
        domain: site.domain,
        category: site.category.toUpperCase() as any,
        status: site.status.toUpperCase() as any,
        isPremium: site.premium,
        description: site.description,
        descriptionAr: site.descriptionAr,
        features: site.features,
        icon: site.icon,
        downloadSpeed: site.downloadSpeed.toUpperCase().replace('PREMIUM', 'VERY_FAST') as any,
        sortOrder: existingSite?.sortOrder ?? i + 1, // Preserve existing order or use array position
        lastUpdatedBy: adminId,
      };

      if (existingSite) {
        await prisma.siteManagement.update({
          where: { siteId: site.id },
          data: siteData,
        });
        syncResults.updated++;
      } else {
        await prisma.siteManagement.create({
          data: {
            siteId: site.id,
            ...siteData,
            createdBy: adminId,
          },
        });
        syncResults.created++;
      }
      
      // Also create/update pricing record for compatibility
      await prisma.sitePricing.upsert({
        where: { siteId: site.id },
        update: {
          siteName: site.name,
          creditsRequired: 1.0, // Default credit cost
          updatedBy: adminId,
        },
        create: {
          siteId: site.id,
          siteName: site.name,
          creditsRequired: 1.0,
          updatedBy: adminId,
        },
      });
      
    } catch (error) {
      console.error(`Error syncing curated site ${site.id}:`, error);
      syncResults.errors.push(`Failed to sync ${site.id}: ${error}`);
    }
  }
  
  console.log(`✅ Curated sites sync complete: ${syncResults.created} created, ${syncResults.updated} updated, ${syncResults.removed} removed`);
  return syncResults;
}

// Helper function to sync external sites with database
async function syncExternalSites(adminId: string) {
  const externalSites = await fetchExternalSites();
  const syncResults = {
    created: 0,
    updated: 0,
    errors: [] as string[],
  };

  for (const [siteName, siteInfo] of Object.entries(externalSites)) {
    if (siteName === 'notificationChannel') continue;
    
    try {
      const info = siteInfo as any;
      const siteId = siteName.toLowerCase().replace(/[^a-z0-9]/g, '-');
      
      // Check if site already exists
      const existingSite = await prisma.siteManagement.findUnique({
        where: { siteId },
      });

      const siteData = {
        name: siteName,
        domain: info.domain || `${siteName.toLowerCase()}.com`,
        status: info.active !== false ? 'ONLINE' as const : 'OFFLINE' as const,
        isPremium: info.premium || false,
        description: info.description || `${siteName} stock content`,
        descriptionAr: info.descriptionAr || `محتوى ${siteName}`,
        features: info.features || ['Stock Content'],
        icon: info.icon,
        downloadSpeed: 'FAST' as const,
        lastUpdatedBy: adminId,
      };

      if (existingSite) {
        await prisma.siteManagement.update({
          where: { siteId },
          data: siteData,
        });
        syncResults.updated++;
      } else {
        await prisma.siteManagement.create({
          data: {
            siteId,
            ...siteData,
            createdBy: adminId,
          },
        });
        syncResults.created++;
      }
    } catch (error) {
      console.error(`Error syncing site ${siteName}:`, error);
      syncResults.errors.push(`Failed to sync ${siteName}: ${error}`);
    }
  }

  return syncResults;
}

/**
 * GET /api/admin/sites - Get all sites with comprehensive management data
 */
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const adminUser = authResponse.user;
    const { searchParams } = new URL(request.url);
    
    // Query parameters
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const sortBy = searchParams.get('sortBy') || 'sortOrder';
    const sortOrder = searchParams.get('sortOrder') || 'asc';
    const showInactive = searchParams.get('showInactive') === 'true';
    const sync = searchParams.get('sync') === 'true';

    // Clean up and sync with curated sites if requested
    let syncResults = null;
    if (sync) {
      syncResults = await cleanupDatabaseSites(adminUser.id);
    }

    // Build filters
    const where: any = {};
    
    if (!showInactive) {
      where.isActive = true;
    }
    
    if (category && category !== 'all') {
      where.category = category;
    }
    
    if (status && status !== 'all') {
      where.status = status;
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { nameAr: { contains: search, mode: 'insensitive' } },
        { siteId: { contains: search, mode: 'insensitive' } },
        { domain: { contains: search, mode: 'insensitive' } },
        { tags: { has: search } },
      ];
    }

    // Get sites with analytics
    let sites = await prisma.siteManagement.findMany({
      where,
      include: {
        analytics: {
          where: {
            date: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
          orderBy: { date: 'desc' },
          take: 30,
        },
      },
      orderBy: {
        [sortBy]: sortOrder as 'asc' | 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    // Get total count
    let totalCount = await prisma.siteManagement.count({ where });

    // Calculate stats
    let stats = await prisma.siteManagement.aggregate({
      where: { isActive: true },
      _count: {
        id: true,
      },
      _avg: {
        creditsRequired: true,
        successRate: true,
        popularity: true,
      },
    });

    let categoryStats = await prisma.siteManagement.groupBy({
      by: ['category'],
      where: { isActive: true },
      _count: { _all: true },
      _avg: {
        creditsRequired: true,
      },
    });

    // If no sites are found, automatically sync curated sites to ensure the page is functional
    let autoSyncResults: any = null;
    if (totalCount === 0) {
      try {
        autoSyncResults = await cleanupDatabaseSites(adminUser.id);

        // Re-fetch after syncing
        sites = await prisma.siteManagement.findMany({
          where,
          include: {
            analytics: {
              where: {
                date: {
                  gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
                },
              },
              orderBy: { date: 'desc' },
              take: 30,
            },
          },
          orderBy: {
            [sortBy]: sortOrder as 'asc' | 'desc',
          },
          skip: (page - 1) * limit,
          take: limit,
        });

        totalCount = await prisma.siteManagement.count({ where });
        stats = await prisma.siteManagement.aggregate({
          where: { isActive: true },
          _count: { id: true },
          _avg: { creditsRequired: true, successRate: true, popularity: true },
        });
        categoryStats = await prisma.siteManagement.groupBy({
          by: ['category'],
          where: { isActive: true },
          _count: { _all: true },
          _avg: { creditsRequired: true },
        });
      } catch (e) {
        console.warn('Auto-sync of curated sites failed:', e);
      }
    }

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'VIEW_SITES_MANAGEMENT',
        details: `Viewed sites management page (page: ${page}, filters: ${JSON.stringify({ category, status, search })})`,
        ipAddress: request.ip || 'unknown',
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        sites: sites.map(site => ({
          ...site,
          analyticsPreview: {
            totalDownloads: site.analytics.reduce((sum, a) => sum + a.downloads, 0),
            totalCreditsEarned: site.analytics.reduce((sum, a) => sum + a.creditsEarned, 0),
            avgSuccessRate: site.analytics.length > 0 
              ? site.analytics.reduce((sum, a) => sum + (a.successCount / (a.successCount + a.failureCount) * 100), 0) / site.analytics.length
              : site.successRate,
            recentActivity: site.analytics.slice(0, 7), // Last 7 days
          },
        })),
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit),
        },
        stats: {
          totalSites: stats._count.id,
          avgCreditsRequired: Math.round((stats._avg.creditsRequired || 0) * 100) / 100,
          avgSuccessRate: Math.round((stats._avg.successRate || 0) * 100) / 100,
          avgPopularity: Math.round((stats._avg.popularity || 0) * 100) / 100,
           categories: categoryStats.map(cat => ({
            category: cat.category,
            count: (cat._count as any)?._all ?? 0,
            avgCredits: Math.round((cat._avg.creditsRequired || 0) * 100) / 100,
          })),
        },
        syncResults: syncResults || autoSyncResults,
      },
    });

  } catch (error) {
    console.error('Error fetching sites management data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/sites - Create a new site
 */
export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const adminUser = authResponse.user;
    const body = await request.json();

    // Validate input
    const validatedData = createSiteSchema.parse(body);

    // Check if site already exists
    const existingSite = await prisma.siteManagement.findUnique({
      where: { siteId: validatedData.siteId },
    });

    if (existingSite) {
      return NextResponse.json(
        { error: 'Site with this ID already exists' },
        { status: 400 }
      );
    }

    // Create the site
    const newSite = await prisma.siteManagement.create({
      data: {
        ...validatedData,
        createdBy: adminUser.id,
        lastUpdatedBy: adminUser.id,
      },
    });

    // Also create/update pricing record for compatibility
    await prisma.sitePricing.upsert({
      where: { siteId: validatedData.siteId },
      update: {
        creditsRequired: validatedData.creditsRequired,
        siteName: validatedData.name,
        updatedBy: adminUser.id,
      },
      create: {
        siteId: validatedData.siteId,
        siteName: validatedData.name,
        creditsRequired: validatedData.creditsRequired,
        updatedBy: adminUser.id,
      },
    });

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'CREATE_SITE',
        details: `Created new site: ${validatedData.name} (${validatedData.siteId})`,
        ipAddress: request.ip || 'unknown',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Site ${validatedData.name} created successfully`,
      data: { site: newSite },
    });

  } catch (error) {
    console.error('Error creating site:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/sites - Bulk update sites or reorder
 */
export async function PUT(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const adminUser = authResponse.user;
    const body = await request.json();

    // Check if this is a drag & drop reorder operation
    if (body.reorder) {
      const { draggedSiteId, targetSiteId, position } = body.reorder;
      
      console.log(`🔄 Processing reorder: ${draggedSiteId} ${position} ${targetSiteId}`);
      
      // Get all sites ordered by current sortOrder
      const allSites = await prisma.siteManagement.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { siteId: true, sortOrder: true }
      });
      
      const draggedIndex = allSites.findIndex(s => s.siteId === draggedSiteId);
      const targetIndex = allSites.findIndex(s => s.siteId === targetSiteId);
      
      if (draggedIndex === -1 || targetIndex === -1) {
        return NextResponse.json(
          { error: 'Site not found for reordering' },
          { status: 400 }
        );
      }
      
      // Remove dragged site from array
      const draggedSite = allSites[draggedIndex];
      const reorderedSites = allSites.filter((_, index) => index !== draggedIndex);
      
      // Insert at new position
      const insertIndex = position === 'before' 
        ? (targetIndex > draggedIndex ? targetIndex - 1 : targetIndex)
        : (targetIndex >= draggedIndex ? targetIndex : targetIndex + 1);
      
      reorderedSites.splice(insertIndex, 0, draggedSite);
      
      // Update sortOrder for all sites
      const updatePromises = reorderedSites.map((site, index) =>
        prisma.siteManagement.update({
          where: { siteId: site.siteId },
          data: { 
            sortOrder: index + 1,
            lastUpdatedBy: adminUser.id,
          },
        })
      );

      await Promise.all(updatePromises);

      await prisma.adminLog.create({
        data: {
          adminId: adminUser.id,
          action: 'REORDER_SITES',
          details: `Moved ${draggedSiteId} ${position} ${targetSiteId}`,
          ipAddress: request.ip || 'unknown',
        },
      });

      console.log(`✅ Reorder completed: ${reorderedSites.length} sites updated`);

      return NextResponse.json({
        success: true,
        message: `Sites reordered successfully`,
      });
    }
    
    // Check if this is a bulk reorder operation
    if (body.action === 'reorder') {
      const validatedData = reorderSchema.parse(body);
      
      // Update sort orders
      const updatePromises = validatedData.sites.map(({ siteId, sortOrder }) =>
        prisma.siteManagement.update({
          where: { siteId },
          data: { 
            sortOrder,
            lastUpdatedBy: adminUser.id,
          },
        })
      );

      await Promise.all(updatePromises);

      await prisma.adminLog.create({
        data: {
          adminId: adminUser.id,
          action: 'REORDER_SITES',
          details: `Reordered ${validatedData.sites.length} sites`,
          ipAddress: request.ip || 'unknown',
        },
      });

      return NextResponse.json({
        success: true,
        message: `Reordered ${validatedData.sites.length} sites successfully`,
      });
    }

    // Otherwise, it's a bulk update
    const validatedData = bulkUpdateSchema.parse(body);

    const updateData = {
      ...validatedData.updates,
      lastUpdatedBy: adminUser.id,
    };

    // Bulk update sites
    const updateResult = await prisma.siteManagement.updateMany({
      where: {
        siteId: { in: validatedData.siteIds },
      },
      data: updateData,
    });

    // Update corresponding pricing records if credits changed
    if (validatedData.updates.creditsRequired !== undefined) {
      await prisma.sitePricing.updateMany({
        where: {
          siteId: { in: validatedData.siteIds },
        },
        data: {
          creditsRequired: validatedData.updates.creditsRequired,
          updatedBy: adminUser.id,
        },
      });
    }

    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'BULK_UPDATE_SITES',
        details: `Bulk updated ${updateResult.count} sites`,
        ipAddress: request.ip || 'unknown',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Updated ${updateResult.count} sites successfully`,
      data: { updatedCount: updateResult.count },
    });

  } catch (error) {
    console.error('Error in bulk operation:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
