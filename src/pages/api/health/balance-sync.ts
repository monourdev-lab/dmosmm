import { NextApiRequest, NextApiResponse } from 'next';
import { balanceSyncService } from '@/lib/balance-sync';

/**
 * Health check endpoint for balance sync service
 * GET /api/health/balance-sync
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // Get service status
    const status = balanceSyncService.getStatus();
    
    // Get balance info (includes connectivity check)
    const balanceInfo = await balanceSyncService.getBalanceInfo();
    
    // Determine overall health
    const isHealthy = status.isRunning && balanceInfo.currentBalance >= 0;
    const connectionStatus = balanceInfo.providerBalance !== undefined ? 'connected' : 'disconnected';
    
    const healthData = {
      status: isHealthy ? 'healthy' : 'unhealthy',
      service: {
        running: status.isRunning,
        nextSync: status.nextSync,
      },
      balance: {
        current: balanceInfo.currentBalance,
        lastUpdated: balanceInfo.lastUpdated,
        providerBalance: balanceInfo.providerBalance,
        isInSync: balanceInfo.isInSync,
      },
      connectivity: {
        status: connectionStatus,
        provider: 'https://nehtw.com/api',
      },
      timestamp: new Date().toISOString(),
    };

    res.status(isHealthy ? 200 : 503).json(healthData);
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({
      status: 'unhealthy',
      error: 'Health check failed',
      timestamp: new Date().toISOString(),
    });
  }
}
