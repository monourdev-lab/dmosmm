import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export enum LogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
  FATAL = 'FATAL'
}

export enum LogCategory {
  PRICE_TRACKING = 'price_tracking',
  NOTIFICATIONS = 'notifications',
  SCHEDULER = 'scheduler',
  API = 'api',
  DATABASE = 'database',
  EXTERNAL_API = 'external_api'
}

export interface LogEntry {
  level: LogLevel;
  category: LogCategory;
  message: string;
  details?: any;
  error?: Error;
  userId?: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  metadata?: any;
}

export class LoggingService {
  private static instance: LoggingService;

  private constructor() {}

  static getInstance(): LoggingService {
    if (!LoggingService.instance) {
      LoggingService.instance = new LoggingService();
    }
    return LoggingService.instance;
  }

  /**
   * Log a debug message
   */
  debug(category: LogCategory, message: string, details?: any, metadata?: any): void {
    this.log({
      level: LogLevel.DEBUG,
      category,
      message,
      details,
      metadata
    });
  }

  /**
   * Log an info message
   */
  info(category: LogCategory, message: string, details?: any, metadata?: any): void {
    this.log({
      level: LogLevel.INFO,
      category,
      message,
      details,
      metadata
    });
  }

  /**
   * Log a warning
   */
  warn(category: LogCategory, message: string, details?: any, metadata?: any): void {
    this.log({
      level: LogLevel.WARN,
      category,
      message,
      details,
      metadata
    });
  }

  /**
   * Log an error
   */
  error(category: LogCategory, message: string, error?: Error, details?: any, metadata?: any): void {
    this.log({
      level: LogLevel.ERROR,
      category,
      message,
      error,
      details,
      metadata
    });
  }

  /**
   * Log a fatal error
   */
  fatal(category: LogCategory, message: string, error?: Error, details?: any, metadata?: any): void {
    this.log({
      level: LogLevel.FATAL,
      category,
      message,
      error,
      details,
      metadata
    });
  }

  /**
   * Log API request/response
   */
  apiLog(method: string, endpoint: string, statusCode: number, message?: string, userId?: string, error?: Error, details?: any): void {
    this.log({
      level: statusCode >= 500 ? LogLevel.ERROR : statusCode >= 400 ? LogLevel.WARN : LogLevel.INFO,
      category: LogCategory.API,
      message: message || `${method} ${endpoint} - ${statusCode}`,
      method,
      endpoint,
      statusCode,
      userId,
      error,
      details
    });
  }

  /**
   * Main logging method
   */
  private async log(entry: LogEntry): Promise<void> {
    // Always log to console with structured format
    this.logToConsole(entry);

    // Only log to database for WARN, ERROR, and FATAL levels in production
    if (this.shouldLogToDatabase(entry.level)) {
      await this.logToDatabase(entry).catch(error => {
        console.error('❌ Failed to log to database:', error);
      });
    }
  }

  /**
   * Log to console with proper formatting
   */
  private logToConsole(entry: LogEntry): void {
    const timestamp = new Date().toISOString();
    const prefix = this.getLogPrefix(entry.level, entry.category);
    
    let logMessage = `${prefix} [${timestamp}] ${entry.message}`;

    // Add error details if present
    if (entry.error) {
      logMessage += `\nError: ${entry.error.message}`;
      if (entry.error.stack) {
        logMessage += `\nStack: ${entry.error.stack}`;
      }
    }

    // Add additional details
    if (entry.details) {
      logMessage += `\nDetails: ${JSON.stringify(entry.details, null, 2)}`;
    }

    if (entry.metadata) {
      logMessage += `\nMetadata: ${JSON.stringify(entry.metadata, null, 2)}`;
    }

    // Output to appropriate console method
    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(logMessage);
        break;
      case LogLevel.INFO:
        console.info(logMessage);
        break;
      case LogLevel.WARN:
        console.warn(logMessage);
        break;
      case LogLevel.ERROR:
      case LogLevel.FATAL:
        console.error(logMessage);
        break;
      default:
        console.log(logMessage);
    }
  }

  /**
   * Log to database
   */
  private async logToDatabase(entry: LogEntry): Promise<void> {
    try {
      const severity = this.mapLogLevelToSeverity(entry.level);
      
      await prisma.errorLog.create({
        data: {
          level: entry.level,
          message: entry.message,
          code: entry.error?.name,
          statusCode: entry.statusCode,
          userId: entry.userId,
          ipAddress: 'system', // For system logs
          userAgent: 'price-tracking-service',
          endpoint: entry.endpoint || `${entry.category}`,
          method: entry.method || 'SYSTEM',
          stack: entry.error?.stack,
          details: {
            category: entry.category,
            details: entry.details,
            metadata: entry.metadata,
            timestamp: new Date().toISOString()
          },
          severity,
          resolved: false
        }
      });
    } catch (error) {
      // Don't throw - logging should never break the application
      console.error('❌ Database logging failed:', error);
    }
  }

  /**
   * Get log prefix with emojis for better readability
   */
  private getLogPrefix(level: LogLevel, category: LogCategory): string {
    const levelEmoji = {
      [LogLevel.DEBUG]: '🐛',
      [LogLevel.INFO]: 'ℹ️',
      [LogLevel.WARN]: '⚠️',
      [LogLevel.ERROR]: '❌',
      [LogLevel.FATAL]: '💀'
    };

    const categoryEmoji = {
      [LogCategory.PRICE_TRACKING]: '📊',
      [LogCategory.NOTIFICATIONS]: '📧',
      [LogCategory.SCHEDULER]: '⏰',
      [LogCategory.API]: '🌐',
      [LogCategory.DATABASE]: '🗄️',
      [LogCategory.EXTERNAL_API]: '🔌'
    };

    return `${levelEmoji[level]} ${categoryEmoji[category]} [${level}/${category}]`;
  }

  /**
   * Determine if we should log to database based on level and environment
   */
  private shouldLogToDatabase(level: LogLevel): boolean {
    const logToDB = process.env.LOG_TO_DATABASE !== 'false';
    const minLevel = process.env.LOG_MIN_LEVEL || 'WARN';
    
    if (!logToDB) return false;

    const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR, LogLevel.FATAL];
    const minLevelIndex = levels.indexOf(minLevel as LogLevel);
    const currentLevelIndex = levels.indexOf(level);

    return currentLevelIndex >= minLevelIndex;
  }

  /**
   * Map log level to security severity
   */
  private mapLogLevelToSeverity(level: LogLevel): 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' {
    switch (level) {
      case LogLevel.DEBUG:
      case LogLevel.INFO:
        return 'LOW';
      case LogLevel.WARN:
        return 'MEDIUM';
      case LogLevel.ERROR:
        return 'HIGH';
      case LogLevel.FATAL:
        return 'CRITICAL';
      default:
        return 'MEDIUM';
    }
  }

  /**
   * Performance timing utility
   */
  async timeOperation<T>(
    category: LogCategory,
    operationName: string,
    operation: () => Promise<T>,
    metadata?: any
  ): Promise<T> {
    const startTime = Date.now();
    
    this.debug(category, `Starting ${operationName}`, { startTime: new Date().toISOString() }, metadata);
    
    try {
      const result = await operation();
      const duration = Date.now() - startTime;
      
      this.info(category, `Completed ${operationName}`, {
        duration: `${duration}ms`,
        success: true
      }, metadata);
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.error(category, `Failed ${operationName}`, error as Error, {
        duration: `${duration}ms`,
        success: false
      }, metadata);
      
      throw error;
    }
  }

  /**
   * Create a child logger with default metadata
   */
  createLogger(defaultCategory: LogCategory, defaultMetadata?: any) {
    return {
      debug: (message: string, details?: any, metadata?: any) =>
        this.debug(defaultCategory, message, details, { ...defaultMetadata, ...metadata }),
      
      info: (message: string, details?: any, metadata?: any) =>
        this.info(defaultCategory, message, details, { ...defaultMetadata, ...metadata }),
      
      warn: (message: string, details?: any, metadata?: any) =>
        this.warn(defaultCategory, message, details, { ...defaultMetadata, ...metadata }),
      
      error: (message: string, error?: Error, details?: any, metadata?: any) =>
        this.error(defaultCategory, message, error, details, { ...defaultMetadata, ...metadata }),
      
      fatal: (message: string, error?: Error, details?: any, metadata?: any) =>
        this.fatal(defaultCategory, message, error, details, { ...defaultMetadata, ...metadata }),
      
      timeOperation: <T>(operationName: string, operation: () => Promise<T>, metadata?: any) =>
        this.timeOperation(defaultCategory, operationName, operation, { ...defaultMetadata, ...metadata })
    };
  }

  /**
   * Get recent logs from database (for admin monitoring)
   */
  async getRecentLogs(limit: number = 100, level?: LogLevel, category?: string): Promise<any[]> {
    try {
      const whereClause: any = {};
      
      if (level) {
        whereClause.level = level;
      }
      
      if (category) {
        whereClause.details = {
          path: ['category'],
          equals: category
        };
      }

      const logs = await prisma.errorLog.findMany({
        where: whereClause,
        orderBy: {
          createdAt: 'desc'
        },
        take: limit,
        select: {
          id: true,
          level: true,
          message: true,
          statusCode: true,
          endpoint: true,
          method: true,
          severity: true,
          resolved: true,
          createdAt: true,
          details: true
        }
      });

      return logs;
    } catch (error) {
      this.error(LogCategory.DATABASE, 'Failed to fetch recent logs', error as Error);
      return [];
    }
  }

  /**
   * Mark logs as resolved (for admin use)
   */
  async markLogsResolved(logIds: string[], resolvedBy: string): Promise<number> {
    try {
      const result = await prisma.errorLog.updateMany({
        where: {
          id: { in: logIds }
        },
        data: {
          resolved: true,
          resolvedAt: new Date(),
          resolvedBy
        }
      });

      this.info(LogCategory.DATABASE, `Marked ${result.count} logs as resolved`, {
        logIds,
        resolvedBy
      });

      return result.count;
    } catch (error) {
      this.error(LogCategory.DATABASE, 'Failed to mark logs as resolved', error as Error, {
        logIds,
        resolvedBy
      });
      throw error;
    }
  }
}

// Export singleton instance
export const logger = LoggingService.getInstance();
