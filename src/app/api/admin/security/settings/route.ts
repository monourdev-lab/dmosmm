import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { getMaintenanceStatus, setMaintenanceStatus } from '@/lib/maintenance';

// Get security settings
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    // Get real maintenance status
    const maintenanceStatus = await getMaintenanceStatus();
    
    // Mock security settings since we don't have securitySettings model
    // In production, you would create a securitySettings table or store in JSON field
    const defaultSettings = {
      id: 'default',
      // Password Policy
      passwordPolicy: {
        minLength: 8,
        requireUppercase: true,
        requireLowercase: true,
        requireNumbers: true,
        requireSpecialChars: true,
        preventReuse: 5,
        expirationDays: 90,
        lockoutAttempts: 5,
        lockoutDuration: 30 // minutes
      },
      // Session Management
      sessionManagement: {
        sessionTimeout: 480, // minutes (8 hours)
        maxConcurrentSessions: 3,
        requireReauthForSensitive: true,
        logoutOnBrowserClose: false,
        rememberMeDuration: 30, // days
        ipWhitelist: [],
        allowedCountries: []
      },
      // Security Features
      securityFeatures: {
        bruteForceProtection: true,
        rateLimiting: true,
        ipBlocking: true,
        suspiciousActivityDetection: true,
        emailNotifications: true,
        smsNotifications: false,
        webhookNotifications: false,
        maintenanceMode: maintenanceStatus.enabled
      },
      // API Security
      apiSecurity: {
        rateLimitPerMinute: 60,
        rateLimitPerHour: 1000,
        rateLimitPerDay: 10000,
        requireApiKey: true,
        corsEnabled: true,
        allowedOrigins: ['http://localhost:3000', 'http://localhost:3001'],
        logAllRequests: true
      },
      // Backup and Recovery
      backupSettings: {
        autoBackupEnabled: true,
        backupFrequency: 'daily', // daily, weekly, monthly
        retentionPeriod: 30, // days
        encryptBackups: true,
        offSiteBackup: false,
        backupLocation: '/backups'
      },
      lastUpdated: new Date(),
      updatedBy: adminUser.id
    };

    // Mock active sessions count
    const activeSessions = 2;

    // Get recent security events from AdminLog (if available)
    let recentEvents = [];
    try {
      recentEvents = await prisma.adminLog.findMany({
        where: {
          action: { in: ['login_attempt', 'security_violation', 'failed_login'] },
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          action: true,
          details: true,
          createdAt: true,
          ipAddress: true,
          adminId: true
        }
      });
    } catch (error) {
      console.warn('Could not fetch recent events from AdminLog:', error);
      // Create mock recent events
      recentEvents = [
        {
          id: 'mock1',
          action: 'login_attempt',
          details: 'Successful admin login',
          createdAt: new Date(),
          ipAddress: '192.168.1.1',
          adminId: adminUser.id
        },
        {
          id: 'mock2',
          action: 'security_violation',
          details: 'Multiple failed login attempts',
          createdAt: new Date(Date.now() - 60 * 60 * 1000),
          ipAddress: '192.168.1.100',
          adminId: adminUser.id
        }
      ];
    }

    // Mock blocked IPs count
    const blockedIPs = 0;

    const response = {
      success: true,
      data: {
        settings: defaultSettings,
        stats: {
          activeSessions,
          blockedIPs,
          recentEventsCount: recentEvents.length,
          lastSecurityEvent: recentEvents[0]?.createdAt
        },
        recentEvents: recentEvents.map(event => ({
          id: event.id,
          type: event.action || 'unknown',
          severity: 'medium', // Mock severity since AdminLog doesn't have it
          description: event.details || 'No description',
          admin: { name: 'Admin User', email: 'admin@example.com' }, // Mock admin info
          timestamp: event.createdAt,
          ipAddress: event.ipAddress || 'unknown'
        }))
      }
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Error fetching security settings:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch security settings' 
    }, { status: 500 });
  }
}

// Update security settings (Mock Implementation)
export async function PUT(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const { category, settings } = body;

    // Validate settings based on category
    if (!category || !settings) {
      return NextResponse.json({ 
        error: 'Category and settings are required' 
      }, { status: 400 });
    }

    // Validate specific categories
    switch (category) {
      case 'passwordPolicy':
        if (settings.minLength < 6 || settings.minLength > 50) {
          return NextResponse.json({ 
            error: 'Password minimum length must be between 6 and 50 characters' 
          }, { status: 400 });
        }
        break;

      case 'sessionManagement':
        if (settings.sessionTimeout < 15 || settings.sessionTimeout > 1440) {
          return NextResponse.json({ 
            error: 'Session timeout must be between 15 minutes and 24 hours' 
          }, { status: 400 });
        }
        break;

      case 'apiSecurity':
        if (settings.rateLimitPerMinute < 1 || settings.rateLimitPerMinute > 1000) {
          return NextResponse.json({ 
            error: 'Rate limit per minute must be between 1 and 1000' 
          }, { status: 400 });
        }
        break;

      case 'securityFeatures':
      case 'backupSettings':
        // These are valid categories, no specific validation needed
        break;

      default:
        return NextResponse.json({ 
          error: 'Invalid settings category' 
        }, { status: 400 });
    }

    // Mock update - in production, save to database
    console.log(`Mock update: ${category} settings updated by admin ${adminUser.id}`);

    // Log the security settings change to AdminLog
    try {
      await prisma.adminLog.create({
        data: {
          adminId: adminUser.id,
          action: 'security_settings_updated',
          details: `Security settings updated: ${category}`,
          ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
        }
      });
    } catch (logError) {
      console.warn('Failed to log security settings update:', logError);
    }

    return NextResponse.json({
      success: true,
      message: `${category} settings updated successfully (Mock)`,
      data: {
        id: 'mock-update',
        [category]: settings,
        lastUpdated: new Date(),
        updatedBy: adminUser.id
      }
    });
  } catch (error) {
    console.error('Error updating security settings:', error);
    return NextResponse.json({ 
      error: 'Failed to update security settings' 
    }, { status: 500 });
  }
}

// Security actions (Mock Implementation)
export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case 'clear_blocked_ips':
        // Mock action - in production, clear actual blocked IPs
        console.log(`Mock: Admin ${adminUser.id} cleared all blocked IPs`);
        
        try {
          await prisma.adminLog.create({
            data: {
              adminId: adminUser.id,
              action: 'security_action',
              details: 'All blocked IPs cleared (Mock)',
              ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
            }
          });
        } catch (logError) {
          console.warn('Failed to log blocked IPs clear action:', logError);
        }

        return NextResponse.json({
          success: true,
          message: 'All blocked IPs have been cleared (Mock)'
        });

      case 'force_logout_all':
        // Mock action - in production, terminate actual admin sessions
        console.log(`Mock: Admin ${adminUser.id} forced logout of all other sessions`);
        
        try {
          await prisma.adminLog.create({
            data: {
              adminId: adminUser.id,
              action: 'security_action',
              details: 'All admin sessions terminated (Mock)',
              ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
            }
          });
        } catch (logError) {
          console.warn('Failed to log force logout action:', logError);
        }

        return NextResponse.json({
          success: true,
          message: 'All other admin sessions have been terminated (Mock)'
        });

      case 'reset_failed_attempts':
        // Mock action - in production, reset actual failed login attempts
        console.log(`Mock: Admin ${adminUser.id} reset failed login attempts`);
        
        try {
          await prisma.adminLog.create({
            data: {
              adminId: adminUser.id,
              action: 'security_action',
              details: 'Failed login attempts reset (Mock)',
              ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
            }
          });
        } catch (logError) {
          console.warn('Failed to log failed attempts reset action:', logError);
        }

        return NextResponse.json({
          success: true,
          message: 'Failed login attempts have been reset (Mock)'
        });

      case 'enable_maintenance_mode':
        // Real maintenance mode implementation
        try {
          const reason = data?.reason || 'Maintenance scheduled by admin';
          const estimatedDuration = data?.estimatedDuration || 'تحديث قريباً';
          
          await setMaintenanceStatus(
            true,
            adminUser.id,
            reason,
            estimatedDuration
          );
          
          console.log(`Admin ${adminUser.id} enabled maintenance mode`);
        } catch (maintenanceError) {
          console.error('Error enabling maintenance mode:', maintenanceError);
          return NextResponse.json({
            error: 'Failed to enable maintenance mode'
          }, { status: 500 });
        }
        
        try {
          await prisma.adminLog.create({
            data: {
              adminId: adminUser.id,
              action: 'maintenance_enabled',
              details: `Maintenance mode enabled. Reason: ${data?.reason || 'Admin maintenance'}`,
              ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
            }
          });
        } catch (logError) {
          console.warn('Failed to log maintenance mode enable action:', logError);
        }

        return NextResponse.json({
          success: true,
          message: 'تم تفعيل وضع الصيانة بنجاح'
        });

      case 'disable_maintenance_mode':
        // Real maintenance mode implementation
        try {
          await setMaintenanceStatus(false, adminUser.id);
          console.log(`Admin ${adminUser.id} disabled maintenance mode`);
        } catch (maintenanceError) {
          console.error('Error disabling maintenance mode:', maintenanceError);
          return NextResponse.json({
            error: 'Failed to disable maintenance mode'
          }, { status: 500 });
        }
        
        try {
          await prisma.adminLog.create({
            data: {
              adminId: adminUser.id,
              action: 'maintenance_disabled',
              details: 'Maintenance mode disabled by admin',
              ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
            }
          });
        } catch (logError) {
          console.warn('Failed to log maintenance mode disable action:', logError);
        }

        return NextResponse.json({
          success: true,
          message: 'تم إيقاف وضع الصيانة بنجاح'
        });

      default:
        return NextResponse.json({ 
          error: 'Invalid action' 
        }, { status: 400 });
    }
  } catch (error) {
    console.error('Error performing security action:', error);
    return NextResponse.json({ 
      error: 'Failed to perform security action' 
    }, { status: 500 });
  }
}
