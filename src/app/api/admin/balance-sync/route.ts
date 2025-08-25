import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { balanceSyncService } from '@/lib/balance-sync';

// GET /api/admin/balance-sync - Get sync status and balance info
export async function GET(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  try {
    const [status, balanceInfo] = await Promise.all([
      balanceSyncService.getStatus(),
      balanceSyncService.getBalanceInfo()
    ]);

    return NextResponse.json({
      success: true,
      data: {
        sync: status,
        balance: balanceInfo
      }
    });

  } catch (error) {
    console.error('Balance sync status error:', error);
    return NextResponse.json(
      { error: 'Failed to get balance sync status' },
      { status: 500 }
    );
  }
}

// POST /api/admin/balance-sync - Control sync service or trigger manual sync
export async function POST(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'start':
        balanceSyncService.start();
        return NextResponse.json({
          success: true,
          message: 'Balance sync service started',
          data: balanceSyncService.getStatus()
        });

      case 'stop':
        balanceSyncService.stop();
        return NextResponse.json({
          success: true,
          message: 'Balance sync service stopped',
          data: balanceSyncService.getStatus()
        });

      case 'sync':
        const syncResult = await balanceSyncService.syncBalance();
        return NextResponse.json({
          success: syncResult.success,
          message: syncResult.success 
            ? `Balance synced successfully: ${syncResult.balance}`
            : `Sync failed: ${syncResult.error}`,
          data: {
            syncResult,
            status: balanceSyncService.getStatus(),
            balance: await balanceSyncService.getBalanceInfo()
          }
        });

      default:
        return NextResponse.json(
          { error: 'Invalid action. Use "start", "stop", or "sync"' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Balance sync control error:', error);
    return NextResponse.json(
      { error: 'Failed to control balance sync service' },
      { status: 500 }
    );
  }
}
