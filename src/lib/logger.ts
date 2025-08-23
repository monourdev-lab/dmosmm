/**
 * Production-safe logging utility
 * Prevents sensitive information from being logged in production
 */

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface Logger {
  debug: (message: string, ...args: any[]) => void;
  info: (message: string, ...args: any[]) => void;
  warn: (message: string, ...args: any[]) => void;
  error: (message: string, ...args: any[]) => void;
}

const isProduction = process.env.NODE_ENV === 'production';
const isDevelopment = process.env.NODE_ENV === 'development';

// Sanitize sensitive data from logs
const sanitizeLogData = (data: any): any => {
  if (typeof data !== 'object' || data === null) {
    return data;
  }

  const sensitiveKeys = [
    'password', 'token', 'key', 'secret', 'authorization', 'api_key', 'apikey',
    'x-api-key', 'jwt', 'bearer', 'credential', 'private_key'
  ];

  if (Array.isArray(data)) {
    return data.map(item => sanitizeLogData(item));
  }

  const sanitized: any = {};
  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    if (sensitiveKeys.some(sensitive => lowerKey.includes(sensitive))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof value === 'object') {
      sanitized[key] = sanitizeLogData(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
};

const createLogger = (): Logger => {
  const log = (level: LogLevel, message: string, ...args: any[]) => {
    if (isProduction && level === 'debug') {
      return; // Don't log debug messages in production
    }

    const sanitizedArgs = args.map(arg => sanitizeLogData(arg));
    const timestamp = new Date().toISOString();
    
    switch (level) {
      case 'debug':
        console.log(`[${timestamp}] DEBUG: ${message}`, ...sanitizedArgs);
        break;
      case 'info':
        console.info(`[${timestamp}] INFO: ${message}`, ...sanitizedArgs);
        break;
      case 'warn':
        console.warn(`[${timestamp}] WARN: ${message}`, ...sanitizedArgs);
        break;
      case 'error':
        console.error(`[${timestamp}] ERROR: ${message}`, ...sanitizedArgs);
        break;
    }
  };

  return {
    debug: (message: string, ...args: any[]) => log('debug', message, ...args),
    info: (message: string, ...args: any[]) => log('info', message, ...args),
    warn: (message: string, ...args: any[]) => log('warn', message, ...args),
    error: (message: string, ...args: any[]) => log('error', message, ...args),
  };
};

export const logger = createLogger();

// Convenience function for API logging
export const logApiCall = (method: string, url: string, status?: number) => {
  if (isDevelopment) {
    logger.debug(`API ${method} ${url}${status ? ` - ${status}` : ''}`);
  }
};

// Convenience function for error logging
export const logError = (error: Error | string, context?: string) => {
  const errorMessage = error instanceof Error ? error.message : error;
  logger.error(`${context ? `[${context}] ` : ''}${errorMessage}`);
};
