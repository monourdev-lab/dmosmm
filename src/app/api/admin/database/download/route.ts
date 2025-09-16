import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { createReadStream, existsSync, statSync } from 'fs';
import { join } from 'path';
import { headers } from 'next/headers';

const backupsDir = join(process.cwd(), 'backups');

export async function GET(request: NextRequest) {
  try {
    // التحقق من صحة المسؤول باستخدام الجلسة
    const authResult = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResult)) {
      return NextResponse.json(
        { success: false, error: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const filename = searchParams.get('filename');

    if (!filename) {
      return NextResponse.json(
        { success: false, error: 'اسم الملف مطلوب' },
        { status: 400 }
      );
    }

    // التحقق من أن اسم الملف آمن (لا يحتوي على مسارات خطيرة)
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return NextResponse.json(
        { success: false, error: 'اسم الملف غير صحيح' },
        { status: 400 }
      );
    }

    const filePath = join(backupsDir, filename);
    
    // التحقق من وجود الملف
    if (!existsSync(filePath)) {
      return NextResponse.json(
        { success: false, error: 'الملف غير موجود' },
        { status: 404 }
      );
    }

    // جلب معلومات الملف
    const stats = statSync(filePath);
    
    // قراءة الملف
    const fileBuffer = await import('fs/promises').then(fs => fs.readFile(filePath));
    
    // إنشاء الاستجابة مع الملف
    const response = new NextResponse(new Uint8Array(fileBuffer));
    
    // تحديد نوع المحتوى بناءً على امتداد الملف
    const fileExtension = filename.split('.').pop()?.toLowerCase();
    let contentType = 'application/octet-stream';
    
    switch (fileExtension) {
      case 'sql':
        contentType = 'text/sql';
        break;
      case 'db':
      case 'sqlite':
        contentType = 'application/x-sqlite3';
        break;
      case 'json':
        contentType = 'application/json';
        break;
      default:
        contentType = 'application/octet-stream';
    }
    
    // تحديد headers للتحميل
    response.headers.set('Content-Type', contentType);
    response.headers.set('Content-Disposition', `attachment; filename="${filename}"`);
    response.headers.set('Content-Length', stats.size.toString());
    response.headers.set('Cache-Control', 'no-cache');
    
    return response;

  } catch (error) {
    console.error('Database download error:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في تحميل الملف: ' + (error instanceof Error ? error.message : 'Unknown error') },
      { status: 500 }
    );
  }
}
