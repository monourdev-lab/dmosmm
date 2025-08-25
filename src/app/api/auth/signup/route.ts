import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, sanitizeEmail, sanitizePlainText, securityHeaders, validatePasswordStrength } from '@/lib/security';
import { generateUserAvatar, AVATAR_STYLES } from '@/lib/avatar';

// Enhanced email validation function
const validateEmail = (email: string): boolean => {
  // Basic email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) return false;
  
  // Extract local and domain parts
  const [localPart, domain] = email.split('@');
  
  // Check for suspicious patterns
  // 1. Local part should not be all numbers
  if (/^\d+$/.test(localPart)) {
    return false;
  }
  
  // 2. Local part should have reasonable length
  if (localPart.length < 3) {
    return false;
  }
  
  // 3. Domain should be reasonable (not just numbers.tld)
  const domainParts = domain.split('.');
  const domainName = domainParts[0];
  if (/^\d+$/.test(domainName)) {
    return false;
  }
  
  // 4. Check for common disposable email domains
  const disposableDomains = [
    '10minutemail.com', 'tempmail.org', 'guerrillamail.com',
    'mailinator.com', 'yopmail.com', 'temp-mail.org'
  ];
  if (disposableDomains.includes(domain.toLowerCase())) {
    return false;
  }
  
  return true;
};

const signupSchema = z.object({
  name: z.string()
    .min(2, 'الاسم يجب أن يكون حرفين على الأقل')
    .max(100, 'الاسم طويل جداً')
    .regex(/^[a-zA-Zأ-ي\s]+$/, 'الاسم يجب أن يحتوي على أحرف فقط'),
  email: z.string()
    .email('البريد الإلكتروني غير صحيح')
    .refine(validateEmail, 'البريد الإلكتروني غير مقبول أو مشكوك فيه'),
  phone: z.string().optional(),
  password: z.string()
    .min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'كلمة المرور يجب أن تحتوي على حرف كبير وصغير ورقم'),
});

export async function POST(request: NextRequest) {
  // Rate limiting for signup (5 attempts per 15 minutes)
  const rateLimitResult = checkRateLimit(request, {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 5,
  });
  
  if (!rateLimitResult.allowed) {
    // Log suspicious activity
    console.warn('🔒 Signup rate limit exceeded:', {
      ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown',
      userAgent: request.headers.get('user-agent'),
      timestamp: new Date().toISOString()
    });
    
    const response = NextResponse.json(
      { message: 'تم تجاوز عدد محاولات التسجيل المسموح. يرجى المحاولة لاحقاً' },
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
    const rawName = body.name;
    const rawEmail = body.email;
    const rawPhone = body.phone;
    const rawPassword = body.password;
    
    const sanitizedName = sanitizePlainText(rawName);
    const sanitizedEmail = sanitizeEmail(rawEmail);
    const sanitizedPhone = rawPhone ? sanitizePlainText(rawPhone) : undefined;
    const sanitizedPassword = sanitizePlainText(rawPassword);
    
    // Additional validation after sanitization
    if (!sanitizedName || !sanitizedEmail || !sanitizedPassword) {
      const response = NextResponse.json(
        { message: 'تنسيق البيانات المدخلة غير صحيح' },
        { status: 400 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    // Enhanced password strength validation
    const passwordValidation = validatePasswordStrength(sanitizedPassword);
    if (!passwordValidation.isValid) {
      const response = NextResponse.json(
        { message: `كلمة المرور ضعيفة: ${passwordValidation.errors.join(', ')}` },
        { status: 400 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    // Validate input with sanitized data
    const validatedData = signupSchema.parse({
      name: sanitizedName,
      email: sanitizedEmail,
      phone: sanitizedPhone,
      password: sanitizedPassword
    });
    
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: validatedData.email }
    });
    
    if (existingUser) {
      const response = NextResponse.json(
        { message: 'البريد الإلكتروني مسجل بالفعل' },
        { status: 400 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(validatedData.password, 12);

    // Generate unique avatar for the new user
    const userAvatar = generateUserAvatar(
      validatedData.name, 
      validatedData.email, 
      { ...AVATAR_STYLES.gradient, size: 120 }
    );

    // Create user in database
    const newUser = await prisma.user.create({
      data: {
        name: validatedData.name,
        email: validatedData.email,
        phone: validatedData.phone,
        password: hashedPassword,
        image: userAvatar, // Store the generated avatar
        credits: 50, // Give new users 50 free credits
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        credits: true,
        createdAt: true,
        // Don't select password for security
      }
    });

    // Return success response
    const response = NextResponse.json(
      { 
        message: 'تم إنشاء الحساب بنجاح',
        user: newUser 
      },
      { status: 201 }
    );
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    if (error instanceof z.ZodError) {
      const arabicErrors = error.issues.map(err => {
        switch (err.code) {
          case 'too_small':
            return err.path.includes('password') 
              ? 'كلمة المرور يجب أن تكون 8 أحرف على الأقل'
              : 'هذا الحقل مطلوب';
          case 'invalid_type':
          case 'invalid_format':
            return 'البريد الإلكتروني غير صحيح';
          default:
            return err.message;
        }
      });
      
      const response = NextResponse.json(
        { message: arabicErrors[0] },
        { status: 400 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    console.error('Signup error:', error);
    const response = NextResponse.json(
      { message: 'حدث خطأ في إنشاء الحساب' },
      { status: 500 }
    );
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
