export enum ActivityType {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  REGISTER = 'REGISTER',
  DOWNLOAD_START = 'DOWNLOAD_START',
  DOWNLOAD_COMPLETE = 'DOWNLOAD_COMPLETE',
  DOWNLOAD_FAILED = 'DOWNLOAD_FAILED',
  CREDIT_PURCHASE = 'CREDIT_PURCHASE',
  CREDIT_USED = 'CREDIT_USED',
  CREDIT_REFUND = 'CREDIT_REFUND',
  SUBSCRIPTION_START = 'SUBSCRIPTION_START',
  SUBSCRIPTION_RENEWED = 'SUBSCRIPTION_RENEWED',
  SUBSCRIPTION_CANCELLED = 'SUBSCRIPTION_CANCELLED',
  PROFILE_UPDATE = 'PROFILE_UPDATE',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  EMAIL_VERIFIED = 'EMAIL_VERIFIED',
  MARKETPLACE_ORDER = 'MARKETPLACE_ORDER',
  MARKETPLACE_DELIVERY = 'MARKETPLACE_DELIVERY',
  ADMIN_ACTION = 'ADMIN_ACTION',
  SYSTEM_NOTIFICATION = 'SYSTEM_NOTIFICATION',
  API_ACCESS = 'API_ACCESS',
  SEARCH = 'SEARCH',
  PAGE_VIEW = 'PAGE_VIEW',
}

// Base activity interface
export interface BaseActivity {
  id: string;
  userId: string;
  activityType: ActivityType;
  description?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
  metadata?: Record<string, any>;
}

// Specific activity metadata interfaces
export interface LoginActivityMetadata {
  loginMethod: 'email' | 'oauth';
  provider?: string;
  deviceInfo?: {
    browser: string;
    os: string;
    device: string;
  };
}

export interface DownloadActivityMetadata {
  imageId: string;
  source: string;
  url?: string;
  thumbnail?: string;
  creditUsed: number;
  downloadSize?: number;
  duration?: number; // in seconds
  errorMessage?: string; // for failed downloads
}

export interface CreditActivityMetadata {
  amount: number;
  previousBalance: number;
  newBalance: number;
  transactionId?: string;
  source?: string; // purchase, refund, admin_adjustment, etc.
  orderId?: string;
}

export interface SubscriptionActivityMetadata {
  planId: string;
  planName: string;
  planType: string;
  creditsIncluded: number;
  startDate?: Date;
  endDate?: Date;
  amount?: number;
  paymentMethod?: string;
}

export interface ProfileUpdateActivityMetadata {
  fieldsChanged: string[];
  previousValues?: Record<string, any>;
  newValues?: Record<string, any>;
}

export interface MarketplaceActivityMetadata {
  orderId: string;
  productId: string;
  productName: string;
  amount: number;
  currency: string;
  quantity: number;
  paymentMethod?: string;
  deliveryDetails?: string;
}

export interface SearchActivityMetadata {
  query: string;
  source: string;
  resultsCount?: number;
  filtersApplied?: Record<string, any>;
}

export interface PageViewActivityMetadata {
  page: string;
  referrer?: string;
  sessionId?: string;
  duration?: number; // time spent on page in seconds
}

export interface AdminActionActivityMetadata {
  targetUserId?: string;
  targetUserEmail?: string;
  action: string;
  changes?: Record<string, any>;
  reason?: string;
}

// Typed activity interfaces
export interface LoginActivity extends BaseActivity {
  activityType: ActivityType.LOGIN;
  metadata?: LoginActivityMetadata;
}

export interface LogoutActivity extends BaseActivity {
  activityType: ActivityType.LOGOUT;
  metadata?: LoginActivityMetadata;
}

export interface RegisterActivity extends BaseActivity {
  activityType: ActivityType.REGISTER;
  metadata?: LoginActivityMetadata;
}

export interface DownloadActivity extends BaseActivity {
  activityType: ActivityType.DOWNLOAD_START | ActivityType.DOWNLOAD_COMPLETE | ActivityType.DOWNLOAD_FAILED;
  metadata?: DownloadActivityMetadata;
}

export interface CreditActivity extends BaseActivity {
  activityType: ActivityType.CREDIT_PURCHASE | ActivityType.CREDIT_USED | ActivityType.CREDIT_REFUND;
  metadata?: CreditActivityMetadata;
}

export interface SubscriptionActivity extends BaseActivity {
  activityType: ActivityType.SUBSCRIPTION_START | ActivityType.SUBSCRIPTION_RENEWED | ActivityType.SUBSCRIPTION_CANCELLED;
  metadata?: SubscriptionActivityMetadata;
}

export interface ProfileActivity extends BaseActivity {
  activityType: ActivityType.PROFILE_UPDATE | ActivityType.PASSWORD_CHANGE | ActivityType.EMAIL_VERIFIED;
  metadata?: ProfileUpdateActivityMetadata;
}

export interface MarketplaceActivity extends BaseActivity {
  activityType: ActivityType.MARKETPLACE_ORDER | ActivityType.MARKETPLACE_DELIVERY;
  metadata?: MarketplaceActivityMetadata;
}

export interface SearchActivity extends BaseActivity {
  activityType: ActivityType.SEARCH;
  metadata?: SearchActivityMetadata;
}

export interface PageViewActivity extends BaseActivity {
  activityType: ActivityType.PAGE_VIEW;
  metadata?: PageViewActivityMetadata;
}

export interface AdminActivity extends BaseActivity {
  activityType: ActivityType.ADMIN_ACTION;
  metadata?: AdminActionActivityMetadata;
}

// Union type for all activities
export type Activity = 
  | LoginActivity 
  | LogoutActivity 
  | RegisterActivity 
  | DownloadActivity 
  | CreditActivity 
  | SubscriptionActivity 
  | ProfileActivity 
  | MarketplaceActivity 
  | SearchActivity 
  | PageViewActivity 
  | AdminActivity
  | BaseActivity;

// Activity creation input types (without id and createdAt)
export type CreateActivityInput<T extends ActivityType> = {
  userId: string;
  activityType: T;
  description?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: T extends ActivityType.LOGIN | ActivityType.LOGOUT | ActivityType.REGISTER 
    ? LoginActivityMetadata
    : T extends ActivityType.DOWNLOAD_START | ActivityType.DOWNLOAD_COMPLETE | ActivityType.DOWNLOAD_FAILED
    ? DownloadActivityMetadata
    : T extends ActivityType.CREDIT_PURCHASE | ActivityType.CREDIT_USED | ActivityType.CREDIT_REFUND
    ? CreditActivityMetadata
    : T extends ActivityType.SUBSCRIPTION_START | ActivityType.SUBSCRIPTION_RENEWED | ActivityType.SUBSCRIPTION_CANCELLED
    ? SubscriptionActivityMetadata
    : T extends ActivityType.PROFILE_UPDATE | ActivityType.PASSWORD_CHANGE | ActivityType.EMAIL_VERIFIED
    ? ProfileUpdateActivityMetadata
    : T extends ActivityType.MARKETPLACE_ORDER | ActivityType.MARKETPLACE_DELIVERY
    ? MarketplaceActivityMetadata
    : T extends ActivityType.SEARCH
    ? SearchActivityMetadata
    : T extends ActivityType.PAGE_VIEW
    ? PageViewActivityMetadata
    : T extends ActivityType.ADMIN_ACTION
    ? AdminActionActivityMetadata
    : Record<string, any>;
};

// Activity display helpers
export const ActivityDisplayConfig = {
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
} as const;

// Utility functions
export function getActivityDisplayConfig(activityType: ActivityType) {
  return ActivityDisplayConfig[activityType];
}

export function isHighPriorityActivity(activityType: ActivityType): boolean {
  return [
    ActivityType.LOGIN,
    ActivityType.DOWNLOAD_COMPLETE,
    ActivityType.DOWNLOAD_FAILED,
    ActivityType.CREDIT_PURCHASE,
    ActivityType.SUBSCRIPTION_START,
    ActivityType.SUBSCRIPTION_CANCELLED,
    ActivityType.PASSWORD_CHANGE,
    ActivityType.ADMIN_ACTION,
  ].includes(activityType);
}

export function getActivityGrouping(activityType: ActivityType): 'auth' | 'downloads' | 'credits' | 'subscription' | 'marketplace' | 'system' | 'other' {
  if ([ActivityType.LOGIN, ActivityType.LOGOUT, ActivityType.REGISTER, ActivityType.PASSWORD_CHANGE, ActivityType.EMAIL_VERIFIED].includes(activityType)) {
    return 'auth';
  }
  if ([ActivityType.DOWNLOAD_START, ActivityType.DOWNLOAD_COMPLETE, ActivityType.DOWNLOAD_FAILED].includes(activityType)) {
    return 'downloads';
  }
  if ([ActivityType.CREDIT_PURCHASE, ActivityType.CREDIT_USED, ActivityType.CREDIT_REFUND].includes(activityType)) {
    return 'credits';
  }
  if ([ActivityType.SUBSCRIPTION_START, ActivityType.SUBSCRIPTION_RENEWED, ActivityType.SUBSCRIPTION_CANCELLED].includes(activityType)) {
    return 'subscription';
  }
  if ([ActivityType.MARKETPLACE_ORDER, ActivityType.MARKETPLACE_DELIVERY].includes(activityType)) {
    return 'marketplace';
  }
  if ([ActivityType.ADMIN_ACTION, ActivityType.SYSTEM_NOTIFICATION].includes(activityType)) {
    return 'system';
  }
  return 'other';
}
