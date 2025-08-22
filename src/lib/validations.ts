import { z } from 'zod';

// Common validation schemas
export const emailSchema = z
  .string()
  .min(1, 'البريد الإلكتروني مطلوب')
  .email('يرجى إدخال بريد إلكتروني صحيح');

export const passwordSchema = z
  .string()
  .min(8, 'كلمة المرور يجب أن تكون 8 أحرف على الأقل')
  .max(100, 'كلمة المرور طويلة جداً');

export const nameSchema = z
  .string()
  .min(1, 'الاسم مطلوب')
  .max(100, 'الاسم طويل جداً')
  .regex(/^[أ-ي\s\w]+$/, 'الاسم يحتوي على أحرف غير مسموحة');

export const phoneSchema = z
  .string()
  .optional()
  .refine((phone) => {
    if (!phone) return true; // Optional field
    return /^(\+966|966|0)?[5-9]\d{8}$/.test(phone);
  }, 'رقم الهاتف غير صحيح');

// Signup form schema
export const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'كلمة المرور وتأكيد كلمة المرور غير متطابقتان',
  path: ['confirmPassword'],
});

// Login form schema
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'كلمة المرور مطلوبة'),
});

// Email only schema (for magic links)
export const emailOnlySchema = z.object({
  email: emailSchema,
});

// Form validation helper
export type ValidationResult<T> = {
  success: boolean;
  data?: T;
  errors?: Record<string, string>;
};

export function validateForm<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  try {
    const validatedData = schema.parse(data);
    return {
      success: true,
      data: validatedData,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors: Record<string, string> = {};
      error.issues.forEach((err) => {
        if (err.path.length > 0) {
          errors[err.path[0].toString()] = err.message;
        }
      });
      return {
        success: false,
        errors,
      };
    }
    return {
      success: false,
      errors: { general: 'حدث خطأ في التحقق من البيانات' },
    };
  }
}

// Client-side validation helpers
export const validateEmail = (email: string): string | null => {
  const result = emailSchema.safeParse(email);
  return result.success ? null : result.error.issues[0].message;
};

export const validatePassword = (password: string): string | null => {
  const result = passwordSchema.safeParse(password);
  return result.success ? null : result.error.issues[0].message;
};

export const validateName = (name: string): string | null => {
  const result = nameSchema.safeParse(name);
  return result.success ? null : result.error.issues[0].message;
};

export const validatePhone = (phone: string): string | null => {
  const result = phoneSchema.safeParse(phone);
  return result.success ? null : result.error.issues[0].message;
};
