import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';

// Helper function to build orderBy clause
function getOrderByClause(sortBy: string, sortOrder: 'asc' | 'desc') {
  const orderByMap: Record<string, any> = {
    name: { name: sortOrder },
    email: { email: sortOrder },
    status: { status: sortOrder },
    role: { role: sortOrder },
    credits: { credits: sortOrder },
    createdAt: { createdAt: sortOrder },
    planType: { planType: sortOrder },
    planEndDate: { planEndDate: sortOrder },
    downloadCount: {
      downloads: {
        _count: sortOrder
      }
    }
  };
  
  return orderByMap[sortBy] || { createdAt: 'desc' };
}

// Helper function to convert to CSV
function convertToCSV(users: any[]) {
  if (users.length === 0) return '';

  const headers = [
    'الاسم',
    'البريد الإلكتروني',
    'الهاتف',
    'الحالة',
    'الدور',
    'نوع الخطة',
    'اسم الخطة',
    'تاريخ البداية',
    'تاريخ الانتهاء',
    'الاعتمادات',
    'الاعتمادات المستخدمة',
    'عدد التحميلات',
    'تاريخ التسجيل',
    'آخر تسجيل دخول'
  ];

  const csvRows = [];
  csvRows.push(headers.join(','));

  users.forEach(user => {
    const row = [
      user.name || '',
      user.email || '',
      user.phone || '',
      user.status || '',
      user.role || '',
      user.planType || '',
      user.plan?.name || '',
      user.planStartDate ? new Date(user.planStartDate).toLocaleDateString('ar-SA') : '',
      user.planEndDate ? new Date(user.planEndDate).toLocaleDateString('ar-SA') : '',
      user.credits || 0,
      user.totalCreditsUsed || 0,
      user.downloadCount || 0,
      new Date(user.createdAt).toLocaleDateString('ar-SA'),
      user.lastLogin ? new Date(user.lastLogin).toLocaleDateString('ar-SA') : ''
    ];
    csvRows.push(row.map(field => `"${field}"`).join(','));
  });

  return csvRows.join('\n');
}

export async function GET(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'csv';
    const search = searchParams.get('search') || '';
    const role = searchParams.get('role') || '';
    const status = searchParams.get('status') || '';
    const planType = searchParams.get('planType') || '';
    const dateFrom = searchParams.get('dateFrom') || '';
    const dateTo = searchParams.get('dateTo') || '';
    const minCredits = searchParams.get('minCredits') || '';
    const maxCredits = searchParams.get('maxCredits') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') as 'asc' | 'desc' || 'desc';

    // Build where clause for filtering (same as main endpoint)
    const where: any = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } }
        ]
      }),
      ...(role && { role }),
      ...(status && { status }),
      ...(planType && { planType })
    };

    // Handle date range filters
    if (dateFrom || dateTo) {
      where.createdAt = {
        ...(dateFrom && { gte: new Date(dateFrom + 'T00:00:00.000Z') }),
        ...(dateTo && { lte: new Date(dateTo + 'T23:59:59.999Z') })
      };
    }

    // Handle credit range filters
    if (minCredits || maxCredits) {
      where.credits = {
        ...(minCredits && { gte: parseInt(minCredits) }),
        ...(maxCredits && { lte: parseInt(maxCredits) })
      };
    }

    // Get all matching users (no pagination for export)
    const users = await prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        credits: true,
        totalCreditsUsed: true,
        createdAt: true,
        lastLogin: true,
        
        // Subscription fields
        planType: true,
        planStartDate: true,
        planEndDate: true,
        plan: {
          select: {
            name: true,
          }
        },
        
        _count: {
          select: {
            downloads: true,
          }
        }
      },
      orderBy: getOrderByClause(sortBy, sortOrder)
    });

    // Map users to include downloadCount
    const mappedUsers = users.map(user => ({
      ...user,
      downloadCount: user._count.downloads,
      _count: undefined
    }));

    if (format === 'csv') {
      const csvContent = convertToCSV(mappedUsers);
      
      return new Response(csvContent, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="users_export_${new Date().toISOString().split('T')[0]}.csv"`
        }
      });
    } else if (format === 'excel') {
      // For Excel format, we'll return JSON for the frontend to handle
      // This could be enhanced with a proper Excel library like xlsx
      return NextResponse.json({
        success: true,
        data: mappedUsers,
        message: 'Excel export not fully implemented. Please use CSV format.'
      });
    }

    return NextResponse.json(
      { error: 'Unsupported export format' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Export users error:', error);
    return NextResponse.json(
      { error: 'Failed to export users' },
      { status: 500 }
    );
  }
}
