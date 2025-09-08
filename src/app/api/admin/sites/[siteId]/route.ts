import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const updateSiteSchema = z.object({
  name: z.string().min(1).optional(),
  nameAr: z.string().optional(),
  domain: z.string().url().optional(),
  category: z.enum(['DESIGN', 'FILEHOST', 'CLOUD', 'TORRENT', 'VIDEO', 'AUDIO', 'GRAPHICS', 'PHOTOGRAPHY', 'TEMPLATES', 'ICONS', 'FONTS', 'OTHER']).optional(),
  subcategory: z.string().optional(),
  description: z.string().optional(),
  descriptionAr: z.string().optional(),
  icon: z.string().optional(),
  iconType: z.enum(['IMAGE', 'EMOJI', 'SVG']).optional(),
  status: z.enum(['ONLINE', 'OFFLINE', 'MAINTENANCE', 'DEPRECATED', 'TESTING']).optional(),
  isActive: z.boolean().optional(),
  isPremium: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  creditsRequired: z.number().min(0.1).max(50).optional(),
  originalPrice: z.number().min(0).optional(),
  priceType: z.enum(['CREDITS', 'USD', 'FREE']).optional(),
  sortOrder: z.number().int().optional(),
  popularity: z.number().int().optional(),
  quality: z.enum(['EXCELLENT', 'GOOD', 'FAIR', 'POOR']).optional(),
  features: z.array(z.string()).optional(),
  featuresAr: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  supportedFormats: z.array(z.string()).optional(),
  downloadSpeed: z.enum(['VERY_FAST', 'FAST', 'MEDIUM', 'SLOW', 'VERY_SLOW']).optional(),
  successRate: z.number().min(0).max(100).optional(),
  avgResponseTime: z.number().int().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  notes: z.string().optional(),
});

/**
 * GET /api/admin/sites/[siteId] - Get detailed site information
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { siteId: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const adminUser = authResponse.user;
    const { siteId } = params;

    // Get site with full analytics
    const site = await prisma.siteManagement.findUnique({
      where: { siteId },
      include: {
        analytics: {
          orderBy: { date: 'desc' },
          take: 90, // Last 90 days
        },
      },
    });

    if (!site) {
      return NextResponse.json(
        { error: 'Site not found' },
        { status: 404 }
      );
    }

    // Calculate analytics summary
    const analytics = {
      last30Days: {
        downloads: site.analytics.slice(0, 30).reduce((sum, a) => sum + a.downloads, 0),
        creditsEarned: site.analytics.slice(0, 30).reduce((sum, a) => sum + a.creditsEarned, 0),
        successRate: site.analytics.slice(0, 30).length > 0 
          ? site.analytics.slice(0, 30).reduce((sum, a) => sum + (a.successCount / Math.max(a.successCount + a.failureCount, 1) * 100), 0) / site.analytics.slice(0, 30).length
          : site.successRate,
      },
      last7Days: {
        downloads: site.analytics.slice(0, 7).reduce((sum, a) => sum + a.downloads, 0),
        creditsEarned: site.analytics.slice(0, 7).reduce((sum, a) => sum + a.creditsEarned, 0),
        successRate: site.analytics.slice(0, 7).length > 0 
          ? site.analytics.slice(0, 7).reduce((sum, a) => sum + (a.successCount / Math.max(a.successCount + a.failureCount, 1) * 100), 0) / site.analytics.slice(0, 7).length
          : site.successRate,
      },
      allTime: {
        downloads: site.analytics.reduce((sum, a) => sum + a.downloads, 0),
        creditsEarned: site.analytics.reduce((sum, a) => sum + a.creditsEarned, 0),
        avgResponseTime: site.avgResponseTime,
      },
      chartData: site.analytics.slice(0, 30).map(a => ({
        date: a.date.toISOString().split('T')[0],
        downloads: a.downloads,
        creditsEarned: a.creditsEarned,
        successRate: (a.successCount / Math.max(a.successCount + a.failureCount, 1) * 100),
      })).reverse(),
    };

    // Get site ranking among all sites
    const totalSites = await prisma.siteManagement.count({
      where: { isActive: true },
    });

    const sitesWithHigherPopularity = await prisma.siteManagement.count({
      where: {
        popularity: { gt: site.popularity },
        isActive: true,
      },
    });

    const ranking = sitesWithHigherPopularity + 1;

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'VIEW_SITE_DETAILS',
        details: `Viewed detailed information for site: ${site.name} (${siteId})`,
        ipAddress: request.ip || 'unknown',
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        site: {
          ...site,
          ranking: {
            current: ranking,
            total: totalSites,
            percentile: Math.round((1 - (ranking - 1) / totalSites) * 100),
          },
        },
        analytics,
      },
    });

  } catch (error) {
    console.error('Error fetching site details:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/admin/sites/[siteId] - Update site information
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { siteId: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const adminUser = authResponse.user;
    const { siteId } = params;
    const body = await request.json();

    // Validate input
    const validatedData = updateSiteSchema.parse(body);

    // Check if site exists
    const existingSite = await prisma.siteManagement.findUnique({
      where: { siteId },
    });

    if (!existingSite) {
      return NextResponse.json(
        { error: 'Site not found' },
        { status: 404 }
      );
    }

    // Update the site
    const updatedSite = await prisma.siteManagement.update({
      where: { siteId },
      data: {
        ...validatedData,
        lastUpdatedBy: adminUser.id,
      },
    });

    // Update corresponding pricing record if credits changed
    if (validatedData.creditsRequired !== undefined) {
      await prisma.sitePricing.upsert({
        where: { siteId },
        update: {
          creditsRequired: validatedData.creditsRequired,
          siteName: validatedData.name || existingSite.name,
          updatedBy: adminUser.id,
        },
        create: {
          siteId,
          siteName: validatedData.name || existingSite.name,
          creditsRequired: validatedData.creditsRequired,
          updatedBy: adminUser.id,
        },
      });
    }

    // Log admin action with specific changes
    const changes = Object.keys(validatedData).filter(key => 
      validatedData[key as keyof typeof validatedData] !== undefined
    );

    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'UPDATE_SITE',
        details: `Updated site ${updatedSite.name} (${siteId}): ${changes.join(', ')}`,
        ipAddress: request.ip || 'unknown',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Site ${updatedSite.name} updated successfully`,
      data: { site: updatedSite },
    });

  } catch (error) {
    console.error('Error updating site:', error);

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
 * DELETE /api/admin/sites/[siteId] - Delete or deactivate site
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { siteId: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const adminUser = authResponse.user;
    const { siteId } = params;
    const { searchParams } = new URL(request.url);
    const hardDelete = searchParams.get('hard') === 'true';

    // Check if site exists
    const existingSite = await prisma.siteManagement.findUnique({
      where: { siteId },
    });

    if (!existingSite) {
      return NextResponse.json(
        { error: 'Site not found' },
        { status: 404 }
      );
    }

    if (hardDelete) {
      // Hard delete - remove from database completely
      await Promise.all([
        // Delete analytics first due to foreign key constraint
        prisma.siteAnalytics.deleteMany({
          where: { siteId },
        }),
        // Delete site management record
        prisma.siteManagement.delete({
          where: { siteId },
        }),
        // Delete pricing record
        prisma.sitePricing.deleteMany({
          where: { siteId },
        }),
      ]);

      await prisma.adminLog.create({
        data: {
          adminId: adminUser.id,
          action: 'DELETE_SITE_HARD',
          details: `Hard deleted site: ${existingSite.name} (${siteId})`,
          ipAddress: request.ip || 'unknown',
        },
      });

      return NextResponse.json({
        success: true,
        message: `Site ${existingSite.name} permanently deleted`,
      });
    } else {
      // Soft delete - just deactivate
      const deactivatedSite = await prisma.siteManagement.update({
        where: { siteId },
        data: {
          isActive: false,
          status: 'DEPRECATED',
          lastUpdatedBy: adminUser.id,
        },
      });

      // Also deactivate pricing
      await prisma.sitePricing.updateMany({
        where: { siteId },
        data: {
          isActive: false,
          updatedBy: adminUser.id,
        },
      });

      await prisma.adminLog.create({
        data: {
          adminId: adminUser.id,
          action: 'DELETE_SITE_SOFT',
          details: `Deactivated site: ${existingSite.name} (${siteId})`,
          ipAddress: request.ip || 'unknown',
        },
      });

      return NextResponse.json({
        success: true,
        message: `Site ${existingSite.name} deactivated`,
        data: { site: deactivatedSite },
      });
    }

  } catch (error) {
    console.error('Error deleting site:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
