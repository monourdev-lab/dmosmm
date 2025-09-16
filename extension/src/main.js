/**
 * DMOSMM Extension - Main Content Script
 * Orchestrates all modules for smart asset downloading
 */

class DMOSMMExtension {
  constructor() {
    this.version = '2.0.0';
    this.isInitialized = false;
    this.modules = {};
    this.mutationObserver = null;
    this.retryAttempts = 0;
    this.maxRetryAttempts = 3;
  }

  /**
   * Initialize the extension
   */
  async initialize() {
    try {
      // Force enable debug mode for troubleshooting
      localStorage.setItem('dmosmm_debug', 'true');
      
      console.log(`🚀 DMOSMM Extension v${this.version} initializing...`);
      console.log('📍 Page URL:', window.location.href);
      console.log('📍 Page title:', document.title);
      console.log('📍 Document ready state:', document.readyState);
      console.log('📍 Available modules check:', {
        SiteDetector: typeof window.SiteDetector,
        ApiClient: typeof window.ApiClient,
        UIManager: typeof window.UIManager,
        DownloadManager: typeof window.DownloadManager
      });

      // Wait for DOM to be ready
      if (document.readyState === 'loading') {
        await this.waitForDOMReady();
      }

      // Load all modules
      await this.loadModules();

      // Initialize modules
      await this.initializeModules();

      // Check if current site is supported
      const detection = this.modules.siteDetector.detectCurrentSite();
      
      if (!detection.isSupported) {
        console.log(`🚫 Site ${detection.siteName} is not supported - extension will not activate`);
        return;
      }

      // Check if current page should have download functionality
      if (!this.modules.siteDetector.shouldInjectDownloadButton()) {
        console.log('🚫 Current page type does not support download injection');
        return;
      }

      // Setup page monitoring
      this.setupPageMonitoring();

      // Inject download buttons
      await this.injectDownloadButtons();

      // Mark as initialized
      this.isInitialized = true;
      
      console.log(`✅ DMOSMM Extension initialized successfully on ${detection.siteName}`);
      
      // Show initialization notification (only in debug mode)
      if (this.isDebugMode()) {
        this.modules.uiManager.showNotification(
          `🚀 DMOSMM Extension ready on ${detection.siteName}`,
          'info',
          2000
        );
      }

    } catch (error) {
      console.error('❌ Extension initialization failed:', error);
      
      // Retry initialization if it failed
      if (this.retryAttempts < this.maxRetryAttempts) {
        this.retryAttempts++;
        console.log(`🔄 Retrying initialization (${this.retryAttempts}/${this.maxRetryAttempts})...`);
        setTimeout(() => this.initialize(), 2000 * this.retryAttempts);
      }
    }
  }

  /**
   * Load all required modules
   */
  async loadModules() {
    console.log('📦 Loading modules...');

    // Check if modules are available (they should be loaded via script tags in manifest)
    const requiredModules = ['SiteDetector', 'ApiClient', 'UIManager', 'DownloadManager'];
    
    for (const moduleName of requiredModules) {
      if (typeof window[moduleName] === 'undefined') {
        throw new Error(`Required module ${moduleName} is not available`);
      }
    }

    // Create module instances
    this.modules.siteDetector = new window.SiteDetector();
    this.modules.apiClient = new window.ApiClient();
    this.modules.uiManager = new window.UIManager(this.modules.siteDetector);
    this.modules.downloadManager = new window.DownloadManager(
      this.modules.apiClient,
      this.modules.uiManager
    );

    console.log('✅ All modules loaded successfully');
  }

  /**
   * Initialize all modules
   */
  async initializeModules() {
    console.log('🔧 Initializing modules...');

    // Initialize API client (loads stored token)
    await this.modules.apiClient.initialize();

    // Test API connectivity in background
    this.testApiConnectivity();

    console.log('✅ All modules initialized');
  }

  /**
   * Test API connectivity in background
   */
  async testApiConnectivity() {
    try {
      const isConnected = await this.modules.apiClient.testConnection();
      
      if (!isConnected) {
        console.warn('⚠️ API server appears to be offline');
        
        if (this.isDebugMode()) {
          this.modules.uiManager.showNotification(
            '⚠️ DMOSMM server appears to be offline. Downloads may not work.',
            'warning',
            5000
          );
        }
      } else {
        console.log('✅ API server is accessible');
      }
    } catch (error) {
      console.warn('⚠️ API connectivity test failed:', error);
    }
  }

  /**
   * Inject download buttons on the current page
   */
  async injectDownloadButtons() {
    console.log('💉 Injecting download buttons...');

    try {
      // Create download buttons
      const buttons = this.modules.uiManager.createDownloadButtons(
        (button) => this.handleDownload(button)
      );

      if (buttons.length > 0) {
        console.log(`✅ Successfully injected ${buttons.length} download button(s)`);
      } else {
        console.log('⚠️ No download buttons could be injected');
        
        // Schedule retry for dynamic content
        this.scheduleRetryInjection();
      }

    } catch (error) {
      console.error('❌ Button injection failed:', error);
    }
  }

  /**
   * Handle download button click
   * @param {Element} button - Clicked button
   */
  async handleDownload(button) {
    console.log('🎯 Download button clicked');

    try {
      await this.modules.downloadManager.handleDownload(button);
    } catch (error) {
      console.error('❌ Download handling failed:', error);
      
      // Show error notification if not already shown by download manager
      if (!error.userNotified) {
        this.modules.uiManager.showNotification(
          '❌ Download failed. Please try again.',
          'error'
        );
      }
    }
  }

  /**
   * Setup page monitoring for dynamic content
   */
  setupPageMonitoring() {
    console.log('👁️ Setting up page monitoring...');

    // Setup mutation observer for dynamic content
    this.mutationObserver = new MutationObserver((mutations) => {
      this.handlePageMutations(mutations);
    });

    // Start observing
    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'id', 'data-testid', 'data-cy']
    });

    // Listen for navigation events
    this.setupNavigationMonitoring();

    console.log('✅ Page monitoring setup complete');
  }

  /**
   * Handle page mutations (dynamic content changes)
   * @param {MutationRecord[]} mutations - DOM mutations
   */
  handlePageMutations(mutations) {
    let shouldReinject = false;
    
    // Debounce rapid mutations
    clearTimeout(this.mutationTimeout);
    this.mutationTimeout = setTimeout(() => {
      
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          // Check for new content that might need buttons
          for (const addedNode of mutation.addedNodes) {
            if (addedNode.nodeType === Node.ELEMENT_NODE) {
              
              // Check if this looks like new search results or asset content
              const hasRelevantContent = 
                addedNode.querySelector?.('img') ||
                addedNode.matches?.('img') ||
                addedNode.querySelector?.('[data-resource-id], [data-asset-id], figure') ||
                addedNode.matches?.('[data-resource-id], [data-asset-id], figure');

              if (hasRelevantContent) {
                shouldReinject = true;
                break;
              }
            }
          }
        }
      }

      if (shouldReinject) {
        console.log('🔄 New content detected, re-injecting buttons...');
        this.injectDownloadButtons();
      }

    }, 500); // 500ms debounce
  }

  /**
   * Setup navigation monitoring for SPA
   */
  setupNavigationMonitoring() {
    let currentUrl = window.location.href;

    // Monitor URL changes (for SPAs)
    const checkUrlChange = () => {
      const newUrl = window.location.href;
      
      if (newUrl !== currentUrl) {
        console.log('🔄 URL changed:', { from: currentUrl, to: newUrl });
        currentUrl = newUrl;
        
        // Clean up existing buttons
        this.modules.uiManager.removeAllButtons();
        
        // Wait a bit for page to stabilize, then re-initialize
        setTimeout(() => {
          if (this.modules.siteDetector.shouldInjectDownloadButton()) {
            this.injectDownloadButtons();
          }
        }, 1000);
      }
    };

    // Listen for popstate (back/forward)
    window.addEventListener('popstate', checkUrlChange);

    // Poll for URL changes (fallback for SPAs that don't trigger popstate)
    setInterval(checkUrlChange, 1000);
  }

  /**
   * Schedule retry injection for dynamic pages
   */
  scheduleRetryInjection() {
    const retryDelays = [1000, 3000, 5000]; // 1s, 3s, 5s
    
    retryDelays.forEach((delay, index) => {
      setTimeout(() => {
        // Only retry if no buttons exist and page should have them
        const existingButtons = document.querySelectorAll('.dmosmm-download-btn, .dmosmm-thumbnail-btn, .dmosmm-floating-btn');
        
        if (existingButtons.length === 0 && this.modules.siteDetector.shouldInjectDownloadButton()) {
          console.log(`🔄 Retry injection attempt ${index + 1}/${retryDelays.length}`);
          this.injectDownloadButtons();
        }
      }, delay);
    });
  }

  /**
   * Wait for DOM to be ready
   * @returns {Promise} Promise that resolves when DOM is ready
   */
  waitForDOMReady() {
    return new Promise((resolve) => {
      if (document.readyState !== 'loading') {
        resolve();
        return;
      }

      const handleReady = () => {
        document.removeEventListener('DOMContentLoaded', handleReady);
        resolve();
      };

      document.addEventListener('DOMContentLoaded', handleReady);
    });
  }

  /**
   * Check if debug mode is enabled
   * @returns {boolean} True if debug mode
   */
  isDebugMode() {
    return localStorage.getItem('dmosmm_debug') === 'true' || 
           new URLSearchParams(window.location.search).has('dmosmm_debug');
  }

  /**
   * Clean up extension resources
   */
  cleanup() {
    console.log('🧹 Cleaning up DMOSMM Extension...');

    // Stop mutation observer
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }

    // Clear timeouts
    clearTimeout(this.mutationTimeout);

    // Cleanup modules
    if (this.modules.uiManager) {
      this.modules.uiManager.cleanup();
    }
    
    if (this.modules.downloadManager) {
      this.modules.downloadManager.cancelAllDownloads();
    }

    this.isInitialized = false;
    console.log('✅ Extension cleanup completed');
  }

  /**
   * Get extension status for debugging
   * @returns {Object} Extension status
   */
  getStatus() {
    return {
      version: this.version,
      isInitialized: this.isInitialized,
      currentSite: this.modules.siteDetector?.detectCurrentSite(),
      activeDownloads: this.modules.downloadManager?.getActiveDownloadsStatus(),
      downloadHistory: this.modules.downloadManager?.getDownloadHistory()?.length || 0
    };
  }
}

// Global extension instance
let dmosmmExtension = null;

// Initialize when script loads
(async function() {
  try {
    // Prevent multiple initializations
    if (window.dmosmmExtensionLoaded) {
      console.log('🚫 DMOSMM Extension already loaded, skipping...');
      return;
    }
    
    window.dmosmmExtensionLoaded = true;

    // Create and initialize extension
    dmosmmExtension = new DMOSMMExtension();
    await dmosmmExtension.initialize();

    // Make extension available globally for debugging
    window.dmosmmExtension = dmosmmExtension;

  } catch (error) {
    console.error('💥 DMOSMM Extension failed to load:', error);
  }
})();

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (dmosmmExtension) {
    dmosmmExtension.cleanup();
  }
});
