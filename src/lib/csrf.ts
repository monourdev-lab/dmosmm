import { NextRequest } from 'next/server';
import { generateSecureToken } from './security';

/**
 * CSRF Protection utilities for marketplace APIs
 */

// In-memory CSRF token store (in production, use Redis or database)
const csrfTokens = new Map<string, { token: string; expiresAt: number; used: boolean }>();

/**
 * Generate a CSRF token for a user session
 */
export function generateCsrfToken(sessionId: string): string {
  const token = generateSecureToken(32);
  const expiresAt = Date.now() + (30 * 60 * 1000); // 30 minutes
  
  // Clean up expired tokens
  cleanupExpiredTokens();
  
  // Store the token
  csrfTokens.set(sessionId, {
    token,
    expiresAt,
    used: false
  });
  
  return token;
}

/**
 * Validate CSRF token
 */
export function validateCsrfToken(
  sessionId: string, 
  providedToken: string | null
): boolean {
  if (!providedToken || !sessionId) {
    return false;
  }
  
  const stored = csrfTokens.get(sessionId);
  
  if (!stored) {
    return false;
  }
  
  // Check if token is expired
  if (Date.now() > stored.expiresAt) {
    csrfTokens.delete(sessionId);
    return false;
  }
  
  // Check if token matches and hasn't been used (one-time use)
  if (stored.token === providedToken && !stored.used) {
    // Mark as used
    stored.used = true;
    return true;
  }
  
  return false;
}

/**
 * Clean up expired CSRF tokens
 */
function cleanupExpiredTokens(): void {
  const now = Date.now();
  const entries = Array.from(csrfTokens.entries());
  for (const [sessionId, data] of entries) {
    if (now > data.expiresAt || data.used) {
      csrfTokens.delete(sessionId);
    }
  }
}

/**
 * Middleware to validate CSRF token for state-changing operations
 */
export function validateCsrfMiddleware(request: NextRequest, sessionId: string): boolean {
  const method = request.method?.toLowerCase();
  
  // Only validate CSRF for state-changing operations
  if (!['post', 'put', 'patch', 'delete'].includes(method)) {
    return true;
  }
  
  const csrfToken = request.headers.get('x-csrf-token') || 
                   request.headers.get('csrf-token');
  
  return validateCsrfToken(sessionId, csrfToken);
}

/**
 * Get CSRF token for client-side usage
 */
export function getCsrfTokenForClient(sessionId: string): string | null {
  const stored = csrfTokens.get(sessionId);
  
  if (!stored || Date.now() > stored.expiresAt || stored.used) {
    // Generate new token if none exists or expired
    return generateCsrfToken(sessionId);
  }
  
  return stored.token;
}
