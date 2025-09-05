/**
 * Advanced CAPTCHA Security System
 * Integrates with Google reCAPTCHA v3 and hCaptcha for bot protection
 */

import { NextRequest } from 'next/server';

export interface CaptchaConfig {
  provider: 'recaptcha' | 'hcaptcha';
  siteKey: string;
  secretKey: string;
  threshold: number; // For reCAPTCHA v3 (0.0 to 1.0)
}

export interface CaptchaVerificationResult {
  success: boolean;
  score?: number; // reCAPTCHA v3 score
  action?: string;
  errors?: string[];
  challenge_ts?: string;
  hostname?: string;
}

export interface ThreatAssessment {
  requiresCaptcha: boolean;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  reasons: string[];
  blockRequest?: boolean;
}

// Configuration for different environments
const CAPTCHA_CONFIG: Record<string, CaptchaConfig> = {
  production: {
    provider: 'recaptcha',
    siteKey: process.env.RECAPTCHA_SITE_KEY || '',
    secretKey: process.env.RECAPTCHA_SECRET_KEY || '',
    threshold: 0.5
  },
  development: {
    provider: 'recaptcha',
    siteKey: process.env.RECAPTCHA_SITE_KEY || 'test-key',
    secretKey: process.env.RECAPTCHA_SECRET_KEY || 'test-secret',
    threshold: 0.3 // Lower threshold for development
  }
};

// Track suspicious activities per IP/user
const threatTracker = new Map<string, {
  failedAttempts: number;
  lastAttempt: Date;
  captchaRequired: boolean;
  riskScore: number;
}>();

/**
 * Assess threat level and determine if CAPTCHA is required
 */
export function assessThreatLevel(
  request: NextRequest,
  userEmail?: string,
  endpoint?: string
): ThreatAssessment {
  const clientIP = getClientIP(request);
  const userAgent = request.headers.get('user-agent') || '';
  const identifier = userEmail || clientIP;
  
  const threats: string[] = [];
  let riskLevel: ThreatAssessment['riskLevel'] = 'LOW';
  let requiresCaptcha = false;
  let blockRequest = false;

  // Get current threat data
  const threatData = threatTracker.get(identifier) || {
    failedAttempts: 0,
    lastAttempt: new Date(),
    captchaRequired: false,
    riskScore: 0
  };

  // 1. Check failed attempts
  if (threatData.failedAttempts > 3) {
    threats.push('Multiple failed attempts');
    riskLevel = 'MEDIUM';
    requiresCaptcha = true;
  }

  if (threatData.failedAttempts > 10) {
    threats.push('Excessive failed attempts');
    riskLevel = 'HIGH';
    requiresCaptcha = true;
    blockRequest = true;
  }

  if (threatData.failedAttempts > 20) {
    threats.push('Critical threat level - excessive failed attempts');
    riskLevel = 'CRITICAL';
    requiresCaptcha = true;
    blockRequest = true;
  }

  // 2. Check request frequency
  const now = new Date();
  const timeDiff = now.getTime() - threatData.lastAttempt.getTime();
  const minutesSinceLastAttempt = timeDiff / (1000 * 60);

  if (minutesSinceLastAttempt < 1 && endpoint?.includes('download')) {
    threats.push('High frequency download requests');
    riskLevel = 'MEDIUM';
    requiresCaptcha = true;
  }

  // 3. Check suspicious user agents
  const suspiciousAgents = [
    'bot', 'crawler', 'spider', 'scraper', 'wget', 'curl',
    'python', 'requests', 'urllib', 'httplib'
  ];
  
  const isSuspiciousAgent = suspiciousAgents.some(agent => 
    userAgent.toLowerCase().includes(agent.toLowerCase())
  );

  if (isSuspiciousAgent) {
    threats.push('Suspicious user agent');
    riskLevel = 'HIGH';
    requiresCaptcha = true;
  }

  // 4. Check for missing standard headers
  const standardHeaders = ['accept', 'accept-language', 'accept-encoding'];
  const missingHeaders = standardHeaders.filter(header => 
    !request.headers.has(header)
  );

  if (missingHeaders.length > 1) {
    threats.push('Missing standard browser headers');
    riskLevel = riskLevel === 'LOW' ? 'MEDIUM' : riskLevel;
    requiresCaptcha = true;
  }

  // 5. Geographic risk assessment (if available)
  // This would integrate with IP geolocation services
  // For now, we'll check for common VPN/proxy indicators
  const suspiciousIPs = ['127.0.0.1', '::1']; // Add more known suspicious ranges
  if (suspiciousIPs.some(ip => clientIP.includes(ip))) {
    threats.push('Suspicious IP address');
    riskLevel = 'MEDIUM';
  }

  // 6. Endpoint-specific rules
  if (endpoint?.includes('admin')) {
    threats.push('Admin endpoint access');
    riskLevel = 'HIGH';
    requiresCaptcha = true;
  }

  // 7. Multiple high-risk conditions = CRITICAL
  if (threats.length >= 3 && riskLevel === 'HIGH') {
    threats.push('Multiple high-risk indicators detected');
    riskLevel = 'CRITICAL';
    blockRequest = true;
  }

  // Update threat tracking
  threatTracker.set(identifier, {
    ...threatData,
    lastAttempt: now,
    captchaRequired: requiresCaptcha,
    riskScore: calculateRiskScore(threats, threatData.failedAttempts)
  });

  // Critical level triggers immediate blocking
  if (riskLevel === 'CRITICAL' || threatData.riskScore > 90) {
    blockRequest = true;
  }

  return {
    requiresCaptcha,
    riskLevel,
    reasons: threats,
    blockRequest
  };
}

/**
 * Verify CAPTCHA token
 */
export async function verifyCaptcha(
  token: string,
  action?: string,
  remoteIP?: string
): Promise<CaptchaVerificationResult> {
  const config = CAPTCHA_CONFIG[process.env.NODE_ENV || 'development'];
  
  if (!config.secretKey || config.secretKey === 'test-secret') {
    // Development mode - always pass
    if (process.env.NODE_ENV === 'development') {
      console.log('🔧 CAPTCHA verification skipped in development mode');
      return {
        success: true,
        score: 0.9,
        action: action || 'download'
      };
    }
  }

  try {
    let verificationUrl: string;
    let requestBody: string;

    if (config.provider === 'recaptcha') {
      verificationUrl = 'https://www.google.com/recaptcha/api/siteverify';
      requestBody = new URLSearchParams({
        secret: config.secretKey,
        response: token,
        remoteip: remoteIP || ''
      }).toString();
    } else {
      // hCaptcha
      verificationUrl = 'https://hcaptcha.com/siteverify';
      requestBody = new URLSearchParams({
        secret: config.secretKey,
        response: token,
        remoteip: remoteIP || ''
      }).toString();
    }

    const response = await fetch(verificationUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: requestBody,
    });

    const result = await response.json();

    // reCAPTCHA v3 specific validation
    if (config.provider === 'recaptcha' && result.success) {
      const score = result.score || 0;
      if (score < config.threshold) {
        return {
          success: false,
          score,
          action: result.action,
          errors: [`Score ${score} below threshold ${config.threshold}`]
        };
      }
    }

    return {
      success: result.success,
      score: result.score,
      action: result.action,
      errors: result['error-codes'],
      challenge_ts: result.challenge_ts,
      hostname: result.hostname
    };

  } catch (error) {
    console.error('CAPTCHA verification error:', error);
    return {
      success: false,
      errors: ['Verification service unavailable']
    };
  }
}

/**
 * Record failed attempt and update threat tracking
 */
export function recordFailedAttempt(identifier: string, reason?: string): void {
  const current = threatTracker.get(identifier) || {
    failedAttempts: 0,
    lastAttempt: new Date(),
    captchaRequired: false,
    riskScore: 0
  };

  const updated = {
    ...current,
    failedAttempts: current.failedAttempts + 1,
    lastAttempt: new Date(),
    captchaRequired: current.failedAttempts >= 2, // Require CAPTCHA after 3 failures
    riskScore: Math.min(100, current.riskScore + 10)
  };

  threatTracker.set(identifier, updated);

  // Log security event
  console.warn(`🔒 Failed attempt recorded for ${identifier}:`, {
    attempts: updated.failedAttempts,
    reason,
    riskScore: updated.riskScore
  });
}

/**
 * Clear threat data for identifier (on successful authentication)
 */
export function clearThreatData(identifier: string): void {
  threatTracker.delete(identifier);
  console.log(`✅ Threat data cleared for ${identifier}`);
}

/**
 * Get client IP address
 */
function getClientIP(request: NextRequest): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
         request.headers.get('x-real-ip') ||
         request.headers.get('x-client-ip') ||
         request.headers.get('cf-connecting-ip') || // Cloudflare
         '127.0.0.1';
}

/**
 * Calculate risk score based on threat indicators
 */
function calculateRiskScore(threats: string[], failedAttempts: number): number {
  let score = failedAttempts * 5; // 5 points per failed attempt
  
  // Add points for specific threats
  threats.forEach(threat => {
    switch (threat) {
      case 'Suspicious user agent':
        score += 20;
        break;
      case 'High frequency download requests':
        score += 15;
        break;
      case 'Admin endpoint access':
        score += 25;
        break;
      case 'Missing standard browser headers':
        score += 10;
        break;
      case 'Suspicious IP address':
        score += 15;
        break;
      default:
        score += 5;
    }
  });

  return Math.min(100, score);
}

/**
 * Get current threat status for identifier
 */
export function getThreatStatus(identifier: string) {
  return threatTracker.get(identifier) || null;
}

/**
 * Clean up old threat tracking data (run periodically)
 */
export function cleanupThreatData(): void {
  const now = new Date();
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours

  for (const [identifier, data] of Array.from(threatTracker.entries())) {
    const age = now.getTime() - data.lastAttempt.getTime();
    if (age > maxAge) {
      threatTracker.delete(identifier);
    }
  }
}

// Auto-cleanup every hour
if (typeof setInterval !== 'undefined') {
  setInterval(cleanupThreatData, 60 * 60 * 1000);
}

export default {
  assessThreatLevel,
  verifyCaptcha,
  recordFailedAttempt,
  clearThreatData,
  getThreatStatus,
  cleanupThreatData
};
