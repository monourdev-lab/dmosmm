/**
 * Next.js Middleware - Two Factor Authentication Enforcement
 * تطبيق إجباري للمصادقة الثنائية على المسارات الإدارية
 */

import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'

// Admin routes that require 2FA verification
const ADMIN_ROUTES = [
  '/admin',
  '/sys-adm-x7k9m2p3q8z5'
]

// Routes that should be excluded from 2FA check
const EXCLUDED_ROUTES = [
  '/admin/2fa-setup',
  '/admin/2fa-required',
  '/api/admin/2fa',
  '/auth/signin',
  '/auth/signout'
]

// API routes that require 2FA verification
const PROTECTED_API_ROUTES = [
  '/api/admin',
  '/api/sys-adm-x7k9m2p3q8z5'
]

// Excluded API routes from 2FA check
const EXCLUDED_API_ROUTES = [
  '/api/admin/2fa/setup',
  '/api/admin/2fa/verify',
  '/api/admin/2fa/reset',
  '/api/auth'
]

/**
 * Check if user has verified 2FA in current session
 */
function hasSessionTwoFactorVerification(request: NextRequest): boolean {
  // First check headers (for API routes)
  const twoFactorHeader = request.headers.get('x-2fa-verified')
  if (twoFactorHeader === 'true') {
    const verifiedAt = request.headers.get('x-2fa-verified-at')
    if (verifiedAt) {
      const verificationTime = new Date(verifiedAt)
      const now = new Date()
      const timeDiff = now.getTime() - verificationTime.getTime()
      const hoursDiff = timeDiff / (1000 * 3600)
      
      // 2FA verification expires after 8 hours for admin sessions
      if (hoursDiff < 8) {
        return true
      }
    }
  }

  // Check cookies (for web routes)
  const cookies = request.cookies
  const twoFactorVerified = cookies.get('2fa-verified')?.value
  const twoFactorVerifiedAt = cookies.get('2fa-verified-at')?.value
  
  if (twoFactorVerified === 'true' && twoFactorVerifiedAt) {
    try {
      const verificationTime = new Date(twoFactorVerifiedAt)
      const now = new Date()
      const timeDiff = now.getTime() - verificationTime.getTime()
      const hoursDiff = timeDiff / (1000 * 3600)
      
      // 2FA verification expires after 8 hours for admin sessions
      return hoursDiff < 8
    } catch (error) {
      console.error('Error parsing 2FA verification time:', error)
      return false
    }
  }

  return false
}

/**
 * Check if route requires 2FA
 */
function requiresTwoFactor(pathname: string): boolean {
  // Check if route is excluded
  if (EXCLUDED_ROUTES.some(route => pathname.startsWith(route)) ||
      EXCLUDED_API_ROUTES.some(route => pathname.startsWith(route))) {
    return false
  }

  // Check if it's an admin route
  if (ADMIN_ROUTES.some(route => pathname.startsWith(route)) ||
      PROTECTED_API_ROUTES.some(route => pathname.startsWith(route))) {
    return true
  }

  return false
}

/**
 * Check if user needs 2FA verification by making API call
 */
async function checkUserNeedsTwoFactor(userId: string, request: NextRequest): Promise<boolean> {
  try {
    // Create a new request to our API endpoint
    const apiUrl = new URL('/api/admin/2fa/verify', request.url)
    apiUrl.searchParams.set('userId', userId)

    const apiResponse = await fetch(apiUrl.toString(), {
      headers: {
        'Cookie': request.headers.get('cookie') || '',
        'User-Agent': 'NextJS-Middleware/1.0'
      }
    })

    if (apiResponse.ok) {
      const result = await apiResponse.json()
      return result.success && result.data.requiresTwoFactor
    }
  } catch (error) {
    console.error('Error checking 2FA requirement:', error)
  }

  return false
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Skip middleware for static files, images, etc.
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/static/') ||
    pathname.includes('.') ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next()
  }

  // Get the token from the request
  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  })

  // If no token, let NextAuth handle the redirect
  if (!token) {
    return NextResponse.next()
  }

  // Check if user is admin/super_admin
  if (token.role !== 'ADMIN' && token.role !== 'SUPER_ADMIN') {
    return NextResponse.next()
  }

  // Check if the route requires 2FA
  if (!requiresTwoFactor(pathname)) {
    return NextResponse.next()
  }

  // Check if user has already verified 2FA in this session
  if (hasSessionTwoFactorVerification(request)) {
    return NextResponse.next()
  }

  // For API routes, return 401 with 2FA requirement
  if (pathname.startsWith('/api/')) {
    return NextResponse.json(
      { 
        error: 'المصادقة الثنائية مطلوبة',
        requiresTwoFactor: true,
        redirectTo: '/admin/2fa-required'
      },
      { status: 401 }
    )
  }

  // Check if user has 2FA enabled
  const needsTwoFactor = await checkUserNeedsTwoFactor(token.sub || '', request)
  
  if (needsTwoFactor) {
    // Redirect to 2FA verification page
    const url = request.nextUrl.clone()
    url.pathname = '/admin/2fa-required'
    url.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(url)
  }

  // If user doesn't have 2FA enabled but accessing admin routes, redirect to setup
  if (ADMIN_ROUTES.some(route => pathname.startsWith(route))) {
    const url = request.nextUrl.clone()
    url.pathname = '/admin/2fa-setup'
    url.searchParams.set('redirectTo', pathname)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

// Configure which routes should be processed by this middleware
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}
