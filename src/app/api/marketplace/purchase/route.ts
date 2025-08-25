import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { sanitizePlainText, securityHeaders, checkRateLimit } from '@/lib/security'
import { logPurchaseEvent, logRateLimitExceeded, detectAnomalousActivity } from '@/lib/audit'

export async function POST(request: NextRequest) {
  try {
    // Rate limiting: 10 purchases per minute per IP (strict for financial operations)
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 10
    });
    
    if (!rateLimitResult.allowed) {
      // Log rate limiting event
      const ipAddress = request.headers.get('x-forwarded-for') || 
                       request.headers.get('x-real-ip') || 
                       'unknown';
      const userAgent = request.headers.get('user-agent');
      
      await logRateLimitExceeded(
        ipAddress,
        '/api/marketplace/purchase',
        userAgent || undefined
      );
      
      const response = NextResponse.json(
        { error: 'Too many purchase attempts. Please try again later.' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Check user authentication
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Check if user is active
    if (user.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Account is not active' },
        { status: 403 }
      )
    }

    // Check for anomalous activity
    const isAnomalous = await detectAnomalousActivity(user.id);
    if (isAnomalous) {
      // Continue but log the event - don't block legitimate users
      console.warn('Anomalous activity detected for user:', user.id);
    }

    const body = await request.json()
    
    // Sanitize inputs
    const productId = sanitizePlainText(body.productId || '')
    const quantity = Math.max(1, Math.min(100, parseInt(body.quantity) || 1)) // Limit quantity range
    const paymentMethod = sanitizePlainText(body.paymentMethod || '')

    // Validation
    if (!productId || !paymentMethod) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (quantity < 1) {
      return NextResponse.json(
        { error: 'Quantity must be at least 1' },
        { status: 400 }
      )
    }

    // Get product details
    const product = await prisma.marketplaceProduct.findUnique({
      where: { id: productId }
    })

    if (!product || !product.isActive) {
      return NextResponse.json(
        { error: 'Product not found or not available' },
        { status: 404 }
      )
    }

    // Check stock availability
    if (product.stockCount !== null && product.stockCount < quantity) {
      return NextResponse.json(
        { error: 'Insufficient stock' },
        { status: 400 }
      )
    }

    // Calculate total amount
    const totalAmount = product.price * quantity

    // Handle payment method
    if (paymentMethod === 'credits') {
      // Check if user has enough credits
      if (user.credits < totalAmount) {
        return NextResponse.json(
          { error: 'Insufficient credits' },
          { status: 400 }
        )
      }

      // Use database transaction for atomic operations
      const result = await prisma.$transaction(async (tx) => {
        // Deduct credits from user
        await tx.user.update({
          where: { id: user.id },
          data: {
            credits: {
              decrement: totalAmount
            },
            totalCreditsUsed: {
              increment: totalAmount
            }
          }
        })

        // Create credit transaction record
        await tx.creditTransaction.create({
          data: {
            userId: user.id,
            amount: -totalAmount,
            type: 'SPENT',
            description: `Marketplace purchase: ${product.name}`,
            reference: `marketplace_${productId}`
          }
        })

        // Create order
        const order = await tx.marketplaceOrder.create({
          data: {
            userId: user.id,
            productId: product.id,
            quantity,
            price: product.price,
            totalAmount,
            currency: product.currency,
            status: 'CONFIRMED',
            paymentMethod: 'credits',
            paymentId: `credits_${Date.now()}`
          },
          include: {
            product: {
              select: {
                name: true,
                nameAr: true,
                deliveryTime: true,
                deliveryTimeAr: true,
                instructions: true,
                instructionsAr: true
              }
            }
          }
        })

        // Update stock if limited
        if (product.stockCount !== null) {
          await tx.marketplaceProduct.update({
            where: { id: productId },
            data: {
              stockCount: {
                decrement: quantity
              }
            }
          })
        }

        return order
      })

      // Log successful purchase
      const ipAddress = request.headers.get('x-forwarded-for') || 
                       request.headers.get('x-real-ip');
      await logPurchaseEvent(
        true,
        user.id,
        productId,
        totalAmount,
        paymentMethod,
        ipAddress || undefined,
        {
          orderId: result.id,
          quantity,
        }
      );

      const response = NextResponse.json({
        success: true,
        order: result,
        message: 'Purchase completed successfully'
      })
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    } else {
      // For other payment methods (PayPal, Stripe, etc.)
      // Create pending order and return payment info
      const order = await prisma.marketplaceOrder.create({
        data: {
          userId: user.id,
          productId: product.id,
          quantity,
          price: product.price,
          totalAmount,
          currency: product.currency,
          status: 'PENDING',
          paymentMethod
        },
        include: {
          product: {
            select: {
              name: true,
              nameAr: true,
              image: true
            }
          }
        }
      })

      const response = NextResponse.json({
        success: true,
        order,
        paymentRequired: true,
        message: 'Order created. Please complete payment.'
      })
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
  } catch (error) {
    console.error('Error creating marketplace order:', error)
    
    // Log failed purchase attempt if we have user context
    const session = await getServerSession(authOptions).catch(() => null);
    if (session?.user?.email) {
      const user = await prisma.user.findUnique({
        where: { email: session.user.email }
      }).catch(() => null);
      
      if (user) {
        const ipAddress = request.headers.get('x-forwarded-for') || 
                         request.headers.get('x-real-ip');
        await logPurchaseEvent(
          false,
          user.id,
          'unknown',
          0,
          'unknown',
          ipAddress || undefined,
          {
            error: error instanceof Error ? error.message : 'Unknown error',
          }
        ).catch(() => {}); // Don't let logging errors break the response
      }
    }
    
    const response = NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    )
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
