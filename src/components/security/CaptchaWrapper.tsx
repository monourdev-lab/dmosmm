'use client';

import { useEffect, useRef, useState } from 'react';
import { Shield, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';

declare global {
  interface Window {
    grecaptcha: any;
    hcaptcha: any;
  }
}

export interface CaptchaProps {
  siteKey: string;
  provider: 'recaptcha' | 'hcaptcha';
  action?: string;
  threshold?: number;
  size?: 'normal' | 'compact' | 'invisible';
  theme?: 'light' | 'dark';
  onVerify: (token: string, score?: number) => void;
  onError?: (error: string) => void;
  onExpire?: () => void;
  required?: boolean;
  riskAssessment?: {
    requiresCaptcha: boolean;
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    reasons: string[];
  };
}

export interface CaptchaHandle {
  execute: () => Promise<string>;
  reset: () => void;
  getToken: () => string | null;
}

const CaptchaWrapper = ({
  siteKey,
  provider = 'recaptcha',
  action = 'download',
  threshold = 0.5,
  size = 'normal',
  theme = 'light',
  onVerify,
  onError,
  onExpire,
  required = false,
  riskAssessment,
}: CaptchaProps) => {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const captchaRef = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | number | null>(null);

  // Determine if CAPTCHA should be shown based on risk assessment
  const shouldShowCaptcha = required || (riskAssessment?.requiresCaptcha ?? false);

  useEffect(() => {
    if (!shouldShowCaptcha) return;

    const loadCaptcha = async () => {
      try {
        if (provider === 'recaptcha') {
          await loadRecaptcha();
        } else {
          await loadHCaptcha();
        }
        setIsLoaded(true);
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to load CAPTCHA';
        setError(errorMsg);
        onError?.(errorMsg);
      }
    };

    loadCaptcha();

    return () => {
      // Cleanup
      if (widgetId.current !== null) {
        try {
          if (provider === 'recaptcha' && window.grecaptcha) {
            window.grecaptcha.reset(widgetId.current);
          } else if (provider === 'hcaptcha' && window.hcaptcha) {
            window.hcaptcha.remove(widgetId.current);
          }
        } catch (err) {
          console.warn('CAPTCHA cleanup error:', err);
        }
      }
    };
  }, [provider, siteKey, shouldShowCaptcha]);

  const loadRecaptcha = async () => {
    return new Promise<void>((resolve, reject) => {
      if (window.grecaptcha) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://www.google.com/recaptcha/api.js?render=${siteKey}`;
      script.async = true;
      
      script.onload = () => {
        window.grecaptcha.ready(() => {
          resolve();
        });
      };
      
      script.onerror = () => {
        reject(new Error('Failed to load reCAPTCHA'));
      };

      document.head.appendChild(script);
    });
  };

  const loadHCaptcha = async () => {
    return new Promise<void>((resolve, reject) => {
      if (window.hcaptcha) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://js.hcaptcha.com/1/api.js';
      script.async = true;
      
      script.onload = () => {
        resolve();
      };
      
      script.onerror = () => {
        reject(new Error('Failed to load hCaptcha'));
      };

      document.head.appendChild(script);
    });
  };

  const executeRecaptcha = async (): Promise<string> => {
    if (!window.grecaptcha) {
      throw new Error('reCAPTCHA not loaded');
    }

    setIsVerifying(true);
    setError(null);

    try {
      const token = await window.grecaptcha.execute(siteKey, { action });
      
      // Verify the token server-side for score checking
      const response = await fetch('/api/security/verify-captcha', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          action,
          provider: 'recaptcha'
        }),
      });

      if (!response.ok) {
        throw new Error('CAPTCHA verification failed');
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.error || 'CAPTCHA verification failed');
      }

      if (result.score < threshold) {
        throw new Error(`Security check failed (score: ${result.score})`);
      }

      setToken(token);
      setIsVerified(true);
      onVerify(token, result.score);
      return token;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'CAPTCHA verification failed';
      setError(errorMsg);
      onError?.(errorMsg);
      throw err;
    } finally {
      setIsVerifying(false);
    }
  };

  const executeHCaptcha = async (): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!window.hcaptcha) {
        reject(new Error('hCaptcha not loaded'));
        return;
      }

      setIsVerifying(true);
      setError(null);

      if (captchaRef.current) {
        widgetId.current = window.hcaptcha.render(captchaRef.current, {
          sitekey: siteKey,
          size,
          theme,
          callback: async (token: string) => {
            try {
              // Verify token server-side
              const response = await fetch('/api/security/verify-captcha', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  token,
                  provider: 'hcaptcha'
                }),
              });

              const result = await response.json();
              
              if (!result.success) {
                throw new Error(result.error || 'CAPTCHA verification failed');
              }

              setToken(token);
              setIsVerified(true);
              setIsVerifying(false);
              onVerify(token);
              resolve(token);
            } catch (err) {
              const errorMsg = err instanceof Error ? err.message : 'CAPTCHA verification failed';
              setError(errorMsg);
              setIsVerifying(false);
              onError?.(errorMsg);
              reject(err);
            }
          },
          'error-callback': (error: string) => {
            setError(error);
            setIsVerifying(false);
            onError?.(error);
            reject(new Error(error));
          },
          'expired-callback': () => {
            setToken(null);
            setIsVerified(false);
            onExpire?.();
          }
        });
      }
    });
  };

  const execute = async (): Promise<string> => {
    if (provider === 'recaptcha') {
      return executeRecaptcha();
    } else {
      return executeHCaptcha();
    }
  };

  const reset = () => {
    setToken(null);
    setIsVerified(false);
    setError(null);
    setIsVerifying(false);

    if (widgetId.current !== null) {
      try {
        if (provider === 'recaptcha' && window.grecaptcha) {
          window.grecaptcha.reset(widgetId.current);
        } else if (provider === 'hcaptcha' && window.hcaptcha) {
          window.hcaptcha.reset(widgetId.current);
        }
      } catch (err) {
        console.warn('CAPTCHA reset error:', err);
      }
    }
  };

  // Expose methods via ref
  const captchaHandle: CaptchaHandle = {
    execute,
    reset,
    getToken: () => token,
  };

  // If no CAPTCHA is required, render nothing
  if (!shouldShowCaptcha) {
    return null;
  }

  return (
    <div className="captcha-wrapper">
      {riskAssessment && (
        <div className={`mb-4 rounded-lg p-3 border ${
          riskAssessment.riskLevel === 'CRITICAL' 
            ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400'
            : riskAssessment.riskLevel === 'HIGH'
            ? 'bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-400'
            : riskAssessment.riskLevel === 'MEDIUM'
            ? 'bg-yellow-50 border-yellow-200 text-yellow-800 dark:bg-yellow-900/20 dark:border-yellow-800 dark:text-yellow-400'
            : 'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-400'
        }`}>
          <div className="flex items-center space-x-2 space-x-reverse">
            <Shield className="w-5 h-5" />
            <div>
              <div className="font-medium">
                التحقق الأمني مطلوب - مستوى المخاطر: {riskAssessment.riskLevel}
              </div>
              <div className="text-sm mt-1">
                الأسباب: {riskAssessment.reasons.join('، ')}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-600 p-4">
        <div className="flex items-center space-x-3 space-x-reverse mb-4">
          <div className="rounded-lg bg-blue-100 dark:bg-blue-900 p-2">
            <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-gray-100">
              التحقق الأمني
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              يرجى إكمال التحقق الأمني للمتابعة
            </p>
          </div>
        </div>

        {!isLoaded && (
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center space-x-2 space-x-reverse">
              <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
              <span className="text-gray-600 dark:text-gray-400">
                جاري تحميل نظام التحقق...
              </span>
            </div>
          </div>
        )}

        {isLoaded && (
          <div className="space-y-4">
            {provider === 'recaptcha' && size === 'invisible' ? (
              <div className="text-center">
                <button
                  onClick={execute}
                  disabled={isVerifying || isVerified}
                  className={`inline-flex items-center space-x-2 space-x-reverse px-6 py-3 rounded-lg font-medium transition-all duration-200 ${
                    isVerified
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400 cursor-default'
                      : isVerifying
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 cursor-not-allowed'
                      : 'bg-blue-500 text-white hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-700'
                  }`}
                >
                  {isVerifying && <RefreshCw className="w-4 h-4 animate-spin" />}
                  {isVerified && <CheckCircle className="w-4 h-4" />}
                  {!isVerifying && !isVerified && <Shield className="w-4 h-4" />}
                  <span>
                    {isVerified ? 'تم التحقق بنجاح' : isVerifying ? 'جاري التحقق...' : 'بدء التحقق'}
                  </span>
                </button>
              </div>
            ) : (
              <div 
                ref={captchaRef} 
                className="flex justify-center"
                style={{ minHeight: provider === 'hcaptcha' ? '78px' : 'auto' }}
              />
            )}

            {error && (
              <div className="flex items-center space-x-2 space-x-reverse p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                <div>
                  <p className="text-red-800 dark:text-red-400 font-medium">خطأ في التحقق</p>
                  <p className="text-red-600 dark:text-red-300 text-sm mt-1">{error}</p>
                  <button
                    onClick={reset}
                    className="text-red-700 dark:text-red-300 hover:text-red-900 dark:hover:text-red-100 text-sm font-medium mt-2 underline"
                  >
                    إعادة المحاولة
                  </button>
                </div>
              </div>
            )}

            {isVerified && (
              <div className="flex items-center space-x-2 space-x-reverse p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <p className="text-green-800 dark:text-green-400 font-medium">
                  تم التحقق بنجاح - يمكنك المتابعة الآن
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 text-xs text-gray-500 dark:text-gray-400 text-center">
          🔒 هذا التحقق يحمي الموقع من الاستخدام المؤذي والهجمات الآلية
        </div>
      </div>
    </div>
  );
};

export default CaptchaWrapper;
