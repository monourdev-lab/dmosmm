import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { PrismaClient } from '@prisma/client';
import { supportedSites } from '@/data/supportedSites';
import { z } from 'zod';

const prisma = new PrismaClient();

interface RouteParams {
  params: {
    siteId: string;
  };
}

// Validation schema for updating individual site pricing
const updateSitePricingSchema = z.object({
  creditsRequired: z.number().min(0.1, 'Credits must be at least 0.1').max(50, 'Credits cannot exceed 50').optional(),
  isActive: z.boolean().optional(),
  effectiveFrom: z.string().datetime().optional()
});

/**
 * GET /api/admin/site-pricing/[siteId] - Get specific site pricing
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession();
    
    // Check if user is admin
    if (!session?.user?.id || !session?.user?.role || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const { siteId } = params;

    // Verify site exists
    const site = supportedSites.find(s => s.id === siteId);
    if (!site) {
      return NextResponse.json(
        { error: 'Site not found' },
        { status: 404 }
      );
    }

    // Get site pricing
    const sitePricing = await prisma.sitePricing.findUnique({
      where: { siteId }
    });

    // Get pricing history (last 10 changes)
    const pricingHistory = await prisma.adminLog.findMany({
      where: {
        action: { in: ['UPDATE_SITE_PRICING', 'CREATE_SITE_PRICING'] },
        details: { contains: site.name }
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        admin: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        siteInfo: {
          id: site.id,
          name: site.name,
          domain: site.domain,
          category: site.category,
          status: site.status,
          premium: site.premium,
          description: site.description,
          descriptionAr: site.descriptionAr,
          features: site.features,
          downloadSpeed: site.downloadSpeed,
          icon: site.icon
        },
        pricing: sitePricing,
        history: pricingHistory,
        hasPricing: !!sitePricing,
        isConfigured: !!sitePricing && sitePricing.isActive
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
 * PATCH /api/admin/site-pricing/[siteId] - Update specific site pricing
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession();
    
    // Check if user is admin
    if (!session?.user?.id || !session?.user?.role || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const { siteId } = params;
    const body = await request.json();
    
    // Validate input
    const validatedData = updateSitePricingSchema.parse(body);

    // Verify site exists
    const site = supportedSites.find(s => s.id === siteId);
    if (!site) {
      return NextResponse.json(
        { error: 'Site not found' },
        { status: 404 }
      );
    }

    // Check if there are any updates to make
    if (Object.keys(validatedData).length === 0) {
      return NextResponse.json(
        { error: 'No updates provided' },
        { status: 400 }
      );
    }

    // Get current pricing for comparison
    const currentPricing = await prisma.sitePricing.findUnique({
      where: { siteId }
    });

    if (!currentPricing) {
      return NextResponse.json(
        { error: 'Site pricing not found. Use POST to create new pricing.' },
        { status: 404 }
      );
    }

    // Build update data
    const updateData: any = {
      updatedBy: session.user.id
    };

    if (validatedData.creditsRequired !== undefined) {
      updateData.creditsRequired = validatedData.creditsRequired;
    }

    if (validatedData.isActive !== undefined) {
      updateData.isActive = validatedData.isActive;
    }

    if (validatedData.effectiveFrom) {
      updateData.effectiveFrom = new Date(validatedData.effectiveFrom);
    }

    // Add metadata about the change
    updateData.metadata = {
      ...(typeof currentPricing.metadata === 'object' && currentPricing.metadata !== null ? currentPricing.metadata as Record<string, any> : {}),
      previousCredits: currentPricing.creditsRequired,
      updatedBy: session.user.name,
      updatedAt: new Date().toISOString(),
      changes: validatedData
    };

    // Update site pricing
    const updatedPricing = await prisma.sitePricing.update({
      where: { siteId },
      data: updateData
    });

    // Log the admin action with detailed information
    const changes = [];
    if (validatedData.creditsRequired && validatedData.creditsRequired !== currentPricing.creditsRequired) {
      changes.push(`credits: ${currentPricing.creditsRequired} → ${validatedData.creditsRequired}`);
    }
    if (validatedData.isActive !== undefined && validatedData.isActive !== currentPricing.isActive) {
      changes.push(`status: ${currentPricing.isActive ? 'active' : 'inactive'} → ${validatedData.isActive ? 'active' : 'inactive'}`);
    }

    await prisma.adminLog.create({
      data: {
        adminId: session.user.id,
        action: 'UPDATE_SITE_PRICING',
        details: `Updated pricing for ${site.name}: ${changes.join(', ')}`,
        ipAddress: request.ip || 'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      message: `Pricing updated successfully for ${site.name}`,
      data: {
        pricing: updatedPricing,
        changes: validatedData,
        previous: {
          creditsRequired: currentPricing.creditsRequired,
          isActive: currentPricing.isActive
        }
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
 * DELETE /api/admin/site-pricing/[siteId] - Delete site pricing
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession();
    
    // Check if user is admin
    if (!session?.user?.id || !session?.user?.role || !['ADMIN', 'SUPER_ADMIN'].includes(session.user.role)) {
      return NextResponse.json(
        { error: 'Unauthorized - Admin access required' },
        { status: 403 }
      );
    }

    const { siteId } = params;

    // Verify site exists
    const site = supportedSites.find(s => s.id === siteId);
    if (!site) {
      return NextResponse.json(
        { error: 'Site not found' },
        { status: 404 }
      );
    }

    // Check if pricing exists
    const existingPricing = await prisma.sitePricing.findUnique({
      where: { siteId }
    });

    if (!existingPricing) {
      return NextResponse.json(
        { error: 'Site pricing not found' },
        { status: 404 }
      );
    }

    // Delete site pricing
    await prisma.sitePricing.delete({
      where: { siteId }
    });

    // Log the admin action
    await prisma.adminLog.create({
      data: {
        adminId: session.user.id,
        action: 'DELETE_SITE_PRICING',
        details: `Deleted pricing for ${site.name} (was ${existingPricing.creditsRequired} credits)`,
        ipAddress: request.ip || 'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      message: `Pricing deleted successfully for ${site.name}`,
      data: {
        deletedPricing: existingPricing
      }
    });

  } catch (error) {
    console.error('Error deleting site pricing:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
