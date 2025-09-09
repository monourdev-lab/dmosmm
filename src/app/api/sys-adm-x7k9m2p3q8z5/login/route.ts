import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { checkRateLimit, sanitizeEmail, sanitizePlainText, securityHeaders } from '@/lib/security';

const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: NextRequest) {
  // 🚨 CRITICAL: Aggressive rate limiting for admin login (max 3 attempts per minute)
  const rateLimitResult = checkRateLimit(request, {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 3,
  });
  
  if (!rateLimitResult.allowed) {
    // Log suspicious activity
    console.warn('🚨 Admin login rate limit exceeded:', {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent'),
      timestamp: new Date().toISOString()
    });
    
    const response = NextResponse.json(
      { error: 'Too many login attempts. Please try again later.' },
      { status: 429 }
    );
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }

  try {
    const body = await request.json();
    
    // Sanitize inputs to prevent injection attacks
    const rawEmail = body.email;
    const rawPassword = body.password;
    
    const sanitizedEmail = sanitizeEmail(rawEmail);
    const sanitizedPassword = sanitizePlainText(rawPassword);
    
    // Additional validation after sanitization
    if (!sanitizedEmail || !sanitizedPassword) {
      return NextResponse.json(
        { error: 'Invalid email or password format' },
        { status: 400 }
      );
    }
    
    const validatedData = loginSchema.parse({
      email: sanitizedEmail,
      password: sanitizedPassword
    });

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: validatedData.email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
        status: true,
      }
    });

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Check if user has admin privileges
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return NextResponse.json(
        { error: 'Access denied: Admin privileges required' },
        { status: 403 }
      );
    }

    // Check if account is active
    if (user.status !== 'ACTIVE') {
      return NextResponse.json(
        { error: 'Account is suspended or deactivated' },
        { status: 403 }
      );
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(validatedData.password, user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Generate JWT token
    const jwtSecret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
    if (!jwtSecret) {
      return NextResponse.json(
        { error: 'JWT secret not configured' },
        { status: 500 }
      );
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      jwtSecret,
      { expiresIn: '24h' }
    );

    // Log admin login
    await prisma.adminLog.create({
      data: {
        adminId: user.id,
        action: 'USER_LOGIN',
        details: JSON.stringify({
          loginTime: new Date().toISOString(),
          userAgent: request.headers.get('user-agent') || 'unknown'
        }),
        ipAddress: request.headers.get('x-forwarded-for') || 
                   request.headers.get('x-real-ip') || 
                   'unknown'
      }
    });

    const response = NextResponse.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        },
        token,
        expiresIn: '24h'
      }
    });
    
    // Add security headers to successful response
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Validation failed', 
          details: error.issues.map(e => e.message).join(', ')
        },
        { status: 400 }
      );
    }

    console.error('Admin login error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
