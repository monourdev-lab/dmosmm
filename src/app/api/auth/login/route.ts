import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, sanitizeEmail, sanitizePlainText, securityHeaders } from '@/lib/security';

const loginSchema = z.object({
  email: z.string().email('البريد الإلكتروني غير صحيح'),
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

export async function POST(request: NextRequest) {
  // Rate limiting for user login (10 attempts per 5 minutes)
  const rateLimitResult = checkRateLimit(request, {
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 10,
  });
  
  if (!rateLimitResult.allowed) {
    // Log suspicious activity
    console.warn('🔒 User login rate limit exceeded:', {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent'),
      timestamp: new Date().toISOString()
    });
    
    const response = NextResponse.json(
      { error: 'تم تجاوز عدد محاولات تسجيل الدخول. حاول مرة أخرى لاحقاً.' },
      { status: 429 }
    );
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }

  try {
    let body;
    try {
      body = await request.json();
    } catch (parseError) {
      const response = NextResponse.json(
        { error: 'البيانات المرسلة غير صالحة' },
        { status: 400 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Sanitize inputs to prevent injection attacks
    const rawEmail = body.email;
    const rawPassword = body.password;
    
    const sanitizedEmail = sanitizeEmail(rawEmail);
    const sanitizedPassword = sanitizePlainText(rawPassword);
    
    // Additional validation after sanitization
    if (!sanitizedEmail || !sanitizedPassword) {
      const response = NextResponse.json(
        { error: 'تنسيق البريد الإلكتروني أو كلمة المرور غير صحيح' },
        { status: 400 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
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
        credits: true,
      },
    });

    if (!user) {
      const response = NextResponse.json(
        { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
        { status: 401 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Check if account is active
    if (user.status !== 'ACTIVE') {
      const response = NextResponse.json(
        { error: 'الحساب غير نشط. تواصل مع الإدارة.' },
        { status: 403 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(validatedData.password, user.password);
    if (!isPasswordValid) {
      const response = NextResponse.json(
        { error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
        { status: 401 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    if (!process.env.JWT_SECRET) {
      const response = NextResponse.json(
        { error: 'JWT secret not configured' },
        { status: 500 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Create JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    // Update last login (optional)
    await prisma.user.update({
      where: { id: user.id },
      data: { updatedAt: new Date() },
    });

    const response = NextResponse.json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        credits: user.credits,
      },
    });
    
    // Add security headers to successful response
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    if (error instanceof z.ZodError) {
      const response = NextResponse.json(
        { 
          error: 'البيانات المدخلة غير صحيحة', 
          details: error.issues[0].message
        },
        { status: 400 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    console.error('Login error:', error);
    const response = NextResponse.json(
      { error: 'خطأ في الخادم. حاول مرة أخرى.' },
      { status: 500 }
    );
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
