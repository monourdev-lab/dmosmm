/**
 * API Client Module
 * Handles secure communication with DMOSMM backend API
 */

class ApiClient {
  constructor() {
    this.endpoints = [
      'http://localhost:3000/api/download',
      'http://127.0.0.1:3000/api/download',
      'http://0.0.0.0:3000/api/download',
      'http://[::1]:3000/api/download',
      'http://local.dmosmm.com:3000/api/download'
    ];
    this.activeEndpoint = this.endpoints[0];
    this.token = null;
    this.maxRetries = 3;
    this.timeout = 30000; // 30 seconds
  }

  /**
   * Initialize the API client
   */
  async initialize() {
    try {
      this.token = await this.getStoredToken();
      console.log('🔑 API client initialized', this.token ? 'with token' : 'without token');
    } catch (error) {
      console.warn('⚠️ Failed to initialize API client:', error);
    }
  }

  /**
   * Get stored authentication token
   * @returns {string|null} Token or null
   */
  async getStoredToken() {
    try {
      const result = await chrome.storage.secure?.get?.(['dmosmm_token']) || 
                     await chrome.storage.local.get(['dmosmm_token']);
      return result.dmosmm_token || null;
    } catch (error) {
      console.error('❌ Failed to get stored token:', error);
      return null;
    }
  }

  /**
   * Store authentication token securely
   * @param {string} token - Token to store
   * @returns {boolean} Success status
   */
  async storeToken(token) {
    try {
      const sanitized = this.sanitizeToken(token);
      if (!sanitized) {
        throw new Error('Invalid token format');
      }

      await (chrome.storage.secure?.set?.({ dmosmm_token: sanitized }) ||
             chrome.storage.local.set({ dmosmm_token: sanitized }));
      
      this.token = sanitized;
      console.log('✅ Token stored successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to store token:', error);
      return false;
    }
  }

  /**
   * Clear stored token
   */
  async clearToken() {
    try {
      await (chrome.storage.secure?.remove?.(['dmosmm_token']) ||
             chrome.storage.local.remove(['dmosmm_token']));
      this.token = null;
      console.log('🗑️ Token cleared');
    } catch (error) {
      console.error('❌ Failed to clear token:', error);
    }
  }

  /**
   * Sanitize and validate token
   * @param {string} token - Raw token
   * @returns {string|null} Sanitized token or null
   */
  sanitizeToken(token) {
    if (!token || typeof token !== 'string') {
      return null;
    }

    const cleaned = token.trim();
    
    // Basic validation - adjust based on your token format
    if (cleaned.length < 10 || cleaned.length > 500) {
      return null;
    }

    // Remove any potential XSS attempts
    if (/<script|javascript:|data:|vbscript:/i.test(cleaned)) {
      return null;
    }

    return cleaned;
  }

  /**
   * Prompt user for authentication token
   * @returns {string|null} Token or null if cancelled
   */
  async promptForToken() {
    try {
      const token = prompt(
        `🔑 DMOSMM Extension - Authentication Required\n\n` +
        `To download files, you need to authenticate:\n\n` +
        `1. Visit: http://localhost:3000/dashboard/settings\n` +
        `2. Generate an Extension Token\n` +
        `3. Copy and paste it below\n\n` +
        `Enter your extension token:`
      );

      if (!token) {
        return null;
      }

      const sanitized = this.sanitizeToken(token);
      if (!sanitized) {
        throw new Error('Invalid token format. Please check and try again.');
      }

      const stored = await this.storeToken(sanitized);
      if (!stored) {
        throw new Error('Failed to store token securely.');
      }

      return sanitized;
    } catch (error) {
      console.error('❌ Token prompt failed:', error);
      throw error;
    }
  }

  /**
   * Get authentication headers
   * @returns {Object} Headers object
   */
  getAuthHeaders() {
    if (!this.token) {
      throw new Error('No authentication token available');
    }

    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.token}`,
      'X-Extension-Version': '2.0.0',
      'User-Agent': 'DMOSMM-Extension/2.0.0'
    };
  }

  /**
   * Make HTTP request with retry logic and endpoint failover
   * @param {string} method - HTTP method
   * @param {Object} data - Request data
   * @returns {Object} Response data
   */
  async makeRequest(method, data) {
    let lastError = null;

    // Try each endpoint
    for (let endpointIndex = 0; endpointIndex < this.endpoints.length; endpointIndex++) {
      const endpoint = this.endpoints[endpointIndex];
      console.log(`🌐 Trying endpoint ${endpointIndex + 1}/${this.endpoints.length}: ${endpoint}`);

      // Retry logic for current endpoint
      for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), this.timeout);

          const response = await fetch(endpoint, {
            method,
            headers: this.getAuthHeaders(),
            body: JSON.stringify(data),
            signal: controller.signal
          });

          clearTimeout(timeoutId);

          // Success - update active endpoint
          if (endpointIndex > 0) {
            console.log(`✅ Switched to working endpoint: ${endpoint}`);
            this.activeEndpoint = endpoint;
          }

          return await this.handleResponse(response);

        } catch (error) {
          lastError = error;
          
          console.warn(`⚠️ Request failed - Endpoint: ${endpoint}, Attempt: ${attempt}/${this.maxRetries}`, error.message);

          // Check for specific error types
          if (error.name === 'AbortError') {
            console.warn('⏱️ Request timeout');
          } else if (error.message.includes('Failed to fetch') || error.message.includes('Load failed')) {
            console.warn('🚫 Network blocked (possibly ad blocker)');
          }

          // Don't retry on auth errors
          if (error.message.includes('401') || error.message.includes('Unauthorized')) {
            throw new Error('Authentication failed. Please check your token.');
          }

          // Wait before retry (exponential backoff)
          if (attempt < this.maxRetries) {
            const delay = Math.min(1000 * Math.pow(2, attempt - 1), 5000);
            console.log(`⏳ Waiting ${delay}ms before retry...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }
    }

    // All endpoints and retries failed
    throw new Error(
      `All API endpoints failed. Last error: ${lastError?.message || 'Unknown error'}. ` +
      `Please ensure the DMOSMM server is running and accessible.`
    );
  }

  /**
   * Handle API response
   * @param {Response} response - Fetch response
   * @returns {Object} Parsed response data
   */
  async handleResponse(response) {
    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
      
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } catch (parseError) {
        // Response body is not JSON, use status text
      }

      if (response.status === 401) {
        // Clear invalid token
        await this.clearToken();
        throw new Error('Authentication failed. Token has been cleared.');
      }

      throw new Error(errorMessage);
    }

    try {
      return await response.json();
    } catch (error) {
      throw new Error('Invalid response format from server');
    }
  }

  /**
   * Download asset from supported site
   * @param {Object} assetData - Asset information
   * @returns {Object} Download response
   */
  async downloadAsset(assetData) {
    // Ensure we have a token
    if (!this.token) {
      console.log('🔑 No token available, prompting user...');
      await this.promptForToken();
    }

    const requestData = {
      url: assetData.url || window.location.href,
      source: assetData.site,
      imageId: assetData.assetId,
      selectedPlan: 'credit', // Default plan
      metadata: {
        title: assetData.title,
        extractedAt: new Date().toISOString(),
        userAgent: navigator.userAgent
      }
    };

    console.log('📤 Sending download request:', requestData);

    try {
      const result = await this.makeRequest('POST', requestData);
      
      if (!result.success) {
        throw new Error(result.message || 'Download request failed');
      }

      console.log('✅ Download request successful:', result);
      return result;

    } catch (error) {
      console.error('❌ Download request failed:', error);
      
      // Handle specific error cases
      if (error.message.includes('Authentication failed')) {
        // Token is invalid, prompt for new one
        console.log('🔄 Token invalid, requesting new token...');
        await this.promptForToken();
        // Recursively retry with new token
        return this.downloadAsset(assetData);
      }

      throw error;
    }
  }

  /**
   * Test API connectivity
   * @returns {boolean} True if API is accessible
   */
  async testConnection() {
    for (const endpoint of this.endpoints) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);

        const response = await fetch(endpoint.replace('/download', '/health'), {
          method: 'GET',
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.ok || response.status === 404) { // 404 is OK if health endpoint doesn't exist
          console.log('✅ API connectivity test passed:', endpoint);
          return true;
        }
      } catch (error) {
        console.warn('⚠️ API connectivity test failed:', endpoint, error.message);
      }
    }

    return false;
  }
}

// Export for use in other modules
window.ApiClient = ApiClient;
