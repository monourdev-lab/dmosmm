import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { validatePassword } from './validation';

const SALT_ROUNDS = 12;
const BCRYPT_MAX_LENGTH = 72; // bcrypt limitation

// Common passwords to check against (add more as needed)
const COMMON_PASSWORDS = [
  'password', '123456', '123456789', 'qwerty', 'abc123', 'password123',
  'admin', 'letmein', 'welcome', '123123', 'password1', 'admin123',
  'root', 'toor', 'pass', '1234', '12345', '1234567890'
];

// Password history to prevent reuse (implement with database)
const passwordHistory = new Map<string, string[]>();

export interface PasswordStrengthResult {
  isValid: boolean;
  score: number; // 0-6 scale
  feedback: string[];
  warnings: string[];
  crackTimeDisplay: string;
  entropy: number;
}

export interface PasswordPolicy {
  minLength: number;
  maxLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  preventCommonPasswords: boolean;
  preventPersonalInfo: boolean;
  preventPasswordReuse: number; // Number of previous passwords to check
  maxSequentialChars: number;
  maxRepeatedChars: number;
}

// Default password policy (can be customized per user type)
export const DEFAULT_PASSWORD_POLICY: PasswordPolicy = {
  minLength: 8,
  maxLength: 128,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true,
  preventCommonPasswords: true,
  preventPersonalInfo: true,
  preventPasswordReuse: 5,
  maxSequentialChars: 3,
  maxRepeatedChars: 3
};

// Admin password policy (more restrictive)
export const ADMIN_PASSWORD_POLICY: PasswordPolicy = {
  ...DEFAULT_PASSWORD_POLICY,
  minLength: 12,
  maxSequentialChars: 2,
  maxRepeatedChars: 2,
  preventPasswordReuse: 10
};

/**
 * Hash password securely with bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }
  
  // Truncate password if too long for bcrypt
  const truncatedPassword = password.length > BCRYPT_MAX_LENGTH 
    ? password.substring(0, BCRYPT_MAX_LENGTH)
    : password;
  
  try {
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    const hash = await bcrypt.hash(truncatedPassword, salt);
    
    // Add additional layer with HMAC for extra security
    const hmacKey = process.env.PASSWORD_HMAC_KEY || process.env.JWT_SECRET || 'fallback-key';
    const hmac = crypto.createHmac('sha256', hmacKey).update(hash).digest('hex');
    
    return `${hash}.${hmac}`;
  } catch (error) {
    throw new Error('Failed to hash password');
  }
}

/**
 * Verify password against hash
 */
export async function verifyPassword(password: string, hashedPassword: string): Promise<boolean> {
  if (!password || !hashedPassword || typeof password !== 'string' || typeof hashedPassword !== 'string') {
    return false;
  }
  
  try {
    // Check if hash includes HMAC
    const parts = hashedPassword.split('.');
    let hash: string;
    let expectedHmac: string | null = null;
    
    if (parts.length === 2) {
      [hash, expectedHmac] = parts;
      
      // Verify HMAC first
      const hmacKey = process.env.PASSWORD_HMAC_KEY || process.env.JWT_SECRET || 'fallback-key';
      const computedHmac = crypto.createHmac('sha256', hmacKey).update(hash).digest('hex');
      
      if (computedHmac !== expectedHmac) {
        return false;
      }
    } else {
      hash = hashedPassword; // Legacy hash without HMAC
    }
    
    // Truncate password if too long for bcrypt
    const truncatedPassword = password.length > BCRYPT_MAX_LENGTH 
      ? password.substring(0, BCRYPT_MAX_LENGTH)
      : password;
    
    return await bcrypt.compare(truncatedPassword, hash);
  } catch (error) {
    console.error('Password verification error:', error);
    return false;
  }
}

/**
 * Comprehensive password strength analysis
 */
export function analyzePasswordStrength(
  password: string, 
  policy: PasswordPolicy = DEFAULT_PASSWORD_POLICY,
  personalInfo?: string[]
): PasswordStrengthResult {
  const feedback: string[] = [];
  const warnings: string[] = [];
  let score = 0;
  
  if (!password) {
    return {
      isValid: false,
      score: 0,
      feedback: ['Password is required'],
      warnings: [],
      crackTimeDisplay: 'instant',
      entropy: 0
    };
  }
  
  // Basic validation using existing function
  const basicValidation = validatePassword(password);
  feedback.push(...basicValidation.errors);
  score = basicValidation.score;
  
  // Advanced policy checks
  if (password.length < policy.minLength) {
    feedback.push(`Password must be at least ${policy.minLength} characters long`);
  } else if (password.length >= policy.minLength) {
    score += 1;
  }
  
  if (password.length > policy.maxLength) {
    feedback.push(`Password must not exceed ${policy.maxLength} characters`);
  }
  
  // Check for sequential characters (abc, 123, etc.)
  if (hasSequentialChars(password, policy.maxSequentialChars)) {
    feedback.push(`Avoid sequences of ${policy.maxSequentialChars}+ consecutive characters`);
    warnings.push('Contains sequential characters');
  }
  
  // Check for repeated characters
  if (hasRepeatedChars(password, policy.maxRepeatedChars)) {
    feedback.push(`Avoid repeating the same character ${policy.maxRepeatedChars}+ times`);
    warnings.push('Contains repeated characters');
  }
  
  // Check against common passwords
  if (policy.preventCommonPasswords && isCommonPassword(password)) {
    feedback.push('This password is commonly used and easily guessed');
    warnings.push('Common password detected');
    score -= 2;
  }
  
  // Check against personal information
  if (policy.preventPersonalInfo && personalInfo && containsPersonalInfo(password, personalInfo)) {
    feedback.push('Password should not contain personal information');
    warnings.push('Contains personal information');
    score -= 1;
  }
  
  // Calculate entropy
  const entropy = calculateEntropy(password);
  
  // Determine crack time
  const crackTime = estimateCrackTime(entropy);
  
  // Bonus points for good practices
  if (password.length >= 16) score += 1;
  if (entropy >= 60) score += 1;
  if (hasUniquePatterns(password)) score += 1;
  
  // Final score adjustment
  score = Math.max(0, Math.min(6, score));
  
  return {
    isValid: feedback.length === 0 && score >= 4,
    score,
    feedback,
    warnings,
    crackTimeDisplay: crackTime,
    entropy
  };
}

/**
 * Check if password has sequential characters
 */
function hasSequentialChars(password: string, maxSequential: number): boolean {
  for (let i = 0; i <= password.length - maxSequential; i++) {
    let isSequential = true;
    let isReverseSequential = true;
    
    for (let j = 1; j < maxSequential; j++) {
      const current = password.charCodeAt(i + j);
      const previous = password.charCodeAt(i + j - 1);
      
      if (current !== previous + 1) {
        isSequential = false;
      }
      if (current !== previous - 1) {
        isReverseSequential = false;
      }
    }
    
    if (isSequential || isReverseSequential) {
      return true;
    }
  }
  
  return false;
}

/**
 * Check if password has repeated characters
 */
function hasRepeatedChars(password: string, maxRepeated: number): boolean {
  for (let i = 0; i <= password.length - maxRepeated; i++) {
    const char = password[i];
    let count = 1;
    
    for (let j = i + 1; j < password.length && password[j] === char; j++) {
      count++;
    }
    
    if (count >= maxRepeated) {
      return true;
    }
  }
  
  return false;
}

/**
 * Check if password is commonly used
 */
function isCommonPassword(password: string): boolean {
  const lowerPassword = password.toLowerCase();
  return COMMON_PASSWORDS.includes(lowerPassword) || 
         COMMON_PASSWORDS.some(common => lowerPassword.includes(common));
}

/**
 * Check if password contains personal information
 */
function containsPersonalInfo(password: string, personalInfo: string[]): boolean {
  const lowerPassword = password.toLowerCase();
  
  return personalInfo.some(info => {
    const lowerInfo = info.toLowerCase();
    return lowerInfo.length >= 3 && lowerPassword.includes(lowerInfo);
  });
}

/**
 * Calculate password entropy
 */
function calculateEntropy(password: string): number {
  let charsetSize = 0;
  
  if (/[a-z]/.test(password)) charsetSize += 26;
  if (/[A-Z]/.test(password)) charsetSize += 26;
  if (/[0-9]/.test(password)) charsetSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) charsetSize += 33; // Approximate special chars
  
  return password.length * Math.log2(charsetSize);
}

/**
 * Estimate time to crack password
 */
function estimateCrackTime(entropy: number): string {
  const guessesPerSecond = 1e9; // Assume 1 billion guesses per second
  const possiblePasswords = Math.pow(2, entropy);
  const averageGuesses = possiblePasswords / 2;
  const seconds = averageGuesses / guessesPerSecond;
  
  if (seconds < 60) return 'Less than a minute';
  if (seconds < 3600) return `${Math.ceil(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.ceil(seconds / 3600)} hours`;
  if (seconds < 2592000) return `${Math.ceil(seconds / 86400)} days`;
  if (seconds < 31536000) return `${Math.ceil(seconds / 2592000)} months`;
  
  const years = seconds / 31536000;
  if (years < 1000000) return `${Math.ceil(years)} years`;
  if (years < 1000000000) return `${Math.ceil(years / 1000000)} million years`;
  
  return 'Billions of years';
}

/**
 * Check for unique patterns in password
 */
function hasUniquePatterns(password: string): boolean {
  // Check for mixed case with numbers and symbols throughout
  const mixedPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^a-zA-Z\d]).+$/;
  if (!mixedPattern.test(password)) return false;
  
  // Check that character types are well distributed
  const quarters = [
    password.slice(0, password.length / 4),
    password.slice(password.length / 4, password.length / 2),
    password.slice(password.length / 2, 3 * password.length / 4),
    password.slice(3 * password.length / 4)
  ];
  
  return quarters.every(quarter => 
    /[a-zA-Z]/.test(quarter) && (/\d/.test(quarter) || /[^a-zA-Z\d]/.test(quarter))
  );
}

/**
 * Check password against history (prevent reuse)
 */
export async function checkPasswordHistory(
  userId: string, 
  newPassword: string, 
  historyLimit: number = 5
): Promise<boolean> {
  const userHistory = passwordHistory.get(userId) || [];
  
  // Check if new password matches any in history
  for (const oldHash of userHistory) {
    if (await verifyPassword(newPassword, oldHash)) {
      return false; // Password found in history
    }
  }
  
  return true; // Password not found in history
}

/**
 * Add password to history
 */
export async function addToPasswordHistory(
  userId: string, 
  hashedPassword: string, 
  historyLimit: number = 5
): Promise<void> {
  let userHistory = passwordHistory.get(userId) || [];
  
  // Add new password to beginning of history
  userHistory.unshift(hashedPassword);
  
  // Limit history size
  if (userHistory.length > historyLimit) {
    userHistory = userHistory.slice(0, historyLimit);
  }
  
  passwordHistory.set(userId, userHistory);
  
  // TODO: Implement database storage for password history
  // await prisma.passwordHistory.create({
  //   data: { userId, passwordHash: hashedPassword }
  // });
}

/**
 * Generate secure temporary password
 */
export function generateTemporaryPassword(length: number = 16): string {
  const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*';
  let password = '';
  
  // Ensure at least one character from each required type
  const requiredChars = [
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ', // uppercase
    'abcdefghijklmnopqrstuvwxyz', // lowercase
    '0123456789',                  // numbers
    '!@#$%^&*'                    // special chars
  ];
  
  // Add one character from each required set
  requiredChars.forEach(set => {
    const randomIndex = crypto.randomInt(0, set.length);
    password += set[randomIndex];
  });
  
  // Fill remaining length with random characters
  for (let i = password.length; i < length; i++) {
    const randomIndex = crypto.randomInt(0, charset.length);
    password += charset[randomIndex];
  }
  
  // Shuffle the password to avoid predictable patterns
  return password.split('').sort(() => crypto.randomInt(0, 3) - 1).join('');
}

/**
 * Generate password reset token
 */
export function generatePasswordResetToken(): {
  token: string;
  hashedToken: string;
  expires: Date;
} {
  const token = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
  const expires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  
  return { token, hashedToken, expires };
}

/**
 * Verify password reset token
 */
export function verifyPasswordResetToken(
  token: string, 
  hashedToken: string, 
  expires: Date
): boolean {
  if (Date.now() > expires.getTime()) {
    return false; // Token expired
  }
  
  const computedHash = crypto.createHash('sha256').update(token).digest('hex');
  return computedHash === hashedToken;
}

/**
 * Password strength indicator for UI
 */
export function getPasswordStrengthIndicator(score: number): {
  level: 'very-weak' | 'weak' | 'fair' | 'good' | 'strong' | 'very-strong';
  color: string;
  percentage: number;
} {
  const indicators = [
    { level: 'very-weak' as const, color: '#ff4757', percentage: 16 },
    { level: 'weak' as const, color: '#ff6b3d', percentage: 32 },
    { level: 'fair' as const, color: '#ffa502', percentage: 48 },
    { level: 'good' as const, color: '#26de81', percentage: 64 },
    { level: 'strong' as const, color: '#2ed573', percentage: 80 },
    { level: 'very-strong' as const, color: '#20bf6b', percentage: 100 }
  ];
  
  const index = Math.max(0, Math.min(score, indicators.length - 1));
  return indicators[index];
}
