import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { ActivityLogger } from '@/lib/ActivityLogger';
import { ActivityType } from '@/types/activity';
import { formatArabicDate } from '@/lib/dateUtils';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')));
    const offset = (page - 1) * limit;

    // Activity type filters
    const activityTypesParam = searchParams.get('types');
    let activityTypes: ActivityType[] | undefined;
    if (activityTypesParam) {
      try {
        const types = activityTypesParam.split(',').map(type => type.trim());
        activityTypes = types.filter(type => 
          Object.values(ActivityType).includes(type as ActivityType)
        ) as ActivityType[];
      } catch (error) {
        console.error('Invalid activity types parameter:', error);
      }
    }

    // Date range filters
    let startDate: Date | undefined;
    let endDate: Date | undefined;
    
    const startDateParam = searchParams.get('startDate');
    const endDateParam = searchParams.get('endDate');
    
    if (startDateParam) {
      try {
        startDate = new Date(startDateParam);
        if (isNaN(startDate.getTime())) {
          startDate = undefined;
        }
      } catch (error) {
        console.error('Invalid start date:', error);
      }
    }
    
    if (endDateParam) {
      try {
        endDate = new Date(endDateParam);
        if (isNaN(endDate.getTime())) {
          endDate = undefined;
        }
      } catch (error) {
        console.error('Invalid end date:', error);
      }
    }

    // Get activities from the database
    const { activities, total } = await ActivityLogger.getActivities(userId, {
      limit,
      offset,
      activityTypes,
      startDate,
      endDate,
    });

    // Format activities for frontend consumption
    const formattedActivities = activities.map(activity => ({
      id: activity.id,
      userId: activity.userId,
      activityType: activity.activityType,
      description: activity.description,
      metadata: activity.metadata,
      createdAt: activity.createdAt.toISOString(),
      formattedDate: formatArabicDate(activity.createdAt),
      displayConfig: getActivityDisplayConfig(activity.activityType),
    }));

    // Calculate pagination info
    const totalPages = Math.ceil(total / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return NextResponse.json({
      success: true,
      data: {
        activities: formattedActivities,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage,
          hasPrevPage,
          offset,
        },
      },
    });

  } catch (error) {
    console.error('Dashboard activities API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch activities',
        details: process.env.NODE_ENV === 'development' ? error : undefined 
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authentication check
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const body = await request.json();

    // Validate required fields
    if (!body.activityType || !Object.values(ActivityType).includes(body.activityType)) {
      return NextResponse.json(
        { error: 'Valid activityType is required' },
        { status: 400 }
      );
    }

    // Get client IP and user agent
    const forwarded = request.headers.get('x-forwarded-for');
    const ipAddress = forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip') || 'unknown';
    const userAgent = request.headers.get('user-agent') || 'unknown';

    // Log the activity
    const activity = await ActivityLogger.log({
      userId,
      activityType: body.activityType,
      description: body.description,
      metadata: body.metadata,
      ipAddress,
      userAgent,
    });

    if (!activity) {
      return NextResponse.json(
        { error: 'Failed to log activity' },
        { status: 500 }
      );
    }

    // Format response
    const formattedActivity = {
      id: activity.id,
      userId: activity.userId,
      activityType: activity.activityType,
      description: activity.description,
      metadata: activity.metadata,
      createdAt: activity.createdAt.toISOString(),
      formattedDate: formatArabicDate(activity.createdAt),
      displayConfig: getActivityDisplayConfig(activity.activityType),
    };

    return NextResponse.json({
      success: true,
      data: {
        activity: formattedActivity,
      },
    });

  } catch (error) {
    console.error('Dashboard activities POST API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to log activity',
        details: process.env.NODE_ENV === 'development' ? error : undefined 
      },
      { status: 500 }
    );
  }
}


// Helper function to get activity display configuration
function getActivityDisplayConfig(activityType: ActivityType) {
  const displayConfig = {
    [ActivityType.LOGIN]: {
      icon: '🔑',
      color: 'green',
      titleAr: 'تسجيل دخول',
      titleEn: 'Login',
    },
    [ActivityType.LOGOUT]: {
      icon: '🚪',
      color: 'gray',
      titleAr: 'تسجيل خروج',
      titleEn: 'Logout',
    },
    [ActivityType.REGISTER]: {
      icon: '👋',
      color: 'blue',
      titleAr: 'تسجيل جديد',
      titleEn: 'Registration',
    },
    [ActivityType.DOWNLOAD_START]: {
      icon: '⬇️',
      color: 'blue',
      titleAr: 'بدء التحميل',
      titleEn: 'Download Started',
    },
    [ActivityType.DOWNLOAD_COMPLETE]: {
      icon: '✅',
      color: 'green',
      titleAr: 'اكتمل التحميل',
      titleEn: 'Download Complete',
    },
    [ActivityType.DOWNLOAD_FAILED]: {
      icon: '❌',
      color: 'red',
      titleAr: 'فشل التحميل',
      titleEn: 'Download Failed',
    },
    [ActivityType.CREDIT_PURCHASE]: {
      icon: '💰',
      color: 'green',
      titleAr: 'شراء رصيد',
      titleEn: 'Credit Purchase',
    },
    [ActivityType.CREDIT_USED]: {
      icon: '💳',
      color: 'orange',
      titleAr: 'استخدام رصيد',
      titleEn: 'Credit Used',
    },
    [ActivityType.CREDIT_REFUND]: {
      icon: '💸',
      color: 'blue',
      titleAr: 'استرداد رصيد',
      titleEn: 'Credit Refund',
    },
    [ActivityType.SUBSCRIPTION_START]: {
      icon: '🌟',
      color: 'purple',
      titleAr: 'بدء اشتراك',
      titleEn: 'Subscription Started',
    },
    [ActivityType.SUBSCRIPTION_RENEWED]: {
      icon: '🔄',
      color: 'purple',
      titleAr: 'تجديد اشتراك',
      titleEn: 'Subscription Renewed',
    },
    [ActivityType.SUBSCRIPTION_CANCELLED]: {
      icon: '❌',
      color: 'red',
      titleAr: 'إلغاء اشتراك',
      titleEn: 'Subscription Cancelled',
    },
    [ActivityType.PROFILE_UPDATE]: {
      icon: '👤',
      color: 'blue',
      titleAr: 'تحديث الملف الشخصي',
      titleEn: 'Profile Updated',
    },
    [ActivityType.PASSWORD_CHANGE]: {
      icon: '🔐',
      color: 'orange',
      titleAr: 'تغيير كلمة المرور',
      titleEn: 'Password Changed',
    },
    [ActivityType.EMAIL_VERIFIED]: {
      icon: '✉️',
      color: 'green',
      titleAr: 'تأكيد البريد الإلكتروني',
      titleEn: 'Email Verified',
    },
    [ActivityType.MARKETPLACE_ORDER]: {
      icon: '🛒',
      color: 'blue',
      titleAr: 'طلب من المتجر',
      titleEn: 'Marketplace Order',
    },
    [ActivityType.MARKETPLACE_DELIVERY]: {
      icon: '📦',
      color: 'green',
      titleAr: 'تسليم الطلب',
      titleEn: 'Order Delivered',
    },
    [ActivityType.ADMIN_ACTION]: {
      icon: '⚙️',
      color: 'red',
      titleAr: 'إجراء إداري',
      titleEn: 'Admin Action',
    },
    [ActivityType.SYSTEM_NOTIFICATION]: {
      icon: '🔔',
      color: 'blue',
      titleAr: 'إشعار النظام',
      titleEn: 'System Notification',
    },
    [ActivityType.API_ACCESS]: {
      icon: '🔌',
      color: 'gray',
      titleAr: 'استخدام API',
      titleEn: 'API Access',
    },
    [ActivityType.SEARCH]: {
      icon: '🔍',
      color: 'blue',
      titleAr: 'بحث',
      titleEn: 'Search',
    },
    [ActivityType.PAGE_VIEW]: {
      icon: '👁️',
      color: 'gray',
      titleAr: 'زيارة صفحة',
      titleEn: 'Page View',
    },
  };

  return displayConfig[activityType] || {
    icon: '📝',
    color: 'gray',
    titleAr: 'نشاط',
    titleEn: 'Activity',
  };
}
