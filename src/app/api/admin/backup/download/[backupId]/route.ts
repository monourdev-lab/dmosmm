import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import fs from 'fs/promises';
import path from 'path';

export async function GET(
  request: NextRequest,
  { params }: { params: { backupId: string } }
) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    const { backupId } = params;
    
    // Validate backup ID format
    if (!/^backup_\d+$/.test(backupId)) {
      return NextResponse.json(
        { error: 'Invalid backup ID format' },
        { status: 400 }
      );
    }

    const backupFileName = `${backupId}.db`;
    const backupDir = path.join(process.cwd(), 'backups');
    const backupPath = path.join(backupDir, backupFileName);

    try {
      // Check if backup file exists
      await fs.access(backupPath);
      
      // Get file stats
      const stats = await fs.stat(backupPath);
      const fileBuffer = await fs.readFile(backupPath);

      // Return the file with appropriate headers
      return new Response(new Uint8Array(fileBuffer), {
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Disposition': `attachment; filename="dmosmm_backup_${new Date().toISOString().split('T')[0]}_${backupId}.db"`,
          'Content-Length': stats.size.toString(),
          'Cache-Control': 'no-cache',
        },
      });

    } catch (fileError) {
      return NextResponse.json(
        { error: 'Backup file not found' },
        { status: 404 }
      );
    }

  } catch (error) {
    console.error('Error downloading backup:', error);
    return NextResponse.json(
      { error: 'Failed to download backup' },
      { status: 500 }
    );
  }
}
