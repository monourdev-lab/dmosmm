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
    // First try NextAuth session (for web requests)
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
    
    // Fallback to JWT token (for API requests)
    const token = request.headers.get('Authorization')?.replace('Bearer ', '')
    
    if (!token) {
      return NextResponse.json(
        { error: 'Missing authorization - please login' },
        { status: 401 }
      )
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string }
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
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
