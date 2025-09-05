import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const downloadFiltersSchema = z.object({
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('20'),
  userId: z.string().optional(),
  stockSymbol: z.string().optional(),
  status: z.enum(['COMPLETED', 'FAILED', 'PENDING']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function GET(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse; // This will be a NextResponse with error
  }

  // Extract admin user info from auth response
  const adminUser = authResponse.user;

  try {
    const { searchParams } = new URL(request.url);
    const filters = downloadFiltersSchema.parse({
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
      userId: searchParams.get('userId') || undefined,
      stockSymbol: searchParams.get('stockSymbol') || undefined,
      status: searchParams.get('status') as any || undefined,
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
    });

    const page = parseInt(filters.page);
    const limit = Math.min(parseInt(filters.limit), 100); // Max 100 per page
    const skip = (page - 1) * limit;

    // Build where clause based on filters
    const whereClause: any = {};

    if (filters.userId) {
      whereClause.userId = filters.userId;
    }

    if (filters.stockSymbol) {
      whereClause.stockSymbol = {
        contains: filters.stockSymbol,
        mode: 'insensitive'
      };
    }

    if (filters.status) {
      whereClause.status = filters.status;
    }

    if (filters.startDate || filters.endDate) {
      whereClause.createdAt = {};
      if (filters.startDate) {
        whereClause.createdAt.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        whereClause.createdAt.lte = new Date(filters.endDate);
      }
    }

    // Get downloads with user information
    const [downloads, totalCount, stats] = await Promise.all([
      prisma.download.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              status: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      
      prisma.download.count({ where: whereClause }),
      
      // Get download statistics
      prisma.download.groupBy({
        by: ['status'],
        _count: {
          id: true
        },
        where: filters.startDate || filters.endDate ? {
          createdAt: whereClause.createdAt || {}
        } : {}
      })
    ]);

    // Calculate statistics
    const downloadStats = {
      total: stats.reduce((acc, stat) => acc + stat._count.id, 0),
      successful: stats.find(s => s.status === 'COMPLETED')?._count.id || 0,
      failed: stats.find(s => s.status === 'FAILED')?._count.id || 0,
      pending: stats.find(s => s.status === 'PENDING')?._count.id || 0,
    };

    // Get today's downloads count
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const todayDownloads = await prisma.download.count({
      where: {
        createdAt: { gte: todayStart }
      }
    });

    // Get most active users (if not filtering by specific user)
    let topUsers: any[] = [];
    if (!filters.userId) {
      const topUsersData = await prisma.download.groupBy({
        by: ['userId'],
        _count: {
          id: true
        },
        where: whereClause,
        orderBy: {
          _count: {
            id: 'desc'
          }
        },
        take: 5
      });

      // Get user details for top users
      const userIds = topUsersData.map(u => u.userId);
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, email: true }
      });

      topUsers = topUsersData.map(topUser => ({
        ...topUser,
        user: users.find(u => u.id === topUser.userId)
      }));
    }

    return NextResponse.json({
      success: true,
      data: {
        downloads,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          hasNext: page * limit < totalCount,
          hasPrev: page > 1
        },
        statistics: {
          ...downloadStats,
          todayDownloads
        },
        topUsers: filters.userId ? [] : topUsers,
        filters: {
          userId: filters.userId,
          stockSymbol: filters.stockSymbol,
          status: filters.status,
          startDate: filters.startDate,
          endDate: filters.endDate
        }
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Invalid parameters', 
          details: error.issues.map(e => e.message).join(', ')
        },
        { status: 400 }
      );
    }

    console.error('Get downloads error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch downloads' },
      { status: 500 }
    );
  }
}
