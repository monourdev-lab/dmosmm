import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

// Error response interface
export interface ErrorResponse {
  success: false;
  error: string;
  message: string;
  details?: string | string[];
  status: number;
  timestamp: string;
  requestId?: string;
}

// Error types
export enum ErrorType {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  AUTHENTICATION_ERROR = 'AUTHENTICATION_ERROR',
  AUTHORIZATION_ERROR = 'AUTHORIZATION_ERROR',
  NOT_FOUND_ERROR = 'NOT_FOUND_ERROR',
  RATE_LIMIT_ERROR = 'RATE_LIMIT_ERROR',
  DATABASE_ERROR = 'DATABASE_ERROR',
  EXTERNAL_API_ERROR = 'EXTERNAL_API_ERROR',
  INTERNAL_SERVER_ERROR = 'INTERNAL_SERVER_ERROR',
  BAD_REQUEST_ERROR = 'BAD_REQUEST_ERROR'
}

// Arabic error messages mapping
const arabicErrorMessages: Record<ErrorType, string> = {
  [ErrorType.VALIDATION_ERROR]: 'خطأ في التحقق من البيانات',
  [ErrorType.AUTHENTICATION_ERROR]: 'خطأ في المصادقة',
  [ErrorType.AUTHORIZATION_ERROR]: 'غير مخول للوصول',
  [ErrorType.NOT_FOUND_ERROR]: 'المورد غير موجود',
  [ErrorType.RATE_LIMIT_ERROR]: 'تم تجاوز حد الطلبات المسموح',
  [ErrorType.DATABASE_ERROR]: 'خطأ في قاعدة البيانات',
  [ErrorType.EXTERNAL_API_ERROR]: 'خطأ في الخدمة الخارجية',
  [ErrorType.INTERNAL_SERVER_ERROR]: 'خطأ داخلي في الخادم',
  [ErrorType.BAD_REQUEST_ERROR]: 'طلب غير صحيح'
};

// Create standardized error response
export function createErrorResponse(
  errorType: ErrorType,
  statusCode: number,
  details?: string | string[],
  customMessage?: string
): NextResponse<ErrorResponse> {
  const error: ErrorResponse = {
    success: false,
    error: errorType,
    message: customMessage || arabicErrorMessages[errorType],
    details,
    status: statusCode,
    timestamp: new Date().toISOString()
  };

  return NextResponse.json(error, { status: statusCode });
}

// Handle Zod validation errors
export function handleZodError(error: ZodError): NextResponse<ErrorResponse> {
  const details = error.issues.map(issue => {
    const path = issue.path.join('.');
    const message = getArabicValidationMessage(issue.code, issue.message);
    return path ? `${path}: ${message}` : message;
  });

  return createErrorResponse(
    ErrorType.VALIDATION_ERROR,
    400,
    details,
    'البيانات المدخلة غير صحيحة'
  );
}

// Get Arabic validation messages
function getArabicValidationMessage(code: string, originalMessage: string): string {
  const arabicMessages: Record<string, string> = {
    'too_small': 'القيمة صغيرة جداً',
    'too_big': 'القيمة كبيرة جداً',
    'invalid_type': 'نوع البيانات غير صحيح',
    'invalid_string': 'النص غير صحيح',
    'invalid_email': 'عنوان البريد الإلكتروني غير صحيح',
    'invalid_url': 'الرابط غير صحيح',
    'invalid_date': 'التاريخ غير صحيح',
    'required': 'هذا الحقل مطلوب',
    'custom': originalMessage
  };

  return arabicMessages[code] || originalMessage;
}

// Handle database errors
export function handleDatabaseError(error: any): NextResponse<ErrorResponse> {
  console.error('Database error:', error);
  
  let details = 'خطأ في العملية';
  
  // Handle specific Prisma errors
  if (error.code === 'P2002') {
    details = 'البيانات مكررة - هذا العنصر موجود بالفعل';
  } else if (error.code === 'P2025') {
    details = 'البيانات المطلوبة غير موجودة';
  } else if (error.code === 'P2003') {
    details = 'عملية محظورة - البيانات مرتبطة بعناصر أخرى';
  }

  return createErrorResponse(
    ErrorType.DATABASE_ERROR,
    500,
    details
  );
}

// Authentication errors
export const authErrors = {
  invalidCredentials: () => createErrorResponse(
    ErrorType.AUTHENTICATION_ERROR,
    401,
    'بيانات تسجيل الدخول غير صحيحة'
  ),
  
  tokenMissing: () => createErrorResponse(
    ErrorType.AUTHENTICATION_ERROR,
    401,
    'رمز المصادقة مفقود'
  ),
  
  tokenInvalid: () => createErrorResponse(
    ErrorType.AUTHENTICATION_ERROR,
    401,
    'رمز المصادقة غير صحيح أو منتهي الصلاحية'
  ),
  
  accountInactive: () => createErrorResponse(
    ErrorType.AUTHENTICATION_ERROR,
    403,
    'الحساب غير نشط - تواصل مع الإدارة'
  )
};

// Authorization errors
export const authorizationErrors = {
  insufficientPermissions: () => createErrorResponse(
    ErrorType.AUTHORIZATION_ERROR,
    403,
    'ليس لديك صلاحية للوصول لهذا المورد'
  ),
  
  adminOnly: () => createErrorResponse(
    ErrorType.AUTHORIZATION_ERROR,
    403,
    'هذه العملية مخصصة للمدراء فقط'
  ),
  
  superAdminOnly: () => createErrorResponse(
    ErrorType.AUTHORIZATION_ERROR,
    403,
    'هذه العملية مخصصة للمدراء الرئيسيين فقط'
  )
};

// Common business logic errors
export const businessErrors = {
  userNotFound: () => createErrorResponse(
    ErrorType.NOT_FOUND_ERROR,
    404,
    'المستخدم غير موجود'
  ),
  
  productNotFound: () => createErrorResponse(
    ErrorType.NOT_FOUND_ERROR,
    404,
    'المنتج غير موجود'
  ),
  
  orderNotFound: () => createErrorResponse(
    ErrorType.NOT_FOUND_ERROR,
    404,
    'الطلب غير موجود'
  ),
  
  insufficientCredits: () => createErrorResponse(
    ErrorType.BAD_REQUEST_ERROR,
    400,
    'رصيد غير كافي'
  ),
  
  productOutOfStock: () => createErrorResponse(
    ErrorType.BAD_REQUEST_ERROR,
    400,
    'المنتج غير متوفر في المخزون'
  )
};

// Rate limiting error
export function rateLimitError(retryAfter?: number): NextResponse<ErrorResponse> {
  const response = createErrorResponse(
    ErrorType.RATE_LIMIT_ERROR,
    429,
    retryAfter ? `المحاولة مرة أخرى خلال ${retryAfter} ثانية` : undefined
  );
  
  if (retryAfter) {
    response.headers.set('Retry-After', retryAfter.toString());
  }
  
  return response;
}

// Generic error handler for API routes
export function handleApiError(error: unknown): NextResponse<ErrorResponse> {
  console.error('API error:', error);
  
  // Handle Zod validation errors
  if (error instanceof ZodError) {
    return handleZodError(error);
  }
  
  // Handle Prisma/Database errors
  if (error && typeof error === 'object' && 'code' in error) {
    return handleDatabaseError(error);
  }
  
  // Handle custom app errors
  if (error instanceof Error && error.name === 'ApiError') {
    // Custom error handling if needed
  }
  
  // Default internal server error
  return createErrorResponse(
    ErrorType.INTERNAL_SERVER_ERROR,
    500,
    process.env.NODE_ENV === 'development' ? (error as Error)?.message : undefined
  );
}

// Success response helper
export function createSuccessResponse<T = any>(
  data?: T, 
  message?: string, 
  status: number = 200
) {
  return NextResponse.json({
    success: true,
    message,
    data,
    timestamp: new Date().toISOString()
  }, { status });
}
