import { securePrisma } from './database-security';
import { anonymizeUserData, maskSensitiveData, shouldDeleteUserData } from './encryption';
import { securityLogger } from './security';
import { prisma } from './prisma';

/**
 * Privacy management utilities for GDPR and data protection compliance
 * Handles user privacy rights, data retention, and consent management
 */

export interface PrivacyConsent {
  analytics: boolean;
  marketing: boolean;
  necessary: boolean;
  preferences: boolean;
  timestamp: Date;
  ipAddress: string;
  userAgent: string;
}

export interface DataRetentionPolicy {
  userInactivityDays: number;
  transactionHistoryDays: number;
  auditLogDays: number;
  anonymizeAfterDays: number;
  hardDeleteAfterDays: number;
}

/**
 * Default data retention policy
 */
export const DEFAULT_RETENTION_POLICY: DataRetentionPolicy = {
  userInactivityDays: 365,      // 1 year of inactivity
  transactionHistoryDays: 2555, // 7 years for financial records
  auditLogDays: 90,             // 3 months for security logs
  anonymizeAfterDays: 90,       // 3 months for download logs
  hardDeleteAfterDays: 2555     // 7 years for complete deletion
};

/**
 * Privacy management class
 */
export class PrivacyManager {
  private retentionPolicy: DataRetentionPolicy;

  constructor(retentionPolicy: DataRetentionPolicy = DEFAULT_RETENTION_POLICY) {
    this.retentionPolicy = retentionPolicy;
  }

  /**
   * Record user consent
   */
  async recordConsent(userId: string, consent: PrivacyConsent): Promise<{ success: boolean; error?: string }> {
    try {
      // Store consent in database (you'll need to create a consent table)
      // For now, we'll store it in the user record as JSON
      await prisma.user.update({
        where: { id: userId },
        data: {
          securitySettings: {
            ...((await prisma.user.findUnique({ where: { id: userId } }))?.securitySettings as any || {}),
            privacyConsent: consent
          }
        }
      });

      // Log consent change for audit
      securityLogger.logSecurityEvent({
        type: 'PRIVACY_CONSENT',
        severity: 'LOW',
        user: userId,
        ip: consent.ipAddress,
        userAgent: consent.userAgent,
        details: {
          analytics: consent.analytics,
          marketing: consent.marketing,
          preferences: consent.preferences
        }
      });

      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: 'Failed to record consent' 
      };
    }
  }

  /**
   * Get user consent
   */
  async getConsent(userId: string): Promise<PrivacyConsent | null> {
    try {
      const user = await securePrisma.user.findUnique({
        where: { id: userId },
        select: { securitySettings: true }
      });

      if (user?.securitySettings && typeof user.securitySettings === 'object') {
        const settings = user.securitySettings as any;
        if (settings.privacyConsent) {
          return settings.privacyConsent;
        }
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Export user data for GDPR compliance
   */
  async exportUserData(userId: string): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      // Export user data manually since exportUserData method doesn't exist
      const user = await securePrisma.user.findUnique({
        where: { id: userId },
        include: {
          downloads: true,
          creditTransactions: true,
          userSubscriptions: true
        }
      });
      
      if (!user) {
        return {
          success: false,
          error: 'User not found'
        };
      }

      // Log data export request
      securityLogger.logSecurityEvent({
        type: 'DATA_EXPORT',
        severity: 'MEDIUM',
        user: userId,
        details: { reason: 'GDPR_REQUEST' }
      });

      return {
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            createdAt: user.createdAt,
            lastLogin: user.lastLogin
          },
          downloads: user.downloads,
          transactions: user.creditTransactions,
          subscriptions: user.userSubscriptions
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
   * Delete user data (right to be forgotten)
   */
  async deleteUserData(userId: string, hardDelete: boolean = false): Promise<{ success: boolean; error?: string }> {
    try {
      if (hardDelete) {
        // Hard delete - completely remove user data
        await this.hardDeleteUser(userId);
      } else {
        // Soft delete - anonymize user data
        await securePrisma.user.update({
          where: { id: userId },
          data: {
            name: 'Anonymous User',
            email: `anonymous_${userId}@deleted.com`,
            phone: null,
            status: 'INACTIVE'
          }
        });
      }

      // Log deletion request
      securityLogger.logSecurityEvent({
        type: 'DATA_DELETION',
        severity: 'HIGH',
        user: userId,
        details: { 
          type: hardDelete ? 'HARD_DELETE' : 'ANONYMIZE',
          reason: 'USER_REQUEST' 
        }
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: 'Data deletion failed'
      };
    }
  }

  /**
   * Hard delete user and all associated data
   */
  private async hardDeleteUser(userId: string): Promise<void> {
    // Delete in order to respect foreign key constraints
    
    // 1. Delete downloads
    await securePrisma.download.deleteMany({
      where: { userId }
    });

    // 2. Delete credit transactions
    await securePrisma.creditTransaction.deleteMany({
      where: { userId }
    });

    // 3. Delete user subscriptions
    await securePrisma.userSubscription.deleteMany({
      where: { userId }
    });

    // 4. Delete admin logs related to user
    await securePrisma.adminLog.deleteMany({
      where: { targetUserId: userId }
    });

    // 5. Finally delete user
    await securePrisma.user.delete({
      where: { id: userId }
    });
  }

  /**
   * Get user data summary
   */
  async getUserDataSummary(userId: string): Promise<{
    user: any;
    downloads: number;
    transactions: number;
    totalStorageUsed: string;
    accountAge: number;
    lastActivity: Date | null;
  } | null> {
    try {
      const [user, downloadCount, transactionCount] = await Promise.all([
        securePrisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
            lastLogin: true,
            status: true
          }
        }),
        securePrisma.download.count({ where: { userId } }),
        securePrisma.creditTransaction.count({ where: { userId } })
      ]);

      if (!user) return null;

      const accountAge = Math.floor(
        (Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24)
      );

      // Estimate storage used (rough calculation)
      const estimatedStorage = downloadCount * 0.5; // 0.5MB per download estimate

      return {
        user: {
          ...user,
          email: maskSensitiveData(user.email, 'email')
        },
        downloads: downloadCount,
        transactions: transactionCount,
        totalStorageUsed: `${estimatedStorage.toFixed(1)} MB`,
        accountAge,
        lastActivity: user.lastLogin
      };

    } catch (error) {
      return null;
    }
  }

  /**
   * Check if data should be automatically cleaned up
   */
  async identifyDataForCleanup(): Promise<{
    usersToAnonymize: string[];
    usersToDelete: string[];
    oldDownloads: number;
    oldTransactions: number;
  }> {
    const now = new Date();

    // Find inactive users
    const inactivityThreshold = new Date(
      now.getTime() - this.retentionPolicy.userInactivityDays * 24 * 60 * 60 * 1000
    );

    const hardDeleteThreshold = new Date(
      now.getTime() - this.retentionPolicy.hardDeleteAfterDays * 24 * 60 * 60 * 1000
    );

    const [inactiveUsers, veryOldUsers, oldDownloads, oldTransactions] = await Promise.all([
      // Users inactive for anonymization
      securePrisma.user.findMany({
        where: {
          lastLogin: { lt: inactivityThreshold },
          status: 'ACTIVE'
        },
        select: { id: true }
      }),
      
      // Users inactive for hard deletion
      securePrisma.user.findMany({
        where: {
          OR: [
            { status: 'INACTIVE', updatedAt: { lt: hardDeleteThreshold } },
            { lastLogin: { lt: hardDeleteThreshold }, status: 'INACTIVE' }
          ]
        },
        select: { id: true }
      }),

      // Old downloads to anonymize
      securePrisma.download.count({
        where: {
          createdAt: { 
            lt: new Date(now.getTime() - this.retentionPolicy.anonymizeAfterDays * 24 * 60 * 60 * 1000)
          }
        }
      }),

      // Old transactions (count only, we keep these longer for legal reasons)
      securePrisma.creditTransaction.count({
        where: {
          createdAt: { 
            lt: new Date(now.getTime() - this.retentionPolicy.transactionHistoryDays * 24 * 60 * 60 * 1000)
          }
        }
      })
    ]);

    return {
      usersToAnonymize: inactiveUsers.map(u => u.id),
      usersToDelete: veryOldUsers.map(u => u.id),
      oldDownloads,
      oldTransactions
    };
  }

  /**
   * Automatically clean up old data
   */
  async performAutomaticCleanup(): Promise<{
    success: boolean;
    cleaned: {
      anonymizedUsers: number;
      deletedUsers: number;
      cleanedDownloads: number;
      cleanedLogs: number;
    };
    errors: string[];
  }> {
    const errors: string[] = [];
    const cleaned = {
      anonymizedUsers: 0,
      deletedUsers: 0,
      cleanedDownloads: 0,
      cleanedLogs: 0
    };

    try {
      // Identify data for cleanup
      const cleanup = await this.identifyDataForCleanup();

      // Anonymize inactive users
      for (const userId of cleanup.usersToAnonymize) {
        try {
          await securePrisma.user.update({
            where: { id: userId },
            data: {
              name: 'Anonymous User',
              email: `anonymous_${userId}@deleted.com`,
              phone: null,
              status: 'INACTIVE'
            }
          });
          cleaned.anonymizedUsers++;
        } catch (error) {
          errors.push(`Error anonymizing user ${userId}: ${error}`);
        }
      }

      // Hard delete very old users
      for (const userId of cleanup.usersToDelete) {
        try {
          await this.hardDeleteUser(userId);
          cleaned.deletedUsers++;
        } catch (error) {
          errors.push(`Error deleting user ${userId}: ${error}`);
        }
      }

      // Anonymize old downloads by clearing sensitive fields
      const anonymizeThreshold = new Date(
        Date.now() - this.retentionPolicy.anonymizeAfterDays * 24 * 60 * 60 * 1000
      );

      const downloadResult = await securePrisma.download.updateMany({
        where: {
          createdAt: { lt: anonymizeThreshold }
        },
        data: {
          url: null,
          thumbnail: null,
          fileName: 'anonymized.file'
        }
      });

      cleaned.cleanedDownloads = downloadResult.count;

      // Clean up old audit logs (simplified approach)
      try {
        const logDeleteThreshold = new Date(
          Date.now() - this.retentionPolicy.auditLogDays * 24 * 60 * 60 * 1000
        );
        
        const deletedLogs = await securePrisma.adminLog.deleteMany({
          where: {
            createdAt: { lt: logDeleteThreshold }
          }
        });
        
        cleaned.cleanedLogs = deletedLogs.count;
      } catch (error) {
        errors.push(`Error cleaning logs: ${error}`);
      }

      // Log cleanup completion
      securityLogger.logSecurityEvent({
        type: 'DATA_CLEANUP',
        severity: 'LOW',
        details: {
          cleaned,
          errors: errors.length
        }
      });

      return {
        success: errors.length === 0,
        cleaned,
        errors
      };

    } catch (error) {
      return {
        success: false,
        cleaned,
        errors: [`Cleanup failed: ${error}`]
      };
    }
  }

  /**
   * Get privacy dashboard data for user
   */
  async getPrivacyDashboard(userId: string): Promise<{
    dataSummary: any;
    consent: PrivacyConsent | null;
    retentionInfo: {
      accountAge: number;
      dataRetentionDays: number;
      nextReviewDate: Date;
    };
    rights: {
      canExport: boolean;
      canDelete: boolean;
      canModifyConsent: boolean;
    };
  } | null> {
    try {
      const [dataSummary, consent] = await Promise.all([
        this.getUserDataSummary(userId),
        this.getConsent(userId)
      ]);

      if (!dataSummary) return null;

      const nextReviewDate = new Date(
        dataSummary.user.createdAt.getTime() + 
        this.retentionPolicy.userInactivityDays * 24 * 60 * 60 * 1000
      );

      return {
        dataSummary,
        consent,
        retentionInfo: {
          accountAge: dataSummary.accountAge,
          dataRetentionDays: this.retentionPolicy.userInactivityDays,
          nextReviewDate
        },
        rights: {
          canExport: true,
          canDelete: true,
          canModifyConsent: true
        }
      };

    } catch (error) {
      return null;
    }
  }

  /**
   * Validate privacy request
   */
  validatePrivacyRequest(userId: string, requestType: 'export' | 'delete' | 'consent'): {
    valid: boolean;
    error?: string;
  } {
    if (!userId || userId.length < 10) {
      return {
        valid: false,
        error: 'Invalid user ID'
      };
    }

    const validTypes = ['export', 'delete', 'consent'];
    if (!validTypes.includes(requestType)) {
      return {
        valid: false,
        error: 'Invalid request type'
      };
    }

    return { valid: true };
  }
}

// Create singleton instance
export const privacyManager = new PrivacyManager();

/**
 * Utility functions for privacy management
 */
export const privacyUtils = {
  /**
   * Check if user should be warned about data retention
   */
  shouldWarnUser(lastActivity: Date, warningDays: number = 330): boolean {
    const warningThreshold = new Date();
    warningThreshold.setDate(warningThreshold.getDate() - warningDays);
    
    return lastActivity < warningThreshold;
  },

  /**
   * Format privacy notice
   */
  formatPrivacyNotice(language: 'en' | 'ar' = 'en'): string {
    const notices = {
      en: `We collect and process your data in accordance with GDPR and privacy regulations. 
            Your data is used to provide our services and improve user experience. 
            You have the right to access, export, modify, or delete your data at any time.`,
      ar: `نحن نجمع ونعالج بياناتك وفقاً لقوانين حماية البيانات والخصوصية. 
            تُستخدم بياناتك لتقديم خدماتنا وتحسين تجربة المستخدم. 
            لديك الحق في الوصول إلى بياناتك أو تصديرها أو تعديلها أو حذفها في أي وقت.`
    };

    return notices[language];
  },

  /**
   * Generate consent form data
   */
  generateConsentForm(): {
    necessary: { description: string; required: boolean };
    analytics: { description: string; required: boolean };
    marketing: { description: string; required: boolean };
    preferences: { description: string; required: boolean };
  } {
    return {
      necessary: {
        description: 'Essential cookies required for website functionality',
        required: true
      },
      analytics: {
        description: 'Cookies to help us understand how you use our website',
        required: false
      },
      marketing: {
        description: 'Cookies used to show you relevant advertisements',
        required: false
      },
      preferences: {
        description: 'Cookies to remember your preferences and settings',
        required: false
      }
    };
  }
};

export default privacyManager;
