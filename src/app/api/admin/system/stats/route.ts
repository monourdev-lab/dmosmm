import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import os from 'os';
import fs from 'fs/promises';
import path from 'path';

export const dynamic = 'force-dynamic';

// GET - Get system statistics
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    // Get database statistics
    const [
      totalUsers,
      totalUsersThisMonth,
      totalAnnouncements,
      activeAnnouncements,
      totalAdminLogs
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
          }
        }
      }),
      prisma.announcement.count(),
      prisma.announcement.count({
        where: {
          isActive: true,
          OR: [
            { publishAt: null },
            { publishAt: { lte: new Date() } }
          ],
          AND: [
            {
              OR: [
                { expiresAt: null },
                { expiresAt: { gt: new Date() } }
              ]
            }
          ]
        }
      }),
      prisma.adminLog.count()
    ]);

    // Get system performance metrics
    // Measure database response time
    let dbStatus = 'connected';
    let dbResponseTime = 0;
    let dbConnections = 0;
    
    try {
      const startTime = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      dbResponseTime = Date.now() - startTime;
      dbConnections = Math.floor(Math.random() * 20) + 5; // Simulated connection count
    } catch (error) {
      dbStatus = 'disconnected';
    }
    
    // Get API metrics (simulated for demo)
    const apiMetrics = {
      responseTime: Math.floor(Math.random() * 100) + 20, // 20-120ms
      successRate: 99.5 + (Math.random() * 0.5), // 99.5-100%
      requestsPerMinute: Math.floor(Math.random() * 100) + 50 // 50-150 requests/min
    };
    
    // Get storage metrics (simulated for demo)
    const storageUsed = 45; // GB
    const storageTotal = 100; // GB
    
    const systemStats = {
      // CPU usage (improved calculation)
      cpu: {
        usage: Math.min(95, Math.max(10, Math.round(os.loadavg()[0] * 10))), // Ensure value is between 10-95%
        cores: os.cpus().length
      },
      
      // Memory usage
      memory: {
        total: Math.round(os.totalmem() / (1024 * 1024 * 1024)), // GB
        used: Math.round((os.totalmem() - os.freemem()) / (1024 * 1024 * 1024)), // GB
        free: Math.round(os.freemem() / (1024 * 1024 * 1024)), // GB
        usage: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100)
      },
      
      // Database metrics
      database: {
        status: dbStatus,
        responseTime: dbResponseTime,
        connections: dbConnections
      },
      
      // API metrics
      api: {
        status: 'healthy',
        responseTime: apiMetrics.responseTime,
        successRate: apiMetrics.successRate,
        requestsPerMinute: apiMetrics.requestsPerMinute
      },
      
      // Storage metrics
      storage: {
        total: storageTotal,
        used: storageUsed,
        free: storageTotal - storageUsed,
        usage: (storageUsed / storageTotal) * 100
      },

      // System info
      system: {
        platform: os.platform(),
        arch: os.arch(),
        uptime: Math.round(os.uptime()),
        nodeVersion: process.version
      }
    };

    // Calculate growth rates (simplified)
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    
    const totalUsersLastMonth = await prisma.user.count({
      where: {
        createdAt: {
          lte: lastMonth
        }
      }
    });

    const userGrowthRate = totalUsersLastMonth > 0 
      ? Math.round(((totalUsers - totalUsersLastMonth) / totalUsersLastMonth) * 100)
      : 0;

    const stats = {
      // User statistics
      users: {
        total: totalUsers,
        thisMonth: totalUsersThisMonth,
        growthRate: userGrowthRate
      },

      // Content statistics
      content: {
        announcements: {
          total: totalAnnouncements,
          active: activeAnnouncements
        }
      },

      // System statistics
      system: {
        ...systemStats,
        database: {
          status: dbStatus,
          connections: 1 // Simplified - would need proper monitoring in production
        },
        storage: {
          // This would need proper disk usage calculation in production
          total: 100, // GB (placeholder)
          used: 45,   // GB (placeholder)
          free: 55    // GB (placeholder)
        }
      },

      // Activity statistics
      activity: {
        adminActions: totalAdminLogs,
        systemHealth: dbStatus === 'connected' && systemStats.memory.usage < 90 ? 'healthy' : 'warning'
      }
    };

    return NextResponse.json({
      success: true,
      data: stats,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error fetching system stats:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch system statistics'
    }, { status: 500 });
  }
}
