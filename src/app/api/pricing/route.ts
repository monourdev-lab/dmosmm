import { NextRequest, NextResponse } from 'next/server';
import { SitePricingService } from '@/services/pricing/SitePricingService';

export const dynamic = 'force-dynamic';

/**
 * GET /api/pricing - Get current pricing for sites
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const siteId = searchParams.get('siteId');
    const siteIds = searchParams.get('siteIds');

    const pricingService = new SitePricingService();

    if (siteId) {
      // Get pricing for a single site
      const credits = await pricingService.getSiteCredits(siteId);
      
      return NextResponse.json({
        success: true,
        data: {
          siteId,
          credits
        }
      });
    } else if (siteIds) {
      // Get pricing for multiple sites
      const siteIdList = siteIds.split(',').map(id => id.trim());
      const pricingMap = await pricingService.getMultipleSiteCredits(siteIdList);
      
      const pricing = Array.from(pricingMap.entries()).map(([siteId, credits]) => ({
        siteId,
        credits
      }));
      
      return NextResponse.json({
        success: true,
        data: pricing
      });
    } else {
      // Get pricing for all sites
      const allPricing = await pricingService.getAllSitePricing();
      
      return NextResponse.json({
        success: true,
        data: allPricing.map(site => ({
          siteId: site.siteId,
          siteName: site.siteName,
          credits: site.creditsRequired,
          isCustomPricing: site.isCustomPricing,
          category: site.category,
          premium: site.premium,
          status: site.status
        }))
      });
    }

  } catch (error) {
    console.error('Error fetching pricing:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch pricing',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/pricing/refresh-cache - Refresh the pricing cache
 */
export async function POST(request: NextRequest) {
  try {
    const { updatePricingCache } = await import('@/config/providerCredits');
    await updatePricingCache();
    
    return NextResponse.json({
      success: true,
      message: 'Pricing cache refreshed successfully'
    });

  } catch (error) {
    console.error('Error refreshing pricing cache:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to refresh pricing cache',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
