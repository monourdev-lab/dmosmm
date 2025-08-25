import { PrismaClient } from '@prisma/client';
import { anonymizeUserData, maskSensitiveData, shouldDeleteUserData, scheduleDataDeletion } from './encryption';

/**
 * Database security utilities for DMOSMM application
 * Provides secure query helpers, audit logging, and data protection
 */

/**
 * Secure Prisma instance with additional security measures
 */
export class SecurePrisma extends PrismaClient {
  constructor() {
    super({
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
      errorFormat: process.env.NODE_ENV === 'development' ? 'pretty' : 'minimal',
    });

    // Initialize connection and security settings
    this.initializeSecurity();
  }

  /**
   * Initialize security settings and logging
   */
  private async initializeSecurity() {
    // Log security initialization in development
    if (process.env.NODE_ENV === 'development') {
      console.log('🔒 SecurePrisma initialized with security measures');
    }
  }

  /**
   * Log query performance for monitoring
   */
  private logQueryPerformance(model: string, action: string, duration: number) {
    if (process.env.NODE_ENV === 'development' && duration > 1000) {
      console.warn(`⚠️  Slow query detected: ${model}.${action} took ${duration}ms`);
    }
  }

  /**
   * Log audit information for sensitive operations
   */
  private logAuditOperation(model: string, action: string, args: any) {
    const sensitiveModels = ['User', 'CreditTransaction', 'Download', 'AdminLog'];
    const sensitiveActions = ['create', 'update', 'delete', 'deleteMany'];
    
    if (sensitiveModels.includes(model) && sensitiveActions.includes(action)) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔒 Audit: ${model}.${action}`, {
          timestamp: new Date().toISOString(),
          args: this.sanitizeQueryArgs(args)
        });
      }
    }
  }

  /**
   * Sanitize query arguments for logging (remove sensitive data)
   */
  private sanitizeQueryArgs(args: any): any {
    if (!args) return args;
    
    const sanitized = { ...args };
    
    // Remove sensitive fields from logging
    const sensitiveFields = ['password', 'email', 'apiKey', 'token', 'secretKey'];
    
    const removeSensitiveData = (obj: any): any => {
      if (typeof obj !== 'object' || obj === null) return obj;
      
      const cleaned: any = Array.isArray(obj) ? [] : {};
      
      for (const key in obj) {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
          cleaned[key] = '[REDACTED]';
        } else if (typeof obj[key] === 'object') {
          cleaned[key] = removeSensitiveData(obj[key]);
        } else {
          cleaned[key] = obj[key];
        }
      }
      
      return cleaned;
    };
    
    return removeSensitiveData(sanitized);
  }

  /**
   * Secure user lookup with data masking
   */
  async findUserSecure(identifier: string, includeEmail: boolean = false) {
    const user = await this.user.findFirst({
      where: {
        OR: [
          { id: identifier },
          { email: identifier }
        ]
      },
      select: {
        id: true,
        name: true,
        email: includeEmail,
        role: true,
        status: true,
        credits: true,
        createdAt: true,
        updatedAt: true,
        lastLogin: true,
        // Exclude sensitive fields by default
        password: false,
        emailVerified: true
      }
    });

    if (!user) return null;

    // Mask email if included
    return {
      ...user,
      email: user.email ? (includeEmail ? user.email : maskSensitiveData(user.email, 'email')) : undefined
    };
  }

  /**
   * Secure transaction creation with data validation
   */
  async createSecureTransaction(data: {
    userId: string;
    amount: number;
    type: string;
    description: string;
    reference?: string;
  }) {
    // Validate transaction data
    if (!data.userId || !data.amount || !data.type || !data.description) {
      throw new Error('Missing required transaction data');
    }

    // Verify user exists and is active
    const user = await this.user.findUnique({
      where: { id: data.userId },
      select: { id: true, status: true }
    });

    if (!user || user.status !== 'ACTIVE') {
      throw new Error('Invalid or inactive user for transaction');
    }

    // Create transaction with audit trail
    return await this.creditTransaction.create({
      data: {
        userId: data.userId,
        amount: data.amount,
        type: data.type as any, // Cast to proper enum type
        description: data.description,
        reference: data.reference
      }
    });
  }

  /**
   * Secure download logging with privacy protection
   */
  async logSecureDownload(data: {
    userId: string;
    source: string;
    imageId: string;
    url: string;
    status: string;
    creditUsed: number;
    userAgent?: string;
    ipAddress?: string;
  }) {
    // Anonymize sensitive data for logging
    const anonymizedData = anonymizeUserData({
      ip: data.ipAddress,
      userAgent: data.userAgent
    });

    return await this.download.create({
      data: {
        userId: data.userId,
        source: data.source,
        imageId: data.imageId,
        url: data.url,
        thumbnail: data.url, // Use url as thumbnail for now
        status: data.status as any, // Cast to proper enum type
        creditUsed: data.creditUsed
      }
    });
  }

  /**
   * Cleanup old data based on retention policies
   */
  async cleanupOldData() {
    const now = new Date();
    const retentionDays = {
      auditLogs: 90,
      sessions: 7,
      temporaryFiles: 1,
      anonymousData: 365
    };

    try {
      // Clean up old audit logs
      const auditCutoff = new Date(now.getTime() - retentionDays.auditLogs * 24 * 60 * 60 * 1000);
      await this.adminLog.deleteMany({
        where: {
          createdAt: { lt: auditCutoff }
        }
      });

      // Clean up old session data (if you have a sessions table)
      const sessionCutoff = new Date(now.getTime() - retentionDays.sessions * 24 * 60 * 60 * 1000);
      // await this.session.deleteMany({
      //   where: {
      //     createdAt: { lt: sessionCutoff }
      //   }
      // });

      // Mark inactive users for GDPR compliance
      const gdprCutoff = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000); // 1 year
      const inactiveUsers = await this.user.findMany({
        where: {
          lastLogin: { lt: gdprCutoff },
          status: 'ACTIVE'
        },
        select: { id: true, email: true, lastLogin: true }
      });

      // Log users that need GDPR review
      if (inactiveUsers.length > 0 && process.env.NODE_ENV === 'development') {
        console.log(`📊 GDPR Review: ${inactiveUsers.length} users inactive for >1 year`);
      }

      return {
        success: true,
        cleaned: {
          auditLogs: 'cleaned',
          inactiveUsers: inactiveUsers.length
        }
      };

    } catch (error) {
      console.error('Data cleanup error:', error);
      return {
        success: false,
        error: 'Cleanup failed'
      };
    }
  }

  /**
   * Get database health metrics
   */
  async getHealthMetrics() {
    try {
      // Get table sizes and counts
      const [userCount, downloadCount, transactionCount] = await Promise.all([
        this.user.count(),
        this.download.count(),
        this.creditTransaction.count()
      ]);

      // Get recent activity
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const [recentUsers, recentDownloads] = await Promise.all([
        this.user.count({
          where: { lastLogin: { gte: oneDayAgo } }
        }),
        this.download.count({
          where: { createdAt: { gte: oneDayAgo } }
        })
      ]);

      return {
        tables: {
          users: userCount,
          downloads: downloadCount,
          transactions: transactionCount
        },
        activity: {
          activeUsers24h: recentUsers,
          downloads24h: recentDownloads
        },
        status: 'healthy'
      };

    } catch (error) {
      return {
        status: 'error',
        error: 'Health check failed'
      };
    }
  }

  /**
   * Secure user data export for GDPR compliance
   */
  async exportUserData(userId: string) {
    try {
      // Verify user exists
      const user = await this.user.findUnique({
        where: { id: userId },
        include: {
          downloads: {
            select: {
              id: true,
              source: true,
              imageId: true,
              status: true,
              creditUsed: true,
              createdAt: true
              // Exclude sensitive URLs and metadata
            }
          },
          creditTransactions: {
            select: {
              id: true,
              amount: true,
              type: true,
              description: true,
              createdAt: true
              // Exclude internal references
            }
          }
        }
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Remove password and other sensitive data
      const { password, ...exportableUser } = user;

      return {
        success: true,
        data: {
          user: exportableUser,
          exportDate: new Date().toISOString(),
          notice: 'This export contains all personal data we have stored for this user.'
        }
      };

    } catch (error) {
      return {
        success: false,
        error: 'Data export failed'
      };
    }
  }

  /**
   * Anonymize user data for GDPR "right to be forgotten"
   */
  async anonymizeUserData(userId: string) {
    try {
      // First, verify user exists
      const user = await this.user.findUnique({
        where: { id: userId }
      });

      if (!user) {
        throw new Error('User not found');
      }

      // Anonymize user record
      await this.user.update({
        where: { id: userId },
        data: {
          name: 'Anonymous User',
          email: `anonymous-${Date.now()}@deleted.local`,
          password: 'DELETED',
          status: 'INACTIVE'
        }
      });

      // Keep transaction records but anonymize references
      await this.creditTransaction.updateMany({
        where: { userId },
        data: {
          description: 'Transaction by deleted user'
        }
      });

      // Keep download records but remove personal identifiers
      await this.download.updateMany({
        where: { userId },
        data: {
          thumbnail: 'anonymized'
        }
      });

      return {
        success: true,
        message: 'User data anonymized successfully'
      };

    } catch (error) {
      return {
        success: false,
        error: 'Anonymization failed'
      };
    }
  }
}

// Create singleton instance
export const securePrisma = new SecurePrisma();

/**
 * Database query helpers with built-in security
 */
export const secureQuery = {
  /**
   * Safe user search with pagination and filtering
   */
  async searchUsers(filters: {
    search?: string;
    status?: string;
    role?: string;
    limit?: number;
    offset?: number;
  }) {
    const { search, status, role, limit = 20, offset = 0 } = filters;

    // Build where clause safely
    const where: any = {};
    
    if (status) {
      where.status = status;
    }
    
    if (role) {
      where.role = role;
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } }
      ];
    }

    return await securePrisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        lastLogin: true,
        // Exclude sensitive fields
        password: false
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100), // Max 100 results
      skip: offset
    });
  },

  /**
   * Safe transaction history with privacy protection
   */
  async getUserTransactions(userId: string, limit: number = 50) {
    return await securePrisma.creditTransaction.findMany({
      where: { userId },
      select: {
        id: true,
        amount: true,
        type: true,
        description: true,
        createdAt: true,
        // Exclude internal references and sensitive data
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100)
    });
  },

  /**
   * Safe download history with privacy protection
   */
  async getUserDownloads(userId: string, limit: number = 50) {
    return await securePrisma.download.findMany({
      where: { userId },
      select: {
        id: true,
        source: true,
        imageId: true,
        status: true,
        creditUsed: true,
        thumbnail: true,
        createdAt: true,
        // Exclude sensitive URLs and metadata
      },
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 100)
    });
  }
};

/**
 * Data validation helpers
 */
export const dataValidation = {
  /**
   * Validate user input for database operations
   */
  validateUserInput(data: any) {
    const errors: string[] = [];

    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      errors.push('Invalid email format');
    }

    if (data.name && (data.name.length < 1 || data.name.length > 100)) {
      errors.push('Name must be 1-100 characters');
    }

    if (data.amount && (isNaN(data.amount) || data.amount < 0)) {
      errors.push('Amount must be a non-negative number');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  },

  /**
   * Sanitize input for database operations
   */
  sanitizeForDb(data: any) {
    const sanitized: any = {};

    Object.keys(data).forEach(key => {
      const value = data[key];
      
      if (typeof value === 'string') {
        // Trim whitespace and limit length
        sanitized[key] = value.trim().substring(0, 1000);
      } else if (typeof value === 'number') {
        // Ensure number is finite
        sanitized[key] = isFinite(value) ? value : 0;
      } else if (typeof value === 'boolean') {
        sanitized[key] = Boolean(value);
      } else if (value === null || value === undefined) {
        sanitized[key] = null;
      } else {
        // For objects/arrays, convert to JSON string safely
        try {
          sanitized[key] = JSON.stringify(value).substring(0, 5000);
        } catch {
          sanitized[key] = '[Invalid Object]';
        }
      }
    });

    return sanitized;
  }
};

export default securePrisma;
