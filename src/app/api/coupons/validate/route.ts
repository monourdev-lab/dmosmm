import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { couponService, CouponValidationSchema } from '@/lib/coupon-service'

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await req.json()
    
    // Validate request body
    const validationData = {
      code: body.code,
      userId: session.user.id,
      orderAmount: body.orderAmount,
      productIds: body.productIds || [],
      categoryIds: body.categoryIds || []
    }

    // Validate the coupon
    const result = await couponService.validateCoupon(validationData)

    return NextResponse.json(result)

  } catch (error) {
    console.error('Coupon validation API error:', error)
    
    if (error instanceof Error && error.message.includes('validation')) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.message },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to validate coupon' },
      { status: 500 }
    )
  }
}
