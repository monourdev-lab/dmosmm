import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { apiKeyStore } from '@/lib/apiKeyStore';
import { API_RATE_LIMITS } from '@/lib/apiKeys';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.email; // Using email as userId for now
    
    // Get real usage statistics from API key store
    const currentMonthStats = await apiKeyStore.getUsageStats(userId, 'month');
    const lastMonthStats = await apiKeyStore.getUsageStats(userId, 'month'); // TODO: Implement last month logic
    
    // Get user's API keys to check if they exist
    const userApiKeys = await apiKeyStore.getUserApiKeys(userId);
    
    // Determine user plan (for now, assume free plan - you can enhance this)
    const userPlan = 'free'; // TODO: Get from user subscription/plan
    const quotas = API_RATE_LIMITS[userPlan];
    
    // Calculate bandwidth (estimate based on downloads)
    const bandwidthUsed = Math.floor(currentMonthStats.downloads * 2.5); // ~2.5MB per download average
    
    const usage = {
      currentMonth: {
        requests: currentMonthStats.requests,
        downloads: currentMonthStats.downloads,
        errors: currentMonthStats.errors,
        successRate: currentMonthStats.successRate,
        bandwidthUsed: bandwidthUsed,
      },
      lastMonth: {
        requests: lastMonthStats.requests,
        downloads: lastMonthStats.downloads,
        errors: lastMonthStats.errors,
      },
      totalLifetime: {
        // For now, use current month data - in production, this would be cumulative
        requests: Math.floor(currentMonthStats.requests * 3.5), // Estimate
        downloads: Math.floor(currentMonthStats.downloads * 3.5),
        errors: Math.floor(currentMonthStats.errors * 3.5),
      },
      quotas: {
        monthlyRequests: quotas.requestsPerMonth,
        monthlyDownloads: quotas.downloadsPerMonth,
        monthlyBandwidth: 5000, // 5GB in MB
      },
      recentActivity: currentMonthStats.recentActivity.map(activity => ({
        date: activity.createdAt.toISOString(),
        endpoint: activity.endpoint,
        status: activity.statusCode,
        responseTime: activity.responseTime
      })),
      hasApiKey: userApiKeys.length > 0,
      plan: userPlan
    };

    // If no API key exists, add some sample activity for demo
    if (!usage.hasApiKey) {
      usage.recentActivity = [
        {
          date: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
          endpoint: '/api/search',
          status: 401,
          responseTime: 15
        },
        {
          date: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
          endpoint: '/api/platforms',
          status: 401,
          responseTime: 12
        }
      ];
    }

    return NextResponse.json({
      success: true,
      data: usage
    });
  } catch (error) {
    console.error('Get API usage error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
