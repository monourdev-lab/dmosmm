import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    // Check authorization
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verify JWT token using unified secret resolution
    const jwtSecrets = [process.env.NEXTAUTH_SECRET, process.env.JWT_SECRET].filter(Boolean) as string[]
    if (jwtSecrets.length === 0) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 })
    }

    let decoded: any = null
    for (const secret of jwtSecrets) {
      try {
        decoded = jwt.verify(token, secret) as any
        break
      } catch (err) {
        // try next secret
      }
    }
    if (!decoded) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    // Validate admin role: use token role if present, else check DB
    let isAdmin = false
    if (decoded.role) {
      isAdmin = decoded.role === 'ADMIN' || decoded.role === 'SUPER_ADMIN'
    } else if (decoded.userId) {
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { role: true }
      })
      isAdmin = !!user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')
    }

    if (!decoded.userId || !isAdmin) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Fetch marketplace statistics
    const [
      totalProducts,
      activeProducts,
      totalCategories,
      totalOrders,
      pendingOrders,
      totalRevenue,
      recentOrders,
      topProducts
    ] = await Promise.all([
      // Total products count
      prisma.marketplaceProduct.count(),
      
      // Active products count
      prisma.marketplaceProduct.count({
        where: { isActive: true }
      }),
      
      // Total categories count
      prisma.marketplaceCategory.count(),
      
      // Total orders count
      prisma.marketplaceOrder.count(),
      
      // Pending orders count
      prisma.marketplaceOrder.count({
        where: { status: 'PENDING' }
      }),
      
      // Total revenue
      prisma.marketplaceOrder.aggregate({
        _sum: { totalAmount: true },
        where: { status: 'DELIVERED' }
      }),
      
      // Recent orders
      prisma.marketplaceOrder.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { name: true, email: true }
          },
          product: {
            select: { nameAr: true, name: true }
          }
        }
      }),
      
      // Top products by orders count
      prisma.marketplaceProduct.findMany({
        take: 10,
        orderBy: {
          orders: { _count: 'desc' }
        },
        include: {
          _count: { select: { orders: true } }
        }
      })
    ])

    // Format recent orders for response
    const formattedRecentOrders = recentOrders.map(order => ({
      id: order.id,
      status: order.status,
      totalAmount: order.totalAmount,
      currency: order.currency,
      createdAt: order.createdAt,
      user: order.user,
      product: {
        nameAr: order.product?.nameAr || 'منتج محذوف',
        name: order.product?.name || 'Deleted Product'
      }
    }))

    // Format top products for response
    const formattedTopProducts = topProducts.map(product => ({
      id: product.id,
      nameAr: product.nameAr,
      name: product.name,
      price: product.price,
      currency: product.currency,
      image: product.image,
      _count: { orders: product._count.orders }
    }))

    const stats = {
      totalProducts,
      activeProducts,
      totalCategories,
      totalOrders,
      pendingOrders,
      totalRevenue: totalRevenue._sum.totalAmount || 0,
      recentOrders: formattedRecentOrders,
      topProducts: formattedTopProducts
    }

    return NextResponse.json(stats)

  } catch (error) {
    console.error('Error fetching marketplace stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch marketplace statistics' }, 
      { status: 500 }
    )
  }
}
