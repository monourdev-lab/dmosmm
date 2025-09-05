import { NextApiRequest, NextApiResponse } from 'next';
import jwt from 'jsonwebtoken';
import { prisma } from '@/lib/prisma';

/**
 * Basic Authentication Middleware
 * Validates JWT tokens and user permissions
 */

export interface AuthResult {
  success: boolean;
  user?: {
    id: string;
    email: string;
    name: string;
    role: 'USER' | 'ADMIN' | 'SUPER_ADMIN';
  };
  error?: string;
}

export interface AuthOptions {
  requireAdmin?: boolean;
  requireAuth?: boolean;
}

/**
 * Validate authentication from request
 */
export async function validateAuth(
  req: NextApiRequest,
  res: NextApiResponse,
  options: AuthOptions = {}
): Promise<AuthResult> {
  try {
    // Extract token from Authorization header or cookies
    let token: string | undefined;
    
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.cookies.token) {
      token = req.cookies.token;
    }

    // If no token and auth not required, return success
    if (!token && !options.requireAuth && !options.requireAdmin) {
      return { success: true };
    }

    // If no token but auth is required, return error
    if (!token) {
      return {
        success: false,
        error: 'Authentication token required'
      };
    }

    // Verify JWT token
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret';
    let decoded: any;
    
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch (error) {
      return {
        success: false,
        error: 'Invalid or expired token'
      };
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
      }
    });

    if (!user) {
      return {
        success: false,
        error: 'User not found'
      };
    }

    // Check admin requirement
    if (options.requireAdmin && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return {
        success: false,
        error: 'Admin access required'
      };
    }

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name || '',
        role: user.role
      }
    };

  } catch (error) {
    console.error('Auth validation error:', error);
    return {
      success: false,
      error: 'Authentication failed'
    };
  }
}

/**
 * Middleware wrapper for API routes
 */
export function withAuth(
  handler: (req: NextApiRequest, res: NextApiResponse, auth: AuthResult) => Promise<void>,
  options: AuthOptions = {}
) {
  return async (req: NextApiRequest, res: NextApiResponse) => {
    const authResult = await validateAuth(req, res, options);
    
    if (!authResult.success) {
      return res.status(401).json({
        success: false,
        error: authResult.error || 'Authentication failed'
      });
    }

    return handler(req, res, authResult);
  };
}

export default validateAuth;
