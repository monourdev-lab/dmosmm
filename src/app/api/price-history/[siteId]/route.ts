import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { supportedSites } from '@/data/supportedSites';
import { PriceTrackingService } from '@/services/priceTracking/PriceTrackingService';
import { z } from 'zod';

// Validation schema for query parameters
const priceHistorySchema = z.object({
  days: z.string().optional().default('30'),
  granularity: z.enum(['hour', 'day', 'week']).optional().default('day')
});

interface RouteParams {
  params: {
    siteId: string;
  };
}

/**
 * GET /api/price-history/[siteId] - Get price history for a site
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { siteId } = params;
    const { searchParams } = new URL(request.url);
    const queryParams = Object.fromEntries(searchParams);

    // Validate query parameters
    const validatedParams = priceHistorySchema.parse(queryParams);
    
    const days = Math.min(parseInt(validatedParams.days), 365); // Max 1 year of history
    const granularity = validatedParams.granularity;

    // Verify site exists
    const site = supportedSites.find(s => s.id === siteId);
    if (!site) {
      return NextResponse.json(
        { error: 'Invalid site ID' },
        { status: 400 }
      );
    }

    // Get price history
    const priceTrackingService = new PriceTrackingService();
    const rawHistory = await priceTrackingService.getPriceHistory(siteId, days);

    // Process the data based on granularity
    const processedHistory = processHistoryData(rawHistory, granularity);

    // Get current price and statistics
    const currentPrice = await priceTrackingService.getSiteCurrentPrice(siteId);
    const stats = calculatePriceStatistics(rawHistory, currentPrice);

    return NextResponse.json({
      success: true,
      data: {
        site: {
          id: site.id,
          name: site.name,
          domain: site.domain,
          category: site.category,
          status: site.status,
          icon: site.icon
        },
        currentPrice,
        history: processedHistory,
        statistics: stats,
        meta: {
          days,
          granularity,
          dataPoints: processedHistory.length,
          period: {
            start: rawHistory.length > 0 ? rawHistory[0].recordedAt : null,
            end: rawHistory.length > 0 ? rawHistory[rawHistory.length - 1].recordedAt : null
          }
        }
      }
    });

  } catch (error) {
    console.error('Error fetching price history:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid parameters', details: error.errors },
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
 * Process history data based on granularity
 */
function processHistoryData(rawHistory: any[], granularity: string): any[] {
  if (rawHistory.length === 0) return [];

  switch (granularity) {
    case 'hour':
      return processHourlyData(rawHistory);
    case 'day':
      return processDailyData(rawHistory);
    case 'week':
      return processWeeklyData(rawHistory);
    default:
      return rawHistory.map(item => ({
        timestamp: item.recordedAt,
        price: item.price,
        metadata: item.metadata
      }));
  }
}

/**
 * Process data into hourly buckets
 */
function processHourlyData(rawHistory: any[]): any[] {
  const buckets = new Map<string, any[]>();

  // Group by hour
  rawHistory.forEach(item => {
    const date = new Date(item.recordedAt);
    const hourKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}T${String(date.getHours()).padStart(2, '0')}`;
    
    if (!buckets.has(hourKey)) {
      buckets.set(hourKey, []);
    }
    buckets.get(hourKey)!.push(item);
  });

  // Calculate averages for each hour
  return Array.from(buckets.entries()).map(([hourKey, items]) => {
    const avgPrice = Math.round(items.reduce((sum, item) => sum + item.price, 0) / items.length);
    const minPrice = Math.min(...items.map(item => item.price));
    const maxPrice = Math.max(...items.map(item => item.price));
    
    return {
      timestamp: new Date(hourKey + ':00:00.000Z'),
      price: avgPrice,
      min: minPrice,
      max: maxPrice,
      dataPoints: items.length
    };
  }).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

/**
 * Process data into daily buckets
 */
function processDailyData(rawHistory: any[]): any[] {
  const buckets = new Map<string, any[]>();

  // Group by day
  rawHistory.forEach(item => {
    const date = new Date(item.recordedAt);
    const dayKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    
    if (!buckets.has(dayKey)) {
      buckets.set(dayKey, []);
    }
    buckets.get(dayKey)!.push(item);
  });

  // Calculate averages for each day
  return Array.from(buckets.entries()).map(([dayKey, items]) => {
    const avgPrice = Math.round(items.reduce((sum, item) => sum + item.price, 0) / items.length);
    const minPrice = Math.min(...items.map(item => item.price));
    const maxPrice = Math.max(...items.map(item => item.price));
    
    return {
      timestamp: new Date(dayKey + 'T00:00:00.000Z'),
      price: avgPrice,
      min: minPrice,
      max: maxPrice,
      dataPoints: items.length
    };
  }).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

/**
 * Process data into weekly buckets
 */
function processWeeklyData(rawHistory: any[]): any[] {
  const buckets = new Map<string, any[]>();

  // Group by week (Monday-Sunday)
  rawHistory.forEach(item => {
    const date = new Date(item.recordedAt);
    const mondayOfWeek = new Date(date);
    mondayOfWeek.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    
    const weekKey = `${mondayOfWeek.getFullYear()}-W${String(Math.ceil((mondayOfWeek.getDate()) / 7)).padStart(2, '0')}-${String(mondayOfWeek.getMonth() + 1).padStart(2, '0')}`;
    
    if (!buckets.has(weekKey)) {
      buckets.set(weekKey, []);
    }
    buckets.get(weekKey)!.push(item);
  });

  // Calculate averages for each week
  return Array.from(buckets.entries()).map(([weekKey, items]) => {
    const avgPrice = Math.round(items.reduce((sum, item) => sum + item.price, 0) / items.length);
    const minPrice = Math.min(...items.map(item => item.price));
    const maxPrice = Math.max(...items.map(item => item.price));
    
    // Get the Monday of this week for timestamp
    const firstItem = items.sort((a, b) => new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime())[0];
    const date = new Date(firstItem.recordedAt);
    const monday = new Date(date);
    monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    monday.setHours(0, 0, 0, 0);
    
    return {
      timestamp: monday,
      price: avgPrice,
      min: minPrice,
      max: maxPrice,
      dataPoints: items.length
    };
  }).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
}

/**
 * Calculate price statistics
 */
function calculatePriceStatistics(rawHistory: any[], currentPrice: number | null): any {
  if (rawHistory.length === 0) {
    return {
      min: currentPrice,
      max: currentPrice,
      average: currentPrice,
      trend: 'stable',
      volatility: 0,
      totalChanges: 0
    };
  }

  const prices = rawHistory.map(item => item.price);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const avgPrice = Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length);

  // Calculate trend (comparing first and last 10% of data)
  const sampleSize = Math.max(1, Math.floor(prices.length * 0.1));
  const earlyPrices = prices.slice(0, sampleSize);
  const latePrices = prices.slice(-sampleSize);
  
  const earlyAvg = earlyPrices.reduce((sum, price) => sum + price, 0) / earlyPrices.length;
  const lateAvg = latePrices.reduce((sum, price) => sum + price, 0) / latePrices.length;
  
  const trendDiff = lateAvg - earlyAvg;
  const trendPercentage = Math.abs(trendDiff / earlyAvg) * 100;
  
  let trend = 'stable';
  if (trendPercentage > 5) {
    trend = trendDiff > 0 ? 'increasing' : 'decreasing';
  }

  // Calculate volatility (standard deviation)
  const variance = prices.reduce((sum, price) => sum + Math.pow(price - avgPrice, 2), 0) / prices.length;
  const volatility = Math.sqrt(variance);

  // Count price changes
  let totalChanges = 0;
  for (let i = 1; i < prices.length; i++) {
    if (prices[i] !== prices[i - 1]) {
      totalChanges++;
    }
  }

  return {
    min: minPrice,
    max: maxPrice,
    average: avgPrice,
    current: currentPrice,
    trend: trend,
    trendPercentage: Math.round(trendPercentage * 100) / 100,
    volatility: Math.round(volatility * 100) / 100,
    totalChanges,
    priceRange: maxPrice - minPrice
  };
}
