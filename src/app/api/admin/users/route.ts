import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';

// Helper function to build orderBy clause
function getOrderByClause(sortBy: string, sortOrder: 'asc' | 'desc') {
  const orderByMap: Record<string, any> = {
    name: { name: sortOrder },
    email: { email: sortOrder },
    status: { status: sortOrder },
    role: { role: sortOrder },
    credits: { credits: sortOrder },
    createdAt: { createdAt: sortOrder },
    planType: { planType: sortOrder },
    planEndDate: { planEndDate: sortOrder },
    downloadCount: {
      downloads: {
        _count: sortOrder
      }
    }
  };
  
  return orderByMap[sortBy] || { createdAt: 'desc' };
}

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
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const search = searchParams.get('search') || '';
    const role = searchParams.get('role') || '';
    const status = searchParams.get('status') || '';
    const planType = searchParams.get('planType') || '';
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const minCredits = searchParams.get('minCredits') || '';
    const maxCredits = searchParams.get('maxCredits') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') as 'asc' | 'desc' || 'desc';

    const skip = (page - 1) * limit;

    // Build where clause for filtering
    const where: any = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } }
        ]
      }),
      ...(role && { role }),
      ...(status && { status }),
      ...(planType && { planType })
    };

    // Handle date range filters
    if (dateFrom || dateTo) {
      where.createdAt = {
        ...(dateFrom && { gte: new Date(dateFrom + 'T00:00:00.000Z') }),
        ...(dateTo && { lte: new Date(dateTo + 'T23:59:59.999Z') })
      };
    }

    // Handle credit range filters
    if (minCredits || maxCredits) {
      where.credits = {
        ...(minCredits && { gte: parseInt(minCredits) }),
        ...(maxCredits && { lte: parseInt(maxCredits) })
      };
    }

    // Get total count for pagination
    const totalCount = await prisma.user.count({ where });

    // Get users with pagination
    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        credits: true,
        totalCreditsUsed: true,
        createdAt: true,
        updatedAt: true,
        lastLogin: true,
        
        // Subscription fields
        planType: true,
        planId: true,
        planStartDate: true,
        planEndDate: true,
        planCredits: true,
        plan: {
          select: {
            id: true,
            name: true,
            type: true,
            credits: true,
            description: true
          }
        },
        
        _count: {
          select: {
            downloads: true,
            creditTransactions: true
          }
        }
      },
      orderBy: getOrderByClause(sortBy, sortOrder),
      skip,
      take: limit
    });

    return NextResponse.json({
      success: true,
      data: {
        users: users.map(user => ({
          ...user,
          downloadCount: user._count.downloads,
          transactionCount: user._count.creditTransactions,
          _count: undefined // Remove the count object since we've extracted the values
        })),
        pagination: {
          page,
          limit,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}
