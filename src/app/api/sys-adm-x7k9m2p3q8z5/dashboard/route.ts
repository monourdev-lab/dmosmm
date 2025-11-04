import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
export const revalidate = 0;
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { getUserBalance } from '@/services/stockApi';
import '@/lib/app-initializer'; // Initialize app services

export async function GET(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse; // This will be a NextResponse with error
  }

  // Extract admin user info from auth response
  const adminUser = authResponse.user;

  try {
    // Get current date for "today" calculations
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Fetch all dashboard data in parallel for better performance
    const [
      apiCreditsResponse,
      apiCreditRecord,
      userCreditsStats,
      recentTransactions,
      userStats,
      downloadStats,
      todayDownloads,
      activityStats,
      todayActivity,
      newUsersToday
    ] = await Promise.all([
      // API Credits from external service
      getUserBalance().catch(() => ({ success: false, balance: 0 })),
      
      // API Credit record from database
      prisma.apiCredit.findFirst(),
      
      // User credits aggregation
      prisma.user.aggregate({
        _sum: {
          credits: true,
          totalCreditsUsed: true
        }
      }),
      
      // Recent credit transactions
      prisma.creditTransaction.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: {
              name: true,
              email: true
            }
          }
        }
      }),
      
      // User statistics
      prisma.user.groupBy({
        by: ['status'],
        _count: { id: true }
      }),
      
      // Download statistics
      prisma.download.groupBy({
        by: ['status'],
        _count: { id: true }
      }),
      
      // Today's downloads
      prisma.download.count({
        where: {
          createdAt: { gte: today, lt: tomorrow }
        }
      }),
      
      // Activity logs statistics
      prisma.adminLog.count(),
      
      // Today's activity
      prisma.adminLog.count({
        where: {
          createdAt: { gte: today, lt: tomorrow }
        }
      }),
      
      // New users today
      prisma.user.count({
        where: {
          createdAt: { gte: today, lt: tomorrow }
        }
      })
    ]);

    // Process API credits with proper fallback logic
    let apiCredits = 0;
    
    if (apiCreditsResponse.success && apiCreditsResponse.balance) {
      // API call succeeded - use the fresh balance and update database
      apiCredits = parseFloat(String(apiCreditsResponse.balance));
      
      // Update API credit record with fresh data
      if (apiCreditRecord) {
        await prisma.apiCredit.update({
          where: { id: apiCreditRecord.id },
          data: { 
            currentBalance: apiCredits,
            lastUpdated: new Date()
          }
        });
      }
      
      console.log(`✅ API Balance updated: ${apiCredits}`);
    } else {
      // API call failed - use database fallback
      apiCredits = apiCreditRecord ? parseFloat(String(apiCreditRecord.currentBalance)) : 0;
      console.log(`⚠️ API call failed, using database fallback: ${apiCredits}`);
    }

    // Process user statistics
    const totalUsers = userStats.reduce((acc, stat) => acc + stat._count.id, 0);
    const activeUsers = userStats.find(s => s.status === 'ACTIVE')?._count.id || 0;
    const suspendedUsers = userStats.filter(s => 
      s.status === 'SUSPENDED' || s.status === 'BANNED'
    ).reduce((acc, stat) => acc + stat._count.id, 0);

    // Process download statistics  
    const totalDownloads = downloadStats.reduce((acc, stat) => acc + stat._count.id, 0);
    const successfulDownloads = downloadStats.find(s => s.status === 'COMPLETED')?._count.id || 0;
    const failedDownloads = downloadStats.find(s => s.status === 'FAILED')?._count.id || 0;

    // Calculate percentage changes (simplified calculation for demo)
    const calculatePercentageChange = (todayValue: number, totalValue: number) => {
      if (totalValue === 0) return '0.0';
      const yesterdayEstimate = Math.max(0, totalValue - todayValue);
      if (yesterdayEstimate === 0) return todayValue > 0 ? '100.0' : '0.0';
      return (((todayValue - yesterdayEstimate) / yesterdayEstimate) * 100).toFixed(1);
    };

    const downloadChange = calculatePercentageChange(todayDownloads, totalDownloads);
    const activityChange = calculatePercentageChange(todayActivity, activityStats);
    const userGrowthRate = totalUsers > 0 ? ((newUsersToday / totalUsers) * 100).toFixed(1) : '0.0';
    const creditUtilizationRate = apiCredits > 0 ? 
      (((userCreditsStats._sum.credits || 0) / apiCredits) * 100).toFixed(1) : '0.0';

    // Format response
    const dashboardData = {
      credits: {
        apiBalance: apiCredits,
        totalUserCredits: userCreditsStats._sum.credits || 0,
        totalCreditsUsed: userCreditsStats._sum.totalCreditsUsed || 0,
        recentTransactions: recentTransactions.map(tx => ({
          id: tx.id,
          userId: tx.userId,
          amount: tx.amount,
          description: tx.description,
          createdAt: tx.createdAt,
          user: {
            name: tx.user.name || 'مستخدم غير معروف',
            email: tx.user.email || ''
          }
        }))
      },
      users: {
        totalUsers,
        activeUsers,
        newUsersToday,
        suspendedUsers
      },
      downloads: {
        totalDownloads,
        todayDownloads,
        successfulDownloads,
        failedDownloads
      },
      activity: {
        totalLogs: activityStats,
        todayActivity
      },
      // Calculated metrics
      metrics: {
        downloadChange,
        activityChange,
        userGrowthRate,
        creditUtilizationRate
      },
      lastUpdated: new Date().toISOString()
    };

    return NextResponse.json({
      success: true,
      data: dashboardData
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('Dashboard data fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
          'Pragma': 'no-cache',
          'Expires': '0'
        }
      }
    );
  }
}
