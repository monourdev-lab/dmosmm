import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import jwt from 'jsonwebtoken'
import { prisma } from '@/lib/prisma'
import { User, Role } from '@prisma/client'

export interface AdminAuthResponse {
  success: boolean
  user: {
    id: string
    email: string
    name: string
    role: Role
    status: 'ACTIVE'
  }
  headers: Headers
}

export async function adminMiddleware(
  request: NextRequest
): Promise<NextResponse<{ error: string }> | AdminAuthResponse> {
  try {
    // Check for JWT token first (for API requests)
    const authHeader = request.headers.get('Authorization');
    const hasJwtToken = authHeader?.startsWith('Bearer ');
    
    if (hasJwtToken && authHeader) {
      // Handle JWT authentication
      const token = authHeader.replace('Bearer ', '');
      
      if (!token) {
        console.log('Admin middleware: Empty JWT token');
        return NextResponse.json(
          { error: 'غير مصرح لك بالوصول' },
          { status: 401 }
        )
      }

      const jwtSecret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
      if (!jwtSecret) {
        console.error('Admin middleware: No JWT secret found in environment');
        return NextResponse.json(
          { error: 'Server configuration error' },
          { status: 500 }
        );
      }
      
      let decoded;
      try {
        decoded = jwt.verify(token, jwtSecret) as { userId: string; id: string; email: string; role: string };
        console.log('Admin middleware: JWT token verified successfully for user:', decoded.email);
      } catch (jwtError) {
        console.error('Admin middleware: JWT verification failed:', jwtError);
        return NextResponse.json(
          { error: 'غير مصرح لك بالوصول' },
          { status: 401 }
        )
      }
      
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId || decoded.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true
        }
      })

      if (!user) {
        console.log('Admin middleware: User not found in database:', decoded.userId || decoded.id);
        return NextResponse.json(
          { error: 'غير مصرح لك بالوصول' },
          { status: 401 }
        )
      }

      if (user.status !== 'ACTIVE') {
        console.log('Admin middleware: User account not active:', user.email, user.status);
        return NextResponse.json(
          { error: 'الحساب غير نشط' },
          { status: 403 }
        )
      }

      if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        console.log('Admin middleware: Insufficient permissions:', user.email, user.role);
        return NextResponse.json(
          { error: 'غير مصرح لك بالوصول' },
          { status: 403 }
        )
      }

      console.log('Admin middleware: JWT authentication successful for:', user.email);
      // Create response headers
      const headers = new Headers()
      headers.set('X-User-ID', user.id)
      headers.set('X-User-Role', user.role)

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status as 'ACTIVE'
        },
        headers
      }
    }
    
    // Try NextAuth session (for web requests without JWT token)
    const session = await getServerSession(authOptions)
    
    if (session?.user) {
      // Validate user from database
      const user = await prisma.user.findUnique({
        where: { email: session.user.email! },
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          status: true
        }
      })

      if (!user) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 401 }
        )
      }

      if (user.status !== 'ACTIVE') {
        return NextResponse.json(
          { error: 'Account not active' },
          { status: 403 }
        )
      }

      if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
        return NextResponse.json(
          { error: 'Insufficient permissions - admin access required' },
          { status: 403 }
        )
      }

      // Create response headers
      const headers = new Headers()
      headers.set('X-User-ID', user.id)
      headers.set('X-User-Role', user.role)

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status as 'ACTIVE'
        },
        headers
      }
    }
    
    // No authentication found
    console.log('Admin middleware: No authentication found');
    return NextResponse.json(
      { error: 'غير مصرح لك بالوصول' },
      { status: 401 }
    )
  } catch (error) {
    console.error('Admin middleware error:', error)
    return NextResponse.json(
      { error: 'Authentication failed - please login' },
      { status: 401 }
    )
  }
}

// Type guard helper function
export function isAdminAuthSuccess(response: NextResponse<{ error: string }> | AdminAuthResponse): response is AdminAuthResponse {
  return 'success' in response && response.success === true;
}
