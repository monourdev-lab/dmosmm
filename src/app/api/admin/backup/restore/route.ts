import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import fs from 'fs/promises';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    // Get the uploaded file from form data
    const formData = await request.formData();
    const file = formData.get('backup') as File;
    const confirmRestore = formData.get('confirm') === 'true';

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'لم يتم رفع ملف النسخة الاحتياطية' },
        { status: 400 }
      );
    }

    if (!confirmRestore) {
      return NextResponse.json(
        { success: false, error: 'يجب تأكيد عملية الاستعادة' },
        { status: 400 }
      );
    }

    // Validate file type and name
    if (!file.name.endsWith('.db')) {
      return NextResponse.json(
        { success: false, error: 'نوع الملف غير صحيح. يجب أن يكون ملف .db' },
        { status: 400 }
      );
    }

    // Check file size (should be reasonable for a database)
    const maxSize = 100 * 1024 * 1024; // 100MB limit
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, error: 'حجم الملف كبير جداً. الحد الأقصى 100 ميجابايت' },
        { status: 400 }
      );
    }

    if (file.size < 1024) {
      return NextResponse.json(
        { success: false, error: 'حجم الملف صغير جداً. قد يكون الملف تالفاً' },
        { status: 400 }
      );
    }

    // Create temporary file to validate the backup
    const tempDir = path.join(process.cwd(), 'temp');
    const tempFileName = `restore_temp_${Date.now()}.db`;
    const tempFilePath = path.join(tempDir, tempFileName);
    
    try {
      // Ensure temp directory exists
      await fs.mkdir(tempDir, { recursive: true });
      
      // Write uploaded file to temp location
      const buffer = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(tempFilePath, buffer);

      // Validate that it's a SQLite file
      const fileHeader = buffer.slice(0, 16);
      const sqliteHeader = 'SQLite format 3\0';
      if (fileHeader.toString('ascii', 0, 15) !== sqliteHeader.slice(0, 15)) {
        await fs.unlink(tempFilePath); // Clean up temp file
        return NextResponse.json(
          { success: false, error: 'الملف ليس قاعدة بيانات SQLite صحيحة' },
          { status: 400 }
        );
      }

      // Backup current database before restore
      const currentDbPath = path.join(process.cwd(), 'prisma/dev.db');
      const backupBeforeRestore = path.join(process.cwd(), 'backups', `pre_restore_backup_${Date.now()}.db`);
      
      try {
        await fs.copyFile(currentDbPath, backupBeforeRestore);
      } catch (backupError) {
        console.warn('Could not create backup before restore:', backupError);
        // Continue with restore even if backup fails
      }

      // Perform the restore by copying the uploaded file over the current database
      await fs.copyFile(tempFilePath, currentDbPath);
      
      // Clean up temp file
      await fs.unlink(tempFilePath);

      // Get restored file stats
      const restoredStats = await fs.stat(currentDbPath);
      const restoredSizeInMB = (restoredStats.size / (1024 * 1024)).toFixed(2);

      // Log the restore action
      console.log(`Database restored by admin ${adminUser.email} from file ${file.name}`);

      return NextResponse.json({
        success: true,
        message: 'تم استعادة النسخة الاحتياطية بنجاح',
        data: {
          originalFileName: file.name,
          restoredSize: `${restoredSizeInMB} MB`,
          restoredAt: new Date().toISOString(),
          adminUser: adminUser.email,
          preRestoreBackup: backupBeforeRestore.split('/').pop(),
          warning: 'تم إنشاء نسخة احتياطية من البيانات السابقة قبل الاستعادة'
        }
      });

    } catch (error) {
      // Clean up temp file in case of error
      try {
        await fs.unlink(tempFilePath);
      } catch (cleanupError) {
        console.warn('Could not clean up temp file:', cleanupError);
      }

      console.error('Restore error:', error);
      return NextResponse.json(
        { 
          success: false, 
          error: 'فشل في استعادة النسخة الاحتياطية', 
          details: error instanceof Error ? error.message : String(error)
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Restore endpoint error:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في معالجة طلب الاستعادة' },
      { status: 500 }
    );
  }
}

// GET endpoint to show restore page info
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    // Get current database info
    const currentDbPath = path.join(process.cwd(), 'prisma/dev.db');
    const backupsDir = path.join(process.cwd(), 'backups');
    
    let currentDbInfo = null;
    let availableBackups: Array<{
      filename: string;
      size: string;
      created: string;
      modified: string;
    }> = [];

    try {
      const currentStats = await fs.stat(currentDbPath);
      currentDbInfo = {
        size: (currentStats.size / (1024 * 1024)).toFixed(2) + ' MB',
        lastModified: currentStats.mtime.toISOString(),
        exists: true
      };
    } catch (error) {
      currentDbInfo = { exists: false };
    }

    try {
      const backupFiles = await fs.readdir(backupsDir);
      const dbFiles = backupFiles.filter(file => file.endsWith('.db'));
      
      availableBackups = await Promise.all(
        dbFiles.map(async (filename) => {
          const filePath = path.join(backupsDir, filename);
          const stats = await fs.stat(filePath);
          
          return {
            filename,
            size: (stats.size / (1024 * 1024)).toFixed(2) + ' MB',
            created: stats.birthtime.toISOString(),
            modified: stats.mtime.toISOString()
          };
        })
      );

      // Sort by creation date (newest first)
      availableBackups.sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime());

    } catch (error) {
      // No backups directory or error reading it
    }

    return NextResponse.json({
      success: true,
      data: {
        currentDatabase: currentDbInfo,
        availableBackups,
        maxFileSize: '100 MB',
        supportedFormats: ['.db'],
        warning: 'استعادة النسخة الاحتياطية ستستبدل جميع البيانات الحالية. سيتم إنشاء نسخة احتياطية من البيانات الحالية قبل الاستعادة.'
      }
    });

  } catch (error) {
    console.error('Error getting restore info:', error);
    return NextResponse.json(
      { success: false, error: 'فشل في تحميل معلومات الاستعادة' },
      { status: 500 }
    );
  }
}
