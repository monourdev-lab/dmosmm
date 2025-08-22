import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin'
import { prisma } from '@/lib/prisma'
import { MarketplaceOrderStatus } from '@prisma/client'

export async function GET(request: NextRequest) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status')
    const productId = searchParams.get('productId')
    const userId = searchParams.get('userId')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    const skip = (page - 1) * limit

    const where = {
      ...(search && {
        OR: [
          { user: { name: { contains: search, mode: 'insensitive' as const } } },
          { user: { email: { contains: search, mode: 'insensitive' as const } } },
          { product: { name: { contains: search, mode: 'insensitive' as const } } },
          { product: { nameAr: { contains: search, mode: 'insensitive' as const } } }
        ]
      }),
      ...(status && Object.values(MarketplaceOrderStatus).includes(status as MarketplaceOrderStatus) && { status: status as MarketplaceOrderStatus }),
      ...(productId && { productId }),
      ...(userId && { userId }),
      ...(dateFrom && dateTo && {
        createdAt: {
          gte: new Date(dateFrom),
          lte: new Date(dateTo)
        }
      })
    }

    const [orders, total, stats] = await Promise.all([
      prisma.marketplaceOrder.findMany({
        where,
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
              nameAr: true,
              price: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit
      }),
      prisma.marketplaceOrder.count({ where }),
      prisma.marketplaceOrder.groupBy({
        by: ['status'],
        _count: { status: true },
        _sum: { totalAmount: true }
      })
    ])

    // Calculate statistics
    const statusStats = stats.reduce((acc, stat) => {
      acc[stat.status] = {
        count: stat._count.status,
        total: stat._sum.totalAmount || 0
      }
      return acc
    }, {} as Record<string, { count: number; total: number }>)

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      stats: statusStats
    })
  } catch (error) {
    console.error('Error fetching marketplace orders:', error)
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    )
  }
}
