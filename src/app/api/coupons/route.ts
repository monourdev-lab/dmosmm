import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { couponService, CouponCreateSchema } from '@/lib/coupon-service'
import jwt from 'jsonwebtoken'

// Helper function to verify admin access through JWT or session
async function verifyAdminAccess(req: NextRequest) {
  // First try JWT token authentication (admin panel)
  const authHeader = req.headers.get('authorization')
  if (authHeader?.startsWith('Bearer ')) {
    try {
      const token = authHeader.substring(7)
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any
      if (decoded.role === 'ADMIN' || decoded.role === 'SUPER_ADMIN') {
        return { success: true, user: decoded, method: 'jwt' }
      }
    } catch (error) {
      // JWT failed, continue to session check
    }
  }

  // Try NextAuth session
  const session = await getServerSession(authOptions)
  if (session?.user?.id) {
    if (session.user.role === 'ADMIN' || session.user.role === 'SUPER_ADMIN') {
      return { success: true, user: session.user, method: 'session' }
    }
  }

  return { success: false, user: null, method: null }
}

// GET /api/coupons - List all coupons (admin only)
export async function GET(req: NextRequest) {
  try {
    const authResult = await verifyAdminAccess(req)
    
    if (!authResult.success) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const isActive = searchParams.get('isActive') === 'true' ? true : 
                     searchParams.get('isActive') === 'false' ? false : undefined
    const search = searchParams.get('search') || undefined
    const type = searchParams.get('type') || undefined

    const result = await couponService.getCoupons({
      page,
      limit,
      isActive,
      search,
      type
    })

    return NextResponse.json(result)

  } catch (error) {
    console.error('Get coupons API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch coupons' },
      { status: 500 }
    )
  }
}

// POST /api/coupons - Create new coupon (admin only)
export async function POST(req: NextRequest) {
  try {
    const authResult = await verifyAdminAccess(req)
    
    if (!authResult.success) {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const body = await req.json()
    
    // Parse dates if provided
    if (body.startDate) {
      body.startDate = new Date(body.startDate)
    }
    if (body.endDate) {
      body.endDate = new Date(body.endDate)
    }

    // Create the coupon
    const userId = authResult.user.userId || authResult.user.id
    const coupon = await couponService.createCoupon(body, userId)

    return NextResponse.json({
      success: true,
      coupon
    }, { status: 201 })

  } catch (error) {
    console.error('Create coupon API error:', error)
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to create coupon' },
      { status: 500 }
    )
  }
}
