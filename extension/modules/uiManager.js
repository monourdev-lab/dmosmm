/**
 * UI Manager Module
 * Handles creation and management of download buttons and notifications
 */

class UIManager {
  constructor(siteDetector) {
    this.siteDetector = siteDetector;
    this.activeButtons = new Map();
    this.notifications = new Set();
  }

  /**
   * Create appropriate download button(s) for current page
   * @param {Function} downloadHandler - Click handler for downloads
   * @returns {Array} Created buttons
   */
  createDownloadButtons(downloadHandler) {
    const detection = this.siteDetector.detectCurrentSite();
    const buttons = [];

    if (!detection.isSupported) {
      console.log('🚫 Site not supported, no buttons created');
      return buttons;
    }

    console.log(`🎨 Creating buttons for ${detection.siteName} (${detection.pageType} page)`);

    switch (detection.pageType) {
      case 'asset':
        buttons.push(this.createAssetPageButton(detection, downloadHandler));
        break;
      case 'search':
        buttons.push(...this.createSearchPageButtons(detection, downloadHandler));
        break;
      default:
        // Create fallback floating button
        buttons.push(this.createFloatingButton(detection, downloadHandler));
        break;
    }

    // Store active buttons for cleanup
    buttons.forEach(button => {
      if (button) {
        const id = this.generateButtonId();
        this.activeButtons.set(id, button);
        button.dataset.dmosmmId = id;
      }
    });

    return buttons.filter(Boolean);
  }

  /**
   * Create download button for asset pages
   * @param {Object} detection - Site detection result
   * @param {Function} downloadHandler - Click handler
   * @returns {Element|null} Created button
   */
  createAssetPageButton(detection, downloadHandler) {
    console.log('🎨 Creating asset page button for:', detection);
    
    // Try to find existing download button to inject next to
    const existingDownloadBtn = this.siteDetector.findElement(detection.site, 'downloadButton');
    
    if (existingDownloadBtn) {
      console.log('🎯 Found existing download button, injecting next to it');
      return this.createInlineButton(existingDownloadBtn, detection, downloadHandler);
    }

    // Try to find asset container
    const assetContainer = this.siteDetector.findElement(detection.site, 'assetContainer');
    if (assetContainer) {
      console.log('🎯 Found asset container, injecting standalone button');
      return this.createStandaloneButton(assetContainer, detection, downloadHandler);
    }

    // Try to find asset image container
    const assetImage = this.siteDetector.findElement(detection.site, 'assetImage');
    if (assetImage?.parentElement) {
      console.log('🎯 Found asset image, injecting in parent container');
      return this.createStandaloneButton(assetImage.parentElement, detection, downloadHandler);
    }

    // Try to find asset title and inject after it
    const assetTitle = this.siteDetector.findElement(detection.site, 'assetTitle');
    if (assetTitle?.parentElement) {
      console.log('🎯 Found asset title, injecting after it');
      return this.createInlineButton(assetTitle, detection, downloadHandler);
    }

    // Try common container selectors
    const commonContainers = [
      'main section:first-of-type',
      'main > div:first-child',
      '[data-testid*="content"]',
      '.content-main',
      '.page-content',
      'article',
      'main'
    ];
    
    for (const selector of commonContainers) {
      const container = document.querySelector(selector);
      if (container) {
        console.log(`🎯 Using fallback container: ${selector}`);
        return this.createStandaloneButton(container, detection, downloadHandler);
      }
    }

    // Last resort: create floating button
    console.warn('⚠️ Could not find suitable injection point, creating floating button');
    return this.createFloatingButton(detection, downloadHandler);
  }

  /**
   * Create download buttons for search/browse pages
   * @param {Object} detection - Site detection result
   * @param {Function} downloadHandler - Click handler
   * @returns {Array} Created buttons
   */
  createSearchPageButtons(detection, downloadHandler) {
    const buttons = [];
    const thumbnails = this.siteDetector.findElements(detection.site, 'thumbnails');

    console.log(`🔍 Found ${thumbnails.length} thumbnails on search page`);

    thumbnails.forEach((thumbnail, index) => {
      // Skip if already has a button
      if (thumbnail.querySelector('.dmosmm-download-btn, .dmosmm-thumbnail-btn')) {
        return;
      }

      // Extract asset ID from thumbnail if possible
      const assetId = this.extractThumbnailAssetId(thumbnail, detection);
      
      const button = this.createThumbnailButton(thumbnail, detection, downloadHandler, assetId);
      if (button) {
        buttons.push(button);
      }
    });

    console.log(`✅ Created ${buttons.length} thumbnail buttons`);
    return buttons;
  }

  /**
   * Extract asset ID from thumbnail element
   * @param {Element} thumbnail - Thumbnail element
   * @param {Object} detection - Site detection result
   * @returns {string|null} Asset ID
   */
  extractThumbnailAssetId(thumbnail, detection) {
    // Check data attributes
    const dataAttribs = ['data-resource-id', 'data-id', 'data-asset-id', 'data-image-id'];
    for (const attr of dataAttribs) {
      const value = thumbnail.getAttribute(attr);
      if (value && /\d{6,}/.test(value)) {
        return value;
      }
    }

    // Check links within thumbnail
    const links = thumbnail.querySelectorAll('a[href]');
    for (const link of links) {
      const assetId = this.siteDetector.extractAssetId(link.href, detection.config);
      if (assetId) {
        return assetId;
      }
    }

    // Check images within thumbnail
    const images = thumbnail.querySelectorAll('img[src]');
    for (const img of images) {
      const match = img.src.match(/(\d{6,})/);
      if (match) {
        return match[1];
      }
    }

    return null;
  }

  /**
   * Create inline button next to existing element
   * @param {Element} targetElement - Element to inject next to
   * @param {Object} detection - Site detection result
   * @param {Function} downloadHandler - Click handler
   * @returns {Element} Created button
   */
  createInlineButton(targetElement, detection, downloadHandler) {
    const button = document.createElement('button');
    button.className = 'dmosmm-download-btn dmosmm-inline';
    button.innerHTML = `<span class="icon">📥</span> DMOSMM Download`;

    // Store detection data
    button._dmosmmData = detection;

    // Add click handler
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      downloadHandler(button);
    });

    // Insert next to target element
    targetElement.parentNode.insertBefore(button, targetElement.nextSibling);

    console.log('✅ Inline button created and injected');
    return button;
  }

  /**
   * Create standalone button in container
   * @param {Element} container - Container element
   * @param {Object} detection - Site detection result
   * @param {Function} downloadHandler - Click handler
   * @returns {Element} Created button
   */
  createStandaloneButton(container, detection, downloadHandler) {
    const button = document.createElement('button');
    button.className = 'dmosmm-download-btn dmosmm-standalone';
    button.innerHTML = `<span class="icon">📥</span> Download with DMOSMM`;

    // Store detection data
    button._dmosmmData = detection;

    // Add click handler
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      downloadHandler(button);
    });

    // Create wrapper for better positioning
    const wrapper = document.createElement('div');
    wrapper.style.cssText = `
      margin: 16px 0;
      display: flex;
      justify-content: flex-start;
      z-index: 9999;
      position: relative;
    `;
    wrapper.appendChild(button);

    container.insertBefore(wrapper, container.firstChild);

    console.log('✅ Standalone button created and injected');
    return button;
  }

  /**
   * Create thumbnail overlay button
   * @param {Element} thumbnail - Thumbnail element
   * @param {Object} detection - Site detection result
   * @param {Function} downloadHandler - Click handler
   * @param {string} assetId - Asset ID for this thumbnail
   * @returns {Element} Created button
   */
  createThumbnailButton(thumbnail, detection, downloadHandler, assetId) {
    const button = document.createElement('button');
    button.className = 'dmosmm-thumbnail-btn';
    button.innerHTML = '📥';
    button.title = 'Download with DMOSMM';

    // Store detection data and asset ID
    button._dmosmmData = { ...detection, assetId };

    // Add click handler
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      downloadHandler(button);
    });

    // Ensure thumbnail has relative positioning
    const thumbnailStyles = window.getComputedStyle(thumbnail);
    if (thumbnailStyles.position === 'static') {
      thumbnail.style.position = 'relative';
    }

    thumbnail.appendChild(button);

    console.log(`✅ Thumbnail button created for asset ${assetId || 'unknown'}`);
    return button;
  }

  /**
   * Create floating action button
   * @param {Object} detection - Site detection result
   * @param {Function} downloadHandler - Click handler
   * @returns {Element} Created button
   */
  createFloatingButton(detection, downloadHandler) {
    // Check if floating button already exists
    if (document.querySelector('.dmosmm-floating-btn')) {
      return null;
    }

    const button = document.createElement('button');
    button.className = 'dmosmm-floating-btn';
    button.innerHTML = '📥';
    button.title = 'Download with DMOSMM';

    // Store detection data
    button._dmosmmData = detection;

    // Add click handler
    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      downloadHandler(button);
    });

    document.body.appendChild(button);

    console.log('✅ Floating button created');
    return button;
  }

  /**
   * Update button state during download process
   * @param {Element} button - Button element
   * @param {string} state - New state: 'loading', 'success', 'error'
   * @param {string} message - Optional message
   */
  updateButtonState(button, state, message) {
    if (!button) return;

    // Remove previous state classes
    button.classList.remove('loading', 'success', 'error');
    button.classList.add(state);

    const icon = button.querySelector('.icon') || button;
    const originalContent = button.dataset.originalContent || button.innerHTML;
    
    if (!button.dataset.originalContent) {
      button.dataset.originalContent = originalContent;
    }

    switch (state) {
      case 'loading':
        button.disabled = true;
        if (button.classList.contains('dmosmm-thumbnail-btn')) {
          icon.innerHTML = '⏳';
        } else {
          button.innerHTML = `<div class="dmosmm-spinner"></div> Downloading...`;
        }
        break;

      case 'success':
        button.disabled = true;
        if (button.classList.contains('dmosmm-thumbnail-btn')) {
          icon.innerHTML = '✅';
        } else {
          button.innerHTML = `<span class="icon">✅</span> ${message || 'Downloaded!'}`;
        }
        
        // Reset after 3 seconds
        setTimeout(() => {
          this.resetButtonState(button);
        }, 3000);
        break;

      case 'error':
        if (button.classList.contains('dmosmm-thumbnail-btn')) {
          icon.innerHTML = '❌';
        } else {
          button.innerHTML = `<span class="icon">❌</span> ${message || 'Error'}`;
        }
        
        // Reset after 5 seconds
        setTimeout(() => {
          this.resetButtonState(button);
        }, 5000);
        break;

      default:
        this.resetButtonState(button);
        break;
    }
  }

  /**
   * Reset button to original state
   * @param {Element} button - Button element
   */
  resetButtonState(button) {
    if (!button) return;

    button.disabled = false;
    button.classList.remove('loading', 'success', 'error');
    
    if (button.dataset.originalContent) {
      button.innerHTML = button.dataset.originalContent;
    }
  }

  /**
   * Show notification to user
   * @param {string} message - Notification message
   * @param {string} type - Notification type: 'info', 'success', 'warning', 'error'
   * @param {number} duration - Duration in milliseconds
   */
  showNotification(message, type = 'info', duration = 4000) {
    // Remove existing notifications of same type
    document.querySelectorAll(`.dmosmm-notification.${type}`).forEach(n => n.remove());

    const notification = document.createElement('div');
    notification.className = `dmosmm-notification ${type}`;
    notification.textContent = message;

    document.body.appendChild(notification);
    this.notifications.add(notification);

    // Auto remove after duration
    setTimeout(() => {
      if (notification.parentNode) {
        notification.remove();
        this.notifications.delete(notification);
      }
    }, duration);

    console.log(`📢 Notification (${type}):`, message);
  }

  /**
   * Remove all buttons created by this extension
   */
  removeAllButtons() {
    // Remove tracked buttons
    this.activeButtons.forEach((button, id) => {
      if (button.parentNode) {
        button.parentNode.removeChild(button);
      }
    });
    this.activeButtons.clear();

    // Remove any remaining buttons (cleanup)
    document.querySelectorAll('.dmosmm-download-btn, .dmosmm-thumbnail-btn, .dmosmm-floating-btn')
      .forEach(button => button.remove());

    console.log('🧹 All download buttons removed');
  }

  /**
   * Remove all notifications
   */
  removeAllNotifications() {
    this.notifications.forEach(notification => {
      if (notification.parentNode) {
        notification.remove();
      }
    });
    this.notifications.clear();
  }

  /**
   * Generate unique button ID
   * @returns {string} Unique ID
   */
  generateButtonId() {
    return `dmosmm-btn-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Clean up all UI elements
   */
  cleanup() {
    this.removeAllButtons();
    this.removeAllNotifications();
    console.log('🧹 UI Manager cleanup completed');
  }
}

// Export for use in other modules
window.UIManager = UIManager;
