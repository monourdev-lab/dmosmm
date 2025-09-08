import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * GET /api/public/supported-sites - Get supported sites for public use
 * This endpoint provides sites with admin-defined ordering for frontend components
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status') || 'ONLINE';
    const withIcons = searchParams.get('withIcons') === 'true';
    const premium = searchParams.get('premium');

    console.log('📡 Fetching supported sites from database with admin ordering');

    // Build filters
    const where: any = {
      isActive: true,
    };

    if (status && status !== 'all') {
      where.status = status.toUpperCase();
    }

    if (category && category !== 'all') {
      where.category = category.toUpperCase();
    }

    if (premium !== null && premium !== undefined) {
      where.isPremium = premium === 'true';
    }

    if (withIcons) {
      where.icon = { not: null };
    }

    // Fetch sites from database with admin-defined ordering
    const sites = await prisma.siteManagement.findMany({
      where,
      orderBy: [
        { sortOrder: 'asc' }, // Primary: admin-defined order
        { name: 'asc' }       // Secondary: alphabetical by name
      ],
      select: {
        siteId: true,
        name: true,
        nameAr: true,
        domain: true,
        category: true,
        status: true,
        isPremium: true,
        description: true,
        descriptionAr: true,
        icon: true,
        creditsRequired: true,
        features: true,
        downloadSpeed: true,
        successRate: true,
        sortOrder: true
      }
    });

    // Transform to match frontend expectations
    const transformedSites = sites.map(site => ({
      id: site.siteId,
      name: site.name,
      nameAr: site.nameAr,
      domain: site.domain || '',
      category: site.category.toLowerCase(),
      status: site.status.toLowerCase(),
      premium: site.isPremium,
      description: site.description || '',
      descriptionAr: site.descriptionAr || '',
      icon: site.icon,
      features: site.features || [],
      downloadSpeed: site.downloadSpeed.toLowerCase(),
      successRate: site.successRate,
      creditsRequired: site.creditsRequired,
      sortOrder: site.sortOrder
    }));

    console.log(`✅ Loaded ${transformedSites.length} sites from database with admin ordering`);

    return NextResponse.json({
      success: true,
      sites: transformedSites,
      count: transformedSites.length,
      filters: {
        category: category || null,
        status: status || null,
        premium: premium || null,
        withIcons: withIcons || false
      }
    });

  } catch (error) {
    console.error('❌ Error fetching supported sites:', error);
    
    // Fallback to static sites if database fails
    try {
      const { supportedSites } = await import('@/data/supportedSites');
      console.log('⚠️ Using fallback static sites data');
      
      return NextResponse.json({
        success: true,
        sites: supportedSites,
        count: supportedSites.length,
        fallback: true
      });
    } catch (fallbackError) {
      console.error('❌ Fallback also failed:', fallbackError);
      
      return NextResponse.json(
        { 
          success: false, 
          error: 'Failed to fetch supported sites',
          sites: [],
          count: 0
        },
        { status: 500 }
      );
    }
  }
}
