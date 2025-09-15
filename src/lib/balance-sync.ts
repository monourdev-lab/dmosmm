import { prisma } from '@/lib/prisma';
import { getUserBalance } from '@/services/stockApi';

/**
 * Background Balance Sync Service
 * Automatically syncs API balance with provider every 5 minutes
 * Includes circuit breaker pattern for handling connection failures
 */

interface CircuitBreakerState {
  isOpen: boolean;
  failureCount: number;
  lastFailureTime: number;
  nextAttemptTime: number;
}

export class BalanceSyncService {
  private static instance: BalanceSyncService;
  private syncInterval: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;
  private circuitBreaker: CircuitBreakerState = {
    isOpen: false,
    failureCount: 0,
    lastFailureTime: 0,
    nextAttemptTime: 0
  };
  private readonly maxFailures = 5;
  private readonly breakerResetTime = 10 * 60 * 1000; // 10 minutes
  private readonly baseRetryInterval = 5 * 60 * 1000; // 5 minutes
  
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
   * Check if circuit breaker allows operation
   */
  private canAttemptSync(): boolean {
    const now = Date.now();
    
    // If circuit is closed, allow operation
    if (!this.circuitBreaker.isOpen) {
      return true;
    }
    
    // If it's time to reset the circuit breaker, do so
    if (now >= this.circuitBreaker.nextAttemptTime) {
      console.log('🔄 Circuit breaker reset - attempting sync');
      this.circuitBreaker.isOpen = false;
      this.circuitBreaker.failureCount = 0;
      return true;
    }
    
    return false;
  }
  
  /**
   * Record a successful sync
   */
  private recordSuccess(): void {
    if (this.circuitBreaker.failureCount > 0) {
      console.log('✅ Balance sync successful - resetting circuit breaker');
    }
    this.circuitBreaker.failureCount = 0;
    this.circuitBreaker.isOpen = false;
  }
  
  /**
   * Record a failed sync
   */
  private recordFailure(error: Error): void {
    const now = Date.now();
    this.circuitBreaker.failureCount++;
    this.circuitBreaker.lastFailureTime = now;
    
    // Check if error is network-related
    const isNetworkError = error.message.includes('ECONNRESET') ||
                          error.message.includes('ECONNREFUSED') ||
                          error.message.includes('ETIMEDOUT') ||
                          error.message.includes('timeout') ||
                          error.message.includes('ConnectTimeoutError') ||
                          error.message.includes('fetch failed');
    
    if (isNetworkError && this.circuitBreaker.failureCount >= this.maxFailures) {
      this.circuitBreaker.isOpen = true;
      this.circuitBreaker.nextAttemptTime = now + this.breakerResetTime;
      console.log(`⚠️ Circuit breaker OPEN - too many network failures (${this.circuitBreaker.failureCount}). Will retry after ${new Date(this.circuitBreaker.nextAttemptTime).toLocaleTimeString()}`);
    } else if (isNetworkError) {
      const remainingAttempts = this.maxFailures - this.circuitBreaker.failureCount;
      console.log(`⚠️ Network error ${this.circuitBreaker.failureCount}/${this.maxFailures} - ${remainingAttempts} attempts remaining`);
    }
  }
  
  /**
   * Manually sync balance once
   */
  async syncBalance(): Promise<{ success: boolean; balance?: number; error?: string }> {
    // Check circuit breaker
    if (!this.canAttemptSync()) {
      const nextAttempt = new Date(this.circuitBreaker.nextAttemptTime).toLocaleTimeString();
      return { 
        success: false, 
        error: `Circuit breaker is OPEN. Next attempt at ${nextAttempt}` 
      };
    }
    
    try {
      console.log('🔄 Syncing API balance...');
      
      // Fetch balance from provider
      const apiResponse = await getUserBalance();
      
      if (!apiResponse.success || !apiResponse.balance) {
        const error = new Error('Failed to fetch balance from provider');
        this.recordFailure(error);
        return { success: false, error: error.message };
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
        
        // Log balance change (reduce verbosity)
        if (oldBalance !== currentBalance) {
          const change = currentBalance - oldBalance;
          console.log(`💰 Balance updated: ${oldBalance} → ${currentBalance} (${change > 0 ? '+' : ''}${change.toFixed(2)})`);
        } else {
          // Only log every 5th unchanged balance to reduce spam
          if (Math.random() < 0.2) {
            console.log(`💰 Balance unchanged: ${currentBalance}`);
          }
        }
      }
      
      this.recordSuccess();
      return { success: true, balance: currentBalance };
      
    } catch (error) {
      const syncError = error instanceof Error ? error : new Error('Unknown error');
      this.recordFailure(syncError);
      
      // Less verbose error logging for network issues
      if (syncError.message.includes('ECONNRESET') || 
          syncError.message.includes('timeout') || 
          syncError.message.includes('ConnectTimeoutError')) {
        console.log('❌ Network connectivity issue during balance sync');
      } else {
        console.error('❌ Error syncing balance:', syncError.message);
      }
      
      return { 
        success: false, 
        error: syncError.message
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
        // Only log non-network errors
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        if (!errorMessage.includes('ECONNRESET') && 
            !errorMessage.includes('timeout') && 
            !errorMessage.includes('ConnectTimeoutError')) {
          console.error('Error checking provider balance:', errorMessage);
        }
        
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
