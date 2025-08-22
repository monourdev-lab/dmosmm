// Standardized API Response Types

export interface BaseApiResponse<T = any> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

export interface PaginatedApiResponse<T = any> {
  success: boolean;
  message?: string;
  error?: string;
  data: {
    items: T[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext?: boolean;
      hasPrev?: boolean;
    };
  };
}

// Admin API Response Types
export interface AdminAuthResponse {
  success: boolean;
  user: {
    id: string;
    email: string;
    name: string;
    role: 'ADMIN' | 'SUPER_ADMIN';
    status: 'ACTIVE';
  };
  headers: Headers;
}

export interface AdminCreditsResponse extends BaseApiResponse {
  data: {
    apiCredits: {
      current: number;
      totalUsed: number;
      lastUpdated: string | null;
    };
    userCredits: {
      totalAssigned: number;
      totalUsed: number;
      available: number;
    };
    recentTransactions: {
      id: string;
      amount: number;
      description: string;
      userName: string;
      userEmail: string;
      createdAt: string;
    }[];
  };
}

export interface AdminUsersResponse extends BaseApiResponse {
  data: {
    users: {
      id: string;
      name: string;
      email: string;
      phone?: string;
      role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
      status: 'ACTIVE' | 'SUSPENDED' | 'BANNED' | 'INACTIVE';
      credits: number;
      totalCreditsUsed: number;
      createdAt: string;
      updatedAt: string;
      lastLogin?: string;
      planType: 'NONE' | 'TIME_BASED' | 'CREDIT_BASED';
      planId?: string;
      planStartDate?: string;
      planEndDate?: string;
      planCredits?: number;
      downloadCount: number;
      transactionCount: number;
    }[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface AdminDownloadsResponse extends BaseApiResponse {
  data: {
    downloads: {
      id: string;
      userId: string;
      source: string;
      imageId: string;
      url?: string;
      thumbnail?: string;
      status: 'PENDING' | 'COMPLETED' | 'FAILED';
      creditUsed: number;
      createdAt: string;
      user: {
        id: string;
        name: string;
        email: string;
        status: string;
      };
    }[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalCount: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    statistics: {
      total: number;
      successful: number;
      failed: number;
      pending: number;
      todayDownloads: number;
    };
    topUsers: {
      userId: string;
      _count: { id: number };
      user?: {
        id: string;
        name: string;
        email: string;
      };
    }[];
    filters: {
      userId?: string;
      stockSymbol?: string;
      status?: string;
      startDate?: string;
      endDate?: string;
    };
  };
}

export interface AdminLogsResponse extends BaseApiResponse {
  data: {
    logs: {
      id: string;
      adminId: string;
      targetUserId?: string;
      action: string;
      details: Record<string, any>;
      ipAddress?: string;
      createdAt: string;
      admin: {
        id: string;
        name: string;
        email: string;
      };
      targetUser?: {
        id: string;
        name: string;
        email: string;
      };
    }[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalCount: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
    statistics: {
      totalLogs: number;
      todayActivity: number;
      actionBreakdown: Record<string, number>;
      topAdmins: {
        adminId: string;
        _count: { id: number };
        admin?: {
          id: string;
          name: string;
          email: string;
        };
      }[];
    };
    filters: {
      adminId?: string;
      targetUserId?: string;
      action?: string;
      startDate?: string;
      endDate?: string;
    };
  };
}

// Marketplace API Response Types
export interface MarketplaceCategoriesResponse extends BaseApiResponse {
  data: {
    id: string;
    name: string;
    nameAr: string;
    description?: string;
    icon?: string;
    isActive: boolean;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
    _count: {
      products: number;
    };
  }[];
}

export interface MarketplaceProductsResponse extends BaseApiResponse {
  data: {
    products: {
      id: string;
      name: string;
      nameAr: string;
      description: string;
      descriptionAr: string;
      categoryId: string;
      price: number;
      originalPrice?: number;
      currency: string;
      duration: string;
      durationAr: string;
      features: string; // JSON string
      featuresAr: string; // JSON string
      image?: string;
      isActive: boolean;
      isFeatured: boolean;
      stockCount?: number;
      deliveryTime: string;
      deliveryTimeAr: string;
      instructions?: string;
      instructionsAr?: string;
      sortOrder: number;
      createdAt: string;
      updatedAt: string;
      category: {
        id: string;
        name: string;
        nameAr: string;
      };
    }[];
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

export interface MarketplaceOrdersResponse extends BaseApiResponse {
  data: {
    orders: {
      id: string;
      userId: string;
      productId: string;
      quantity: number;
      price: number;
      totalAmount: number;
      currency: string;
      status: 'PENDING' | 'CONFIRMED' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED' | 'REFUNDED';
      paymentMethod?: string;
      paymentId?: string;
      deliveryDetails?: string;
      notes?: string;
      createdAt: string;
      updatedAt: string;
      deliveredAt?: string;
      user: {
        id: string;
        name: string;
        email: string;
      };
      product: {
        id: string;
        name: string;
        nameAr: string;
        price: number;
        currency: string;
      };
    }[];
    pagination: {
      currentPage: number;
      totalPages: number;
      totalCount: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
}

// User API Response Types
export interface UserProfileResponse extends BaseApiResponse {
  data: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    image?: string;
    credits: number;
    totalCreditsUsed: number;
    downloadCount: number;
    role: string;
    status: string;
    planType: string;
    planCredits?: number;
    planStartDate?: string;
    planEndDate?: string;
    createdAt: string;
    updatedAt: string;
  };
}

export interface UserDashboardStatsResponse extends BaseApiResponse {
  stats: {
    totalDownloads: number;
    totalOrders: number;
    earnedCredits: number;
    currentCredits: number;
    savedFiles: number;
    lastActivity: string;
    joinDate: string;
  };
}

// Error Response Types
export interface ErrorResponse {
  success: false;
  error: string;
  message?: string;
  details?: string | string[];
  status?: number;
}

export interface ValidationErrorResponse extends ErrorResponse {
  errors: Record<string, string>;
}

// Common types for API endpoints
export type ApiResponse<T = any> = BaseApiResponse<T> | ErrorResponse;
export type PaginatedResponse<T = any> = PaginatedApiResponse<T> | ErrorResponse;

// Form data types
export interface LoginRequest {
  email: string;
  password: string;
}

export interface SignupRequest {
  name: string;
  email: string;
  phone?: string;
  password: string;
  confirmPassword?: string;
}

export interface CreditAdjustmentRequest {
  userId: string;
  amount: number;
  description: string;
  reason?: string;
}

export interface CreateProductRequest {
  name: string;
  nameAr: string;
  description: string;
  descriptionAr: string;
  categoryId: string;
  price: number;
  originalPrice?: number;
  currency: string;
  duration: string;
  durationAr: string;
  features: string[];
  featuresAr: string[];
  image?: string;
  isActive?: boolean;
  isFeatured?: boolean;
  stockCount?: number;
  deliveryTime?: string;
  deliveryTimeAr?: string;
  instructions?: string;
  instructionsAr?: string;
  sortOrder?: number;
}
