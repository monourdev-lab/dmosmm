/**
 * Download Manager Module
 * Handles file downloads and error management
 */

class DownloadManager {
  constructor(apiClient, uiManager) {
    this.apiClient = apiClient;
    this.uiManager = uiManager;
    this.activeDownloads = new Map();
    this.downloadHistory = [];
    this.maxConcurrentDownloads = 3;
  }

  /**
   * Handle download request from button click
   * @param {Element} button - Button that was clicked
   */
  async handleDownload(button) {
    const buttonId = button.dataset.dmosmmId || this.generateDownloadId();
    
    // Prevent concurrent downloads from same button
    if (this.activeDownloads.has(buttonId)) {
      console.log('🚫 Download already in progress for this button');
      return;
    }

    // Check concurrent download limit
    if (this.activeDownloads.size >= this.maxConcurrentDownloads) {
      this.uiManager.showNotification(
        'Too many downloads in progress. Please wait and try again.',
        'warning'
      );
      return;
    }

    try {
      console.log('🚀 Starting download process...');
      this.uiManager.updateButtonState(button, 'loading');
      
      // Mark as active download
      this.activeDownloads.set(buttonId, {
        button,
        startTime: Date.now(),
        status: 'preparing'
      });

      // Extract asset data from button
      const assetData = this.extractAssetDataFromButton(button);
      console.log('📦 Asset data extracted:', assetData);

      // Validate asset data
      this.validateAssetData(assetData);

      // Update download status
      this.updateDownloadStatus(buttonId, 'requesting');

      // Make API request
      const response = await this.apiClient.downloadAsset(assetData);
      console.log('✅ API request successful:', response);

      // Update download status
      this.updateDownloadStatus(buttonId, 'downloading');

      // Download the file
      await this.downloadFile(response.data.downloadUrl, response.data.fileName);

      // Update download status
      this.updateDownloadStatus(buttonId, 'completed');
      
      // Update UI
      this.uiManager.updateButtonState(button, 'success', 'Downloaded!');
      this.uiManager.showNotification(
        `✅ ${assetData.title || 'File'} downloaded successfully!`,
        'success'
      );

      // Add to history
      this.addToHistory({
        assetId: assetData.assetId,
        site: assetData.site,
        title: assetData.title,
        url: assetData.url,
        downloadTime: new Date().toISOString(),
        success: true
      });

      console.log('🎉 Download completed successfully');

    } catch (error) {
      console.error('❌ Download failed:', error);
      
      this.updateDownloadStatus(buttonId, 'failed');
      this.uiManager.updateButtonState(button, 'error', 'Failed');
      
      // Show user-friendly error message
      const userMessage = this.getUserFriendlyErrorMessage(error);
      this.uiManager.showNotification(`❌ ${userMessage}`, 'error', 6000);

      // Add failed download to history
      this.addToHistory({
        assetId: this.extractAssetDataFromButton(button).assetId,
        site: this.extractAssetDataFromButton(button).site,
        url: window.location.href,
        downloadTime: new Date().toISOString(),
        success: false,
        error: error.message
      });

    } finally {
      // Remove from active downloads
      this.activeDownloads.delete(buttonId);
    }
  }

  /**
   * Extract asset data from button element
   * @param {Element} button - Button element
   * @returns {Object} Asset data
   */
  extractAssetDataFromButton(button) {
    let assetData = button._dmosmmData || {};

    // If button has specific asset ID (from thumbnail), use it
    if (assetData.assetId) {
      console.log('🎯 Using asset ID from button data:', assetData.assetId);
    } else {
      // Extract from current page URL
      const detection = assetData;
      if (detection && detection.config) {
        const extractedId = this.extractAssetIdFromUrl(window.location.href, detection.config);
        assetData.assetId = extractedId;
        console.log('🎯 Extracted asset ID from URL:', extractedId);
      }
    }

    // Get additional data from page
    const pageData = this.extractPageData(assetData.site);
    
    return {
      site: assetData.site,
      siteName: assetData.siteName,
      assetId: assetData.assetId || pageData.assetId,
      title: pageData.title || assetData.title || `Asset ${assetData.assetId}`,
      url: window.location.href,
      pageType: assetData.pageType
    };
  }

  /**
   * Extract asset ID from URL using site config
   * @param {string} url - URL to extract from
   * @param {Object} config - Site configuration
   * @returns {string|null} Extracted asset ID
   */
  extractAssetIdFromUrl(url, config) {
    for (const pattern of config.assetPagePatterns || []) {
      const match = url.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    // Fallback pattern
    const fallbackMatch = url.match(/(\d{6,})/);
    return fallbackMatch ? fallbackMatch[1] : null;
  }

  /**
   * Extract additional data from current page
   * @param {string} site - Site identifier
   * @returns {Object} Page data
   */
  extractPageData(site) {
    const data = {};

    // Try to get title
    const titleSelectors = [
      'h1',
      '[data-testid*="title"]',
      '.asset-title',
      '.resource-title'
    ];

    for (const selector of titleSelectors) {
      const titleEl = document.querySelector(selector);
      if (titleEl && titleEl.textContent.trim()) {
        data.title = titleEl.textContent.trim();
        break;
      }
    }

    // Try to get asset ID from page elements
    const idSelectors = [
      '[data-asset-id]',
      '[data-resource-id]',
      '[data-image-id]'
    ];

    for (const selector of idSelectors) {
      const idEl = document.querySelector(selector);
      if (idEl) {
        const id = idEl.getAttribute(selector.slice(1, -1)); // Remove [ and ]
        if (id && /\d{6,}/.test(id)) {
          data.assetId = id;
          break;
        }
      }
    }

    return data;
  }

  /**
   * Validate asset data before processing
   * @param {Object} assetData - Asset data to validate
   * @throws {Error} Validation error
   */
  validateAssetData(assetData) {
    if (!assetData.site) {
      throw new Error('Could not detect supported site');
    }

    if (!assetData.assetId) {
      throw new Error('Could not extract asset ID from page');
    }

    if (!assetData.url) {
      throw new Error('Page URL is not available');
    }

    // Validate asset ID format
    if (!/^\d{6,}$/.test(assetData.assetId)) {
      throw new Error('Invalid asset ID format');
    }
  }

  /**
   * Update download status in active downloads
   * @param {string} downloadId - Download ID
   * @param {string} status - New status
   */
  updateDownloadStatus(downloadId, status) {
    const download = this.activeDownloads.get(downloadId);
    if (download) {
      download.status = status;
      download.lastUpdate = Date.now();
      console.log(`📊 Download ${downloadId} status: ${status}`);
    }
  }

  /**
   * Download file from URL
   * @param {string} url - Download URL
   * @param {string} filename - Suggested filename
   */
  async downloadFile(url, filename) {
    console.log('📥 Starting file download:', { url, filename });

    try {
      // Fetch the file
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Download failed: HTTP ${response.status} ${response.statusText}`);
      }

      // Get file blob
      const blob = await response.blob();
      
      if (blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }

      console.log(`📦 File downloaded: ${this.formatFileSize(blob.size)}`);

      // Determine final filename
      let finalFilename = filename || this.extractFilenameFromUrl(url) || 'download';
      
      // Add appropriate extension if missing
      if (!this.hasFileExtension(finalFilename)) {
        const extension = this.guessFileExtension(blob.type, url);
        finalFilename += extension;
      }

      console.log('💾 Saving file as:', finalFilename);

      // Create download link
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = finalFilename;
      link.style.display = 'none';

      // Trigger download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Cleanup object URL after a delay
      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
        console.log('🧹 Object URL cleaned up');
      }, 1000);

      console.log('✅ File download completed successfully');

    } catch (error) {
      console.error('❌ File download failed:', error);
      throw new Error(`File download failed: ${error.message}`);
    }
  }

  /**
   * Extract filename from URL
   * @param {string} url - URL to extract filename from
   * @returns {string|null} Extracted filename
   */
  extractFilenameFromUrl(url) {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;
      const segments = pathname.split('/');
      const lastSegment = segments[segments.length - 1];
      
      if (lastSegment && lastSegment.includes('.')) {
        return decodeURIComponent(lastSegment);
      }
    } catch (error) {
      console.warn('⚠️ Could not extract filename from URL:', error);
    }
    
    return null;
  }

  /**
   * Check if filename has file extension
   * @param {string} filename - Filename to check
   * @returns {boolean} True if has extension
   */
  hasFileExtension(filename) {
    return /\.[a-zA-Z0-9]{1,6}$/.test(filename);
  }

  /**
   * Guess file extension based on MIME type or URL
   * @param {string} mimeType - MIME type
   * @param {string} url - Download URL
   * @returns {string} File extension with dot
   */
  guessFileExtension(mimeType, url) {
    // MIME type mapping
    const mimeToExt = {
      'image/jpeg': '.jpg',
      'image/png': '.png',
      'image/gif': '.gif',
      'image/webp': '.webp',
      'image/svg+xml': '.svg',
      'application/pdf': '.pdf',
      'application/zip': '.zip',
      'application/x-photoshop': '.psd',
      'application/postscript': '.eps',
      'application/illustrator': '.ai'
    };

    if (mimeType && mimeToExt[mimeType]) {
      return mimeToExt[mimeType];
    }

    // Try to guess from URL
    const urlLower = url.toLowerCase();
    if (urlLower.includes('psd')) return '.psd';
    if (urlLower.includes('eps')) return '.eps';
    if (urlLower.includes('ai') || urlLower.includes('illustrator')) return '.ai';
    if (urlLower.includes('vector')) return '.eps';
    if (urlLower.includes('png')) return '.png';
    
    // Default to jpg for images
    return '.jpg';
  }

  /**
   * Format file size for display
   * @param {number} bytes - File size in bytes
   * @returns {string} Formatted size
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Get user-friendly error message
   * @param {Error} error - Original error
   * @returns {string} User-friendly message
   */
  getUserFriendlyErrorMessage(error) {
    const message = error.message.toLowerCase();

    if (message.includes('network') || message.includes('fetch')) {
      return 'Network connection failed. Please check your internet connection.';
    }

    if (message.includes('authentication') || message.includes('token')) {
      return 'Authentication failed. Please check your API token.';
    }

    if (message.includes('asset id') || message.includes('extract')) {
      return 'Could not identify the asset to download from this page.';
    }

    if (message.includes('server') || message.includes('500')) {
      return 'Server error occurred. Please try again later.';
    }

    if (message.includes('blocked') || message.includes('ad blocker')) {
      return 'Request blocked by browser. Please disable ad blocker or check browser settings.';
    }

    if (message.includes('timeout')) {
      return 'Request timed out. Please check your connection and try again.';
    }

    // Return the original message if no specific mapping found
    return error.message;
  }

  /**
   * Add download to history
   * @param {Object} downloadRecord - Download record
   */
  addToHistory(downloadRecord) {
    this.downloadHistory.unshift(downloadRecord);
    
    // Keep only last 50 downloads
    if (this.downloadHistory.length > 50) {
      this.downloadHistory = this.downloadHistory.slice(0, 50);
    }

    console.log('📚 Download added to history:', downloadRecord.assetId);
  }

  /**
   * Get download history
   * @returns {Array} Download history
   */
  getDownloadHistory() {
    return [...this.downloadHistory]; // Return copy
  }

  /**
   * Clear download history
   */
  clearHistory() {
    this.downloadHistory = [];
    console.log('🧹 Download history cleared');
  }

  /**
   * Generate unique download ID
   * @returns {string} Unique ID
   */
  generateDownloadId() {
    return `dl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get active downloads status
   * @returns {Object} Active downloads info
   */
  getActiveDownloadsStatus() {
    const downloads = {};
    
    this.activeDownloads.forEach((download, id) => {
      downloads[id] = {
        status: download.status,
        startTime: download.startTime,
        duration: Date.now() - download.startTime
      };
    });

    return downloads;
  }

  /**
   * Cancel all active downloads
   */
  cancelAllDownloads() {
    console.log(`🛑 Cancelling ${this.activeDownloads.size} active downloads`);
    
    this.activeDownloads.forEach((download, id) => {
      if (download.button) {
        this.uiManager.resetButtonState(download.button);
      }
    });

    this.activeDownloads.clear();
    console.log('✅ All downloads cancelled');
  }
}

// Export for use in other modules
window.DownloadManager = DownloadManager;
