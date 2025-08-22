import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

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

    // Fetch user's downloads with pagination and filtering
    const downloads = await prisma.download.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        source: true,
        imageId: true,
        url: true,
        thumbnail: true,
        status: true,
        creditUsed: true,
        createdAt: true
      }
    });

    // Transform downloads to match the expected format
    const transformedDownloads = downloads.map(download => ({
      id: download.imageId,
      source: download.source,
      image_id: download.imageId,
      url: download.url || '',
      thumbnail: download.thumbnail || '',
      status: download.status.toLowerCase(),
      last_download_at: download.createdAt.toISOString(),
      credit_used: download.creditUsed
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return NextResponse.json({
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
    });

  } catch (error) {
    console.error('Error fetching user downloads:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error',
      message: 'حدث خطأ في الخادم'
    }, { status: 500 });
  }
}
