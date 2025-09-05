import { NextApiRequest, NextApiResponse } from 'next';
import { prisma } from '@/lib/prisma';

/**
 * Health Check API
 * GET /api/health
 * 
 * Returns system health status for monitoring and development
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const startTime = Date.now();
    
    // Check database connection
    let databaseStatus = 'healthy';
    let databaseLatency = 0;
    let userCount = 0;
    
    try {
      const dbStart = Date.now();
      userCount = await prisma.user.count();
      databaseLatency = Date.now() - dbStart;
    } catch (error) {
      databaseStatus = 'unhealthy';
      console.error('Database health check failed:', error);
    }

    // Check environment
    const environment = process.env.NODE_ENV || 'unknown';
    const version = process.env.npm_package_version || '0.1.0';
    
    // System info
    const systemInfo = {
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      nodeVersion: process.version,
      platform: process.platform,
    };

    const responseTime = Date.now() - startTime;

    const healthData = {
      status: databaseStatus === 'healthy' ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      version,
      environment,
      responseTime: `${responseTime}ms`,
      checks: {
        database: {
          status: databaseStatus,
          latency: `${databaseLatency}ms`,
          userCount,
        },
        api: {
          status: 'healthy',
          responseTime: `${responseTime}ms`,
        },
        system: systemInfo,
      },
      services: {
        database: databaseStatus === 'healthy',
        emailService: !!process.env.SMTP_USER,
        stripePayments: !!process.env.STRIPE_SECRET_KEY,
        openaiIntegration: !!process.env.OPENAI_API_KEY,
      }
    };

    // Set appropriate HTTP status
    const httpStatus = databaseStatus === 'healthy' ? 200 : 503;

    res.status(httpStatus).json(healthData);

  } catch (error) {
    console.error('Health check error:', error);
    
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
      checks: {
        database: { status: 'error' },
        api: { status: 'error' },
      }
    });
  }
}
