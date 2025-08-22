import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function POST(request: NextRequest) {
  try {
    // Check authorization
    const token = request.headers.get('authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any
    
    if (!decoded.userId || (decoded.role !== 'ADMIN' && decoded.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const { userId, amount, reason } = await request.json()

    // Validate input
    if (!userId || amount === undefined || !reason) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (typeof amount !== 'number' || amount === 0) {
      return NextResponse.json({ error: 'Invalid amount' }, { status: 400 })
    }

    // Get current user credits
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { credits: true, name: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if removing credits and user has sufficient balance
    if (amount < 0 && user.credits < Math.abs(amount)) {
      return NextResponse.json({ 
        error: 'Insufficient credits balance' 
      }, { status: 400 })
    }

    // Perform the transaction
    const result = await prisma.$transaction(async (tx) => {
      // Update user credits
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          credits: {
            increment: amount
          }
        }
      })

      // Create credit transaction record
      await tx.creditTransaction.create({
        data: {
          userId: userId,
          amount: amount,
          type: 'ADMIN_ADJUSTMENT',
          description: `تعديل إداري: ${reason}`,
          adminId: decoded.userId
        }
      })

      return updatedUser
    })

    return NextResponse.json({ 
      success: true,
      message: 'Credits adjusted successfully',
      newBalance: result.credits
    })

  } catch (error) {
    console.error('Error adjusting credits:', error)
    return NextResponse.json(
      { error: 'Failed to adjust credits' }, 
      { status: 500 }
    )
  }
}
