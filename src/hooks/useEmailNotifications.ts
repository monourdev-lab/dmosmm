import { useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';

/**
 * Hook for managing email notifications from the frontend
 */

export interface EmailTestResult {
  success: boolean;
  messageId?: string;
  error?: string;
  sentTo?: string;
}

export interface OrderConfirmationData {
  orderId: string;
  userEmail: string;
  orderData: {
    orderId: string;
    productName: string;
    amount: number;
    currency: string;
    orderDate: string;
    downloadUrl?: string;
    metadata?: any;
  };
}

export interface WelcomeEmailData {
  userId?: string;
  userEmail: string;
  userName: string;
  freeCredits?: number;
}

export const useEmailNotifications = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Test email configuration (admin only)
   */
  const testEmailConfig = useCallback(async (testEmail?: string): Promise<EmailTestResult> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/email/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ testEmail }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('✅ تم إرسال رسالة الاختبار بنجاح!');
        return {
          success: true,
          messageId: result.messageId,
          sentTo: result.sentTo
        };
      } else {
        const errorMsg = result.error || 'فشل في اختبار البريد الإلكتروني';
        setError(errorMsg);
        toast.error(`❌ ${errorMsg}`);
        return {
          success: false,
          error: errorMsg
        };
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'خطأ في الاتصال';
      setError(errorMsg);
      toast.error(`❌ ${errorMsg}`);
      return {
        success: false,
        error: errorMsg
      };
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Send welcome email to new user
   */
  const sendWelcomeEmail = useCallback(async (data: WelcomeEmailData): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/email/welcome', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-API-Key': process.env.NEXT_PUBLIC_INTERNAL_API_KEY || '',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('📧 تم إرسال رسالة الترحيب بنجاح!');
        return true;
      } else {
        const errorMsg = result.error || 'فشل في إرسال رسالة الترحيب';
        setError(errorMsg);
        toast.error(`❌ ${errorMsg}`);
        return false;
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'خطأ في الاتصال';
      setError(errorMsg);
      toast.error(`❌ ${errorMsg}`);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Send order confirmation email
   */
  const sendOrderConfirmation = useCallback(async (data: OrderConfirmationData): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/email/order-confirmation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('📧 تم إرسال تأكيد الطلب بنجاح!');
        return true;
      } else {
        const errorMsg = result.error || 'فشل في إرسال تأكيد الطلب';
        setError(errorMsg);
        toast.error(`❌ ${errorMsg}`);
        return false;
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'خطأ في الاتصال';
      setError(errorMsg);
      toast.error(`❌ ${errorMsg}`);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Send password reset email (through auth system)
   */
  const sendPasswordResetEmail = useCallback(async (email: string): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const result = await response.json();

      if (result.success) {
        toast.success('📧 تم إرسال رابط إعادة تعيين كلمة المرور!');
        return true;
      } else {
        const errorMsg = result.error || 'فشل في إرسال رابط إعادة تعيين كلمة المرور';
        setError(errorMsg);
        toast.error(`❌ ${errorMsg}`);
        return false;
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'خطأ في الاتصال';
      setError(errorMsg);
      toast.error(`❌ ${errorMsg}`);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Clear current error state
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    loading,
    error,
    testEmailConfig,
    sendWelcomeEmail,
    sendOrderConfirmation,
    sendPasswordResetEmail,
    clearError,
  };
};

export default useEmailNotifications;
