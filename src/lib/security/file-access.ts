import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sanitizeFilePath, sanitizeText } from './validation';
import path from 'path';
import fs from 'fs/promises';

export interface FileAccessResult {
  allowed: boolean;
  reason?: string;
  userId?: string;
  resourceId?: string;
}

export interface SecurityAuditLog {
  userId?: string;
  ip: string;
  userAgent: string;
  resource: string;
  action: string;
  allowed: boolean;
  reason?: string;
  timestamp: Date;
  severity: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Check if user can access a specific file or resource
 */
export async function checkFileAccess(
  request: NextRequest,
  resourceId: string,
  resourceType: 'download' | 'upload' | 'user_file' | 'admin_file',
  additionalChecks?: (userId: string, resourceId: string) => Promise<boolean>
): Promise<FileAccessResult> {
  try {
    // Get current user session
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      await logSecurityEvent(request, 'FILE_ACCESS_UNAUTHORIZED', {
        resource: resourceId,
        resourceType,
        allowed: false,
        reason: 'No authentication'
      });
      
      return {
        allowed: false,
        reason: 'Authentication required'
      };
    }

    // Find user in database
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { 
        id: true, 
        email: true, 
        role: true, 
        status: true 
      }
    });

    if (!user) {
      await logSecurityEvent(request, 'FILE_ACCESS_USER_NOT_FOUND', {
        resource: resourceId,
        resourceType,
        allowed: false,
        reason: 'User not found'
      });
      
      return {
        allowed: false,
        reason: 'User not found'
      };
    }

    if (user.status !== 'ACTIVE') {
      await logSecurityEvent(request, 'FILE_ACCESS_INACTIVE_USER', {
        resource: resourceId,
        resourceType,
        userId: user.id,
        allowed: false,
        reason: 'Inactive user account'
      });
      
      return {
        allowed: false,
        reason: 'Account not active'
      };
    }

    // Admin users have access to all files
    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      return {
        allowed: true,
        userId: user.id,
        resourceId
      };
    }

    // Check resource-specific access
    let hasAccess = false;
    let reason = 'Access denied';

    switch (resourceType) {
      case 'download':
        hasAccess = await checkDownloadAccess(user.id, resourceId);
        reason = hasAccess ? 'Access granted' : 'Download not owned by user';
        break;
        
      case 'user_file':
        hasAccess = await checkUserFileAccess(user.id, resourceId);
        reason = hasAccess ? 'Access granted' : 'File not owned by user';
        break;
        
      case 'upload':
        hasAccess = await checkUploadAccess(user.id, resourceId);
        reason = hasAccess ? 'Access granted' : 'Upload not owned by user';
        break;
        
      case 'admin_file':
        hasAccess = false;
        reason = 'Admin access required';
        break;
        
      default:
        hasAccess = false;
        reason = 'Unknown resource type';
    }

    // Apply additional custom checks if provided
    if (hasAccess && additionalChecks) {
      hasAccess = await additionalChecks(user.id, resourceId);
      if (!hasAccess) {
        reason = 'Additional access checks failed';
      }
    }

    // Log access attempt
    await logSecurityEvent(request, hasAccess ? 'FILE_ACCESS_GRANTED' : 'FILE_ACCESS_DENIED', {
      resource: resourceId,
      resourceType,
      userId: user.id,
      allowed: hasAccess,
      reason
    });

    return {
      allowed: hasAccess,
      reason,
      userId: user.id,
      resourceId
    };

  } catch (error) {
    console.error('File access check error:', error);
    
    await logSecurityEvent(request, 'FILE_ACCESS_ERROR', {
      resource: resourceId,
      resourceType,
      allowed: false,
      reason: 'System error during access check',
      error: error instanceof Error ? error.message : 'Unknown error'
    });

    return {
      allowed: false,
      reason: 'System error'
    };
  }
}

/**
 * Check if user owns a specific download
 */
async function checkDownloadAccess(userId: string, downloadId: string): Promise<boolean> {
  try {
    const download = await prisma.download.findFirst({
      where: {
        AND: [
          { userId },
          {
            OR: [
              { id: downloadId },
              { imageId: downloadId }
            ]
          }
        ]
      }
    });
    
    return !!download;
  } catch (error) {
    console.error('Download access check error:', error);
    return false;
  }
}

/**
 * Check if user owns a specific file upload
 */
async function checkUploadAccess(userId: string, fileId: string): Promise<boolean> {
  try {
    // This would depend on your file upload schema
    // Since uploads table doesn't exist yet, return false for now
    // TODO: Implement when upload table is created
    return false;
    
    // When you create the uploads table, uncomment this:
    // const upload = await prisma.upload.findFirst({
    //   where: {
    //     userId,
    //     id: fileId
    //   }
    // });
    
    // return !!upload;
  } catch (error) {
    console.error('Upload access check error:', error);
    return false;
  }
}

/**
 * Check if user owns a general user file
 */
async function checkUserFileAccess(userId: string, fileId: string): Promise<boolean> {
  try {
    // Check multiple possible file sources
    const [download, upload] = await Promise.all([
      checkDownloadAccess(userId, fileId),
      checkUploadAccess(userId, fileId)
    ]);
    
    return download || upload;
  } catch (error) {
    console.error('User file access check error:', error);
    return false;
  }
}

/**
 * Validate and sanitize file paths to prevent directory traversal
 */
export function validateFilePath(filePath: string, allowedDirectories: string[] = []): {
  isValid: boolean;
  sanitizedPath: string;
  reason?: string;
} {
  try {
    // Sanitize the file path
    const sanitized = sanitizeFilePath(filePath);
    
    // Resolve to absolute path to check for traversal attempts
    const resolved = path.resolve(sanitized);
    
    // Check if path tries to go outside allowed directories
    if (allowedDirectories.length > 0) {
      const isInAllowedDir = allowedDirectories.some(dir => 
        resolved.startsWith(path.resolve(dir))
      );
      
      if (!isInAllowedDir) {
        return {
          isValid: false,
          sanitizedPath: sanitized,
          reason: 'Path outside allowed directories'
        };
      }
    }
    
    // Check for suspicious patterns
    if (filePath.includes('..') || filePath.includes('~')) {
      return {
        isValid: false,
        sanitizedPath: sanitized,
        reason: 'Path traversal attempt detected'
      };
    }
    
    return {
      isValid: true,
      sanitizedPath: sanitized
    };
    
  } catch (error) {
    return {
      isValid: false,
      sanitizedPath: '',
      reason: 'Invalid path format'
    };
  }
}

/**
 * Secure file serving middleware
 */
export function withFileAccessControl(
  resourceType: 'download' | 'upload' | 'user_file' | 'admin_file',
  options?: {
    allowedDirectories?: string[];
    maxFileSize?: number;
    allowedExtensions?: string[];
    extractResourceId?: (request: NextRequest) => string;
  }
) {
  return function (handler: Function) {
    return async function (request: NextRequest, ...args: any[]) {
      try {
        // Extract resource ID from request
        const resourceId = options?.extractResourceId 
          ? options.extractResourceId(request)
          : request.nextUrl.searchParams.get('id') || 
            request.nextUrl.pathname.split('/').pop() || '';

        if (!resourceId) {
          return NextResponse.json(
            { error: 'Resource ID required' },
            { status: 400 }
          );
        }

        // Check file access permissions
        const accessResult = await checkFileAccess(request, resourceId, resourceType);
        
        if (!accessResult.allowed) {
          return NextResponse.json(
            { error: accessResult.reason || 'Access denied' },
            { status: 403 }
          );
        }

        // If dealing with file paths, validate them
        const filePath = request.nextUrl.searchParams.get('path');
        if (filePath && options?.allowedDirectories) {
          const pathValidation = validateFilePath(filePath, options.allowedDirectories);
          
          if (!pathValidation.isValid) {
            await logSecurityEvent(request, 'INVALID_FILE_PATH', {
              resource: resourceId,
              path: filePath,
              reason: pathValidation.reason,
              userId: accessResult.userId,
              allowed: false
            });
            
            return NextResponse.json(
              { error: 'Invalid file path' },
              { status: 400 }
            );
          }
        }

        // Continue with original handler
        return handler(request, ...args);
        
      } catch (error) {
        console.error('File access control error:', error);
        return NextResponse.json(
          { error: 'Internal server error' },
          { status: 500 }
        );
      }
    };
  };
}

/**
 * Log security events for monitoring and auditing
 */
async function logSecurityEvent(
  request: NextRequest,
  eventType: string,
  details: {
    resource?: string;
    resourceType?: string;
    userId?: string;
    allowed: boolean;
    reason?: string;
    path?: string;
    error?: string;
  }
): Promise<void> {
  try {
    const ip = request.headers.get('x-forwarded-for') ||
              request.headers.get('x-real-ip') ||
              'unknown';
    
    const userAgent = request.headers.get('user-agent') || 'unknown';
    
    const logEntry: SecurityAuditLog = {
      userId: details.userId,
      ip: sanitizeText(ip),
      userAgent: sanitizeText(userAgent),
      resource: sanitizeText(details.resource || ''),
      action: eventType,
      allowed: details.allowed,
      reason: details.reason,
      timestamp: new Date(),
      severity: determineSeverity(eventType, details.allowed)
    };

    // Log to console for immediate visibility
    console.warn(
      `[SECURITY] ${logEntry.severity.toUpperCase()}: ${eventType}`,
      {
        userId: logEntry.userId,
        ip: logEntry.ip,
        resource: logEntry.resource,
        allowed: logEntry.allowed,
        reason: logEntry.reason
      }
    );

    // TODO: Implement database logging
    // await prisma.securityEvent.create({
    //   data: {
    //     eventType,
    //     severity: logEntry.severity,
    //     userId: logEntry.userId,
    //     ipAddress: logEntry.ip,
    //     userAgent: logEntry.userAgent,
    //     resource: logEntry.resource,
    //     action: logEntry.action,
    //     allowed: logEntry.allowed,
    //     reason: logEntry.reason,
    //     metadata: details
    //   }
    // });

  } catch (error) {
    console.error('Error logging security event:', error);
  }
}

/**
 * Determine severity level based on event type and outcome
 */
function determineSeverity(eventType: string, allowed: boolean): 'low' | 'medium' | 'high' | 'critical' {
  if (allowed) {
    return 'low'; // Successful access is low severity
  }

  const highSeverityEvents = [
    'FILE_ACCESS_UNAUTHORIZED',
    'INVALID_FILE_PATH',
    'FILE_ACCESS_DENIED'
  ];

  const criticalSeverityEvents = [
    'FILE_ACCESS_ERROR'
  ];

  if (criticalSeverityEvents.includes(eventType)) {
    return 'critical';
  }

  if (highSeverityEvents.includes(eventType)) {
    return 'high';
  }

  return 'medium';
}

/**
 * Get file access statistics for security monitoring
 */
export async function getFileAccessStats(timeframe: 'hour' | 'day' | 'week' = 'day'): Promise<{
  totalRequests: number;
  deniedRequests: number;
  unauthorizedAttempts: number;
  pathTraversalAttempts: number;
  topDeniedResources: Array<{ resource: string; count: number }>;
  suspiciousIPs: Array<{ ip: string; attempts: number }>;
}> {
  // This would query your security events log
  // For now, return mock data structure
  return {
    totalRequests: 0,
    deniedRequests: 0,
    unauthorizedAttempts: 0,
    pathTraversalAttempts: 0,
    topDeniedResources: [],
    suspiciousIPs: []
  };
}

/**
 * File upload security validation
 */
export async function validateFileUpload(
  file: File | Buffer,
  options: {
    maxSize?: number;
    allowedTypes?: string[];
    allowedExtensions?: string[];
    scanForMalware?: boolean;
  } = {}
): Promise<{
  isValid: boolean;
  errors: string[];
  warnings: string[];
}> {
  const errors: string[] = [];
  const warnings: string[] = [];

  const {
    maxSize = 10 * 1024 * 1024, // 10MB default
    allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp'],
    scanForMalware = false
  } = options;

  try {
    // Check file size
    const fileSize = file instanceof File ? file.size : file.length;
    if (fileSize > maxSize) {
      errors.push(`File size exceeds limit of ${maxSize} bytes`);
    }

    // Check file type
    if (file instanceof File) {
      if (!allowedTypes.includes(file.type)) {
        errors.push(`File type ${file.type} not allowed`);
      }

      // Check file extension
      const extension = path.extname(file.name).toLowerCase();
      if (!allowedExtensions.includes(extension)) {
        errors.push(`File extension ${extension} not allowed`);
      }

      // Check for suspicious file names
      if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
        errors.push('Invalid characters in filename');
      }
    }

    // TODO: Implement malware scanning if enabled
    if (scanForMalware) {
      // This would integrate with a malware scanning service
      warnings.push('Malware scanning not implemented');
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };

  } catch (error) {
    errors.push('File validation error');
    return {
      isValid: false,
      errors,
      warnings
    };
  }
}
