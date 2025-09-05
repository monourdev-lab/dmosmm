import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const paymentFiltersSchema = z.object({
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('20'),
  search: z.string().optional(),
  status: z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'DELIVERED', 'CANCELLED', 'REFUNDED']).optional(),
  paymentMethod: z.enum(['stripe', 'paypal', 'bank_transfer', 'crypto']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function GET(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  try {
    const { searchParams } = new URL(request.url);
    const filters = paymentFiltersSchema.parse({
      page: searchParams.get('page') || '1',
      limit: searchParams.get('limit') || '20',
      search: searchParams.get('search') || undefined,
      status: searchParams.get('status') as any || undefined,
      paymentMethod: searchParams.get('paymentMethod') as any || undefined,
      startDate: searchParams.get('startDate') || undefined,
      endDate: searchParams.get('endDate') || undefined,
    });

    const page = parseInt(filters.page);
    const limit = Math.min(parseInt(filters.limit), 100);
    const skip = (page - 1) * limit;

    // Build where clause based on filters
    const whereClause: any = {};

    if (filters.search) {
      whereClause.OR = [
        { user: { name: { contains: filters.search, mode: 'insensitive' } } },
        { user: { email: { contains: filters.search, mode: 'insensitive' } } },
        { product: { name: { contains: filters.search, mode: 'insensitive' } } },
        { product: { nameAr: { contains: filters.search, mode: 'insensitive' } } },
        { paymentId: { contains: filters.search, mode: 'insensitive' } }
      ];
    }

    if (filters.status) {
      whereClause.status = filters.status;
    }

    if (filters.paymentMethod) {
      whereClause.paymentMethod = filters.paymentMethod;
    }

    if (filters.startDate || filters.endDate) {
      whereClause.createdAt = {};
      if (filters.startDate) {
        whereClause.createdAt.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        whereClause.createdAt.lte = new Date(filters.endDate + 'T23:59:59');
      }
    }

    // Get payments with related data
    const [payments, totalCount] = await Promise.all([
      prisma.marketplaceOrder.findMany({
        where: whereClause,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          product: {
            select: {
              id: true,
              name: true,
              nameAr: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),

      prisma.marketplaceOrder.count({ where: whereClause })
    ]);

    // Get payment statistics
    const [statusStats, methodStats, todayRevenue] = await Promise.all([
      // Status breakdown
      prisma.marketplaceOrder.groupBy({
        by: ['status'],
        _count: { status: true },
        _sum: { totalAmount: true },
      }),

      // Payment method breakdown
      prisma.marketplaceOrder.groupBy({
        by: ['paymentMethod'],
        _count: { paymentMethod: true },
        _sum: { totalAmount: true },
        where: { status: 'DELIVERED' }
      }),

      // Today's revenue
      prisma.marketplaceOrder.aggregate({
        _sum: { totalAmount: true },
        where: {
          status: 'DELIVERED',
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0))
          }
        }
      })
    ]);

    // Calculate overall statistics
    const totalRevenue = await prisma.marketplaceOrder.aggregate({
      _sum: { totalAmount: true },
      where: { status: 'DELIVERED' }
    });

    const totalPayments = statusStats.reduce((acc, stat) => acc + stat._count.status, 0);
    const completedPayments = statusStats.find(s => s.status === 'DELIVERED')?._count.status || 0;
    const pendingPayments = statusStats.find(s => s.status === 'PENDING')?._count.status || 0;
    const failedPayments = statusStats.find(s => s.status === 'CANCELLED')?._count.status || 0;

    // Format method breakdown
    const methodBreakdown = methodStats.reduce((acc, stat) => {
      const method = stat.paymentMethod || 'unknown';
      acc[method] = {
        count: stat._count.paymentMethod,
        revenue: stat._sum.totalAmount || 0
      };
      return acc;
    }, {} as Record<string, { count: number; revenue: number }>);

    // Transform payments data
    const transformedPayments = payments.map(payment => ({
      id: payment.id,
      orderId: payment.id,
      userId: payment.userId,
      paymentMethod: payment.paymentMethod,
      status: payment.status,
      amount: payment.totalAmount,
      currency: payment.currency,
      paymentId: payment.paymentId,
      createdAt: payment.createdAt,
      completedAt: payment.completedAt,
      user: payment.user,
      product: payment.product,
      quantity: payment.quantity
    }));

    return NextResponse.json({
      success: true,
      data: {
        payments: transformedPayments,
        pagination: {
          currentPage: page,
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          hasNext: page * limit < totalCount,
          hasPrev: page > 1
        },
        stats: {
          totalPayments,
          totalRevenue: totalRevenue._sum.totalAmount || 0,
          pendingPayments,
          completedPayments,
          failedPayments,
          todayRevenue: todayRevenue._sum.totalAmount || 0,
          methodBreakdown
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

    console.error('Get payments error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch payments' },
      { status: 500 }
    );
  }
}
