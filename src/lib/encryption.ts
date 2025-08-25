import crypto from 'crypto';

/**
 * Data encryption and privacy utilities for DMOSMM application
 * Provides encryption, hashing, and data anonymization functions
 */

// Encryption configuration
const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 16; // 128 bits
const TAG_LENGTH = 16; // 128 bits

/**
 * Generate encryption key from environment variable or create new one
 */
function getEncryptionKey(): Buffer {
  const envKey = process.env.ENCRYPTION_KEY;
  
  if (envKey) {
    // Use provided key (should be base64 encoded)
    return Buffer.from(envKey, 'base64');
  }
  
  // In development, generate a random key (not recommended for production)
  if (process.env.NODE_ENV === 'development') {
    console.warn('⚠️  Using random encryption key. Set ENCRYPTION_KEY environment variable for production.');
    return crypto.randomBytes(KEY_LENGTH);
  }
  
  throw new Error('ENCRYPTION_KEY environment variable is required in production');
}

/**
 * Encrypt sensitive data
 */
export function encryptData(plaintext: string): string {
  try {
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(IV_LENGTH);
    
    const cipher = crypto.createCipher(ALGORITHM, key);
    cipher.setAAD(Buffer.from('dmosmm-auth-data'));
    
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    // Combine iv + authTag + encrypted data
    const combined = iv.toString('hex') + authTag.toString('hex') + encrypted;
    
    return Buffer.from(combined, 'hex').toString('base64');
  } catch (error) {
    console.error('Encryption error:', error);
    throw new Error('Data encryption failed');
  }
}

/**
 * Decrypt sensitive data
 */
export function decryptData(encryptedData: string): string {
  try {
    const key = getEncryptionKey();
    const combined = Buffer.from(encryptedData, 'base64');
    
    // Extract components
    const iv = combined.slice(0, IV_LENGTH);
    const authTag = combined.slice(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
    const encrypted = combined.slice(IV_LENGTH + TAG_LENGTH);
    
    const decipher = crypto.createDecipher(ALGORITHM, key);
    decipher.setAAD(Buffer.from('dmosmm-auth-data'));
    decipher.setAuthTag(authTag);
    
    let decrypted = decipher.update(encrypted, undefined, 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    console.error('Decryption error:', error);
    throw new Error('Data decryption failed');
  }
}

/**
 * Hash sensitive data (one-way)
 */
export function hashData(data: string, salt?: string): string {
  const finalSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(data, finalSalt, 100000, 32, 'sha256');
  
  return finalSalt + ':' + hash.toString('hex');
}

/**
 * Verify hashed data
 */
export function verifyHashedData(data: string, hashedData: string): boolean {
  try {
    const [salt, hash] = hashedData.split(':');
    const verifyHash = crypto.pbkdf2Sync(data, salt, 100000, 32, 'sha256');
    
    return hash === verifyHash.toString('hex');
  } catch (error) {
    return false;
  }
}

/**
 * Generate secure random tokens
 */
export function generateSecureToken(length: number = 32): string {
  return crypto.randomBytes(length).toString('hex');
}

/**
 * Anonymize user data for analytics/logging
 */
export function anonymizeUserData(userData: {
  email?: string;
  name?: string;
  ip?: string;
  userAgent?: string;
}): {
  emailHash?: string;
  nameHash?: string;
  ipHash?: string;
  userAgentHash?: string;
} {
  const anonymized: any = {};
  
  if (userData.email) {
    anonymized.emailHash = hashData(userData.email).substring(0, 16);
  }
  
  if (userData.name) {
    anonymized.nameHash = hashData(userData.name).substring(0, 16);
  }
  
  if (userData.ip) {
    // Hash IP but keep first 2 octets for geolocation
    const ipParts = userData.ip.split('.');
    if (ipParts.length === 4) {
      const partialIp = `${ipParts[0]}.${ipParts[1]}.xxx.xxx`;
      anonymized.ipHash = partialIp;
    } else {
      anonymized.ipHash = hashData(userData.ip).substring(0, 16);
    }
  }
  
  if (userData.userAgent) {
    // Extract browser/OS info without full user agent
    const browserMatch = userData.userAgent.match(/(Chrome|Firefox|Safari|Edge|Opera)\/[\d.]+/);
    const osMatch = userData.userAgent.match(/(Windows|macOS|Linux|iOS|Android)[^)]*\)/);
    
    anonymized.userAgentHash = `${browserMatch?.[0] || 'Unknown'} on ${osMatch?.[0] || 'Unknown'}`;
  }
  
  return anonymized;
}

/**
 * Mask sensitive data for display/logging
 */
export function maskSensitiveData(data: string, type: 'email' | 'phone' | 'credit_card' | 'api_key' = 'email'): string {
  if (!data) return '';
  
  switch (type) {
    case 'email':
      const [username, domain] = data.split('@');
      if (username && domain) {
        const maskedUsername = username.length > 2 
          ? username[0] + '*'.repeat(username.length - 2) + username[username.length - 1]
          : '*'.repeat(username.length);
        return `${maskedUsername}@${domain}`;
      }
      return data;
      
    case 'phone':
      if (data.length > 4) {
        return data.slice(0, 3) + '*'.repeat(data.length - 6) + data.slice(-3);
      }
      return '*'.repeat(data.length);
      
    case 'credit_card':
      if (data.length > 4) {
        return '*'.repeat(data.length - 4) + data.slice(-4);
      }
      return '*'.repeat(data.length);
      
    case 'api_key':
      if (data.length > 8) {
        return data.slice(0, 4) + '*'.repeat(data.length - 8) + data.slice(-4);
      }
      return '*'.repeat(data.length);
      
    default:
      return '*'.repeat(data.length);
  }
}

/**
 * Data retention helper - mark data for deletion
 */
export function scheduleDataDeletion(recordId: string, retentionDays: number = 30): Date {
  const deletionDate = new Date();
  deletionDate.setDate(deletionDate.getDate() + retentionDays);
  return deletionDate;
}

/**
 * GDPR compliance - check if user data should be deleted
 */
export function shouldDeleteUserData(lastActivity: Date, retentionDays: number = 365): boolean {
  const deletionThreshold = new Date();
  deletionThreshold.setDate(deletionThreshold.getDate() - retentionDays);
  
  return lastActivity < deletionThreshold;
}

/**
 * Privacy compliance - anonymize old records
 */
export function anonymizeOldRecords(createdAt: Date, anonymizeAfterDays: number = 90): boolean {
  const anonymizeThreshold = new Date();
  anonymizeThreshold.setDate(anonymizeThreshold.getDate() - anonymizeAfterDays);
  
  return createdAt < anonymizeThreshold;
}

/**
 * Secure data comparison without timing attacks
 */
export function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) {
    return false;
  }
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  
  return result === 0;
}

/**
 * Generate CSRF token
 */
export function generateCSRFToken(): string {
  return crypto.randomBytes(32).toString('base64');
}

/**
 * Validate CSRF token
 */
export function validateCSRFToken(token: string, sessionToken: string): boolean {
  return secureCompare(token, sessionToken);
}

/**
 * Generate API key
 */
export function generateApiKey(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = crypto.randomBytes(16).toString('hex');
  return `dmosmm_${timestamp}_${randomPart}`;
}

/**
 * Validate API key format
 */
export function validateApiKeyFormat(apiKey: string): boolean {
  const pattern = /^dmosmm_[a-z0-9]+_[a-f0-9]{32}$/;
  return pattern.test(apiKey);
}

/**
 * Environment-aware encryption (no-op in development for debugging)
 */
export function debugSafeEncrypt(data: string): string {
  if (process.env.NODE_ENV === 'development' && process.env.DISABLE_ENCRYPTION === 'true') {
    console.warn('⚠️  Encryption disabled in development mode');
    return `DEBUG_PLAIN:${data}`;
  }
  
  return encryptData(data);
}

/**
 * Environment-aware decryption
 */
export function debugSafeDecrypt(encryptedData: string): string {
  if (encryptedData.startsWith('DEBUG_PLAIN:')) {
    return encryptedData.replace('DEBUG_PLAIN:', '');
  }
  
  return decryptData(encryptedData);
}
