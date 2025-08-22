import { NextRequest, NextResponse } from 'next/server';
import { apiKeyStore } from './apiKeyStore';
import { isValidApiKeyFormat } from './apiKeys';

export interface AuthenticatedRequest extends NextRequest {
  apiKey?: {
    id: string;
    userId: string;
    permissions: string[];
    name?: string;
  };
}

/**
 * Extract API key from request headers
 */
function extractApiKey(request: NextRequest): string | null {
  // Check Authorization header (Bearer token)
  const authHeader = request.headers.get('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7);
  }
  
  // Check X-API-Key header
  const apiKeyHeader = request.headers.get('X-API-Key');
  if (apiKeyHeader) {
    return apiKeyHeader;
  }
  
  // Check query parameter (less secure, but sometimes needed)
  const url = new URL(request.url);
  const apiKeyQuery = url.searchParams.get('api_key');
  if (apiKeyQuery) {
    return apiKeyQuery;
  }
  
  return null;
}

/**
 * Validate API key and return user information
 */
export async function validateApiKey(request: NextRequest): Promise<{
  isValid: boolean;
  apiKey?: any;
  error?: string;
}> {
  const rawKey = extractApiKey(request);
  
  if (!rawKey) {
    return {
      isValid: false,
      error: 'API key is required. Provide it via Authorization header (Bearer token) or X-API-Key header.'
    };
  }
  
  // Validate key format
  if (!isValidApiKeyFormat(rawKey)) {
    return {
      isValid: false,
      error: 'Invalid API key format. Keys should start with "dms_" and be properly formatted.'
    };
  }
  
  try {
    // Validate key against database
    const apiKey = await apiKeyStore.validateApiKey(rawKey);
    
    if (!apiKey) {
      return {
        isValid: false,
        error: 'Invalid or inactive API key.'
      };
    }
    
    // Check if key is active
    if (!apiKey.isActive) {
      return {
        isValid: false,
        error: 'API key has been deactivated.'
      };
    }
    
    // Check if key is expired
    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
      return {
        isValid: false,
        error: 'API key has expired.'
      };
    }
    
    return {
      isValid: true,
      apiKey: {
        id: apiKey.id,
        userId: apiKey.userId,
        permissions: apiKey.permissions,
        name: apiKey.name
      }
    };
    
  } catch (error) {
    console.error('API key validation error:', error);
    return {
      isValid: false,
      error: 'Internal server error during authentication.'
    };
  }
}

/**
 * Check if API key has specific permission
 */
export function hasPermission(apiKey: any, permission: string): boolean {
  if (!apiKey || !apiKey.permissions) return false;
  return apiKey.permissions.includes(permission);
}

/**
 * Record API usage for analytics and rate limiting
 */
export async function recordApiUsage(
  apiKeyId: string,
  endpoint: string,
  method: string,
  statusCode: number,
  responseTime: number,
  request: NextRequest
): Promise<void> {
  try {
    const userAgent = request.headers.get('user-agent') || undefined;
    const forwardedFor = request.headers.get('x-forwarded-for');
    const realIp = request.headers.get('x-real-ip');
    const ipAddress = forwardedFor?.split(',')[0] || realIp || undefined;
    
    await apiKeyStore.recordUsage(
      apiKeyId,
      endpoint,
      method,
      statusCode,
      responseTime,
      { userAgent, ipAddress }
    );
  } catch (error) {
    console.error('Failed to record API usage:', error);
    // Don't throw here - usage recording failure shouldn't break the API
  }
}

/**
 * Middleware wrapper for API routes that require authentication
 */
export function withApiKeyAuth(
  handler: (req: AuthenticatedRequest, res: NextResponse) => Promise<NextResponse>,
  requiredPermission?: string
) {
  return async (req: NextRequest): Promise<NextResponse> => {
    const startTime = Date.now();
    
    try {
      // Validate API key
      const { isValid, apiKey, error } = await validateApiKey(req);
      
      if (!isValid) {
        const responseTime = Date.now() - startTime;
        
        // Still record the failed attempt for security monitoring
        if (apiKey) {
          await recordApiUsage(
            apiKey.id,
            new URL(req.url).pathname,
            req.method,
            401,
            responseTime,
            req
          );
        }
        
        return NextResponse.json(
          { 
            error: 'Unauthorized', 
            message: error || 'Invalid API key',
            code: 'INVALID_API_KEY'
          },
          { status: 401 }
        );
      }
      
      // Check specific permission if required
      if (requiredPermission && !hasPermission(apiKey, requiredPermission)) {
        const responseTime = Date.now() - startTime;
        
        await recordApiUsage(
          apiKey!.id,
          new URL(req.url).pathname,
          req.method,
          403,
          responseTime,
          req
        );
        
        return NextResponse.json(
          { 
            error: 'Forbidden', 
            message: `Permission '${requiredPermission}' is required for this endpoint.`,
            code: 'INSUFFICIENT_PERMISSIONS'
          },
          { status: 403 }
        );
      }
      
      // Add API key info to request
      (req as AuthenticatedRequest).apiKey = apiKey;
      
      // Call the actual handler
      const response = await handler(req as AuthenticatedRequest, new NextResponse());
      const responseTime = Date.now() - startTime;
      
      // Record successful usage
      await recordApiUsage(
        apiKey!.id,
        new URL(req.url).pathname,
        req.method,
        response.status,
        responseTime,
        req
      );
      
      // Add API usage headers
      response.headers.set('X-API-Key-ID', apiKey!.id);
      response.headers.set('X-Rate-Limit-Remaining', '999'); // TODO: Implement rate limiting
      
      return response;
      
    } catch (error) {
      console.error('API middleware error:', error);
      return NextResponse.json(
        { 
          error: 'Internal Server Error',
          message: 'An error occurred while processing your request.',
          code: 'INTERNAL_ERROR'
        },
        { status: 500 }
      );
    }
  };
}

/**
 * Rate limiting check (basic implementation)
 */
export async function checkRateLimit(apiKeyId: string, timeWindow: 'hour' | 'day' | 'month' = 'hour'): Promise<{
  allowed: boolean;
  limit: number;
  remaining: number;
  resetTime: Date;
}> {
  // TODO: Implement proper rate limiting with Redis or similar
  // For now, return a basic implementation
  
  return {
    allowed: true,
    limit: 1000,
    remaining: 999,
    resetTime: new Date(Date.now() + 60 * 60 * 1000) // 1 hour from now
  };
}

/**
 * Example usage in API routes:
 * 
 * export const GET = withApiKeyAuth(async (req, res) => {
 *   // Your API logic here
 *   return NextResponse.json({ message: 'Success', user: req.apiKey?.userId });
 * }, 'search:read');
 */
