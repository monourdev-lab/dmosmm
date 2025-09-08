/**
 * Price Alerts System Initialization
 * 
 * This file contains the initialization code for the price alerts system.
 * It should be called once during application startup.
 */

import { initializeScheduler } from '@/services/scheduler/PriceTrackingScheduler';
import { logger, LogCategory } from '@/services/logging/LoggingService';

/**
 * Initialize the price alerts system
 */
export function initializePriceAlertsSystem(): void {
  logger.info(LogCategory.SCHEDULER, 'Initializing Price Alerts System...');

  try {
    // Initialize and start the price tracking scheduler
    initializeScheduler();

    logger.info(LogCategory.SCHEDULER, 'Price Alerts System initialized successfully');
  } catch (error) {
    logger.fatal(LogCategory.SCHEDULER, 'Failed to initialize Price Alerts System', error as Error);
    throw error;
  }
}

/**
 * Environment variables required for the system to work properly
 */
export const REQUIRED_ENV_VARS = [
  'DATABASE_URL',
  'SMTP_HOST',
  'SMTP_USER', 
  'SMTP_PASS',
  'SMTP_FROM',
  'NEXT_PUBLIC_APP_URL'
] as const;

/**
 * Optional environment variables with their defaults
 */
export const OPTIONAL_ENV_VARS = {
  ENABLE_PRICE_TRACKING: 'false',
  LOG_TO_DATABASE: 'true',
  LOG_MIN_LEVEL: 'WARN',
  SMTP_PORT: '587',
  SMTP_SECURE: 'false'
} as const;

/**
 * Validate that all required environment variables are set
 */
export function validateEnvironment(): { isValid: boolean; missing: string[] } {
  const missing: string[] = [];

  for (const envVar of REQUIRED_ENV_VARS) {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  }

  return {
    isValid: missing.length === 0,
    missing
  };
}

/**
 * Get system configuration for display/debugging
 */
export function getSystemConfig() {
  const validation = validateEnvironment();
  
  return {
    environment: process.env.NODE_ENV || 'development',
    priceTrackingEnabled: process.env.ENABLE_PRICE_TRACKING === 'true',
    databaseLoggingEnabled: process.env.LOG_TO_DATABASE !== 'false',
    logLevel: process.env.LOG_MIN_LEVEL || 'WARN',
    smtpConfigured: !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
    validation,
    features: {
      priceTracking: validation.isValid,
      emailNotifications: !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
      inAppNotifications: validation.isValid,
      scheduler: validation.isValid,
      logging: true
    }
  };
}

/**
 * Log system configuration on startup
 */
export function logSystemConfiguration(): void {
  const config = getSystemConfig();
  
  logger.info(LogCategory.SCHEDULER, 'Price Alerts System Configuration', {
    environment: config.environment,
    features: config.features,
    validation: config.validation
  });

  if (!config.validation.isValid) {
    logger.warn(LogCategory.SCHEDULER, 'Missing required environment variables', {
      missing: config.validation.missing,
      note: 'Some features may not work properly'
    });
  }

  if (!config.smtpConfigured) {
    logger.warn(LogCategory.NOTIFICATIONS, 'SMTP not configured - email notifications will not work');
  }
}

/**
 * Full initialization with validation and logging
 */
export function fullInitialization(): void {
  // Log system configuration first
  logSystemConfiguration();

  // Validate environment
  const validation = validateEnvironment();
  if (!validation.isValid) {
    logger.error(LogCategory.SCHEDULER, 'Cannot initialize Price Alerts System due to missing environment variables', undefined, {
      missing: validation.missing
    });
    
    // Don't throw in development to allow the app to start
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Missing required environment variables: ${validation.missing.join(', ')}`);
    }
    return;
  }

  // Initialize the system
  initializePriceAlertsSystem();

  logger.info(LogCategory.SCHEDULER, 'Price Alerts System fully initialized and ready');
}
