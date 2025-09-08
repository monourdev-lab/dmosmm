/**
 * DMOSMM Extension Security Module
 * Provides comprehensive security utilities for safe operation
 */

class DMOSMMSecurity {
  constructor() {
    this.rateLimitMap = new Map();
    this.allowedOrigins = [
      'https://www.shutterstock.com',
      'https://shutterstock.com',
      'https://www.freepik.com',
      'https://freepik.com'
    ];
    this.apiEndpoints = [
      'http://localhost:3000',
      'https://api.dmosmm.com'
    ];
  }

  // Origin verification
  verifyOrigin() {
    const currentOrigin = window.location.origin;
    const isAllowed = this.allowedOrigins.some(origin => 
      currentOrigin === origin || 
      currentOrigin.endsWith('.shutterstock.com') ||
      currentOrigin.endsWith('.freepik.com')
    );
    
    if (!isAllowed) {
      console.error('🚨 Security: Unauthorized origin detected:', currentOrigin);
      return false;
    }
    
    console.log('✅ Security: Origin verified:', currentOrigin);
    return true;
  }

  // Token validation and sanitization
  validateToken(token) {
    if (!token || typeof token !== 'string') {
      return { valid: false, error: 'Token must be a non-empty string' };
    }

    // Trim whitespace
    const trimmed = token.trim();
    
    if (!trimmed) {
      return { valid: false, error: 'Token cannot be empty' };
    }

    if (trimmed.length < 10 || trimmed.length > 300) {
      return { valid: false, error: 'Token length invalid. Should be between 10-300 characters' };
    }

    // Basic security check - just remove the most dangerous characters
    const sanitized = trimmed.replace(/[<>\"'&\s]/g, '');
    
    // Very basic validation - just ensure it's not empty after sanitization
    if (!sanitized || sanitized.length < 5) {
      return { valid: false, error: 'Token appears to be invalid or too short' };
    }

    return { valid: true, sanitized: sanitized };
  }

  // Secure token storage with basic encryption
  async storeTokenSecurely(token) {
    try {
      const validation = this.validateToken(token);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      // Encrypt token securely
      const encrypted = await this.encryptToken(validation.sanitized);
      
      await chrome.storage.local.set({ 
        dmosmm_token_enc: encrypted,
        dmosmm_token_ts: Date.now()
      });
      
      console.log('🔐 Token stored securely');
      return true;
    } catch (error) {
      console.error('🚨 Failed to store token securely:', error.message);
      return false;
    }
  }

  // Retrieve and decrypt token
  async retrieveTokenSecurely() {
    try {
      const result = await chrome.storage.local.get(['dmosmm_token_enc', 'dmosmm_token_ts']);
      
      if (!result.dmosmm_token_enc || !result.dmosmm_token_ts) {
        return null;
      }

      // Check token age (expire after 30 days)
      const tokenAge = Date.now() - result.dmosmm_token_ts;
      if (tokenAge > 30 * 24 * 60 * 60 * 1000) {
        console.log('🕐 Token expired, removing');
        await this.clearStoredToken();
        return null;
      }

      const decrypted = await this.decryptToken(result.dmosmm_token_enc);
      const validation = this.validateToken(decrypted);
      
      if (!validation.valid) {
        console.error('🚨 Stored token validation failed');
        await this.clearStoredToken();
        return null;
      }

      return validation.sanitized;
    } catch (error) {
      console.error('🚨 Failed to retrieve token:', error.message);
      await this.clearStoredToken();
      return null;
    }
  }

  // Clear stored token
  async clearStoredToken() {
    try {
      await chrome.storage.local.remove(['dmosmm_token_enc', 'dmosmm_token_ts']);
      console.log('🗑️ Token cleared from storage');
    } catch (error) {
      console.error('Failed to clear token:', error);
    }
  }

  // Improved encryption using Web Crypto API with fallback
  async encryptToken(token) {
    try {
      // Use Web Crypto API for better security
      const key = await this.getOrCreateEncryptionKey();
      const encoder = new TextEncoder();
      const data = encoder.encode(token);
      
      // Generate random IV
      const iv = crypto.getRandomValues(new Uint8Array(12));
      
      // Encrypt the data
      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        data
      );
      
      // Combine IV and encrypted data
      const combined = new Uint8Array(iv.length + encrypted.byteLength);
      combined.set(iv);
      combined.set(new Uint8Array(encrypted), iv.length);
      
      return btoa(String.fromCharCode(...combined));
    } catch (error) {
      console.warn('Web Crypto API failed, using fallback encryption:', error);
      return this.fallbackEncryptToken(token);
    }
  }

  async decryptToken(encrypted) {
    try {
      const key = await this.getOrCreateEncryptionKey();
      const combined = new Uint8Array([...atob(encrypted)].map(char => char.charCodeAt(0)));
      
      // Extract IV and encrypted data
      const iv = combined.slice(0, 12);
      const encryptedData = combined.slice(12);
      
      // Decrypt
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: iv },
        key,
        encryptedData
      );
      
      const decoder = new TextDecoder();
      return decoder.decode(decrypted);
    } catch (error) {
      console.warn('Web Crypto API decryption failed, using fallback:', error);
      return this.fallbackDecryptToken(encrypted);
    }
  }

  // Get or create encryption key
  async getOrCreateEncryptionKey() {
    try {
      const stored = await chrome.storage.local.get(['dmosmm_encryption_key']);
      
      if (stored.dmosmm_encryption_key) {
        // Import existing key
        const keyData = new Uint8Array([...atob(stored.dmosmm_encryption_key)].map(char => char.charCodeAt(0)));
        return await crypto.subtle.importKey(
          'raw',
          keyData,
          { name: 'AES-GCM' },
          false,
          ['encrypt', 'decrypt']
        );
      } else {
        // Generate new key
        const key = await crypto.subtle.generateKey(
          { name: 'AES-GCM', length: 256 },
          true,
          ['encrypt', 'decrypt']
        );
        
        // Store the key
        const exported = await crypto.subtle.exportKey('raw', key);
        const keyString = btoa(String.fromCharCode(...new Uint8Array(exported)));
        await chrome.storage.local.set({ dmosmm_encryption_key: keyString });
        
        return key;
      }
    } catch (error) {
      console.error('Failed to handle encryption key:', error);
      throw new Error('Encryption key management failed');
    }
  }

  // Fallback simple encryption (for compatibility)
  fallbackEncryptToken(token) {
    const key = 'DMOSMM_SECURE_KEY_2024';
    let encrypted = '';
    for (let i = 0; i < token.length; i++) {
      encrypted += String.fromCharCode(
        token.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      );
    }
    return btoa(encrypted);
  }

  fallbackDecryptToken(encrypted) {
    const key = 'DMOSMM_SECURE_KEY_2024';
    const decoded = atob(encrypted);
    let decrypted = '';
    for (let i = 0; i < decoded.length; i++) {
      decrypted += String.fromCharCode(
        decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      );
    }
    return decrypted;
  }

  // Input sanitization
  sanitizeInput(input, type = 'string') {
    if (input === null || input === undefined) {
      return '';
    }

    let sanitized = String(input);

    switch (type) {
      case 'url':
        // Remove dangerous protocols and characters
        sanitized = sanitized.replace(/[<>\"']/g, '');
        if (!/^https?:\/\//.test(sanitized)) {
          throw new Error('Invalid URL protocol');
        }
        break;
      
      case 'filename':
        // Remove path traversal and dangerous characters but preserve valid filename chars
        sanitized = sanitized.replace(/[<>:"/\\|?*\x00-\x1f]/g, '');
        sanitized = sanitized.replace(/\.\./g, '');
        // Ensure we don't remove all content - keep alphanumeric, spaces, dots, hyphens, underscores
        sanitized = sanitized.replace(/[^a-zA-Z0-9\s._-]/g, '');
        // Add file extension if missing
        if (sanitized && !sanitized.includes('.')) {
          sanitized += '.jpg';
        }
        break;
      
      case 'string':
      default:
        // Remove HTML/script tags and dangerous characters
        sanitized = sanitized.replace(/<[^>]*>/g, '');
        sanitized = sanitized.replace(/[<>\"'&]/g, '');
        break;
    }

    return sanitized.trim().substring(0, 1000); // Limit length
  }

  // Rate limiting
  checkRateLimit(action = 'download', limit = 5, windowMs = 60000) {
    const now = Date.now();
    const key = `${action}_${Math.floor(now / windowMs)}`;
    
    if (!this.rateLimitMap.has(key)) {
      this.rateLimitMap.set(key, 0);
    }

    const count = this.rateLimitMap.get(key) + 1;
    this.rateLimitMap.set(key, count);

    // Clean old entries
    for (const [mapKey] of this.rateLimitMap) {
      if (mapKey.split('_')[1] < Math.floor((now - windowMs) / windowMs)) {
        this.rateLimitMap.delete(mapKey);
      }
    }

    if (count > limit) {
      console.warn(`🚨 Rate limit exceeded for ${action}: ${count}/${limit}`);
      return false;
    }

    console.log(`✅ Rate limit check passed for ${action}: ${count}/${limit}`);
    return true;
  }

  // Secure API request headers
  getSecureHeaders(token) {
    const timestamp = Date.now();
    const nonce = this.generateNonce();
    
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-DMOSMM-Timestamp': timestamp.toString(),
      'X-DMOSMM-Nonce': nonce,
      'X-DMOSMM-Version': '1.0.0',
      'User-Agent': 'DMOSMM-Extension/1.0.0',
      'Origin': window.location.origin
    };
  }

  // Generate cryptographically secure nonce
  generateNonce() {
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }

  // Validate API response
  validateApiResponse(response, data) {
    if (!response || typeof response !== 'object') {
      throw new Error('Invalid response format');
    }

    // Check for required fields
    if (!response.hasOwnProperty('success')) {
      throw new Error('Response missing success field');
    }

    if (response.success && data) {
      if (!data.downloadUrl || typeof data.downloadUrl !== 'string') {
        throw new Error('Invalid download URL in response');
      }

      // Validate download URL
      try {
        const url = new URL(data.downloadUrl);
        if (!['http:', 'https:'].includes(url.protocol)) {
          throw new Error('Invalid download URL protocol');
        }
      } catch (error) {
        throw new Error('Malformed download URL');
      }
    }

    return true;
  }

  // Secure error handling
  handleSecureError(error, context = '') {
    // Don't log sensitive information
    const safeError = {
      message: error.message || 'Unknown error',
      context: this.sanitizeInput(context),
      timestamp: new Date().toISOString()
    };

    // Remove sensitive patterns from error messages
    safeError.message = safeError.message.replace(/token[s]?[:\s=]+[a-zA-Z0-9_]+/gi, 'token: [REDACTED]');
    safeError.message = safeError.message.replace(/key[s]?[:\s=]+[a-zA-Z0-9_]+/gi, 'key: [REDACTED]');
    
    console.error('🚨 Secure Error:', safeError);
    
    // Return user-friendly error message
    if (error.message.includes('token') || error.message.includes('auth')) {
      return 'Authentication failed. Please check your token.';
    } else if (error.message.includes('network') || error.message.includes('fetch')) {
      return 'Network error. Please check your connection.';
    } else if (error.message.includes('rate limit')) {
      return 'Too many requests. Please wait before trying again.';
    }
    
    return 'An error occurred. Please try again later.';
  }

  // Validate image data
  validateImageData(data) {
    const required = ['id', 'url'];
    const sanitized = {};

    for (const field of required) {
      if (!data[field]) {
        throw new Error(`Missing required field: ${field}`);
      }
    }

    // Sanitize each field
    sanitized.id = this.sanitizeInput(data.id).replace(/[^a-zA-Z0-9]/g, '');
    sanitized.url = this.sanitizeInput(data.url, 'url');
    
    if (data.title) {
      sanitized.title = this.sanitizeInput(data.title, 'filename');
    }
    
    if (data.src) {
      sanitized.src = this.sanitizeInput(data.src, 'url');
    }
    
    if (data.alt) {
      sanitized.alt = this.sanitizeInput(data.alt);
    }

    return sanitized;
  }
}

// Export for use in content script
window.DMOSMMSecurity = DMOSMMSecurity;
