import { prisma } from '@/lib/prisma';
import { getUserBalance } from '@/services/stockApi';

/**
 * Background Balance Sync Service
 * Automatically syncs API balance with provider every 5 minutes
 */

export class BalanceSyncService {
  private static instance: BalanceSyncService;
  private syncInterval: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  
  private constructor() {}
  
  public static getInstance(): BalanceSyncService {
    if (!BalanceSyncService.instance) {
      BalanceSyncService.instance = new BalanceSyncService();
    }
    return BalanceSyncService.instance;
  }
  
  /**
   * Start automatic balance syncing
   */
  start(): void {
    if (this.isRunning) {
      console.log('💰 Balance sync service already running');
      return;
    }
    
    this.isRunning = true;
    console.log('🚀 Starting balance sync service...');
    
    // Initial sync
    this.syncBalance();
    
    // Set up interval for every 5 minutes
    this.syncInterval = setInterval(() => {
      this.syncBalance();
    }, 5 * 60 * 1000); // 5 minutes
    
    console.log('✅ Balance sync service started - will sync every 5 minutes');
  }
  
  /**
   * Stop automatic balance syncing
   */
  stop(): void {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
    this.isRunning = false;
    console.log('⏹️ Balance sync service stopped');
  }
  
  /**
   * Manually sync balance once
   */
  async syncBalance(): Promise<{ success: boolean; balance?: number; error?: string }> {
    try {
      console.log('🔄 Syncing API balance...');
      
      // Fetch balance from provider
      const apiResponse = await getUserBalance();
      
      if (!apiResponse.success || !apiResponse.balance) {
        console.error('❌ Failed to fetch balance from provider:', apiResponse);
        return { success: false, error: 'Failed to fetch balance from provider' };
      }
      
      const currentBalance = parseFloat(String(apiResponse.balance));
      
      // Get or create API credit record
      let apiCreditRecord = await prisma.apiCredit.findFirst();
      
      if (!apiCreditRecord) {
        // Create initial record
        apiCreditRecord = await prisma.apiCredit.create({
          data: {
            currentBalance: currentBalance,
            totalUsed: 0
          }
        });
        console.log(`💳 Created new API credit record with balance: ${currentBalance}`);
      } else {
        // Update existing record
        const oldBalance = apiCreditRecord.currentBalance;
        
        await prisma.apiCredit.update({
          where: { id: apiCreditRecord.id },
          data: { 
            currentBalance: currentBalance,
            lastUpdated: new Date()
          }
        });
        
        // Log balance change
        if (oldBalance !== currentBalance) {
          const change = currentBalance - oldBalance;
          console.log(`💰 Balance updated: ${oldBalance} → ${currentBalance} (${change > 0 ? '+' : ''}${change.toFixed(2)})`);
        } else {
          console.log(`💰 Balance unchanged: ${currentBalance}`);
        }
      }
      
      return { success: true, balance: currentBalance };
      
    } catch (error) {
      console.error('❌ Error syncing balance:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  /**
   * Get current sync status
   */
  getStatus(): {
    isRunning: boolean;
    nextSync?: Date;
  } {
    return {
      isRunning: this.isRunning,
      nextSync: this.isRunning ? new Date(Date.now() + 5 * 60 * 1000) : undefined
    };
  }
  
  /**
   * Get balance info with sync timestamp
   */
  async getBalanceInfo(): Promise<{
    currentBalance: number;
    lastUpdated: Date;
    providerBalance?: number;
    isInSync: boolean;
  }> {
    try {
      // Get database balance
      const apiCreditRecord = await prisma.apiCredit.findFirst();
      
      if (!apiCreditRecord) {
        return {
          currentBalance: 0,
          lastUpdated: new Date(0),
          isInSync: false
        };
      }
      
      // Check provider balance for comparison
      try {
        const apiResponse = await getUserBalance();
        const providerBalance = apiResponse.success && apiResponse.balance 
          ? parseFloat(String(apiResponse.balance))
          : undefined;
          
        return {
          currentBalance: apiCreditRecord.currentBalance,
          lastUpdated: apiCreditRecord.lastUpdated,
          providerBalance,
          isInSync: providerBalance === apiCreditRecord.currentBalance
        };
      } catch (error) {
        // Provider check failed, return database info only
        return {
          currentBalance: apiCreditRecord.currentBalance,
          lastUpdated: apiCreditRecord.lastUpdated,
          isInSync: false
        };
      }
      
    } catch (error) {
      console.error('Error getting balance info:', error);
      return {
        currentBalance: 0,
        lastUpdated: new Date(0),
        isInSync: false
      };
    }
  }
}

// Singleton instance
export const balanceSyncService = BalanceSyncService.getInstance();

// Auto-start in production environments
if (process.env.NODE_ENV === 'production' || process.env.AUTO_SYNC_BALANCE === 'true') {
  // Start with a small delay to allow app initialization
  setTimeout(() => {
    balanceSyncService.start();
  }, 10000); // 10 second delay
}

export default balanceSyncService;
