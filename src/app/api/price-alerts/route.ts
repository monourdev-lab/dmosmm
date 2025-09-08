import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { PrismaClient } from '@prisma/client';
import { supportedSites } from '@/data/supportedSites';
import { PriceTrackingService } from '@/services/priceTracking/PriceTrackingService';
import { z } from 'zod';

const prisma = new PrismaClient();

// Validation schema for creating price alerts
const createAlertSchema = z.object({
  siteId: z.string().min(1, 'Site ID is required'),
  targetPrice: z.number().min(1, 'Target price must be at least 1 credit'),
  alertType: z.enum(['PRICE_DROP', 'PRICE_INCREASE', 'PRICE_EXACT']).default('PRICE_DROP')
});

// Validation schema for listing alerts
const listAlertsSchema = z.object({
  page: z.string().optional().default('1'),
  limit: z.string().optional().default('20'),
  siteId: z.string().optional(),
  status: z.enum(['active', 'triggered', 'all']).optional().default('active')
});

/**
 * GET /api/price-alerts - List user's price alerts
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const queryParams = Object.fromEntries(searchParams);
    
    // Validate query parameters
    const validatedParams = listAlertsSchema.parse(queryParams);
    
    const page = parseInt(validatedParams.page);
    const limit = Math.min(parseInt(validatedParams.limit), 100); // Max 100 items per page
    const offset = (page - 1) * limit;

    // Build where clause
    const whereClause: any = {
      userId: session.user.id,
    };

    if (validatedParams.siteId) {
      whereClause.siteId = validatedParams.siteId;
    }

    if (validatedParams.status === 'active') {
      whereClause.isActive = true;
      whereClause.isTriggered = false;
    } else if (validatedParams.status === 'triggered') {
      whereClause.isTriggered = true;
    }

    // Get alerts with pagination
    const [alerts, totalCount] = await Promise.all([
      prisma.priceAlert.findMany({
        where: whereClause,
        include: {
          notifications: {
            select: {
              type: true,
              status: true,
              sentAt: true,
              createdAt: true
            },
            orderBy: {
              createdAt: 'desc'
            },
            take: 5 // Latest 5 notifications per alert
          }
        },
        orderBy: {
          createdAt: 'desc'
        },
        skip: offset,
        take: limit
      }),
      prisma.priceAlert.count({
        where: whereClause
      })
    ]);

    // Add site information and current price to each alert
    const priceTrackingService = new PriceTrackingService();
    const enrichedAlerts = await Promise.all(
      alerts.map(async (alert) => {
        const site = supportedSites.find(s => s.id === alert.siteId);
        const currentPrice = await priceTrackingService.getSiteCurrentPrice(alert.siteId);
        
        return {
          ...alert,
          site: site ? {
            id: site.id,
            name: site.name,
            domain: site.domain,
            category: site.category,
            status: site.status,
            icon: site.icon
          } : null,
          currentPrice,
          priceChange: currentPrice ? currentPrice - alert.targetPrice : null
        };
      })
    );

    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      success: true,
      data: {
        alerts: enrichedAlerts,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1
        }
      }
    });

  } catch (error) {
    console.error('Error fetching price alerts:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid parameters', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/price-alerts - Create a new price alert
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    
    // Validate input
    const validatedData = createAlertSchema.parse(body);

    // Verify site exists
    const site = supportedSites.find(s => s.id === validatedData.siteId);
    if (!site) {
      return NextResponse.json(
        { error: 'Invalid site ID' },
        { status: 400 }
      );
    }

    // Check if user already has an active alert for this site
    const existingAlert = await prisma.priceAlert.findFirst({
      where: {
        userId: session.user.id,
        siteId: validatedData.siteId,
        isActive: true,
        isTriggered: false
      }
    });

    if (existingAlert) {
      return NextResponse.json(
        { error: 'You already have an active alert for this site' },
        { status: 400 }
      );
    }

    // Get current price for the site
    const priceTrackingService = new PriceTrackingService();
    let currentPrice = await priceTrackingService.getSiteCurrentPrice(validatedData.siteId);
    
    // If no current price available, try to get it from the API
    if (!currentPrice) {
      await priceTrackingService.checkSitePrice(validatedData.siteId, site.name);
      currentPrice = await priceTrackingService.getSiteCurrentPrice(validatedData.siteId);
    }

    // Create the price alert
    const priceAlert = await prisma.priceAlert.create({
      data: {
        userId: session.user.id,
        siteId: validatedData.siteId,
        siteName: site.name,
        targetPrice: validatedData.targetPrice,
        currentPrice: currentPrice || validatedData.targetPrice,
        alertType: validatedData.alertType,
        isActive: true,
        isTriggered: false
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    // Check if the alert should be triggered immediately
    if (currentPrice) {
      const shouldTrigger = 
        (validatedData.alertType === 'PRICE_DROP' && currentPrice <= validatedData.targetPrice) ||
        (validatedData.alertType === 'PRICE_INCREASE' && currentPrice >= validatedData.targetPrice) ||
        (validatedData.alertType === 'PRICE_EXACT' && currentPrice === validatedData.targetPrice);

      if (shouldTrigger) {
        // Update alert as triggered
        await prisma.priceAlert.update({
          where: { id: priceAlert.id },
          data: {
            isTriggered: true,
            triggeredAt: new Date()
          }
        });

        // Send notification
        const notificationService = new (await import('@/services/notifications/NotificationService')).NotificationService();
        await notificationService.sendPriceAlertNotification(priceAlert, currentPrice);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Price alert created successfully',
      data: {
        alert: {
          ...priceAlert,
          site: {
            id: site.id,
            name: site.name,
            domain: site.domain,
            category: site.category,
            status: site.status,
            icon: site.icon
          },
          currentPrice
        }
      }
    });

  } catch (error) {
    console.error('Error creating price alert:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
