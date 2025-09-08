import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { SitePricingService } from '@/services/pricing/SitePricingService';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/pricing-stats - Get pricing statistics for admin dashboard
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

    const pricingService = new SitePricingService();
    
    // Get comprehensive pricing statistics
    const [
      statistics,
      allPricing
    ] = await Promise.all([
      pricingService.getPricingStatistics(),
      pricingService.getAllSitePricing()
    ]);

    // Calculate additional insights
    const insights = {
      // Sites that need pricing configuration
      unpricedSites: allPricing.filter(p => !p.isCustomPricing && p.status === 'online'),
      
      // Most expensive sites
      mostExpensiveSites: allPricing
        .filter(p => p.status === 'online')
        .sort((a, b) => b.creditsRequired - a.creditsRequired)
        .slice(0, 5),
      
      // Cheapest sites
      cheapestSites: allPricing
        .filter(p => p.status === 'online')
        .sort((a, b) => a.creditsRequired - b.creditsRequired)
        .slice(0, 5),
      
      // Category insights
      categoryInsights: Object.entries(statistics.categoryBreakdown).map(([category, data]) => ({
        category,
        sites: data.sites,
        avgCredits: data.avgCredits,
        totalCreditsIfAllUsed: data.sites * data.avgCredits,
        customPricedSites: allPricing.filter(p => p.category === category && p.isCustomPricing).length
      })),
      
      // Pricing recommendations
      recommendations: generatePricingRecommendations(allPricing)
    };

    // Calculate financial impact
    const financialImpact = {
      totalCreditsInSystem: allPricing.reduce((sum, p) => sum + p.creditsRequired, 0),
      averageCreditsPerSite: statistics.averageCredits,
      potentialDailyRevenue: calculatePotentialRevenue(allPricing),
      pricingEfficiency: calculatePricingEfficiency(allPricing)
    };

    return NextResponse.json({
      success: true,
      data: {
        statistics,
        insights,
        financialImpact,
        summary: {
          totalSites: statistics.totalSites,
          configuredSites: statistics.sitesWithCustomPricing,
          needsConfigurationCount: allPricing.filter(p => !p.isCustomPricing && p.status === 'online').length,
          averagePrice: statistics.averageCredits,
          priceRange: {
            min: Math.min(...allPricing.map(p => p.creditsRequired)),
            max: Math.max(...allPricing.map(p => p.creditsRequired))
          }
        },
        lastUpdated: new Date()
      }
    });

  } catch (error) {
    console.error('Error fetching pricing statistics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Generate pricing recommendations based on current data
 */
function generatePricingRecommendations(allPricing: Array<{
  siteId: string;
  siteName: string;
  creditsRequired: number;
  isCustomPricing: boolean;
  category: string;
  premium: boolean;
  status: string;
}>): Array<{
  type: string;
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  affectedSites: number;
  action: string;
}> {
  const recommendations = [];

  // Check for unpriced online sites
  const unpricedOnline = allPricing.filter(p => !p.isCustomPricing && p.status === 'online');
  if (unpricedOnline.length > 0) {
    recommendations.push({
      type: 'missing_pricing',
      priority: 'high' as const,
      title: 'Sites Missing Custom Pricing',
      description: `${unpricedOnline.length} online sites are using default pricing. Consider setting custom prices for better revenue optimization.`,
      affectedSites: unpricedOnline.length,
      action: 'Configure custom pricing for these sites'
    });
  }

  // Check for very cheap premium sites
  const cheapPremiumSites = allPricing.filter(p => p.premium && p.creditsRequired <= 2 && p.status === 'online');
  if (cheapPremiumSites.length > 0) {
    recommendations.push({
      type: 'underpriced_premium',
      priority: 'medium' as const,
      title: 'Underpriced Premium Sites',
      description: `${cheapPremiumSites.length} premium sites are priced at 2 credits or less. Consider increasing prices to reflect their premium value.`,
      affectedSites: cheapPremiumSites.length,
      action: 'Review and increase pricing for premium sites'
    });
  }

  // Check for inconsistent category pricing
  const categories = ['design', 'filehost', 'cloud', 'torrent'];
  categories.forEach(category => {
    const categorySites = allPricing.filter(p => p.category === category && p.status === 'online');
    if (categorySites.length > 1) {
      const prices = categorySites.map(s => s.creditsRequired);
      const maxPrice = Math.max(...prices);
      const minPrice = Math.min(...prices);
      
      if (maxPrice - minPrice > 2) {
        recommendations.push({
          type: 'inconsistent_pricing',
          priority: 'low' as const,
          title: `Inconsistent ${category.charAt(0).toUpperCase() + category.slice(1)} Pricing`,
          description: `${category} sites have prices ranging from ${minPrice} to ${maxPrice} credits. Consider standardizing prices within categories.`,
          affectedSites: categorySites.length,
          action: `Review pricing consistency for ${category} sites`
        });
      }
    }
  });

  return recommendations.slice(0, 5); // Limit to top 5 recommendations
}

/**
 * Calculate potential daily revenue based on pricing
 */
function calculatePotentialRevenue(allPricing: Array<{
  creditsRequired: number;
  status: string;
}>): {
  lowEstimate: number;
  highEstimate: number;
  averageCreditsPerDay: number;
} {
  const onlineSites = allPricing.filter(p => p.status === 'online');
  const totalCredits = onlineSites.reduce((sum, p) => sum + p.creditsRequired, 0);
  const averageCreditsPerSite = totalCredits / onlineSites.length;

  // Assume different usage scenarios
  const lowUsagePerDay = onlineSites.length * 0.1; // 10% of sites used per day
  const highUsagePerDay = onlineSites.length * 0.3; // 30% of sites used per day

  return {
    lowEstimate: Math.round(lowUsagePerDay * averageCreditsPerSite),
    highEstimate: Math.round(highUsagePerDay * averageCreditsPerSite),
    averageCreditsPerDay: Math.round((lowUsagePerDay + highUsagePerDay) / 2 * averageCreditsPerSite)
  };
}

/**
 * Calculate pricing efficiency metric
 */
function calculatePricingEfficiency(allPricing: Array<{
  isCustomPricing: boolean;
  status: string;
  premium: boolean;
  creditsRequired: number;
}>): {
  score: number;
  factors: {
    customPricingCoverage: number;
    premiumPricingAccuracy: number;
    overallConsistency: number;
  };
} {
  const onlineSites = allPricing.filter(p => p.status === 'online');
  const customPricedSites = onlineSites.filter(p => p.isCustomPricing);
  const premiumSites = onlineSites.filter(p => p.premium);
  
  // Factor 1: Custom pricing coverage (0-100)
  const customPricingCoverage = Math.round((customPricedSites.length / onlineSites.length) * 100);
  
  // Factor 2: Premium pricing accuracy (are premium sites priced higher?)
  const premiumPricingAccuracy = premiumSites.length > 0 
    ? Math.round((premiumSites.filter(p => p.creditsRequired >= 3).length / premiumSites.length) * 100)
    : 100;
  
  // Factor 3: Overall consistency (low variance in similar categories)
  const priceVariance = calculatePriceVariance(onlineSites);
  const overallConsistency = Math.max(0, Math.round(100 - (priceVariance * 10)));
  
  // Overall efficiency score (weighted average)
  const score = Math.round(
    (customPricingCoverage * 0.4) + 
    (premiumPricingAccuracy * 0.3) + 
    (overallConsistency * 0.3)
  );

  return {
    score,
    factors: {
      customPricingCoverage,
      premiumPricingAccuracy,
      overallConsistency
    }
  };
}

/**
 * Calculate price variance for consistency measurement
 */
function calculatePriceVariance(sites: Array<{ creditsRequired: number }>): number {
  const prices = sites.map(s => s.creditsRequired);
  const mean = prices.reduce((sum, price) => sum + price, 0) / prices.length;
  const variance = prices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / prices.length;
  return Math.sqrt(variance);
}
