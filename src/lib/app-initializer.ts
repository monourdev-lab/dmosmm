import { balanceSyncService } from './balance-sync';

/**
 * App Initializer
 * Handles startup tasks and service initialization
 */

export const initializeApp = () => {
  console.log('🚀 Initializing DMOSMM application services...');
  
  // Start balance sync service in development
  if (process.env.NODE_ENV === 'development' || process.env.AUTO_SYNC_BALANCE === 'true') {
    console.log('💰 Starting balance sync service...');
    
    // Small delay to ensure database connections are ready
    setTimeout(() => {
      balanceSyncService.start();
    }, 5000);
  }
  
  console.log('✅ App services initialized');
};

// Auto-initialize when module is imported
if (typeof window === 'undefined') { // Only run on server side
  initializeApp();
}

export default initializeApp;
