import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import os from 'os';
import fs from 'fs/promises';
import path from 'path';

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
    const systemStats = {
      // CPU usage (simplified calculation)
      cpu: {
        usage: Math.round(os.loadavg()[0] * 10), // Convert load average to percentage-like value
        cores: os.cpus().length
      },
      
      // Memory usage
      memory: {
        total: Math.round(os.totalmem() / (1024 * 1024 * 1024)), // GB
        used: Math.round((os.totalmem() - os.freemem()) / (1024 * 1024 * 1024)), // GB
        free: Math.round(os.freemem() / (1024 * 1024 * 1024)), // GB
        usage: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100)
      },

      // System info
      system: {
        platform: os.platform(),
        arch: os.arch(),
        uptime: Math.round(os.uptime()),
        nodeVersion: process.version
      }
    };

    // Get database connection status
    let dbStatus = 'connected';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      dbStatus = 'disconnected';
    }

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
