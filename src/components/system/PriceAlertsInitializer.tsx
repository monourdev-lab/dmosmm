/**
 * Price Alerts System Initializer
 * This component runs on the server side to initialize the price tracking system
 */

import { fullInitialization } from '@/lib/price-alerts-init';

export default function PriceAlertsInitializer() {
  // Initialize the Price Alerts system on server startup
  try {
    fullInitialization();
  } catch (error) {
    console.error('❌ Failed to initialize Price Alerts system:', error);
  }

  // This component doesn't render anything - it's just for initialization
  return null;
}

// Export a function version for direct use
export function initializePriceAlerts() {
  try {
    fullInitialization();
    console.log('✅ Price Alerts system initialized successfully');
  } catch (error) {
    console.error('❌ Price Alerts initialization failed:', error);
  }
}
