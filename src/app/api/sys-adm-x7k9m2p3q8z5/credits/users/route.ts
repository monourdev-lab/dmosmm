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

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any
    
    if (!decoded.userId || (decoded.role !== 'ADMIN' && decoded.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    // Fetch users with credits information
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        credits: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            marketplaceOrders: true,
            creditTransactions: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    // Calculate additional stats for each user
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        // Get total spent and earned credits
        const creditStats = await prisma.creditTransaction.groupBy({
          by: ['type'],
          where: {
            userId: user.id
          },
          _sum: {
            amount: true
          }
        })

        const totalSpent = Math.abs(creditStats.find(stat => stat.type === 'SPENT')?._sum.amount || 0)
        const totalEarned = creditStats.find(stat => stat.type === 'EARNED')?._sum.amount || 0

        return {
          ...user,
          totalSpent,
          totalEarned,
          lastActivity: user.updatedAt
        }
      })
    )

    return NextResponse.json({ users: usersWithStats })

  } catch (error) {
    console.error('Error fetching users credits:', error)
    return NextResponse.json(
      { error: 'Failed to fetch users credits' }, 
      { status: 500 }
    )
  }
}
