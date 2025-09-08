console.log(
  '🚀 DMOSMM Download Button Extension loaded on:',
  window.location.href
);

class ShutterstockDownloader {
  constructor() {
    console.log('🛑 ShutterstockDownloader constructor called');
    
    // Check if security class is loaded
    if (typeof DMOSMMSecurity === 'undefined') {
      console.error('🚨 CRITICAL: DMOSMMSecurity class not found!');
      return;
    }
    console.log('✅ DMOSMMSecurity class is available');
    
    this.apiUrl = 'http://localhost:3000/api/download';
    this.token = null;
    this.security = new DMOSMMSecurity();
    this.currentSite = this.detectSite();
    
    console.log('🛑 About to call init()...');
    this.init();
  }

  detectSite() {
    const hostname = window.location.hostname;

    if (hostname.includes('shutterstock.com')) {
      return 'shutterstock';
    }

    return 'unknown';
  }

  isValidPageForInjection() {
    const url = window.location.href;
    const pathname = window.location.pathname;
    const hostname = window.location.hostname;

    console.log('🔍 Checking page validity for injection...');
    console.log('URL:', url);
    console.log('Pathname:', pathname);
    console.log('Hostname:', hostname);
    console.log('Current Site:', this.currentSite);

    // Only allow Shutterstock pages
    if (this.currentSite !== 'shutterstock') {
      console.log('🚫 Not a Shutterstock page - blocking injection');
      return false;
    }

    // Check if this is a valid Shutterstock page type for button injection
    const isValidShutterstockPage = this.isValidShutterstockPage(url, pathname);
    
    if (!isValidShutterstockPage) {
      console.log('🚫 Not a valid Shutterstock asset page - blocking injection');
      return false;
    }

    console.log('✅ Valid Shutterstock asset page detected - allowing injection');
    return true;
  }

  isValidShutterstockPage(url, pathname) {
    console.log('🔍 Checking if this is a valid Shutterstock asset page...');
    
    // Block homepage and search pages
    if (pathname === '/' || pathname === '' || pathname === '/home') {
      console.log('❌ Homepage detected - blocking');
      return false;
    }
    
    // Block search pages
    if (pathname.includes('/search') || pathname.includes('/browse') || url.includes('?searchterm=')) {
      console.log('❌ Search/browse page detected - blocking');
      return false;
    }
    
    // Block category/collection pages
    if (pathname.includes('/category') || pathname.includes('/collection') || pathname.includes('/categories')) {
      console.log('❌ Category/collection page detected - blocking');
      return false;
    }
    
    // Block user profile pages
    if (pathname.includes('/user/') || pathname.includes('/contributor/')) {
      console.log('❌ User/contributor page detected - blocking');
      return false;
    }
    
    // Block account/settings pages
    if (pathname.includes('/account') || pathname.includes('/settings') || pathname.includes('/dashboard')) {
      console.log('❌ Account/settings page detected - blocking');
      return false;
    }
    
    // Valid patterns for asset detail pages
    const validPatterns = [
      /\/image-[^/]*-\d+/,           // /image-something-123456
      /\/photo[\/-]\d+/,             // /photo/123456 or /photo-123456
      /\/vector[\/-]\d+/,            // /vector/123456 or /vector-123456
      /\/illustration[\/-]\d+/,      // /illustration/123456
      /\/video[\/-]\d+/,             // /video/123456
      /\/asset[\/-]\d+/,             // /asset/123456
      /\/[^/]*\d{6,}/                // Any path with 6+ digits
    ];
    
    // Check if URL matches any valid pattern
    for (const pattern of validPatterns) {
      if (pattern.test(pathname) || pattern.test(url)) {
        console.log('✅ Valid asset page pattern matched:', pattern);
        return true;
      }
    }
    
    // Additional validation: Check if page contains asset ID in the content
    const hasAssetId = this.pageContainsAssetId();
    if (hasAssetId) {
      console.log('✅ Page contains asset ID - allowing injection');
      return true;
    }
    
    console.log('❌ No valid asset page patterns found');
    return false;
  }
  
  pageContainsAssetId() {
    // Check if the page contains elements that indicate it's an asset detail page
    const assetIndicators = [
      // Asset ID display
      document.querySelector('[class*="asset-id"], [data-asset-id], [class*="image-id"]'),
      
      // Download/license buttons (not in navigation)
      Array.from(document.querySelectorAll('button')).find(btn => 
        btn.textContent?.toLowerCase().includes('download') && 
        btn.getBoundingClientRect().top > 200 && // Not in navigation
        !btn.closest('header, nav, [class*="header"], [class*="nav"]')
      ),
      
      // Asset details/metadata sections
      document.querySelector('[class*="asset-detail"], [class*="image-detail"], [class*="metadata"]'),
      
      // Pricing/license information
      document.querySelector('[class*="pricing"], [class*="license-info"], [class*="purchase"]')
    ];
    
    const foundIndicators = assetIndicators.filter(indicator => indicator !== null && indicator !== undefined);
    console.log('🔍 Found asset indicators:', foundIndicators.length);
    
    return foundIndicators.length > 0;
  }

  detectFileType(url) {
    // Detect file type from Shutterstock URL patterns
    if (url.includes('shutterstock.com')) {
      // Check page content for file type hints
      const bodyText = document.body.textContent.toLowerCase();
      if (bodyText.includes('vector') || bodyText.includes('eps')) {
        return 'eps';
      } else if (
        bodyText.includes('ai file') ||
        bodyText.includes('illustrator')
      ) {
        return 'ai';
      }
      // Shutterstock is mostly photos
      return 'jpg';
    }

    // Default to jpg for any other case
    return 'jpg';
  }

  async init() {
    console.log('🛑 DMOSMM INIT STARTED - Extension is running!');
    console.log('🌍 Site Detection:', {
      hostname: window.location.hostname,
      href: window.location.href,
      pathname: window.location.pathname,
      currentSite: this.currentSite
    });

    // Security check: Verify we're on allowed origin
    if (!this.security.verifyOrigin()) {
      console.error('🚨 Security: Extension blocked on unauthorized origin');
      return;
    }

    // Check if this is a valid page type for injection
    if (!this.isValidPageForInjection()) {
      console.log('🚫 Skipping injection - not a valid page type');
      return;
    }

    // Get stored token securely
    try {
      this.token = await this.security.retrieveTokenSecurely();
      if (this.token) {
        console.log('✅ Token loaded securely from storage');
      } else {
        console.log('No valid stored token found');
      }
    } catch (e) {
      console.log('Error loading token:', e);
    }

    // Inject buttons with auto-retry mechanism
    this.injectButtonsWithRetry();

    // Watch for page changes
    this.watchForChanges();
  }

  async injectButtonsWithRetry(retryCount = 0, maxRetries = 3) {
    console.log(`💬 Injecting download buttons... (attempt ${retryCount + 1}/${maxRetries + 1})`);

    // Remove existing buttons
    document.querySelectorAll('.dmosmm-btn, [class*="dmosmm"]').forEach((btn) => btn.remove());

    // Try to inject
    const injected = this.findAndInject();

    // If injection failed and we have retries left, wait and try again
    if (!injected && retryCount < maxRetries) {
      const delay = Math.min(1000 * Math.pow(2, retryCount), 5000); // Exponential backoff, max 5s
      console.log(`⚠️ Button injection failed, retrying in ${delay}ms...`);
      
      setTimeout(() => {
        this.injectButtonsWithRetry(retryCount + 1, maxRetries);
      }, delay);
    } else if (!injected) {
      console.log('❌ All injection attempts failed, creating floating button as final fallback');
      this.createFloatingButton();
    }
  }

  injectButtons() {
    console.log('💬 Injecting download buttons (legacy method)...');
    
    // Use the new retry method for better reliability
    this.injectButtonsWithRetry();
  }

  findAndInject() {
    // Only inject if we haven't already
    if (document.querySelector('.dmosmm-btn')) {
      console.log('✅ Button already exists');
      return true;
    }

    console.log('🎯 Injecting for site:', this.currentSite);
    console.log('🔍 Page info:', {
      url: window.location.href,
      hostname: window.location.hostname,
      pathname: window.location.pathname,
      title: document.title
    });

    let injected = false;

    if (this.currentSite === 'shutterstock') {
      console.log('🛑 ATTEMPTING SHUTTERSTOCK INJECTION');
      injected = this.injectForShutterstock();
      console.log('🛑 SHUTTERSTOCK INJECTION RESULT:', injected);
    } else {
      console.log('🛑 NON-SHUTTERSTOCK SITE - SKIPPING');
      return false;
    }

    // Fallback injection if site-specific injection failed
    if (!injected) {
      console.log('🛑 TRYING FALLBACK INJECTION');
      this.fallbackInject();
      // Check if fallback succeeded
      injected = document.querySelector('.dmosmm-btn') !== null;
    }

    return injected;
  }

  injectForShutterstock() {
    console.log('🔍 Looking for Shutterstock injection points...');

    // Enhanced selectors for modern Shutterstock UI
    const selectors = [
      // Primary action container selectors (2024 Shutterstock)
      '[data-automation-id="asset-actions"]',
      '[data-testid="asset-actions"]',
      '[data-testid="asset-detail-actions"]',
      '[data-testid="download-section"]',
      '[data-automation-id="download-section"]',
      
      // Action button containers
      '.asset-actions',
      '[class*="asset-actions"]',
      '[class*="assetActions"]',
      '[class*="asset-detail-actions"]',
      '[class*="download-actions"]',
      
      // Sidebar and layout containers
      '[class*="sidebar"]',
      '[class*="rightSidebar"]',
      '[class*="asset-sidebar"]',
      '[class*="detail-sidebar"]',
      
      // Legacy selectors
      '.mui-1u1dgkq-assetDetailsActionContainers',
      '[class*="assetDetailsActionContainers"]',
      '[class*="actionContainer"]',
      
      // General action areas
      '[class*="download-area"]',
      '[class*="button-container"]',
      '[class*="action-buttons"]',
      '[class*="purchase-options"]',
      '[class*="licensing-options"]'
    ];

    // Try intelligent placement based on button detection
    const placementResult = this.findOptimalPlacement();
    if (placementResult.success) {
      return true;
    }

    // Fallback to container-based injection
    for (const selector of selectors) {
      const container = document.querySelector(selector);
      if (container) {
        this.createModernButton(container, 'container');
        console.log('✅ Shutterstock button injected in:', selector);
        return true;
      }
    }

    console.log('⚠️ No Shutterstock injection point found');
    return false;
  }


  fallbackInject() {
    console.log('🔄 Using fallback injection methods for Shutterstock...');

    // BRUTE FORCE METHOD: Just find ANY download button and inject next to it
    console.log('🚨 BRUTE FORCE: Looking for ANY download button...');
    const anyDownloadBtn = Array.from(document.querySelectorAll('*')).find(
      (el) => {
        const text = el.textContent || '';
        return text.toLowerCase().trim() === 'download' && 
               el.tagName === 'BUTTON' &&
               !text.toLowerCase().includes('dmosmm');
      }
    );

    if (anyDownloadBtn) {
      console.log('🚨 BRUTE FORCE: Found download button!', anyDownloadBtn);
      this.createShutterstockButtonBelow(anyDownloadBtn);
      return;
    }

    // Try to find any button container first
    const buttonContainers = [
      'header',
      '.header',
      '[class*="header"]',
      'main',
      '.main',
      '[class*="main"]',
      '.content',
      '[class*="content"]',
      'body',
    ];

    // General fallback: Look for Save/Try/Download buttons area
    const buttonSelectors = [
      'save',
      'download',
      'try',
      'premium',
      'buy',
      'free',
    ];

    for (const selector of buttonSelectors) {
      const btn = Array.from(
        document.querySelectorAll('button, .btn, [class*="btn"]')
      ).find(
        (btn) =>
          btn.textContent && btn.textContent.toLowerCase().includes(selector)
      );

      if (btn) {
        const container = btn.parentElement;
        this.createButton(container);
        console.log('✅ Fallback button injected near:', selector);
        return;
      }
    }

    // Try to inject in any suitable container
    for (const containerSelector of buttonContainers) {
      const container = document.querySelector(containerSelector);
      if (container) {
        this.createButton(container);
        console.log('✅ Fallback button injected in:', containerSelector);
        return;
      }
    }

    // Last resort: create floating button
    console.log('🔄 All injection methods failed - creating floating button');
    this.createFloatingButton();
  }

  findOptimalPlacement() {
    console.log('🎯 Finding optimal button placement...');

    // Strategy 1: Find the right sidebar download area specifically
    const rightSidebarDownload = this.findRightSidebarDownloadArea();
    if (rightSidebarDownload.container) {
      if (rightSidebarDownload.downloadButton) {
        // Place below the download button in sidebar
        this.createModernButton(rightSidebarDownload.container, 'below-download', rightSidebarDownload.downloadButton);
        console.log('✅ Button placed below Download button in right sidebar');
      } else {
        // Place in the sidebar container
        this.createModernButton(rightSidebarDownload.container, 'container');
        console.log('✅ Button placed in right sidebar container');
      }
      return { success: true, method: 'right-sidebar' };
    }

    // Strategy 2: Find asset details/pricing section (avoid navigation)
    const assetDetailsSection = document.querySelector(
      '[class*="asset-detail"], [class*="asset-info"], [class*="image-details"], [data-testid*="asset-detail"]'
    );
    if (assetDetailsSection) {
      this.createModernButton(assetDetailsSection, 'container');
      console.log('✅ Button placed in asset details section');
      return { success: true, method: 'asset-details' };
    }

    // Strategy 3: Find pricing/license section (avoid navigation)
    const pricingSection = document.querySelector(
      '[class*="pricing"]:not([class*="nav"]):not(header *), [class*="license"]:not([class*="nav"]):not(header *), [data-testid*="pricing"]'
    );
    if (pricingSection) {
      this.createModernButton(pricingSection, 'container');
      console.log('✅ Button placed in pricing section');
      return { success: true, method: 'pricing-section' };
    }

    return { success: false };
  }

  findRightSidebarDownloadArea() {
    console.log('🔍 Looking for right sidebar download area...');
    
    // First, find the main download button (red button in the image)
    const downloadButton = this.findSpecificDownloadButton();
    
    if (downloadButton) {
      console.log('🎯 Found main download button:', downloadButton.textContent);
      
      // Find its container - should be in the right sidebar
      let container = downloadButton.parentElement;
      let depth = 0;
      
      // Walk up the DOM to find a suitable container that's clearly in the sidebar
      while (container && depth < 10) {
        const containerClass = container.className || '';
        const containerRect = container.getBoundingClientRect();
        
        // Check if this looks like a sidebar container
        if (
          (containerClass.includes('sidebar') || 
           containerClass.includes('right') ||
           containerClass.includes('aside') ||
           containerClass.includes('detail') ||
           containerRect.left > window.innerWidth * 0.6) && // Right side of screen
          container !== document.body &&
          container !== document.documentElement
        ) {
          console.log('🎯 Found suitable sidebar container at depth', depth, ':', containerClass);
          return { container, downloadButton };
        }
        
        container = container.parentElement;
        depth++;
      }
      
      // If we found a download button but no clear sidebar, use its immediate parent
      if (downloadButton.parentElement) {
        console.log('🎯 Using download button parent as container');
        return { container: downloadButton.parentElement, downloadButton };
      }
    }
    
    // Alternative: Look for sidebar by layout position
    const rightSideElements = Array.from(document.querySelectorAll('*')).filter(el => {
      const rect = el.getBoundingClientRect();
      return rect.left > window.innerWidth * 0.6 && 
             rect.width > 200 && 
             rect.height > 300 &&
             (el.className.includes('sidebar') || 
              el.className.includes('aside') ||
              el.className.includes('detail'));
    });
    
    if (rightSideElements.length > 0) {
      console.log('🎯 Found right-side element by position:', rightSideElements[0]);
      return { container: rightSideElements[0], downloadButton: null };
    }
    
    console.log('❌ No right sidebar download area found');
    return { container: null, downloadButton: null };
  }

  findSpecificDownloadButton() {
    // Look for the main download button, but exclude navigation buttons
    const buttons = Array.from(document.querySelectorAll('button, [role="button"]'));
    
    return buttons.find(btn => {
      const text = btn.textContent?.toLowerCase() || '';
      const rect = btn.getBoundingClientRect();
      
      // Skip if it's our button
      if (text.includes('dmosmm') || btn.classList.contains('dmosmm-btn')) {
        return false;
      }
      
      // Skip if it's in the navigation area (top of page)
      if (rect.top < 200) {
        console.log('⚠️ Skipping navigation download button:', text);
        return false;
      }
      
      // Skip if it's in the header
      if (btn.closest('header, nav, [class*="header"], [class*="nav"]')) {
        console.log('⚠️ Skipping header/nav download button:', text);
        return false;
      }
      
      // Look for main download button (usually red, in sidebar)
      return text.includes('download') && 
             (rect.right > window.innerWidth * 0.6 || // Right side of screen
              btn.style.background?.includes('red') ||
              btn.className.includes('primary') ||
              btn.className.includes('download'));
    });
  }

  findTargetButton(keywords) {
    const buttons = Array.from(document.querySelectorAll('button, [role="button"], .btn'));
    
    return buttons.find(btn => {
      const text = btn.textContent?.toLowerCase() || '';
      const ariaLabel = btn.getAttribute('aria-label')?.toLowerCase() || '';
      const title = btn.getAttribute('title')?.toLowerCase() || '';
      
      // Skip if it's already our button
      if (text.includes('dmosmm') || btn.classList.contains('dmosmm-btn')) {
        return false;
      }
      
      // Check if any keyword matches
      return keywords.some(keyword => 
        text.includes(keyword) || ariaLabel.includes(keyword) || title.includes(keyword)
      );
    });
  }

  createModernButton(container, placement = 'container', targetButton = null) {
    // Remove existing DMOSMM buttons
    document.querySelectorAll('.dmosmm-btn, [class*="dmosmm"]').forEach(btn => btn.remove());

    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-modern';
    btn.innerHTML = '<span class="dmosmm-icon">📥</span><span class="dmosmm-text">تحميل DMOSMM</span><span class="dmosmm-preview"></span>';
    
    // Base modern styling
    const baseStyles = `
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 12px !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px !important;
      box-shadow: 0 4px 16px rgba(255, 107, 53, 0.25), 0 2px 4px rgba(0, 0, 0, 0.1) !important;
      text-decoration: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
      position: relative !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      text-transform: none !important;
      line-height: 1.4 !important;
      box-sizing: border-box !important;
      overflow: hidden !important;
      white-space: nowrap !important;
    `;

    if (placement === 'next-to' && targetButton) {
      // Match target button dimensions and style
      const targetStyles = window.getComputedStyle(targetButton);
      btn.style.cssText = baseStyles + `
        padding: ${targetStyles.padding} !important;
        height: ${targetStyles.height} !important;
        margin-left: 12px !important;
        vertical-align: top !important;
      `;
      
      // Insert next to target
      targetButton.parentNode.insertBefore(btn, targetButton.nextSibling);
    } else if (placement === 'below-download' && targetButton) {
      // Style to match download button but placed below
      const targetStyles = window.getComputedStyle(targetButton);
      btn.style.cssText = baseStyles + `
        padding: ${targetStyles.padding} !important;
        width: ${targetStyles.width} !important;
        height: ${targetStyles.height} !important;
        margin: 12px 0 0 0 !important;
        font-size: ${targetStyles.fontSize} !important;
        border-radius: ${targetStyles.borderRadius} !important;
      `;
      
      // Create a wrapper for clean insertion
      const wrapper = document.createElement('div');
      wrapper.className = 'dmosmm-below-download-wrapper';
      wrapper.style.cssText = `
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        display: block !important;
      `;
      wrapper.appendChild(btn);
      
      // Insert wrapper after the download button's parent
      const downloadParent = targetButton.parentElement;
      if (downloadParent && downloadParent.parentElement) {
        downloadParent.parentElement.insertBefore(wrapper, downloadParent.nextSibling);
      } else {
        container.appendChild(wrapper);
      }
    } else {
      // Container placement with full width
      btn.style.cssText = baseStyles + `
        padding: 16px 24px !important;
        width: 100% !important;
        max-width: 280px !important;
        height: 56px !important;
        margin: 16px auto !important;
      `;
      
      container.appendChild(btn);
    }

    // Hover effects will be handled in the onclick assignment

    // Add enhanced click handler with preview
    btn.onclick = () => this.handleEnhancedDownload(btn);
    
    // Add hover handler for file preview
    btn.addEventListener('mouseenter', () => {
      btn.style.transform = 'translateY(-2px) scale(1.02)';
      btn.style.boxShadow = '0 8px 24px rgba(255, 107, 53, 0.4), 0 4px 8px rgba(0, 0, 0, 0.15)';
      this.showFilePreview(btn);
    });
    
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = 'translateY(0) scale(1)';
      btn.style.boxShadow = '0 4px 16px rgba(255, 107, 53, 0.25), 0 2px 4px rgba(0, 0, 0, 0.1)';
      this.hideFilePreview(btn);
    });

    console.log('✅ Enhanced modern button created with placement:', placement);
    
    // Start monitoring button persistence
    this.monitorButtonPersistence(btn);
  }

  createButton(container) {
    // Legacy method - redirect to modern button
    this.createModernButton(container, 'container');
  }

  createButtonNextTo(targetButton) {
    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-shutterstock-inline';
    btn.innerHTML = '📥 تحميل DMOSMM';

    // Style the button to match the target button
    const targetStyles = window.getComputedStyle(targetButton);
    btn.style.cssText = `
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: ${targetStyles.borderRadius} !important;
      padding: ${targetStyles.padding} !important;
      font-size: ${targetStyles.fontSize} !important;
      font-weight: ${targetStyles.fontWeight} !important;
      cursor: pointer !important;
      transition: all 0.3s ease !important;
      margin-left: 8px !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 6px !important;
      height: ${targetStyles.height} !important;
      box-shadow: 0 2px 8px rgba(255, 107, 53, 0.25) !important;
      text-decoration: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
      position: relative !important;
      vertical-align: top !important;
    `;

    // Add hover effects
    btn.onmouseover = () => {
      btn.style.transform = 'translateY(-1px)';
      btn.style.boxShadow = '0 4px 12px rgba(255, 107, 53, 0.4)';
    };

    btn.onmouseout = () => {
      btn.style.transform = 'translateY(0)';
      btn.style.boxShadow = '0 2px 8px rgba(255, 107, 53, 0.25)';
    };

    btn.onclick = () => this.handleEnhancedDownload(btn);

    // Insert the button right after the target button
    targetButton.parentNode.insertBefore(btn, targetButton.nextSibling);
    console.log('✅ DMOSMM button inserted next to target button');
  }

  createShutterstockButtonAboveImage(imageContainer) {
    console.log('🎯 Creating DMOSMM button ABOVE the image container:', imageContainer);
    
    // Remove any existing DMOSMM buttons
    document.querySelectorAll('[class*="dmosmm"]').forEach(el => el.remove());
    
    // Create the DMOSMM button
    const btn = document.createElement('button');
    btn.className = 'dmosmm-above-image-btn';
    btn.innerHTML = '📥 تحميل DMOSMM';
    
    // Style the button to be prominent but fit above the image
    btn.style.cssText = `
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 12px !important;
      padding: 16px 24px !important;
      font-size: 16px !important;
      font-weight: 700 !important;
      cursor: pointer !important;
      transition: all 0.3s ease !important;
      margin: 0 0 16px 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px !important;
      width: 100% !important;
      max-width: 300px !important;
      height: 56px !important;
      box-shadow: 0 4px 16px rgba(255, 107, 53, 0.3) !important;
      text-decoration: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
      position: relative !important;
      z-index: 10 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      text-align: center !important;
      line-height: 1.2 !important;
      box-sizing: border-box !important;
      text-transform: none !important;
    `;
    
    // Add enhanced hover effects
    btn.onmouseover = () => {
      btn.style.transform = 'translateY(-2px) scale(1.02)';
      btn.style.boxShadow = '0 6px 20px rgba(255, 107, 53, 0.4)';
    };
    
    btn.onmouseout = () => {
      btn.style.transform = 'translateY(0) scale(1)';
      btn.style.boxShadow = '0 4px 16px rgba(255, 107, 53, 0.3)';
    };
    
    btn.onclick = () => this.handleEnhancedDownload(btn);
    
    // Create a wrapper div to contain the button properly
    const buttonWrapper = document.createElement('div');
    buttonWrapper.className = 'dmosmm-button-wrapper-above-image';
    buttonWrapper.style.cssText = `
      width: 100% !important;
      display: flex !important;
      justify-content: center !important;
      align-items: center !important;
      margin: 0 0 16px 0 !important;
      padding: 0 !important;
      position: relative !important;
      z-index: 10 !important;
    `;
    
    buttonWrapper.appendChild(btn);
    
    // Insert the wrapper ABOVE the image container
    const parent = imageContainer.parentElement;
    if (parent) {
      parent.insertBefore(buttonWrapper, imageContainer);
      console.log('✅ SUCCESS: DMOSMM button placed ABOVE image container!');
      
      // Verify the insertion
      const inserted = document.querySelector('.dmosmm-button-wrapper-above-image');
      if (inserted) {
        console.log('✅ VERIFICATION: Button wrapper found in DOM above image');
        const buttonRect = inserted.getBoundingClientRect();
        const imageRect = imageContainer.getBoundingClientRect();
        console.log('📍 Position verification:', {
          buttonTop: buttonRect.top,
          buttonBottom: buttonRect.bottom,
          imageTop: imageRect.top,
          correctlyAbove: buttonRect.bottom < imageRect.top
        });
        
        // Add persistence monitoring - watch for button removal
        this.monitorButtonPersistence(inserted);
      }
    } else {
      console.error('❌ FAILED: Could not find parent to insert button above image');
      // Emergency fallback - prepend to the image container itself
      imageContainer.insertBefore(buttonWrapper, imageContainer.firstChild);
      console.log('🚨 FALLBACK: Inserted button at top of image container');
      
      // Also monitor fallback button
      const fallbackInserted = document.querySelector('.dmosmm-button-wrapper-above-image');
      if (fallbackInserted) {
        this.monitorButtonPersistence(fallbackInserted);
      }
    }
  }

  createShutterstockButtonInSidebar(downloadButton) {
    console.log('🎯 Creating DMOSMM button in Shutterstock sidebar below red download button');
    
    // Remove any existing DMOSMM buttons
    document.querySelectorAll('[class*="dmosmm"]').forEach(el => el.remove());
    
    // Create the DMOSMM button
    const btn = document.createElement('button');
    btn.className = 'dmosmm-sidebar-btn';
    btn.innerHTML = '📥 تحميل DMOSMM';
    
    // Style to match the red download button exactly
    const downloadStyles = window.getComputedStyle(downloadButton);
    btn.style.cssText = `
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: ${downloadStyles.borderRadius} !important;
      padding: ${downloadStyles.padding} !important;
      font-size: ${downloadStyles.fontSize} !important;
      font-weight: ${downloadStyles.fontWeight} !important;
      font-family: ${downloadStyles.fontFamily} !important;
      width: ${downloadStyles.width} !important;
      height: ${downloadStyles.height} !important;
      margin: 8px 0 0 0 !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      cursor: pointer !important;
      transition: all 0.3s ease !important;
      box-shadow: 0 2px 8px rgba(255, 107, 53, 0.25) !important;
      position: relative !important;
      z-index: 1 !important;
      text-transform: none !important;
      text-decoration: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
    `;
    
    btn.onclick = () => this.handleEnhancedDownload(btn);
    
    // Strategy 1: Insert directly after the download button in the same container
    const downloadParent = downloadButton.parentElement;
    console.log('🔍 Download button parent:', downloadParent);
    
    if (downloadParent) {
      // Try to insert right after the download button
      downloadParent.insertBefore(btn, downloadButton.nextSibling);
      console.log('🎯 STRATEGY 1: Inserted DMOSMM button directly after download button');
      return;
    }
    
    // Strategy 2: Find the sidebar container and add to it
    const sidebarContainer = downloadButton.closest('[class*="sidebar"], [class*="right"], [class*="aside"], .MuiBox-root');
    
    if (sidebarContainer) {
      console.log('🎯 STRATEGY 2: Found sidebar container, appending DMOSMM button');
      sidebarContainer.appendChild(btn);
      return;
    }
    
    // Strategy 3: Look for the download button's grandparent and insert there
    const grandParent = downloadButton.parentElement?.parentElement;
    if (grandParent) {
      console.log('🎯 STRATEGY 3: Inserting into grandparent container');
      grandParent.appendChild(btn);
      return;
    }
    
    console.log('✅ DMOSMM button successfully created in sidebar!');
  }
  
  createShutterstockButtonInContainer(container) {
    console.log('🎯 Creating DMOSMM button in sidebar container');
    
    // Remove any existing DMOSMM buttons
    document.querySelectorAll('[class*="dmosmm"]').forEach(el => el.remove());
    
    const btn = document.createElement('button');
    btn.className = 'dmosmm-container-btn';
    btn.innerHTML = '📥 تحميل DMOSMM';
    
    btn.style.cssText = `
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 8px !important;
      padding: 12px 16px !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      width: 100% !important;
      height: 48px !important;
      margin: 16px 0 !important;
      display: block !important;
      cursor: pointer !important;
      transition: all 0.3s ease !important;
      box-shadow: 0 2px 8px rgba(255, 107, 53, 0.25) !important;
      position: relative !important;
      z-index: 1 !important;
      text-align: center !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    `;
    
    btn.onclick = () => this.handleEnhancedDownload(btn);
    
    container.appendChild(btn);
    console.log('✅ DMOSMM button added to sidebar container!');
  }

  createShutterstockButtonBelow(targetButton) {
    console.log('🎯 Creating Shutterstock button below target:', targetButton);
    console.log('🔍 Target button details:', {
      textContent: targetButton.textContent,
      className: targetButton.className,
      id: targetButton.id,
      tagName: targetButton.tagName
    });
    
    // Remove any existing DMOSMM elements EVERYWHERE
    document.querySelectorAll('.dmosmm-btn, .dmosmm-button-wrapper, .dmosmm-button-container').forEach((el) => {
      console.log('🗑️ Removing existing DMOSMM element:', el.className);
      el.remove();
    });

    const btn = document.createElement('button');
    btn.className = 'dmosmm-shutterstock-download-btn'; // UNIQUE class name to avoid CSS conflicts
    btn.innerHTML = '📥 تحميل DMOSMM';

    // COMPLETELY OVERRIDE all styles - don't inherit from CSS
    btn.style.cssText = `
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 8px !important;
      padding: 12px 16px !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      transition: all 0.3s ease !important;
      margin: 8px 0 0 0 !important;
      display: block !important;
      width: 100% !important;
      height: 48px !important;
      box-shadow: 0 2px 8px rgba(255, 107, 53, 0.25) !important;
      text-decoration: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
      position: relative !important;
      z-index: 1 !important;
      text-transform: none !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      text-align: center !important;
      line-height: 1.2 !important;
      box-sizing: border-box !important;
      float: none !important;
      clear: both !important;
    `;

    // Add hover effects
    btn.onmouseover = () => {
      btn.style.transform = 'translateY(-1px)';
      btn.style.boxShadow = '0 4px 12px rgba(255, 107, 53, 0.4)';
    };

    btn.onmouseout = () => {
      btn.style.transform = 'translateY(0)';
      btn.style.boxShadow = '0 2px 8px rgba(255, 107, 53, 0.25)';
    };

    btn.onclick = () => this.handleEnhancedDownload(btn);

    // STEP 1: Find the download button's EXACT parent container
    console.log('🔍 STEP 1: Analyzing target button hierarchy...');
    let currentElement = targetButton;
    let depth = 0;
    while (currentElement && depth < 10) {
      console.log(`Level ${depth}:`, {
        tagName: currentElement.tagName,
        className: currentElement.className,
        id: currentElement.id,
        element: currentElement
      });
      currentElement = currentElement.parentElement;
      depth++;
    }

    // STEP 2: Find the immediate parent of the download button
    const directParent = targetButton.parentElement;
    console.log('🔍 STEP 2: Direct parent of download button:', directParent);

    // STEP 3: Create a container that will hold our button
    const dmosmmWrapper = document.createElement('div');
    dmosmmWrapper.className = 'dmosmm-shutterstock-wrapper';
    dmosmmWrapper.style.cssText = `
      width: 100% !important;
      margin: 8px 0 0 0 !important;
      padding: 0 !important;
      display: block !important;
      position: relative !important;
      clear: both !important;
      float: none !important;
      box-sizing: border-box !important;
    `;
    
    dmosmmWrapper.appendChild(btn);

    // STEP 4: Insert our wrapper AFTER the download button's direct parent
    if (directParent && directParent.parentElement) {
      console.log('🔍 STEP 4: Inserting wrapper after direct parent...');
      directParent.parentElement.insertBefore(dmosmmWrapper, directParent.nextSibling);
      console.log('✅ SUCCESS: DMOSMM button inserted below download button!');
      
      // Verify the insertion
      const inserted = document.querySelector('.dmosmm-shutterstock-wrapper');
      if (inserted) {
        console.log('✅ VERIFICATION: Button wrapper found in DOM');
        console.log('📍 Button position relative to download button:', {
          downloadButton: targetButton.getBoundingClientRect(),
          dmosmmButton: inserted.getBoundingClientRect()
        });
      }
    } else {
      console.error('❌ FAILED: Could not find suitable parent to insert after');
      // Emergency fallback - just append to body as floating
      btn.style.position = 'fixed';
      btn.style.bottom = '20px';
      btn.style.right = '20px';
      btn.style.width = 'auto';
      btn.style.zIndex = '999999';
      document.body.appendChild(btn);
      console.log('🚨 EMERGENCY: Created floating button as last resort');
    }
  }


  createFloatingButton() {
    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-floating';
    btn.innerHTML = '📥 DMOSMM';
    btn.style.cssText = `
      position: fixed !important;
      top: 50% !important;
      right: 20px !important;
      transform: translateY(-50%) !important;
      z-index: 100000 !important;
      width: 60px !important;
      height: 60px !important;
      border-radius: 50% !important;
      font-size: 12px !important;
      padding: 0 !important;
      box-shadow: 0 4px 12px rgba(255, 107, 53, 0.4) !important;
    `;

    btn.onclick = () => this.handleEnhancedDownload(btn);

    document.body.appendChild(btn);
    console.log('✅ Floating button injected as fallback');
  }

  async handleDownload(btn) {
    try {
      // Security checks
      if (btn.disabled || btn.classList.contains('downloading')) {
        console.log('⚠️ Download already in progress');
        return;
      }

      // Rate limiting check
      if (!this.security.checkRateLimit('download', 3, 60000)) {
        this.showNotification('❌ تم تجاوز عدد المحاولات', 'error');
        return;
      }

      // Set loading state with progress bar
      const originalText = btn.innerHTML;
      this.createProgressBar(btn);
      btn.disabled = true;
      btn.classList.add('downloading');
      btn.style.cursor = 'not-allowed';

      let downloadSuccessful = false;

      try {
        // Get and validate token securely
        if (!this.token) {
          const userToken = prompt(
            `To use DMOSMM extension, you need a token.\n\n1. Go to http://localhost:3000/dashboard/settings\n2. Generate an Extension Token\n3. Copy and paste it here\n\nEnter your extension token:`
          );

          if (userToken) {
            // Validate token securely
            const validation = this.security.validateToken(userToken);
            if (!validation.valid) {
              throw new Error(validation.error);
            }

            this.token = validation.sanitized;

            // Store using secure method
            const stored = await this.security.storeTokenSecurely(this.token);
            if (!stored) {
              throw new Error('Failed to store token securely');
            }

            console.log('✅ Token validated and stored securely');
          } else {
            throw new Error('Token required');
          }
        }

        // Extract and validate image data
        const rawImageData = this.extractImageData();
        console.log('🔍 Raw image data:', rawImageData);

        // Simple validation for debugging
        if (!rawImageData.id) {
          throw new Error('Could not extract image ID from page');
        }

        const imageData = rawImageData; // Use raw data for debugging
        console.log('Using image data:', imageData);

        // Prepare API request (simplified for debugging)
        console.log('🔍 Preparing API request...');

        const requestBody = {
          url: window.location.href,
          source: this.currentSite, // Use detected site
          imageId: imageData.id,
          selectedPlan: 'credit',
        };

        console.log('🔍 Request body:', requestBody);
        console.log(
          '🔍 Token status:',
          this.token ? 'Token available' : 'No token'
        );

        // Update progress: API call starting
        this.updateProgress(btn, 20, 'الحصول على رابط التحميل...');

        // Make API call with secure headers
        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: this.security.getSecureHeaders(this.token),
          body: JSON.stringify(requestBody),
        });

        console.log('🔍 API response status:', response.status);

        if (response.ok) {
          const result = await response.json();
          console.log('🔍 API response:', result);

          if (result.success && result.data && result.data.downloadUrl) {
            // Update progress: Got download URL
            this.updateProgress(btn, 40, 'بدء التحميل...');

            // Debug: Log the raw download URL
            console.log(
              '🔍 Raw download URL from API:',
              result.data.downloadUrl
            );

            // TRUST THE API - Don't override the filename!
            // The server API already determined the correct filename and extension
            let finalFilename = 'download'; // Safe fallback

            // Check if API provided a filename hint in the response
            if (result.data.fileName) {
              finalFilename = result.data.fileName;
              console.log(
                '✅ Using filename from API response:',
                finalFilename
              );
            } else {
              // Fallback: Try to get filename from download URL Content-Disposition header
              console.log(
                '⚠️ No filename in API response, will let browser determine from download URL'
              );
              finalFilename = null; // Let browser determine from headers
            }

            console.log('🔍 Final filename to use:', finalFilename);

            await this.downloadFileWithProgress(result.data.downloadUrl, finalFilename, btn);

            // Show success message
            this.showNotification('✅ تم التحميل بنجاح!', 'success');

            // Show success state with progress bar complete
            this.updateProgress(btn, 100, '✅ تم التحميل بنجاح!');
            btn.style.background =
              'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
            downloadSuccessful = true;

            console.log(
              '🎉 Download successful, button will reset after 3 seconds'
            );

            // Reset button after 3 seconds
            setTimeout(() => {
              this.resetButton(btn, originalText);
            }, 3000);
          } else {
            throw new Error('No download URL received');
          }
        } else {
          const error = await response.json();
          throw new Error(error.message || 'Download failed');
        }
      } catch (error) {
        console.error('❌ Download failed - Full error details:', error);
        console.error('❌ Error message:', error.message);
        console.error('❌ Error stack:', error.stack);

        const safeErrorMessage = this.security.handleSecureError(
          error,
          'download'
        );
        console.log('🔍 Safe error message:', safeErrorMessage);

        // Show both safe and actual error for debugging
        this.showNotification(
          `❌ ${error.message || safeErrorMessage}`,
          'error'
        );

        // Clear token on auth error
        if (error.message.includes('token') || error.message.includes('auth')) {
          this.token = null;
          await this.security.clearStoredToken();
          console.log('🗑️ Token cleared due to auth error');
        }

        // Reset button immediately on error so user can retry
        this.resetButton(btn, originalText);
        console.log('✅ Button state reset after error');
      }
    } catch (securityError) {
      // Handle security errors
      const safeMessage = this.security.handleSecureError(
        securityError,
        'security'
      );
      this.showNotification(`🚨 ${safeMessage}`, 'error');
      console.error('🚨 Security error:', securityError);
    }
  }

  async downloadFileWithProgress(url, filename, btn) {
    console.log('📥 Downloading file with progress:', url, 'as:', filename);

    try {
      // Update progress: Starting download
      this.updateProgress(btn, 50, 'تحميل الملف...');

      // First, try to fetch the file to ensure it's accessible
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `Failed to fetch file: ${response.status} ${response.statusText}`
        );
      }

      // Check if we can get content length for progress tracking
      const contentLength = response.headers.get('content-length');
      const total = parseInt(contentLength, 10);
      
      if (total && total > 0) {
        // Stream with progress tracking
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;

        while (true) {
          const { done, value } = await reader.read();
          
          if (done) break;
          
          chunks.push(value);
          received += value.length;
          
          // Update progress based on download
          const percentComplete = Math.min(95, 50 + (received / total) * 45);
          const progressText = `تحميل... ${Math.round((received / total) * 100)}%`;
          this.updateProgress(btn, percentComplete, progressText);
        }

        // Create blob from chunks
        const blob = new Blob(chunks);
        
        if (blob.size === 0) {
          throw new Error('Downloaded file is empty');
        }

        console.log('📦 File blob size:', blob.size, 'bytes');
        this.updateProgress(btn, 98, 'إنهاء التحميل...');

        // Create object URL and download
        const objectUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename || 'shutterstock-image.jpg';
        link.style.display = 'none';

        // Add to DOM, click, and remove
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the object URL immediately
        URL.revokeObjectURL(objectUrl);

        console.log('✅ Download triggered successfully with progress tracking');
      } else {
        // Fallback without progress tracking
        this.updateProgress(btn, 80, 'معالجة الملف...');
        
        const blob = await response.blob();

        if (blob.size === 0) {
          throw new Error('Downloaded file is empty');
        }

        console.log('📦 File blob size:', blob.size, 'bytes');
        this.updateProgress(btn, 98, 'إنهاء التحميل...');

        // Create object URL and download
        const objectUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename || 'shutterstock-image.jpg';
        link.style.display = 'none';

        // Add to DOM, click, and remove
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the object URL immediately
        URL.revokeObjectURL(objectUrl);

        console.log('✅ Download triggered successfully');
      }
    } catch (error) {
      console.error('❌ Download failed:', error);

      // Fallback to simple anchor method
      console.log('🔄 Trying fallback download method');
      this.updateProgress(btn, 90, 'إعادة المحاولة...');
      
      const link = document.createElement('a');
      link.href = url;
      link.download = filename || 'shutterstock-image.jpg';
      link.target = '_blank';
      link.style.display = 'none';

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      console.log('✅ Fallback download triggered');
    }
  }

  async downloadFile(url, filename) {
    // Legacy method - redirect to new method with progress
    await this.downloadFileWithProgress(url, filename, null);
  }

  extractImageData() {
    const data = {};
    const url = window.location.href;

    console.log(
      '🔍 Extracting image data from URL:',
      url,
      'Site:',
      this.currentSite
    );

    if (this.currentSite === 'shutterstock') {
      this.extractShutterstockData(data, url);
    }

    // Fallback extraction if site-specific extraction failed
    if (!data.id) {
      this.extractGenericData(data, url);
    }

    // Get image element
    this.extractImageElement(data);

    // Get title
    this.extractTitle(data);

    data.url = url;

    console.log('🔍 Final extracted data:', data);
    return data;
  }

  extractShutterstockData(data, url) {
    console.log('🔍 Extracting Shutterstock data...');

    let match;

    // Enhanced Shutterstock patterns for all asset types
    
    // Pattern 1: /image-something-123456 (photos)
    match = url.match(/image-[^/]*-(\d+)/);
    if (match) {
      data.id = match[1];
      data.assetType = 'photo';
      console.log('🎯 Found Shutterstock photo ID with pattern 1:', data.id);
      return;
    }

    // Pattern 2: /photo-123456
    match = url.match(/photo[\/-](\d+)/);
    if (match) {
      data.id = match[1];
      data.assetType = 'photo';
      console.log('🎯 Found Shutterstock photo ID with pattern 2:', data.id);
      return;
    }

    // Pattern 3: /vector-123456 or /illustration-123456
    match = url.match(/(?:vector|illustration)[\/-](\d+)/);
    if (match) {
      data.id = match[1];
      data.assetType = 'vector';
      console.log('🎯 Found Shutterstock vector/illustration ID:', data.id);
      return;
    }

    // Pattern 4: /video-123456
    match = url.match(/video[\/-](\d+)/);
    if (match) {
      data.id = match[1];
      data.assetType = 'video';
      console.log('🎯 Found Shutterstock video ID:', data.id);
      return;
    }

    // Pattern 5: Generic asset pattern /asset-123456
    match = url.match(/asset[\/-](\d+)/);
    if (match) {
      data.id = match[1];
      data.assetType = 'asset';
      console.log('🎯 Found Shutterstock generic asset ID:', data.id);
      return;
    }

    // Pattern 6: URL query parameter ?id=123456 or similar
    const urlParams = new URLSearchParams(window.location.search);
    const queryId = urlParams.get('id') || urlParams.get('asset_id') || urlParams.get('image_id');
    if (queryId && /\d{6,}/.test(queryId)) {
      data.id = queryId;
      data.assetType = 'unknown';
      console.log('🎯 Found Shutterstock ID from query params:', data.id);
      return;
    }

    // Pattern 7: Check page metadata
    const metaId = this.extractIdFromMetadata();
    if (metaId) {
      data.id = metaId;
      data.assetType = 'metadata';
      console.log('🎯 Found Shutterstock ID from metadata:', data.id);
      return;
    }
  }

  extractIdFromMetadata() {
    // Check various metadata sources for asset ID
    
    // Check meta tags
    const metaTags = [
      'meta[property="shutterstock:asset_id"]',
      'meta[name="asset-id"]',
      'meta[property="og:image"]', // Sometimes contains ID in URL
      'meta[property="twitter:image"]'
    ];

    for (const selector of metaTags) {
      const meta = document.querySelector(selector);
      if (meta) {
        const content = meta.getAttribute('content') || meta.getAttribute('value') || '';
        const idMatch = content.match(/(\d{6,})/);
        if (idMatch) {
          console.log('🎯 Found ID in meta tag:', selector, '→', idMatch[1]);
          return idMatch[1];
        }
      }
    }

    // Check JSON-LD structured data
    const jsonLdScripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of jsonLdScripts) {
      try {
        const data = JSON.parse(script.textContent);
        if (data.identifier || data['@id'] || data.contentUrl) {
          const idValue = data.identifier || data['@id'] || data.contentUrl;
          const idMatch = String(idValue).match(/(\d{6,})/);
          if (idMatch) {
            console.log('🎯 Found ID in JSON-LD:', idMatch[1]);
            return idMatch[1];
          }
        }
      } catch (e) {
        // Skip invalid JSON
      }
    }

    // Check data attributes on page
    const dataElements = document.querySelectorAll('[data-asset-id], [data-image-id], [data-resource-id], [data-id]');
    for (const el of dataElements) {
      const id = el.getAttribute('data-asset-id') || 
                el.getAttribute('data-image-id') || 
                el.getAttribute('data-resource-id') ||
                el.getAttribute('data-id');
      if (id && /\d{6,}/.test(id)) {
        console.log('🎯 Found ID in data attributes:', id);
        return id;
      }
    }

    return null;
  }


  extractGenericData(data, url) {
    console.log('🔍 Using generic extraction...');

    let match;

    // Generic pattern: Any sequence of 6+ digits in the URL
    match = url.match(/(\d{6,})/);
    if (match) {
      data.id = match[1];
      console.log('🎯 Found ID with generic pattern:', data.id);
      return;
    }

    // Try to get ID from page elements
    const imgElements = document.querySelectorAll(
      'img[data-id], [data-asset-id], [data-image-id], [data-resource-id]'
    );
    for (const img of imgElements) {
      const imgId =
        img.getAttribute('data-id') ||
        img.getAttribute('data-asset-id') ||
        img.getAttribute('data-image-id') ||
        img.getAttribute('data-resource-id');
      if (imgId && /\d{6,}/.test(imgId)) {
        data.id = imgId;
        console.log('🎯 Found ID from element attribute:', data.id);
        break;
      }
    }

    // Last resort: check for any element with image ID
    if (!data.id) {
      const elements = document.querySelectorAll(
        '[id*="image"], [class*="image"], [data-resource]'
      );
      for (const el of elements) {
        const text = el.textContent || el.id || el.className;
        const idMatch = text.match(/(\d{6,})/);
        if (idMatch) {
          data.id = idMatch[1];
          console.log('🎯 Found ID from element content:', data.id);
          break;
        }
      }
    }
  }

  extractImageElement(data) {
    let img;

    if (this.currentSite === 'shutterstock') {
      img = document.querySelector(
        'img[src*="shutterstock"], img[src*="image.shutterstock"], img[alt*="shutterstock"]'
      );
    }

    // Fallback: any main image
    if (!img) {
      img = document.querySelector(
        'main img, .main-content img, [role="main"] img'
      );
    }

    if (img) {
      data.src = img.src;
      data.alt = img.alt;
      console.log('🖼️ Found image element:', img.src);
    }
  }

  extractTitle(data) {
    const titleSelectors = [
      'h1',
      '.image-title',
      '.resource-title',
      '[class*="title"]',
      '[data-testid*="title"]',
    ];

    for (const selector of titleSelectors) {
      const title = document.querySelector(selector);
      if (title && title.textContent.trim()) {
        data.title = title.textContent.trim();
        console.log('📝 Found title:', data.title);
        break;
      }
    }
  }

  monitorButtonPersistence(buttonElement) {
    if (!buttonElement) return;

    console.log('👁️ Starting button persistence monitoring');

    let retryCount = 0;
    const maxRetries = 3;
    const retryDelay = 1000; // 1 second

    const observer = new MutationObserver((mutations) => {
      // Check if our button still exists in the DOM
      if (!document.contains(buttonElement)) {
        console.log('⚠️ DMOSMM button was removed from DOM, attempting to restore...');
        
        if (retryCount < maxRetries) {
          retryCount++;
          console.log(`🔄 Retry attempt ${retryCount}/${maxRetries}`);
          
          // Wait a bit then try to re-inject
          setTimeout(() => {
            if (!document.querySelector('.dmosmm-btn')) {
              console.log('🔄 Re-injecting button after removal');
              this.injectButtons();
            }
          }, retryDelay);
        } else {
          console.log('❌ Max retry attempts reached, stopping persistence monitoring');
          observer.disconnect();
        }
      }
    });

    // Monitor the entire document for changes that might affect our button
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false // Only watch for DOM structure changes, not attribute changes
    });

    // Clean up observer after 30 seconds to prevent memory leaks
    setTimeout(() => {
      observer.disconnect();
      console.log('🧹 Button persistence monitoring stopped after 30 seconds');
    }, 30000);
  }

  showNotification(message, type) {
    // Remove existing notifications
    document
      .querySelectorAll('.dmosmm-notification')
      .forEach((n) => n.remove());

    const notification = document.createElement('div');
    notification.className = `dmosmm-notification ${type}`;
    notification.textContent = message;

    // Enhanced notification styling
    notification.style.cssText = `
      position: fixed !important;
      top: 20px !important;
      right: 20px !important;
      padding: 16px 20px !important;
      border-radius: 12px !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
      font-size: 14px !important;
      font-weight: 500 !important;
      z-index: 1000000 !important;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15) !important;
      backdrop-filter: blur(10px) !important;
      border: 1px solid rgba(255, 255, 255, 0.2) !important;
      animation: slideInRight 0.3s ease-out !important;
      max-width: 300px !important;
      word-wrap: break-word !important;
    `;

    if (type === 'success') {
      notification.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
      notification.style.color = 'white';
    } else if (type === 'error') {
      notification.style.background = 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
      notification.style.color = 'white';
    }

    document.body.appendChild(notification);

    // Remove notification after 3 seconds with fade out
    setTimeout(() => {
      notification.style.animation = 'slideOutRight 0.3s ease-in';
      setTimeout(() => notification.remove(), 300);
    }, 3000);

    // Add CSS animations if not already present
    if (!document.querySelector('#dmosmm-notification-styles')) {
      const style = document.createElement('style');
      style.id = 'dmosmm-notification-styles';
      style.textContent = `
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        @keyframes slideOutRight {
          from { transform: translateX(0); opacity: 1; }
          to { transform: translateX(100%); opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }
  }

  watchForChanges() {
    console.log('🚑 Mutation observer temporarily disabled to prevent infinite loops');
    
    // TEMPORARILY DISABLED - causing infinite loops
    // Will re-enable after fixing the main injection issue
    
    let currentUrl = window.location.href;

    // Only listen for history changes (back/forward buttons)
    window.addEventListener('popstate', () => {
      console.log('🔄 History changed - rechecking page validity');
      document.querySelectorAll('.dmosmm-btn, [class*="dmosmm"]').forEach((btn) => btn.remove());

      // Inject immediately on history changes
      if (this.isValidPageForInjection()) {
        this.injectButtons();
      }
    });
  }

  createProgressBar(btn) {
    console.log('🎨 Creating progress bar for download button');
    
    // Store original button content
    btn.setAttribute('data-original-text', btn.innerHTML);
    
    // Create progress container
    const progressContainer = document.createElement('div');
    progressContainer.className = 'dmosmm-progress-container';
    progressContainer.style.cssText = `
      width: 100% !important;
      height: 100% !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 4px !important;
      padding: 0 !important;
      margin: 0 !important;
      box-sizing: border-box !important;
    `;
    
    // Create progress text
    const progressText = document.createElement('div');
    progressText.className = 'dmosmm-progress-text';
    progressText.textContent = 'بدء التحميل...';
    progressText.style.cssText = `
      color: white !important;
      font-size: 12px !important;
      font-weight: 500 !important;
      line-height: 1.2 !important;
      text-align: center !important;
      margin-bottom: 2px !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      max-width: 100% !important;
    `;
    
    // Create progress bar background
    const progressBg = document.createElement('div');
    progressBg.className = 'dmosmm-progress-bg';
    progressBg.style.cssText = `
      width: 80% !important;
      height: 3px !important;
      background: rgba(255, 255, 255, 0.3) !important;
      border-radius: 2px !important;
      overflow: hidden !important;
      position: relative !important;
    `;
    
    // Create progress bar fill
    const progressFill = document.createElement('div');
    progressFill.className = 'dmosmm-progress-fill';
    progressFill.style.cssText = `
      width: 0% !important;
      height: 100% !important;
      background: rgba(255, 255, 255, 0.9) !important;
      border-radius: 2px !important;
      transition: width 0.3s ease !important;
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
    `;
    
    progressBg.appendChild(progressFill);
    progressContainer.appendChild(progressText);
    progressContainer.appendChild(progressBg);
    
    // Replace button content with progress bar
    btn.innerHTML = '';
    btn.appendChild(progressContainer);
    
    // Initial progress update
    this.updateProgress(btn, 5, 'تهيئة التحميل...');
    
    console.log('✅ Progress bar created successfully');
  }

  updateProgress(btn, percent, text) {
    if (!btn) return;
    
    const progressText = btn.querySelector('.dmosmm-progress-text');
    const progressFill = btn.querySelector('.dmosmm-progress-fill');
    
    if (progressText && text) {
      progressText.textContent = text;
    }
    
    if (progressFill) {
      progressFill.style.width = Math.min(100, Math.max(0, percent)) + '%';
    }
    
    console.log(`📊 Progress updated: ${percent}% - ${text}`);
  }

  resetButton(btn, originalText) {
    if (!btn) return;
    
    console.log('🔄 Resetting button to original state');
    
    // Restore original content
    btn.innerHTML = originalText || btn.getAttribute('data-original-text') || '📥 تحميل DMOSMM';
    
    // Reset button state
    btn.disabled = false;
    btn.classList.remove('downloading');
    btn.style.cursor = 'pointer';
    btn.style.opacity = '1';
    btn.style.background = '';
    
    // Remove stored original text
    btn.removeAttribute('data-original-text');
    
    console.log('✅ Button reset successfully');
  }

  async showFilePreview(btn) {
    try {
      console.log('🔍 Showing file preview...');
      
      const previewElement = btn.querySelector('.dmosmm-preview');
      if (!previewElement) return;
      
      // Extract basic file info from the page
      const imageData = this.extractImageData();
      const fileInfo = await this.getFileInfo(imageData);
      
      if (fileInfo) {
        previewElement.innerHTML = `
          <span class="dmosmm-file-info">
            <span class="dmosmm-file-size">${fileInfo.size}</span>
            <span class="dmosmm-file-type">${fileInfo.type.toUpperCase()}</span>
            <span class="dmosmm-file-dimensions">${fileInfo.dimensions || 'N/A'}</span>
          </span>
        `;
        
        previewElement.style.cssText = `
          position: absolute !important;
          bottom: -35px !important;
          left: 50% !important;
          transform: translateX(-50%) !important;
          background: rgba(0, 0, 0, 0.9) !important;
          color: white !important;
          padding: 8px 12px !important;
          border-radius: 8px !important;
          font-size: 11px !important;
          white-space: nowrap !important;
          z-index: 1000 !important;
          pointer-events: none !important;
          opacity: 0 !important;
          transition: opacity 0.3s ease !important;
        `;
        
        // Style the info spans
        const fileInfoElement = previewElement.querySelector('.dmosmm-file-info');
        if (fileInfoElement) {
          fileInfoElement.style.cssText = `
            display: flex !important;
            gap: 8px !important;
            align-items: center !important;
          `;
          
          // Style individual info items
          const sizeSpan = fileInfoElement.querySelector('.dmosmm-file-size');
          const typeSpan = fileInfoElement.querySelector('.dmosmm-file-type');
          const dimensionsSpan = fileInfoElement.querySelector('.dmosmm-file-dimensions');
          
          if (sizeSpan) {
            sizeSpan.style.cssText = 'color: #22c55e; font-weight: 600;';
          }
          if (typeSpan) {
            typeSpan.style.cssText = 'color: #3b82f6; font-weight: 600;';
          }
          if (dimensionsSpan) {
            dimensionsSpan.style.cssText = 'color: #f59e0b; font-weight: 600;';
          }
        }
        
        // Show preview with animation
        setTimeout(() => {
          previewElement.style.opacity = '1';
        }, 100);
      }
    } catch (error) {
      console.log('⚠️ File preview error:', error);
    }
  }

  hideFilePreview(btn) {
    const previewElement = btn.querySelector('.dmosmm-preview');
    if (previewElement) {
      previewElement.style.opacity = '0';
      setTimeout(() => {
        previewElement.innerHTML = '';
      }, 300);
    }
  }

  async getFileInfo(imageData) {
    try {
      // Try to detect file info from page content
      const fileType = this.detectFileType(window.location.href);
      let fileSize = 'Unknown';
      let dimensions = null;
      
      // Try to find file size in page content
      const sizeRegex = /(\d+(?:\.\d+)?\s*(?:MB|KB|GB))/i;
      const bodyText = document.body.textContent;
      const sizeMatch = bodyText.match(sizeRegex);
      if (sizeMatch) {
        fileSize = sizeMatch[1];
      }
      
      // Try to find dimensions
      const dimensionRegex = /(\d+)\s*[x×]\s*(\d+)/;
      const dimensionMatch = bodyText.match(dimensionRegex);
      if (dimensionMatch) {
        dimensions = `${dimensionMatch[1]}×${dimensionMatch[2]}`;
      }
      
      // Look for more specific size info in metadata or elements
      const sizeElements = document.querySelectorAll('[class*="size"], [class*="dimension"], [class*="resolution"]');
      for (const element of sizeElements) {
        const text = element.textContent;
        const elementSizeMatch = text.match(sizeRegex);
        const elementDimensionMatch = text.match(dimensionRegex);
        
        if (elementSizeMatch && fileSize === 'Unknown') {
          fileSize = elementSizeMatch[1];
        }
        if (elementDimensionMatch && !dimensions) {
          dimensions = `${elementDimensionMatch[1]}×${elementDimensionMatch[2]}`;
        }
      }
      
      return {
        size: fileSize,
        type: fileType,
        dimensions: dimensions
      };
    } catch (error) {
      console.log('⚠️ Error getting file info:', error);
      return {
        size: 'Unknown',
        type: 'jpg',
        dimensions: null
      };
    }
  }

  async handleEnhancedDownload(btn) {
    try {
      // Security checks
      if (btn.disabled || btn.classList.contains('downloading')) {
        console.log('⚠️ Download already in progress');
        return;
      }

      // Rate limiting check
      if (!this.security.checkRateLimit('download', 3, 60000)) {
        this.showNotification('❌ تم تجاوز عدد المحاولات', 'error');
        return;
      }

      // Set loading state with enhanced progress bar
      const originalText = btn.innerHTML;
      this.createEnhancedProgressBar(btn);
      btn.disabled = true;
      btn.classList.add('downloading');
      btn.style.cursor = 'not-allowed';

      // Store download state for pause/resume functionality
      this.downloadState = {
        paused: false,
        cancelled: false,
        startTime: Date.now(),
        bytesDownloaded: 0,
        totalBytes: 0
      };

      let downloadSuccessful = false;

      try {
        // Get and validate token securely
        if (!this.token) {
          const userToken = prompt(
            `To use DMOSMM extension, you need a token.\n\n1. Go to http://localhost:3000/dashboard/settings\n2. Generate an Extension Token\n3. Copy and paste it here\n\nEnter your extension token:`
          );

          if (userToken) {
            // Validate token securely
            const validation = this.security.validateToken(userToken);
            if (!validation.valid) {
              throw new Error(validation.error);
            }

            this.token = validation.sanitized;

            // Store using secure method
            const stored = await this.security.storeTokenSecurely(this.token);
            if (!stored) {
              throw new Error('Failed to store token securely');
            }

            console.log('✅ Token validated and stored securely');
          } else {
            throw new Error('Token required');
          }
        }

        // Extract and validate image data
        const rawImageData = this.extractImageData();
        console.log('🔍 Raw image data:', rawImageData);

        // Simple validation for debugging
        if (!rawImageData.id) {
          throw new Error('Could not extract image ID from page');
        }

        const imageData = rawImageData; // Use raw data for debugging
        console.log('Using image data:', imageData);

        // Prepare API request (simplified for debugging)
        console.log('🔍 Preparing API request...');

        const requestBody = {
          url: window.location.href,
          source: this.currentSite, // Use detected site
          imageId: imageData.id,
          selectedPlan: 'credit',
        };

        console.log('🔍 Request body:', requestBody);
        console.log(
          '🔍 Token status:',
          this.token ? 'Token available' : 'No token'
        );

        // Update progress: API call starting
        this.updateEnhancedProgress(btn, 20, 'الحصول على رابط التحميل...', '0 B/s');

        // Make API call with secure headers
        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: this.security.getSecureHeaders(this.token),
          body: JSON.stringify(requestBody),
        });

        console.log('🔍 API response status:', response.status);

        if (response.ok) {
          const result = await response.json();
          console.log('🔍 API response:', result);

          if (result.success && result.data && result.data.downloadUrl) {
            // Update progress: Got download URL
            this.updateEnhancedProgress(btn, 40, 'بدء التحميل...', '0 B/s');

            // Debug: Log the raw download URL
            console.log(
              '🔍 Raw download URL from API:',
              result.data.downloadUrl
            );

            // TRUST THE API - Don't override the filename!
            let finalFilename = 'download'; // Safe fallback

            // Check if API provided a filename hint in the response
            if (result.data.fileName) {
              finalFilename = result.data.fileName;
              console.log(
                '✅ Using filename from API response:',
                finalFilename
              );
            } else {
              finalFilename = null; // Let browser determine from headers
            }

            console.log('🔍 Final filename to use:', finalFilename);

            await this.downloadFileWithEnhancedProgress(result.data.downloadUrl, finalFilename, btn);

            // Show success message
            this.showNotification('✅ تم التحميل بنجاح!', 'success');

            // Show success state with progress bar complete
            this.updateEnhancedProgress(btn, 100, '✅ تم التحميل بنجاح!', 'Complete');
            btn.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
            downloadSuccessful = true;

            // Reset button after 3 seconds
            setTimeout(() => {
              this.resetButton(btn, originalText);
            }, 3000);
          } else {
            throw new Error('No download URL received');
          }
        } else {
          const error = await response.json();
          throw new Error(error.message || 'Download failed');
        }
      } catch (error) {
        console.error('❌ Download failed - Full error details:', error);

        const safeErrorMessage = this.security.handleSecureError(error, 'download');
        this.showNotification(`❌ ${error.message || safeErrorMessage}`, 'error');

        // Clear token on auth error
        if (error.message.includes('token') || error.message.includes('auth')) {
          this.token = null;
          await this.security.clearStoredToken();
        }

        // Reset button immediately on error
        this.resetButton(btn, originalText);
      }
    } catch (securityError) {
      const safeMessage = this.security.handleSecureError(securityError, 'security');
      this.showNotification(`🚨 ${safeMessage}`, 'error');
      console.error('🚨 Security error:', securityError);
    }
  }

  createEnhancedProgressBar(btn) {
    console.log('🎨 Creating enhanced progress bar with controls...');
    
    // Store original button content
    btn.setAttribute('data-original-text', btn.innerHTML);
    
    // Create enhanced progress container
    const progressContainer = document.createElement('div');
    progressContainer.className = 'dmosmm-enhanced-progress-container';
    progressContainer.style.cssText = `
      width: 100% !important;
      height: 100% !important;
      display: flex !important;
      flex-direction: column !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 3px !important;
      padding: 0 !important;
      margin: 0 !important;
      box-sizing: border-box !important;
      position: relative !important;
    `;
    
    // Create progress text with speed
    const progressText = document.createElement('div');
    progressText.className = 'dmosmm-enhanced-progress-text';
    progressText.textContent = 'بدء التحميل...';
    progressText.style.cssText = `
      color: white !important;
      font-size: 11px !important;
      font-weight: 600 !important;
      line-height: 1.2 !important;
      text-align: center !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      max-width: 100% !important;
    `;
    
    // Create speed indicator
    const speedIndicator = document.createElement('div');
    speedIndicator.className = 'dmosmm-speed-indicator';
    speedIndicator.textContent = '0 B/s';
    speedIndicator.style.cssText = `
      color: rgba(255, 255, 255, 0.8) !important;
      font-size: 9px !important;
      font-weight: 400 !important;
      line-height: 1 !important;
      text-align: center !important;
    `;
    
    // Create progress bar container with percentage
    const progressBarContainer = document.createElement('div');
    progressBarContainer.className = 'dmosmm-progress-bar-container';
    progressBarContainer.style.cssText = `
      width: 90% !important;
      display: flex !important;
      align-items: center !important;
      gap: 6px !important;
    `;
    
    // Create progress bar background
    const progressBg = document.createElement('div');
    progressBg.className = 'dmosmm-enhanced-progress-bg';
    progressBg.style.cssText = `
      flex: 1 !important;
      height: 4px !important;
      background: rgba(255, 255, 255, 0.2) !important;
      border-radius: 2px !important;
      overflow: hidden !important;
      position: relative !important;
    `;
    
    // Create progress bar fill with animation
    const progressFill = document.createElement('div');
    progressFill.className = 'dmosmm-enhanced-progress-fill';
    progressFill.style.cssText = `
      width: 0% !important;
      height: 100% !important;
      background: linear-gradient(90deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 1) 100%) !important;
      border-radius: 2px !important;
      transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1) !important;
      position: absolute !important;
      top: 0 !important;
      left: 0 !important;
    `;
    
    // Create percentage display
    const percentageDisplay = document.createElement('div');
    percentageDisplay.className = 'dmosmm-percentage-display';
    percentageDisplay.textContent = '0%';
    percentageDisplay.style.cssText = `
      color: white !important;
      font-size: 10px !important;
      font-weight: 600 !important;
      min-width: 25px !important;
      text-align: right !important;
    `;
    
    // Create time remaining display
    const timeDisplay = document.createElement('div');
    timeDisplay.className = 'dmosmm-time-display';
    timeDisplay.textContent = '';
    timeDisplay.style.cssText = `
      color: rgba(255, 255, 255, 0.7) !important;
      font-size: 8px !important;
      font-weight: 400 !important;
      line-height: 1 !important;
      text-align: center !important;
      min-height: 10px !important;
    `;
    
    // Assemble progress bar
    progressBg.appendChild(progressFill);
    progressBarContainer.appendChild(progressBg);
    progressBarContainer.appendChild(percentageDisplay);
    
    // Assemble container
    progressContainer.appendChild(progressText);
    progressContainer.appendChild(speedIndicator);
    progressContainer.appendChild(progressBarContainer);
    progressContainer.appendChild(timeDisplay);
    
    // Replace button content with enhanced progress bar
    btn.innerHTML = '';
    btn.appendChild(progressContainer);
    
    // Add required CSS animations if not already present
    if (!document.querySelector('#dmosmm-progress-animations')) {
      const style = document.createElement('style');
      style.id = 'dmosmm-progress-animations';
      style.textContent = `
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.7; }
        }
        @keyframes shimmer {
          0% { background-position: -200px 0; }
          100% { background-position: calc(200px + 100%) 0; }
        }
        .dmosmm-enhanced-progress-fill.shimmer {
          background: linear-gradient(
            90deg, 
            rgba(255, 255, 255, 0.9) 0%, 
            rgba(255, 255, 255, 1) 50%, 
            rgba(255, 255, 255, 0.9) 100%
          ) !important;
          background-size: 200px 100% !important;
          animation: shimmer 1.5s infinite linear !important;
        }
      `;
      document.head.appendChild(style);
    }
    
    // Initial progress update
    this.updateEnhancedProgress(btn, 5, 'تهيئة التحميل...', '0 B/s');
    
    console.log('✅ Enhanced progress bar created successfully');
  }

  updateEnhancedProgress(btn, percent, text, speed, timeRemaining = null) {
    if (!btn) return;
    
    const progressText = btn.querySelector('.dmosmm-enhanced-progress-text');
    const speedIndicator = btn.querySelector('.dmosmm-speed-indicator');
    const progressFill = btn.querySelector('.dmosmm-enhanced-progress-fill');
    const percentageDisplay = btn.querySelector('.dmosmm-percentage-display');
    const timeDisplay = btn.querySelector('.dmosmm-time-display');
    
    if (progressText && text) {
      progressText.textContent = text;
    }
    
    if (speedIndicator && speed) {
      speedIndicator.textContent = speed;
      // Add pulsing animation for active downloads
      if (speed !== '0 B/s' && speed !== 'Complete' && speed !== 'Unknown') {
        speedIndicator.style.animation = 'pulse 2s ease-in-out infinite';
      } else {
        speedIndicator.style.animation = 'none';
      }
    }
    
    if (progressFill) {
      const safePercent = Math.min(100, Math.max(0, percent));
      progressFill.style.width = safePercent + '%';
      
      // Add shimmer effect during active download
      if (percent > 0 && percent < 100) {
        progressFill.style.background = `
          linear-gradient(90deg, 
            rgba(255, 255, 255, 0.9) 0%, 
            rgba(255, 255, 255, 1) 50%, 
            rgba(255, 255, 255, 0.9) 100%
          ) !important
        `;
      }
    }
    
    if (percentageDisplay) {
      percentageDisplay.textContent = Math.round(Math.min(100, Math.max(0, percent))) + '%';
    }
    
    if (timeDisplay && timeRemaining) {
      timeDisplay.textContent = `⏱️ ${timeRemaining}`;
    }
    
    console.log(`📊 Enhanced progress updated: ${percent}% - ${text} @ ${speed} (ETA: ${timeRemaining || 'N/A'})`);
  }

  getSmartFileName(imageData, apiResponse) {
    // Try to create a smart filename based on available data
    let fileName = 'download';
    
    // Use API filename if available
    if (apiResponse && apiResponse.fileName) {
      return apiResponse.fileName;
    }
    
    // Create filename from image data
    if (imageData.title) {
      // Clean and truncate title
      fileName = imageData.title
        .replace(/[^a-zA-Z0-9\s\u0600-\u06FF]/g, '') // Remove special chars, keep Arabic
        .replace(/\s+/g, '_') // Replace spaces with underscore
        .substring(0, 50); // Limit length
    }
    
    // Add asset ID if available
    if (imageData.id) {
      fileName += `_${imageData.id}`;
    }
    
    // Add appropriate extension based on asset type
    const extension = this.getFileExtension(imageData.assetType || 'photo');
    
    return `${fileName}.${extension}`;
  }
  
  getFileExtension(assetType) {
    const typeMap = {
      'photo': 'jpg',
      'vector': 'eps',
      'illustration': 'eps',
      'video': 'mp4',
      'asset': 'jpg'
    };
    return typeMap[assetType] || 'jpg';
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  calculateDownloadSpeed(bytesDownloaded, timeElapsed) {
    if (timeElapsed === 0) return '0 B/s';
    
    const bytesPerSecond = bytesDownloaded / (timeElapsed / 1000);
    return this.formatBytes(bytesPerSecond) + '/s';
  }

  estimateTimeRemaining(bytesDownloaded, totalBytes, currentSpeed) {
    if (!totalBytes || totalBytes === 0 || currentSpeed === 0) return 'Unknown';
    
    const remainingBytes = totalBytes - bytesDownloaded;
    const secondsRemaining = remainingBytes / currentSpeed;
    
    if (secondsRemaining < 60) {
      return Math.round(secondsRemaining) + 's';
    } else if (secondsRemaining < 3600) {
      return Math.round(secondsRemaining / 60) + 'm';
    } else {
      return Math.round(secondsRemaining / 3600) + 'h';
    }
  }

  async downloadFileWithEnhancedProgress(url, filename, btn) {
    console.log('📥 Downloading file with enhanced progress tracking:', url, 'as:', filename);

    try {
      // Update progress: Starting download
      this.updateEnhancedProgress(btn, 50, 'اتصال بالخادم...', '0 B/s');

      // Fetch the file with progress tracking
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
      }

      // Check if we can get content length for accurate progress tracking
      const contentLength = response.headers.get('content-length');
      const total = parseInt(contentLength, 10);
      
      if (total && total > 0) {
        // Enhanced progress tracking with speed calculation
        const reader = response.body.getReader();
        const chunks = [];
        let received = 0;
        let lastUpdate = Date.now();
        let lastReceived = 0;
        
        this.downloadState.totalBytes = total;
        
        while (true) {
        // Simple download state check
        if (this.downloadState && this.downloadState.cancelled) {
          reader.cancel();
          throw new Error('Download cancelled by user');
        }
          
          const { done, value } = await reader.read();
          
          if (done) break;
          
          chunks.push(value);
          received += value.length;
          this.downloadState.bytesDownloaded = received;
          
          // Calculate speed and update progress every 500ms
          const now = Date.now();
          if (now - lastUpdate >= 500) {
            const timeElapsed = now - this.downloadState.startTime;
            const currentSpeed = this.calculateDownloadSpeed(received, timeElapsed);
            const percentComplete = Math.min(95, 50 + (received / total) * 45);
            const progressText = `تحميل... ${this.formatBytes(received)}/${this.formatBytes(total)}`;
            
            // Calculate estimated time remaining
            const speedInBytesPerSecond = received / (timeElapsed / 1000);
            const timeRemaining = this.estimateTimeRemaining(received, total, speedInBytesPerSecond);
            
            this.updateEnhancedProgress(btn, percentComplete, progressText, currentSpeed, timeRemaining);
            
            lastUpdate = now;
            lastReceived = received;
          }
        }

        // Create blob from chunks
        const blob = new Blob(chunks);
        
        if (blob.size === 0) {
          throw new Error('Downloaded file is empty');
        }

        console.log('📦 File blob size:', blob.size, 'bytes');
        this.updateEnhancedProgress(btn, 98, 'حفظ الملف...', 'Complete');

        // Create object URL and download
        const objectUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename || 'shutterstock-image.jpg';
        link.style.display = 'none';

        // Add to DOM, click, and remove
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the object URL
        URL.revokeObjectURL(objectUrl);

        console.log('✅ Enhanced download completed successfully');
      } else {
        // Fallback without detailed progress tracking
        this.updateEnhancedProgress(btn, 80, 'معالجة الملف...', 'Unknown');
        
        const blob = await response.blob();

        if (blob.size === 0) {
          throw new Error('Downloaded file is empty');
        }

        console.log('📦 File blob size:', blob.size, 'bytes');
        this.updateEnhancedProgress(btn, 98, 'حفظ الملف...', 'Complete');

        // Create object URL and download
        const objectUrl = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename || 'shutterstock-image.jpg';
        link.style.display = 'none';

        // Add to DOM, click, and remove
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the object URL
        URL.revokeObjectURL(objectUrl);

        console.log('✅ Download completed successfully');
      }
    } catch (error) {
      console.error('❌ Enhanced download failed:', error);

      if (error.message === 'Download cancelled by user') {
        this.updateEnhancedProgress(btn, 0, 'تم إلغاء التحميل', '0 B/s');
      } else {
        // Try fallback method
        console.log('🔄 Trying fallback download method');
        this.updateEnhancedProgress(btn, 90, 'إعادة المحاولة...', 'Fallback');
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename || 'shutterstock-image.jpg';
        link.target = '_blank';
        link.style.display = 'none';

        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        console.log('✅ Fallback download triggered');
      }
    }
  }

}

// Start the extension
new ShutterstockDownloader();
