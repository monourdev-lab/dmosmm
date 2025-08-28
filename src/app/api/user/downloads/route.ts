import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

interface DownloadAnalytics {
  totalDownloads: number;
  totalCost: number;
  avgCostPerDownload: number;
  topProviders: Array<{ source: string; count: number; cost: number }>;
  monthlyStats: Array<{ month: string; downloads: number; cost: number }>;
  fileTypes: Array<{ type: string; count: number; percentage: number }>;
  recentActivity: Array<{ date: string; downloads: number }>;
}

export async function GET(request: NextRequest) {
  try {
    // Get current user session
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({
        success: false,
        error: 'Unauthorized',
        message: 'يجب تسجيل الدخول للوصول لسجل التحميل'
      }, { status: 401 });
    }

    // Find user in database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({
        success: false,
        error: 'User not found',
        message: 'المستخدم غير موجود'
      }, { status: 404 });
    }

    // Get query parameters for filtering and pagination
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const source = searchParams.get('source');
    const status = searchParams.get('status');

    // Build where clause for filtering
    const whereClause: any = {
      userId: user.id
    };

    if (source) {
      whereClause.source = source;
    }

    if (status) {
      whereClause.status = status;
    }

    // Get total count for pagination
    const totalCount = await prisma.download.count({
      where: whereClause
    });

    // Get analytics flag
    const includeAnalytics = searchParams.get('analytics') === 'true';
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const debugId = searchParams.get('debugId');

    // Add date filtering if provided
    if (dateFrom) {
      whereClause.createdAt = {
        ...whereClause.createdAt,
        gte: new Date(dateFrom)
      };
    }
    if (dateTo) {
      whereClause.createdAt = {
        ...whereClause.createdAt,
        lte: new Date(dateTo)
      };
    }
    if (debugId) {
      whereClause.debugId = {
        contains: debugId,
        mode: 'insensitive'
      };
    }

    // Fetch user's downloads with enhanced fields
    const downloads = await prisma.download.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        source: true,
        imageId: true,
        debugId: true,
        url: true,
        thumbnail: true,
        fileName: true,
        status: true,
        creditUsed: true,
        costUsd: true,
        fileSize: true,
        createdAt: true
      }
    });

    // Calculate analytics if requested
    let analytics: DownloadAnalytics | undefined;
    if (includeAnalytics) {
      // Get all downloads for analytics (not paginated)
      const allDownloads = await prisma.download.findMany({
        where: { userId: user.id },
        select: {
          source: true,
          costUsd: true,
          fileName: true,
          createdAt: true,
          status: true
        }
      });

      const totalCost = allDownloads.reduce((sum, d) => sum + (d.costUsd || 0), 0);
      const totalDownloads = allDownloads.length;
      
      // Provider stats
      const providerStats = allDownloads.reduce((acc, d) => {
        const key = d.source;
        if (!acc[key]) acc[key] = { count: 0, cost: 0 };
        acc[key].count++;
        acc[key].cost += d.costUsd || 0;
        return acc;
      }, {} as Record<string, { count: number; cost: number }>);
      
      const topProviders = Object.entries(providerStats)
        .map(([source, stats]) => ({ source, ...stats }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Monthly stats (last 12 months)
      const monthlyData: Record<string, { downloads: number; cost: number }> = {};
      const last12Months = new Date();
      last12Months.setMonth(last12Months.getMonth() - 12);
      
      allDownloads
        .filter(d => new Date(d.createdAt) >= last12Months)
        .forEach(d => {
          const month = d.createdAt.toISOString().substring(0, 7); // YYYY-MM
          if (!monthlyData[month]) monthlyData[month] = { downloads: 0, cost: 0 };
          monthlyData[month].downloads++;
          monthlyData[month].cost += d.costUsd || 0;
        });
      
      const monthlyStats = Object.entries(monthlyData)
        .map(([month, stats]) => ({ month, ...stats }))
        .sort((a, b) => a.month.localeCompare(b.month));

      // File types
      const fileTypeStats = allDownloads.reduce((acc, d) => {
        const ext = d.fileName ? d.fileName.split('.').pop()?.toLowerCase() || 'unknown' : 'unknown';
        acc[ext] = (acc[ext] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const fileTypes = Object.entries(fileTypeStats)
        .map(([type, count]) => ({ 
          type, 
          count, 
          percentage: (count / totalDownloads) * 100 
        }))
        .sort((a, b) => b.count - a.count);

      // Recent activity (last 30 days)
      const last30Days = new Date();
      last30Days.setDate(last30Days.getDate() - 30);
      
      const dailyActivity: Record<string, number> = {};
      allDownloads
        .filter(d => new Date(d.createdAt) >= last30Days)
        .forEach(d => {
          const date = d.createdAt.toISOString().split('T')[0];
          dailyActivity[date] = (dailyActivity[date] || 0) + 1;
        });
      
      const recentActivity = Object.entries(dailyActivity)
        .map(([date, downloads]) => ({ date, downloads }))
        .sort((a, b) => a.date.localeCompare(b.date));

      analytics = {
        totalDownloads,
        totalCost,
        avgCostPerDownload: totalDownloads > 0 ? totalCost / totalDownloads : 0,
        topProviders,
        monthlyStats,
        fileTypes,
        recentActivity
      };
    }

    // Transform downloads to enhanced format
    const transformedDownloads = downloads.map(download => ({
      id: download.imageId,
      source: download.source,
      image_id: download.imageId,
      debug_id: download.debugId,
      url: download.url || '',
      thumbnail: download.thumbnail || '',
      file_name: download.fileName,
      file_size: download.fileSize,
      status: download.status.toLowerCase(),
      last_download_at: download.createdAt.toISOString(),
      credit_used: download.creditUsed,
      cost_usd: download.costUsd
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    const response: any = {
      success: true,
      files: transformedDownloads,
      count: totalCount,
      pagination: {
        page,
        limit,
        totalPages,
        hasNextPage,
        hasPrevPage
      },
      // Don't include next_token since we're using page-based pagination
      next_token: hasNextPage ? (page + 1).toString() : null
    };

    // Add analytics if requested
    if (analytics) {
      response.analytics = analytics;
    }

    return NextResponse.json(response);

  } catch (error) {
    console.error('Error fetching user downloads:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: 'حدث خطأ في الخادم'
    }, { status: 500 });
  }
}
