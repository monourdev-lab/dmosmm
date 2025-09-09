import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import fs from 'fs/promises';
import path from 'path';

export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const backupDir = path.join(process.cwd(), 'backups');
    
    try {
      // Check if backup directory exists
      await fs.access(backupDir);
      
      // Read all backup files
      const files = await fs.readdir(backupDir);
      const backupFiles = files.filter(file => file.endsWith('.db'));
      
      // Get detailed info for each backup
      const backups = await Promise.all(
        backupFiles.map(async (filename) => {
          const filePath = path.join(backupDir, filename);
          const stats = await fs.stat(filePath);
          const backupId = filename.replace('.db', '');
          
          return {
            id: backupId,
            filename,
            size: (stats.size / (1024 * 1024)).toFixed(2) + ' MB',
            sizeBytes: stats.size,
            createdAt: stats.birthtime.toISOString(),
            modifiedAt: stats.mtime.toISOString(),
            downloadUrl: `/api/admin/backup/download/${backupId}`,
            isValid: true // Could add more validation here
          };
        })
      );

      // Sort by creation date (newest first)
      backups.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      return NextResponse.json({
        success: true,
        data: {
          backups,
          totalCount: backups.length,
          totalSize: backups.reduce((sum, backup) => sum + backup.sizeBytes, 0),
          oldestBackup: backups.length > 0 ? backups[backups.length - 1].createdAt : null,
          newestBackup: backups.length > 0 ? backups[0].createdAt : null
        }
      });

    } catch (dirError) {
      // If backup directory doesn't exist
      return NextResponse.json({
        success: true,
        data: {
          backups: [],
          totalCount: 0,
          totalSize: 0,
          oldestBackup: null,
          newestBackup: null,
          message: 'No backup directory found'
        }
      });
    }

  } catch (error) {
    console.error('Error listing backups:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to list backups' },
      { status: 500 }
    );
  }
}
