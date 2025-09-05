import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  const userId = params.userId;

  if (!userId) {
    return NextResponse.json(
      { error: 'معرف المستخدم مطلوب' },
      { status: 400 }
    );
  }

  try {
    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'المستخدم غير موجود' },
        { status: 404 }
      );
    }

    // Get pagination parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const activityType = searchParams.get('type') || 'all';

    const skip = (page - 1) * limit;

    // Fetch different types of user activities in parallel
    const [
      downloads,
      creditTransactions,
      adminLogs,
      totalCounts
    ] = await Promise.all([
      // Downloads history
      activityType === 'all' || activityType === 'downloads' ? 
        prisma.download.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: activityType === 'downloads' ? limit : 20,
          skip: activityType === 'downloads' ? skip : 0,
          select: {
            id: true,
            url: true,
            source: true,
            imageId: true,
            thumbnail: true,
            status: true,
            creditUsed: true,
            createdAt: true
          }
        }) : [],

      // Credit transactions
      activityType === 'all' || activityType === 'credits' ?
        prisma.creditTransaction.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
          take: activityType === 'credits' ? limit : 20,
          skip: activityType === 'credits' ? skip : 0,
          select: {
            id: true,
            amount: true,
            description: true,
            type: true,
            createdAt: true
          }
        }) : [],

      // Admin actions on this user
      activityType === 'all' || activityType === 'admin' ?
        prisma.adminLog.findMany({
          where: { 
            OR: [
              { details: { contains: userId } },
              { action: { contains: user.email } },
              { action: { contains: user.name } }
            ]
          },
          orderBy: { createdAt: 'desc' },
          take: activityType === 'admin' ? limit : 10,
          skip: activityType === 'admin' ? skip : 0,
          select: {
            id: true,
            action: true,
            details: true,
            ipAddress: true,
            createdAt: true,
            admin: {
              select: {
                name: true,
                email: true
              }
            }
          }
        }) : [],

      // Get total counts for pagination
      Promise.all([
        prisma.download.count({ where: { userId } }),
        prisma.creditTransaction.count({ where: { userId } }),
        prisma.adminLog.count({ 
          where: { 
            OR: [
              { details: { contains: userId } },
              { action: { contains: user.email } },
              { action: { contains: user.name } }
            ]
          }
        })
      ])
    ]);

    // Transform and combine activities into a unified format
    const activities: any[] = [];

    // Add downloads
    downloads.forEach(download => {
      const fileName = `${download.source}_${download.imageId}`;
      activities.push({
        id: `download_${download.id}`,
        type: 'download',
        title: 'تحميل ملف',
        description: fileName,
        details: {
          url: download.url,
          source: download.source,
          imageId: download.imageId,
          thumbnail: download.thumbnail,
          creditUsed: download.creditUsed
        },
        status: download.status,
        createdAt: download.createdAt,
        updatedAt: download.createdAt
      });
    });

    // Add credit transactions
    creditTransactions.forEach(transaction => {
      activities.push({
        id: `credit_${transaction.id}`,
        type: 'credit',
        title: transaction.amount > 0 ? 'إضافة اعتمادات' : 'خصم اعتمادات',
        description: transaction.description,
        details: {
          amount: transaction.amount,
          type: transaction.type
        },
        status: transaction.amount > 0 ? 'COMPLETED' : 'DEDUCTED',
        createdAt: transaction.createdAt,
        updatedAt: transaction.createdAt
      });
    });

    // Add admin actions
    adminLogs.forEach(log => {
      activities.push({
        id: `admin_${log.id}`,
        type: 'admin',
        title: 'إجراء إداري',
        description: log.action,
        details: {
          details: log.details,
          ipAddress: log.ipAddress,
          admin: log.admin
        },
        status: 'COMPLETED',
        createdAt: log.createdAt,
        updatedAt: log.createdAt
      });
    });

    // Sort all activities by creation date (most recent first)
    activities.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Apply pagination if showing all activities
    const paginatedActivities = activityType === 'all' 
      ? activities.slice(skip, skip + limit)
      : activities;

    // Calculate totals for pagination
    const totalDownloads = totalCounts[0];
    const totalCreditTransactions = totalCounts[1];
    const totalAdminLogs = totalCounts[2];
    const totalActivities = totalDownloads + totalCreditTransactions + totalAdminLogs;

    const totalForCurrentType = activityType === 'downloads' ? totalDownloads :
                               activityType === 'credits' ? totalCreditTransactions :
                               activityType === 'admin' ? totalAdminLogs :
                               totalActivities;

    const response = {
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      },
      activities: paginatedActivities,
      pagination: {
        page,
        limit,
        total: totalForCurrentType,
        totalPages: Math.ceil(totalForCurrentType / limit)
      },
      summary: {
        totalDownloads,
        totalCreditTransactions,
        totalAdminActions: totalAdminLogs,
        totalActivities
      },
      activityType
    };

    return NextResponse.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Error fetching user activity:', error);
    return NextResponse.json(
      { error: 'خطأ في جلب تاريخ نشاط المستخدم' },
      { status: 500 }
    );
  }
}
