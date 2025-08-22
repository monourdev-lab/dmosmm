import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user data
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: {
        id: true,
        credits: true,
        createdAt: true,
        updatedAt: true
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get user statistics
    const [
      totalDownloads,
      totalOrders,
      savedFiles,
      creditTransactions
    ] = await Promise.all([
      // Count total downloads
      prisma.download.count({
        where: { userId: user.id }
      }),
      
      // Count total marketplace orders
      prisma.marketplaceOrder.count({
        where: { userId: user.id }
      }),
      
      // Count saved files - remove this as we don't have a savedFile model
      0,
      
      // Get credit transactions for earning calculation
      prisma.creditTransaction.findMany({
        where: { userId: user.id },
        select: {
          amount: true,
          type: true,
          createdAt: true
        }
      })
    ])

    // Calculate earned credits (positive transactions)
    const earnedCredits = creditTransactions
      .filter(t => t.type === 'EARNED')
      .reduce((sum, t) => sum + t.amount, 0)

    // Calculate last activity
    const lastActivity = user.updatedAt
    const timeDiff = Date.now() - new Date(lastActivity).getTime()
    const hours = Math.floor(timeDiff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)
    
    let lastActivityText = 'الآن'
    if (hours < 1) {
      lastActivityText = 'منذ دقائق'
    } else if (hours < 24) {
      lastActivityText = `منذ ${hours} ساعة`
    } else if (days < 7) {
      lastActivityText = `منذ ${days} يوم`
    } else {
      lastActivityText = 'منذ أكثر من أسبوع'
    }

    const stats = {
      totalDownloads: totalDownloads,
      totalOrders: totalOrders,
      earnedCredits: earnedCredits,
      currentCredits: user.credits,
      savedFiles: savedFiles,
      lastActivity: lastActivityText,
      joinDate: user.createdAt.toISOString() // Ensure consistent ISO format for date parsing
    }

    return NextResponse.json({ success: true, stats })

  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' }, 
      { status: 500 }
    )
  }
}
