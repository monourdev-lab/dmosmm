import { NextRequest, NextResponse } from 'next/server'
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin'
import { prisma } from '@/lib/prisma'
import jwt from 'jsonwebtoken'

export async function GET(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  try {
    const order = await prisma.marketplaceOrder.findUnique({
      where: { id: params.orderId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        product: {
          include: {
            category: {
              select: {
                id: true,
                name: true,
                nameAr: true
              }
            }
          }
        }
      }
    })

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ order })
  } catch (error) {
    console.error('Error fetching marketplace order:', error)
    return NextResponse.json(
      { error: 'Failed to fetch order' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  // Get admin user info from middleware
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const token = authHeader.split(' ')[1]
  let adminUser
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any
    adminUser = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: { id: true, name: true, email: true }
    })
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { status, deliveryDetails, notes } = body

    // Check if order exists
    const existingOrder = await prisma.marketplaceOrder.findUnique({
      where: { id: params.orderId },
      include: {
        user: true,
        product: true
      }
    })

    if (!existingOrder) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Validate status
    const validStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'DELIVERED', 'CANCELLED', 'REFUNDED']
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: 'Invalid status' },
        { status: 400 }
      )
    }

    const updateData: any = {
      ...(status && { status }),
      ...(deliveryDetails && { deliveryDetails }),
      ...(notes !== undefined && { notes }),
      updatedAt: new Date()
    }

    // If marking as delivered, set delivered date
    if (status === 'DELIVERED') {
      updateData.deliveredAt = new Date()
    }

    const updatedOrder = await prisma.marketplaceOrder.update({
      where: { id: params.orderId },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true
          }
        },
        product: {
          include: {
            category: {
              select: {
                id: true,
                name: true,
                nameAr: true
              }
            }
          }
        }
      }
    })

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser!.id,
        targetUserId: existingOrder.userId,
        action: 'MARKETPLACE_ORDER_UPDATED',
        details: JSON.stringify({
          orderId: params.orderId,
          previousStatus: existingOrder.status,
          newStatus: status,
          changes: { status, deliveryDetails, notes }
        }),
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
      }
    })

    return NextResponse.json({ order: updatedOrder })
  } catch (error) {
    console.error('Error updating marketplace order:', error)
    return NextResponse.json(
      { error: 'Failed to update order' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { orderId: string } }
) {
  // Admin authentication - only super admin can delete orders
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  // Get admin user info from middleware
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const token = authHeader.split(' ')[1]
  let adminUser
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any
    adminUser = await prisma.user.findUnique({
      where: { id: decoded.userId }
    })

    // Only super admin can delete orders
    if (adminUser?.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Only super admin can delete orders' },
        { status: 403 }
      )
    }
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }

  try {
    const order = await prisma.marketplaceOrder.findUnique({
      where: { id: params.orderId },
      include: { user: true, product: true }
    })

    if (!order) {
      return NextResponse.json(
        { error: 'Order not found' },
        { status: 404 }
      )
    }

    // Only allow deletion of cancelled or refunded orders
    if (!['CANCELLED', 'REFUNDED'].includes(order.status)) {
      return NextResponse.json(
        { error: 'Can only delete cancelled or refunded orders' },
        { status: 400 }
      )
    }

    await prisma.marketplaceOrder.delete({
      where: { id: params.orderId }
    })

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        targetUserId: order.userId,
        action: 'MARKETPLACE_ORDER_DELETED',
        details: JSON.stringify({
          orderId: params.orderId,
          orderDetails: {
            product: order.product.name,
            amount: order.totalAmount,
            status: order.status
          }
        }),
        ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
      }
    })

    return NextResponse.json({ message: 'Order deleted successfully' })
  } catch (error) {
    console.error('Error deleting marketplace order:', error)
    return NextResponse.json(
      { error: 'Failed to delete order' },
      { status: 500 }
    )
  }
}
