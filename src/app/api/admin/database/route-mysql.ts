import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

// دالة لحساب حجم قاعدة البيانات
async function getDatabaseSize() {
  try {
    // For SQLite, get database file size
    const fs = require('fs');
    const path = require('path');
    const dbPath = path.join(process.cwd(), 'dev.db');
    
    if (fs.existsSync(dbPath)) {
      const stats = fs.statSync(dbPath);
      return Math.round(stats.size / 1024 / 1024 * 100) / 100; // Size in MB
    }
    return 0;
  } catch (error) {
    console.error('Error calculating database size:', error);
    return 0;
  }
}

// دالة لحساب عدد الجداول
async function getTableCount() {
  try {
    const result = await prisma.$queryRaw`
      SELECT COUNT(*) as table_count 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE()
    ` as any[];
    
    return Number(result[0]?.table_count) || 0;
  } catch (error) {
    console.error('Error counting tables:', error);
    return 0;
  }
}

// دالة لحساب إجمالي الصفوف
async function getTotalRows() {
  try {
    const result = await prisma.$queryRaw`
      SELECT SUM(table_rows) as total_rows 
      FROM information_schema.tables 
      WHERE table_schema = DATABASE()
    ` as any[];
    
    return Number(result[0]?.total_rows) || 0;
  } catch (error) {
    console.error('Error counting total rows:', error);
    return 0;
  }
}

// دالة لحساب عدد الاتصالات النشطة
async function getActiveConnections() {
  try {
    const result = await prisma.$queryRaw`
      SELECT COUNT(*) as active_connections 
      FROM information_schema.processlist 
      WHERE command != 'Sleep'
    ` as any[];
    
    return Number(result[0]?.active_connections) || 0;
  } catch (error) {
    console.error('Error counting active connections:', error);
    return 0;
  }
}

// دالة لجلب معلومات الجداول
async function getTableStats() {
  try {
    const result = await prisma.$queryRaw`
      SELECT 
        table_name,
        table_rows,
        ROUND((data_length + index_length) / 1024 / 1024, 2) as size_mb,
        ROUND(data_length / 1024 / 1024, 2) as data_size_mb,
        ROUND(index_length / 1024 / 1024, 2) as index_size_mb,
        engine,
        table_collation,
        create_time,
        update_time
      FROM information_schema.tables 
      WHERE table_schema = DATABASE()
      ORDER BY (data_length + index_length) DESC
      LIMIT 10
    ` as any[];
    
    return result;
  } catch (error) {
    console.error('Error fetching table stats:', error);
    return [];
  }
}

// دالة لجلب الاستعلامات البطيئة
async function getSlowQueries() {
  try {
    // محاكاة بيانات الاستعلامات البطيئة - في بيئة الإنتاج ستجلب من slow query log
    return [
      {
        query: 'SELECT * FROM users WHERE email LIKE "%@gmail.com%" ORDER BY created_at DESC',
        duration: 2.45,
        rows_examined: 15420,
        rows_sent: 234,
        execution_time: new Date().toISOString()
      },
      {
        query: 'SELECT u.*, p.* FROM users u LEFT JOIN profiles p ON u.id = p.user_id',
        duration: 1.87,
        rows_examined: 8900,
        rows_sent: 456,
        execution_time: new Date(Date.now() - 300000).toISOString()
      }
    ];
  } catch (error) {
    console.error('Error fetching slow queries:', error);
    return [];
  }
}

// دالة لجلب معلومات الفهارس
async function getIndexStats() {
  try {
    const result = await prisma.$queryRaw`
      SELECT 
        table_name,
        index_name,
        non_unique,
        seq_in_index,
        column_name,
        collation,
        cardinality,
        index_type
      FROM information_schema.statistics 
      WHERE table_schema = DATABASE()
      ORDER BY table_name, index_name, seq_in_index
    ` as any[];
    
    return result;
  } catch (error) {
    console.error('Error fetching index stats:', error);
    return [];
  }
}

// دالة لجلب حالة قاعدة البيانات
async function getDatabaseStatus() {
  try {
    const statusResult = await prisma.$queryRaw`SHOW GLOBAL STATUS` as any[];
    const variablesResult = await prisma.$queryRaw`SHOW GLOBAL VARIABLES` as any[];
    
    const status: Record<string, any> = {};
    statusResult.forEach((row: any) => {
      status[row.Variable_name] = row.Value;
    });
    
    const variables: Record<string, any> = {};
    variablesResult.forEach((row: any) => {
      variables[row.Variable_name] = row.Value;
    });
    
    return {
      uptime: parseInt(status.Uptime || '0'),
      queries: parseInt(status.Queries || '0'),
      slow_queries: parseInt(status.Slow_queries || '0'),
      threads_connected: parseInt(status.Threads_connected || '0'),
      threads_running: parseInt(status.Threads_running || '0'),
      innodb_buffer_pool_size: variables.innodb_buffer_pool_size,
      max_connections: variables.max_connections,
      version: variables.version
    };
  } catch (error) {
    console.error('Error fetching database status:', error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    // التحقق من صحة الرمز المميز
    const authResult = await verifyAdminToken(request);
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action') || 'overview';

    switch (action) {
      case 'overview':
        // جلب البيانات الأساسية لقاعدة البيانات
        const [
          databaseSize,
          tableCount,
          totalRows,
          activeConnections,
          tableStats,
          slowQueries,
          indexStats,
          databaseStatus
        ] = await Promise.all([
          getDatabaseSize(),
          getTableCount(),
          getTotalRows(),
          getActiveConnections(),
          getTableStats(),
          getSlowQueries(),
          getIndexStats(),
          getDatabaseStatus()
        ]);

        return NextResponse.json({
          success: true,
          data: {
            overview: {
              size: databaseSize,
              tableCount,
              totalRows,
              activeConnections
            },
            tables: tableStats,
            slowQueries,
            indexes: indexStats,
            status: databaseStatus
          }
        });

      case 'tables':
        // جلب معلومات مفصلة عن الجداول
        const detailedTables = await prisma.$queryRaw`
          SELECT 
            table_name,
            table_rows,
            avg_row_length,
            ROUND((data_length + index_length) / 1024 / 1024, 2) as size_mb,
            ROUND(data_length / 1024 / 1024, 2) as data_size_mb,
            ROUND(index_length / 1024 / 1024, 2) as index_size_mb,
            data_free,
            engine,
            version,
            row_format,
            table_collation,
            checksum,
            create_options,
            table_comment,
            create_time,
            update_time,
            check_time
          FROM information_schema.tables 
          WHERE table_schema = DATABASE()
          ORDER BY table_name
        ` as any[];

        return NextResponse.json({
          success: true,
          data: { tables: detailedTables }
        });

      case 'performance':
        // جلب بيانات الأداء
        const performanceData = await Promise.all([
          getSlowQueries(),
          getDatabaseStatus(),
          getIndexStats()
        ]);

        return NextResponse.json({
          success: true,
          data: {
            slowQueries: performanceData[0],
            status: performanceData[1],
            indexes: performanceData[2]
          }
        });

      case 'backup-history':
        // محاكاة تاريخ النسخ الاحتياطية
        const backupHistory = [
          {
            id: 'backup_' + Date.now(),
            filename: 'database_backup_2024_01_15.sql',
            size: '45.2 MB',
            type: 'full',
            status: 'completed',
            created_at: new Date().toISOString(),
            duration: '00:02:34'
          },
          {
            id: 'backup_' + (Date.now() - 86400000),
            filename: 'database_backup_2024_01_14.sql',
            size: '44.8 MB',
            type: 'full',
            status: 'completed',
            created_at: new Date(Date.now() - 86400000).toISOString(),
            duration: '00:02:28'
          }
        ];

        return NextResponse.json({
          success: true,
          data: { backups: backupHistory }
        });

      default:
        return NextResponse.json(
          { success: false, error: 'إجراء غير معروف' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Database API Error:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في خادم قاعدة البيانات' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await verifyAdminToken(request);
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: 'غير مصرح لك بالوصول' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case 'optimize_table':
        if (!data.tableName) {
          return NextResponse.json(
            { success: false, error: 'اسم الجدول مطلوب' },
            { status: 400 }
          );
        }

        try {
          await prisma.$executeRawUnsafe(`OPTIMIZE TABLE \`${data.tableName}\``);
          return NextResponse.json({
            success: true,
            message: `تم تحسين الجدول ${data.tableName} بنجاح`
          });
        } catch (error) {
          console.error('Error optimizing table:', error);
          return NextResponse.json(
            { success: false, error: 'فشل في تحسين الجدول' },
            { status: 500 }
          );
        }

      case 'analyze_table':
        if (!data.tableName) {
          return NextResponse.json(
            { success: false, error: 'اسم الجدول مطلوب' },
            { status: 400 }
          );
        }

        try {
          await prisma.$executeRawUnsafe(`ANALYZE TABLE \`${data.tableName}\``);
          return NextResponse.json({
            success: true,
            message: `تم تحليل الجدول ${data.tableName} بنجاح`
          });
        } catch (error) {
          console.error('Error analyzing table:', error);
          return NextResponse.json(
            { success: false, error: 'فشل في تحليل الجدول' },
            { status: 500 }
          );
        }

      case 'repair_table':
        if (!data.tableName) {
          return NextResponse.json(
            { success: false, error: 'اسم الجدول مطلوب' },
            { status: 400 }
          );
        }

        try {
          await prisma.$executeRawUnsafe(`REPAIR TABLE \`${data.tableName}\``);
          return NextResponse.json({
            success: true,
            message: `تم إصلاح الجدول ${data.tableName} بنجاح`
          });
        } catch (error) {
          console.error('Error repairing table:', error);
          return NextResponse.json(
            { success: false, error: 'فشل في إصلاح الجدول' },
            { status: 500 }
          );
        }

      case 'flush_privileges':
        try {
          await prisma.$executeRaw`FLUSH PRIVILEGES`;
          return NextResponse.json({
            success: true,
            message: 'تم تحديث صلاحيات قاعدة البيانات بنجاح'
          });
        } catch (error) {
          console.error('Error flushing privileges:', error);
          return NextResponse.json(
            { success: false, error: 'فشل في تحديث الصلاحيات' },
            { status: 500 }
          );
        }

      default:
        return NextResponse.json(
          { success: false, error: 'إجراء غير معروف' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Database POST API Error:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في خادم قاعدة البيانات' },
      { status: 500 }
    );
  }
}
