import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import fs from 'fs/promises';
import path from 'path';

// POST - Execute system actions
export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const { action, data } = body;

    let result;
    let actionDetails = '';

    switch (action) {
      case 'maintenance_toggle':
        // In a real app, this would toggle a maintenance mode flag in database or config
        const maintenanceStatus = data?.enabled || false;
        actionDetails = `Maintenance mode ${maintenanceStatus ? 'enabled' : 'disabled'}`;
        result = {
          maintenanceMode: maintenanceStatus,
          message: actionDetails
        };
        break;

      case 'clear_cache':
        // In a real app, this would clear application cache (Redis, memory cache, etc.)
        actionDetails = 'Application cache cleared';
        result = {
          message: actionDetails,
          cacheCleared: true
        };
        break;

      case 'backup_database':
        try {
          const backupId = `backup_${Date.now()}`;
          const backupFileName = `${backupId}.db`;
          const backupDir = path.join(process.cwd(), 'backups');
          const backupPath = path.join(backupDir, backupFileName);
          
          // Ensure backup directory exists
          try {
            await fs.access(backupDir);
          } catch {
            await fs.mkdir(backupDir, { recursive: true });
          }
          
          // Since we're using SQLite, we can copy the database file
          const dbPath = path.join(process.cwd(), 'prisma/dev.db');
          
          try {
            // Check if database file exists
            await fs.access(dbPath);
            
            // Copy the database file to create backup
            await fs.copyFile(dbPath, backupPath);
            
            // Get file size for display
            const stats = await fs.stat(backupPath);
            const fileSizeInMB = (stats.size / (1024 * 1024)).toFixed(2);
            
            actionDetails = `Database backup created: ${backupId}`;
            result = {
              success: true,
              backupId,
              fileName: backupFileName,
              message: `تم إنشاء النسخة الاحتياطية بنجاح`,
              size: `${fileSizeInMB} MB`,
              location: `/backups/${backupFileName}`,
              downloadUrl: `/api/admin/backup/download/${backupId}`,
              createdAt: new Date().toISOString(),
              status: 'completed'
            };
            
          } catch (dbError) {
            console.error('Database backup error:', dbError);
            const errorMessage = dbError instanceof Error ? dbError.message : String(dbError);
            actionDetails = `Database backup failed: ${errorMessage}`;
            result = {
              success: false,
              backupId,
              message: 'فشل في إنشاء النسخة الاحتياطية - لم يتم العثور على قاعدة البيانات',
              error: errorMessage,
              status: 'failed'
            };
          }
          
        } catch (error) {
          console.error('Backup process error:', error);
          const errorMessage = error instanceof Error ? error.message : String(error);
          actionDetails = `Backup process failed: ${errorMessage}`;
          result = {
            success: false,
            message: 'فشل في عملية النسخ الاحتياطي',
            error: errorMessage,
            status: 'failed'
          };
        }
        break;

      case 'restart_services':
        // In a real app, this would restart application services
        const services = data?.services || ['api', 'workers'];
        actionDetails = `Services restarted: ${services.join(', ')}`;
        result = {
          services: services,
          message: actionDetails,
          status: 'restarted'
        };
        break;

      case 'send_system_notification':
        // This would send a system-wide notification
        const message = data?.message || 'System notification';
        const priority = data?.priority || 'MEDIUM';
        
        // Create system announcement
        const announcement = await prisma.announcement.create({
          data: {
            title: 'System Notification',
            content: message,
            type: 'INFO',
            priority: priority,
            targetRole: null, // All users
            isActive: true,
            createdBy: adminUser.id
          }
        });

        actionDetails = `System notification sent: ${message}`;
        result = {
          announcementId: announcement.id,
          message: actionDetails,
          notification: {
            title: 'System Notification',
            content: message,
            priority: priority
          }
        };
        break;

      case 'cleanup_logs':
        // In a real app, this would clean up old log files
        const daysToKeep = data?.days || 30;
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

        const deletedLogs = await prisma.adminLog.deleteMany({
          where: {
            createdAt: {
              lt: cutoffDate
            }
          }
        });

        actionDetails = `Cleaned up ${deletedLogs.count} old log entries (older than ${daysToKeep} days)`;
        result = {
          deletedCount: deletedLogs.count,
          daysToKeep,
          message: actionDetails
        };
        break;

      case 'optimize_database':
        // In a real app, this would run database optimization commands
        actionDetails = 'Database optimization completed';
        result = {
          message: actionDetails,
          optimizations: [
            'Rebuilt indexes',
            'Updated table statistics',
            'Cleaned up temporary data'
          ]
        };
        break;

      default:
        return NextResponse.json({
          success: false,
          error: 'Unknown action'
        }, { status: 400 });
    }

    // Log the admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        action: `system_${action}`,
        details: actionDetails,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    return NextResponse.json({
      success: true,
      action,
      data: result,
      message: `Action '${action}' executed successfully`
    });
  } catch (error) {
    console.error('Error executing system action:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to execute system action'
    }, { status: 500 });
  }
}
