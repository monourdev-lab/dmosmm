import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { supportedSites } from '@/data/supportedSites';
import { z } from 'zod';

const API_BASE_URL = process.env.MAIN_API_URL || 'https://nehtw.com/api';
const API_KEY = process.env.MAIN_API_KEY;

export const dynamic = 'force-dynamic';

// Validation schema for updating site pricing
const updatePricingSchema = z.object({
  siteId: z.string().min(1, 'Site ID is required'),
  creditsRequired: z.number()
    .min(0.1, 'Credits must be at least 0.1')
    .max(50, 'Credits cannot exceed 50')
    .refine(val => {
      // Allow up to 2 decimal places (e.g., 0.5, 1.25, 2.75)
      const decimalPlaces = (val.toString().split('.')[1] || '').length;
      return decimalPlaces <= 2;
    }, 'Credits can have at most 2 decimal places'),
  isActive: z.boolean().optional(),
  effectiveFrom: z.string().datetime().optional()
});

// Validation schema for bulk update
const bulkUpdateSchema = z.object({
  updates: z.array(updatePricingSchema).min(1, 'At least one update is required').max(100, 'Maximum 100 updates at once')
});

// Use ONLY the curated supportedSites.ts - never fetch from external API
async function fetchCuratedSites() {
  try {
    console.log('🔒 Admin Site-Pricing: Using ONLY curated supportedSites.ts (40 legitimate design sites)');
    
    // Always use the curated supportedSites.ts - ignore external API completely
    const curatedSites = supportedSites.filter(site => {
      // Only return legitimate design sites, never upload/cloud/file hosting sites
      return site.category === 'design' && site.status === 'online';
    });
    
    console.log(`✅ Admin Site-Pricing: Loaded ${curatedSites.length} legitimate design sites only`);
    return curatedSites;
  } catch (error) {
    console.warn('Error loading curated sites:', error);
    // Even on error, return empty array instead of fetching external API
    return [];
  }
}

/**
 * GET /api/admin/site-pricing - Get all site pricing information
 */
export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse; // This will be a NextResponse with error
    }

    // Extract admin user info from auth response
    const adminUser = authResponse.user;

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status') || 'all';
    const search = searchParams.get('search');

    // Fetch sites from curated supportedSites.ts only (no external API)
    const allSites = await fetchCuratedSites();
    console.log(`🔍 Admin API: Loaded ${allSites.length} curated design sites only`);

    // Get existing site pricing
    const sitePricing = await prisma.sitePricing.findMany({
      orderBy: [
        { siteName: 'asc' }
      ]
    });

    // Create a map for quick lookup
    const pricingMap = new Map(sitePricing.map(sp => [sp.siteId, sp]));

    // Filter supported sites if needed
    let filteredSites = allSites;
    
    if (category && category !== 'all') {
      filteredSites = filteredSites.filter(site => site.category === category);
    }
    
    if (status === 'priced') {
      filteredSites = filteredSites.filter(site => pricingMap.has(site.id));
    } else if (status === 'unpriced') {
      filteredSites = filteredSites.filter(site => !pricingMap.has(site.id));
    }
    
    if (search) {
      const searchLower = search.toLowerCase();
      filteredSites = filteredSites.filter(site => 
        site.name.toLowerCase().includes(searchLower) ||
        site.domain.toLowerCase().includes(searchLower)
      );
    }

    // Combine site info with pricing data
    const sitesWithPricing = filteredSites.map(site => {
      const pricing = pricingMap.get(site.id);
      
      return {
        siteInfo: {
          id: site.id,
          name: site.name,
          domain: site.domain,
          category: site.category,
          status: site.status,
          premium: site.premium,
          description: site.description,
          icon: site.icon
        },
        pricing: pricing ? {
          id: pricing.id,
          creditsRequired: pricing.creditsRequired,
          isActive: pricing.isActive,
          lastUpdated: pricing.lastUpdated,
          updatedBy: pricing.updatedBy,
          effectiveFrom: pricing.effectiveFrom,
          createdAt: pricing.createdAt
        } : null,
        hasPricing: !!pricing,
        isConfigured: !!pricing && pricing.isActive
      };
    });

    // Get summary statistics using the actual fetched sites
    const stats = {
      totalSites: allSites.length,
      pricedSites: sitePricing.filter(p => p.isActive).length,
      unpricedSites: allSites.length - pricingMap.size,
      averageCredits: sitePricing.length > 0 
        ? Math.round(sitePricing.reduce((sum, p) => sum + p.creditsRequired, 0) / sitePricing.length)
        : 0,
      categories: {
        design: allSites.filter(s => s.category === 'design').length,
        filehost: allSites.filter(s => s.category === 'filehost').length,
        cloud: allSites.filter(s => s.category === 'cloud').length,
        torrent: allSites.filter(s => s.category === 'torrent').length
      }
    };

    return NextResponse.json({
      success: true,
      data: {
        sites: sitesWithPricing,
        stats,
        filters: {
          category: category || 'all',
          status: status,
          search: search || ''
        }
      }
    });

  } catch (error) {
    console.error('Error fetching site pricing:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/site-pricing - Create or update site pricing
 */
export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse; // This will be a NextResponse with error
    }

    // Extract admin user info from auth response
    const adminUser = authResponse.user;

    const body = await request.json();
    
    // Validate input
    const validatedData = updatePricingSchema.parse(body);

    // Fetch sites from curated supportedSites.ts to verify site exists
    const allSites = await fetchCuratedSites();
    const site = allSites.find(s => s.id === validatedData.siteId);
    if (!site) {
      return NextResponse.json(
        { error: 'Invalid site ID' },
        { status: 400 }
      );
    }

    // Create or update site pricing
    const sitePricing = await prisma.sitePricing.upsert({
      where: {
        siteId: validatedData.siteId
      },
      update: {
        creditsRequired: validatedData.creditsRequired,
        isActive: validatedData.isActive ?? true,
        updatedBy: adminUser.id,
        effectiveFrom: validatedData.effectiveFrom ? new Date(validatedData.effectiveFrom) : undefined,
        metadata: {
          updatedBy: adminUser.name,
          updatedAt: new Date().toISOString(),
          previousCredits: undefined // Will be set in a more complex implementation
        }
      },
      create: {
        siteId: validatedData.siteId,
        siteName: site.name,
        creditsRequired: validatedData.creditsRequired,
        isActive: validatedData.isActive ?? true,
        updatedBy: adminUser.id,
        effectiveFrom: validatedData.effectiveFrom ? new Date(validatedData.effectiveFrom) : new Date(),
        metadata: {
          createdBy: adminUser.name,
          createdAt: new Date().toISOString()
        }
      }
    });

    // Log the admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'UPDATE_SITE_PRICING',
        details: `Updated pricing for ${site.name} to ${validatedData.creditsRequired} credits`,
        ipAddress: request.ip || 'unknown'
      }
    });

    // Trigger pricing update notification for real-time updates
    // This will be picked up by the client-side pricing hook
    const updateNotification = {
      type: 'pricing_updated',
      siteId: validatedData.siteId,
      siteName: site.name,
      newPrice: validatedData.creditsRequired,
      timestamp: new Date().toISOString(),
      adminId: adminUser.id
    };

    return NextResponse.json({
      success: true,
      message: `Pricing updated successfully for ${site.name}`,
      data: {
        pricing: sitePricing,
        siteInfo: {
          id: site.id,
          name: site.name,
          domain: site.domain,
          category: site.category
        },
        notification: updateNotification
      }
    });

  } catch (error) {
    console.error('Error updating site pricing:', error);
    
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
 * PUT /api/admin/site-pricing - Bulk update site pricing
 */
export async function PUT(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse; // This will be a NextResponse with error
    }

    // Extract admin user info from auth response
    const adminUser = authResponse.user;

    const body = await request.json();
    
    // Validate input
    const validatedData = bulkUpdateSchema.parse(body);

    const results = [];
    const errors = [];

    // Fetch sites from curated supportedSites.ts for validation
    const allSites = await fetchCuratedSites();

    // Process each update
    for (const update of validatedData.updates) {
      try {
        // Verify site exists in the external sites list
        const site = allSites.find(s => s.id === update.siteId);
        if (!site) {
          errors.push({ siteId: update.siteId, error: 'Invalid site ID' });
          continue;
        }

        // Update site pricing
        const sitePricing = await prisma.sitePricing.upsert({
          where: {
            siteId: update.siteId
          },
          update: {
            creditsRequired: update.creditsRequired,
            isActive: update.isActive ?? true,
            updatedBy: adminUser.id,
            effectiveFrom: update.effectiveFrom ? new Date(update.effectiveFrom) : undefined,
            metadata: {
              updatedBy: adminUser.name,
              updatedAt: new Date().toISOString(),
              bulkUpdate: true
            }
          },
          create: {
            siteId: update.siteId,
            siteName: site.name,
            creditsRequired: update.creditsRequired,
            isActive: update.isActive ?? true,
            updatedBy: adminUser.id,
            effectiveFrom: update.effectiveFrom ? new Date(update.effectiveFrom) : new Date(),
            metadata: {
              createdBy: adminUser.name,
              createdAt: new Date().toISOString(),
              bulkUpdate: true
            }
          }
        });

        results.push({
          siteId: update.siteId,
          siteName: site.name,
          creditsRequired: update.creditsRequired,
          success: true
        });

      } catch (updateError) {
        console.error(`Error updating ${update.siteId}:`, updateError);
        errors.push({ 
          siteId: update.siteId, 
          error: updateError instanceof Error ? updateError.message : 'Unknown error' 
        });
      }
    }

    // Log the admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: 'BULK_UPDATE_SITE_PRICING',
        details: `Bulk updated pricing for ${results.length} sites, ${errors.length} errors`,
        ipAddress: request.ip || 'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      message: `Bulk update completed: ${results.length} successful, ${errors.length} errors`,
      data: {
        successful: results,
        errors,
        summary: {
          totalAttempted: validatedData.updates.length,
          successful: results.length,
          failed: errors.length
        }
      }
    });

  } catch (error) {
    console.error('Error in bulk update:', error);
    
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
