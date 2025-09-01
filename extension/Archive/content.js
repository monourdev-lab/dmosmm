console.log(
  '🚀 DMOSMM Download Button Extension loaded on:',
  window.location.href
);

class MultiSiteDownloader {
  constructor() {
    this.apiUrl = 'http://localhost:3000/api/download';
    this.token = null;
    this.security = new DMOSMMSecurity();
    this.currentSite = this.detectSite();
    this.init();
  }

  detectSite() {
    const hostname = window.location.hostname;

    if (hostname.includes('shutterstock.com')) {
      return 'shutterstock';
    } else if (hostname.includes('freepik.com')) {
      return 'freepik';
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
    console.log('Current Site:', this.currentSite);

    // For Freepik: Allow exactly 3 scenarios
    if (this.currentSite === 'freepik') {
      // Scenario 1: Search pages (for thumbnail injection)
      if (
        url.includes('/search?') ||
        url.includes('/search/') ||
        url.includes('query=') ||
        url.includes('&query=') ||
        url.includes('?query=') ||
        pathname === '/search' ||
        pathname.startsWith('/search/') ||
        url.includes('page=') ||
        url.includes('&page=') ||
        url.includes('?page=')
      ) {
        console.log('✅ Valid Freepik search page - will inject on thumbnails');
        return true;
      }

      // Scenario 2: Individual resource pages
      if (
        url.includes('/premium-psd/') ||
        url.includes('/free-psd/') ||
        url.includes('/premium-photo/') ||
        url.includes('/free-photo/') ||
        url.includes('/premium-vector/') ||
        url.includes('/free-vector/') ||
        pathname.match(/\/(premium|free)-(psd|photo|vector)\//)
      ) {
        console.log('✅ Valid Freepik individual resource page');
        return true;
      }

      // Scenario 3: Homepage and category pages (for modal injection)
      if (
        pathname === '/' ||
        pathname.startsWith('/popular/') ||
        pathname.startsWith('/photos/') ||
        pathname.startsWith('/vectors/') ||
        pathname.startsWith('/psd/')
      ) {
        console.log('✅ Valid Freepik page for modal injection');
        return true;
      }

      console.log('🚫 Not a valid Freepik page for injection');
      return false;
    }

    // For Shutterstock
    if (this.currentSite === 'shutterstock') {
      // Allow individual image pages
      if (
        url.includes('/image-') ||
        url.includes('/photo-') ||
        url.includes('/photos/')
      ) {
        console.log('✅ Valid Shutterstock individual image page');
        return true;
      }

      // Block obvious search/browse pages
      if (
        url.includes('/search?') ||
        url.includes('/browse') ||
        url.includes('/category') ||
        pathname === '/' ||
        url.includes('page=')
      ) {
        console.log('🚫 Blocked Shutterstock search/browse page');
        return false;
      }

      // Allow other individual pages by default
      console.log('✅ Valid Shutterstock page (default allow)');
      return true;
    }

    // For unknown sites, allow
    console.log('❓ Unknown site - allowing by default');
    return true;
  }

  detectFileType(url) {
    // Detect file type from URL patterns
    if (url.includes('/premium-psd/') || url.includes('/free-psd/')) {
      return 'psd';
    } else if (
      url.includes('/premium-vector/') ||
      url.includes('/free-vector/')
    ) {
      return 'eps'; // or 'ai' or 'svg' - vectors usually come as EPS
    } else if (
      url.includes('/premium-photo/') ||
      url.includes('/free-photo/')
    ) {
      return 'jpg';
    } else if (url.includes('shutterstock.com')) {
      // Shutterstock is mostly photos
      return 'jpg';
    }

    // Check page content for file type hints
    const bodyText = document.body.textContent.toLowerCase();
    if (bodyText.includes('psd file') || bodyText.includes('photoshop')) {
      return 'psd';
    } else if (bodyText.includes('vector') || bodyText.includes('eps')) {
      return 'eps';
    } else if (
      bodyText.includes('ai file') ||
      bodyText.includes('illustrator')
    ) {
      return 'ai';
    }

    // Default to jpg
    return 'jpg';
  }

  async init() {
    console.log('🗣️ DMOSMM INIT STARTED - Extension is running!');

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

    // Inject buttons immediately
    this.injectButtons();

    // Add retry mechanism for cases where DOM isn't fully ready
    this.scheduleRetryInjection();

    // Watch for page changes
    this.watchForChanges();
  }

  scheduleRetryInjection() {
    // Retry injection a few times with small delays in case DOM isn't ready
    const retryDelays = [100, 500, 1000];

    retryDelays.forEach((delay, index) => {
      setTimeout(() => {
        // Only retry if no button exists yet
        if (!document.querySelector('.dmosmm-btn')) {
          console.log(
            `🔄 Retry injection attempt ${index + 1}/${retryDelays.length}`
          );
          this.injectButtons();
        }
      }, delay);
    });
  }

  injectButtons() {
    console.log('💉 Injecting download buttons...');

    // For search thumbnails, we want multiple buttons, so don't exit early
    const url = window.location.href;
    const isSearchPage =
      url.includes('/search?') ||
      url.includes('query=') ||
      url.includes('page=');

    if (this.currentSite === 'freepik' && isSearchPage) {
      console.log(
        '🔍 Search page detected - allowing multiple thumbnail buttons'
      );
      // Don't check for existing buttons, allow multiple on search pages
    } else {
      // For non-search pages, maintain single button policy
      const existingButtons = document.querySelectorAll('.dmosmm-btn');
      if (existingButtons.length > 0) {
        console.log(
          '⚠️ Button(s) already exist, skipping injection. Found:',
          existingButtons.length
        );
        return;
      }
    }

    // Find places to inject buttons
    this.findAndInject();
  }

  findAndInject() {
    const url = window.location.href;
    const isSearchPage =
      url.includes('/search?') ||
      url.includes('query=') ||
      url.includes('page=');

    // For search thumbnails, allow multiple buttons
    if (this.currentSite === 'freepik' && isSearchPage) {
      console.log('🔍 Search page - allowing multiple thumbnail buttons');
      // Skip global duplicate check for search pages
    } else {
      // For non-search pages, maintain single button policy
      const existingButtons = document.querySelectorAll('.dmosmm-btn');
      if (existingButtons.length > 0) {
        console.log(
          '✅ Button(s) already exist on page. Count:',
          existingButtons.length
        );
        return;
      }
    }

    console.log('🎯 Injecting for site:', this.currentSite);

    let injected = false;

    if (this.currentSite === 'shutterstock') {
      injected = this.injectForShutterstock();
    } else if (this.currentSite === 'freepik') {
      injected = this.injectForFreepik();
    }

    // Only use fallback if site-specific injection failed AND no button exists
    if (!injected && !document.querySelector('.dmosmm-btn')) {
      this.fallbackInject();
    }
  }

  injectForShutterstock() {
    console.log('🔍 Looking for Shutterstock injection points...');

    // Target Shutterstock's action buttons container - Updated selectors
    const selectors = [
      // New Shutterstock UI selectors (2024)
      '[data-automation-id="asset-actions"]',
      '[data-testid="asset-actions"]',
      '.asset-actions',
      '[class*="asset-actions"]',
      '[class*="assetActions"]',

      // Legacy selectors
      '.mui-1u1dgkq-assetDetailsActionContainers',
      '[class*="assetDetailsActionContainers"]',
      '[class*="actionContainer"]',

      // General action button areas
      '[class*="download-area"]',
      '[class*="button-container"]',
      '[class*="action-buttons"]',
    ];

    for (const selector of selectors) {
      const container = document.querySelector(selector);
      if (container) {
        this.createButton(container);
        console.log('✅ Shutterstock button injected in:', selector);
        return true;
      }
    }

    // Try to find the Download button and inject next to it
    console.log('🔍 Looking for Shutterstock Download button...');
    const downloadButton = Array.from(document.querySelectorAll('button')).find(
      (btn) =>
        btn.textContent &&
        btn.textContent.toLowerCase().includes('download') &&
        !btn.textContent.toLowerCase().includes('dmosmm')
    );

    if (downloadButton) {
      console.log(
        '🎯 Found Shutterstock Download button:',
        downloadButton.textContent
      );
      this.createButtonNextTo(downloadButton);
      console.log('✅ Shutterstock button injected next to Download button');
      return true;
    }

    // Try to find Try button and inject next to it
    const tryButton = Array.from(document.querySelectorAll('button')).find(
      (btn) =>
        btn.textContent &&
        btn.textContent.toLowerCase().includes('try') &&
        !btn.textContent.toLowerCase().includes('dmosmm')
    );

    if (tryButton) {
      console.log('🎯 Found Shutterstock Try button:', tryButton.textContent);
      this.createButtonNextTo(tryButton);
      console.log('✅ Shutterstock button injected next to Try button');
      return true;
    }

    console.log('⚠️ No Shutterstock injection point found');
    return false;
  }

  injectForFreepik() {
    const url = window.location.href;
    const pathname = window.location.pathname;

    console.log('🔍 Looking for Freepik injection points...');
    console.log('🔍 Current URL:', url);
    console.log('🔍 Current pathname:', pathname);

    // Scenario 1: Search pages - inject on thumbnails
    if (
      url.includes('/search?') ||
      url.includes('query=') ||
      url.includes('page=')
    ) {
      console.log('🔍 Scenario 1: Search page - looking for thumbnails');
      return this.injectOnSearchThumbnails();
    }

    // Scenario 2: Individual resource pages - inject next to download button
    if (
      url.includes('/premium-psd/') ||
      url.includes('/free-psd/') ||
      url.includes('/premium-photo/') ||
      url.includes('/free-photo/') ||
      url.includes('/premium-vector/') ||
      url.includes('/free-vector/')
    ) {
      console.log(
        '🔍 Scenario 2: Individual resource page - looking for download button'
      );
      return this.injectOnResourcePage();
    }

    // Scenario 3: Other pages (homepage, categories) - wait for modals
    console.log('🔍 Scenario 3: Other page - waiting for modal injection');
    return false; // Don't inject immediately, wait for modal
  }

  injectOnSearchThumbnails() {
    console.log('🔍 Injecting ONLY on search result thumbnails...');

    // First, remove any existing buttons that are in the wrong location
    document.querySelectorAll('.dmosmm-btn').forEach((btn) => {
      const isInTopArea = btn.closest(
        'nav, header, [class*="filter"], [class*="tab"], [class*="sort"], [class*="toolbar"]'
      );
      if (isInTopArea) {
        console.log('🗑️ Removing misplaced button from navigation area');
        btn.remove();
      }
    });

    // COMPLETELY NEW APPROACH: Look for images that are actually search result thumbnails
    // and not part of navigation, filters, or UI elements

    console.log('🔍 Looking for actual search result thumbnails...');

    // Find all images that might be thumbnails
    const allImages = document.querySelectorAll('img');
    console.log(`🔍 Found ${allImages.length} total images on page`);

    let totalInjected = 0;
    const processedContainers = new Set(); // Avoid duplicates

    allImages.forEach((img, imgIndex) => {
      // Get the container that would hold the download button
      const container = img.closest('figure, div, a');
      if (!container || processedContainers.has(container)) {
        return; // Skip if no container or already processed
      }

      const rect = container.getBoundingClientRect();

      // STRICT EXCLUSION CRITERIA - Do NOT inject in these areas:
      const exclusionChecks = {
        // Position-based exclusions
        tooHigh: rect.top < 200, // Too close to top of page
        tooSmall: rect.width < 100 || rect.height < 100, // Too small to be a thumbnail

        // DOM-based exclusions
        inNavigation: !!container.closest(
          'nav, header, [role="navigation"], [role="banner"]'
        ),
        inFilters: !!container.closest(
          '[class*="filter"], [class*="sort"], [class*="tab"], [id*="filter"], [id*="sort"]'
        ),
        inToolbar: !!container.closest(
          '[class*="toolbar"], [class*="menu"], [class*="dropdown"]'
        ),
        inSidebar: !!container.closest(
          'aside, [class*="sidebar"], [class*="aside"]'
        ),

        // Text-based exclusions (check if container has filter/nav text)
        hasFilterText: /filter|sort|category|menu|navigation|breadcrumb/i.test(
          container.textContent || ''
        ),
        hasNavClasses: /filter|sort|menu|nav|toolbar|header|breadcrumb/i.test(
          container.className || ''
        ),

        // Already has button
        hasButton: !!container.querySelector('.dmosmm-btn'),
      };

      // Check if ANY exclusion criteria is met
      const shouldExclude = Object.values(exclusionChecks).some(Boolean);

      if (shouldExclude) {
        console.log(`❌ Excluding image ${imgIndex + 1}:`, {
          src: img.src.substring(0, 50) + '...',
          containerClass: container.className,
          position: { top: rect.top, width: rect.width, height: rect.height },
          exclusions: Object.keys(exclusionChecks).filter(
            (key) => exclusionChecks[key]
          ),
        });
        return;
      }

      // INCLUSION CRITERIA - Must have these to be a valid thumbnail:
      const inclusionChecks = {
        hasValidImage: img.src && img.src.length > 0,
        inMainContent: !!container.closest('main, section, [role="main"]'),
        reasonableSize: rect.width >= 100 && rect.height >= 100,
        properPosition: rect.top >= 200, // Below navigation area
      };

      const shouldInclude = Object.values(inclusionChecks).every(Boolean);

      if (shouldInclude) {
        console.log(`✅ VALID THUMBNAIL ${totalInjected + 1} found:`, {
          src: img.src.substring(0, 50) + '...',
          containerClass: container.className,
          position: { top: rect.top, width: rect.width, height: rect.height },
          inclusions: inclusionChecks,
        });

        processedContainers.add(container);
        this.createThumbnailButton(container, totalInjected);
        totalInjected++;
      } else {
        console.log(`❌ Invalid thumbnail ${imgIndex + 1}:`, {
          src: img.src.substring(0, 50) + '...',
          position: { top: rect.top, width: rect.width, height: rect.height },
          failedInclusions: Object.keys(inclusionChecks).filter(
            (key) => !inclusionChecks[key]
          ),
        });
      }
    });

    // Fallback: If no thumbnails found with standard selectors, try RESTRICTED search
    if (totalInjected === 0) {
      console.log(
        '🔍 No thumbnails found with standard selectors, trying RESTRICTED fallback...'
      );

      // Only look in main content area and exclude sidebar/navigation
      const mainImages = document.querySelectorAll('main img, section img');
      console.log(`🔍 Found ${mainImages.length} images in main/section`);

      mainImages.forEach((img, index) => {
        const container = img.closest('div, figure, a');
        if (container && !container.querySelector('.dmosmm-btn')) {
          // STRICT validation for fallback - must not be in sidebar/nav/top areas
          const isInSidebar = container.closest(
            'nav, aside, .sidebar, [class*="sidebar"], [class*="nav"], .menu, [class*="menu"]'
          );
          const isInHeader = container.closest(
            'header, .header, [class*="header"]'
          );
          const isInFooter = container.closest(
            'footer, .footer, [class*="footer"]'
          );
          const isInTopArea = container.closest(
            '[class*="top"], [class*="search-bar"], [class*="toolbar"]'
          );

          // Must be in main content and look like a search result
          const isInMainContent = container.closest(
            'main, [role="main"], .main, #main, section'
          );
          const hasMinimumSize =
            container.offsetWidth > 100 && container.offsetHeight > 100; // Thumbnails should be reasonably sized

          // Additional position check
          const rect = container.getBoundingClientRect();
          const isInTopPosition = rect.top < 300;

          if (
            isInMainContent &&
            !isInSidebar &&
            !isInHeader &&
            !isInFooter &&
            !isInTopArea &&
            !isInTopPosition &&
            hasMinimumSize
          ) {
            console.log(
              `🎯 Creating RESTRICTED fallback button for image ${totalInjected + 1}`
            );
            this.createThumbnailButton(container, totalInjected);
            totalInjected++;
          } else {
            console.log(
              `❌ Skipping fallback image - not in search results area:`,
              {
                isInMainContent: !!isInMainContent,
                isInSidebar: !!isInSidebar,
                isInHeader: !!isInHeader,
                isInFooter: !!isInFooter,
                isInTopArea: !!isInTopArea,
                isInTopPosition: !!isInTopPosition,
                hasMinimumSize,
                width: container.offsetWidth,
                height: container.offsetHeight,
                topPosition: rect.top,
              }
            );
          }
        }
      });
    }

    console.log(`✅ Total thumbnail buttons injected: ${totalInjected}`);

    // If still no injection, log debugging info
    if (totalInjected === 0) {
      console.log('⚠️ DEBUG: No thumbnails found! Page structure:');
      console.log('Body classes:', document.body.className);
      console.log('Main element:', document.querySelector('main'));
      console.log(
        'All divs in main:',
        document.querySelectorAll('main div').length
      );
      console.log('All figures:', document.querySelectorAll('figure').length);
      console.log('All images:', document.querySelectorAll('img').length);
    }

    return totalInjected > 0;
  }

  injectOnResourcePage() {
    console.log('🔍 Injecting on individual resource page...');

    // First priority: Look for the specific download button with data-cy
    const specificDownloadBtn = document.querySelector(
      '[data-cy="download-button"]'
    );
    if (specificDownloadBtn) {
      console.log(
        '🎯 Found specific download button with data-cy="download-button"'
      );
      this.createFreepikButtonNextTo(specificDownloadBtn);
      return true;
    }

    // Second priority: Look for any download button
    const downloadBtn = Array.from(document.querySelectorAll('button')).find(
      (btn) =>
        btn.textContent &&
        btn.textContent.toLowerCase().includes('download') &&
        !btn.textContent.toLowerCase().includes('dmosmm')
    );

    if (downloadBtn) {
      console.log('🎯 Found download button:', downloadBtn.textContent);
      this.createFreepikButtonNextTo(downloadBtn);
      return true;
    }

    console.log('⚠️ No download button found on resource page');
    return false;
  }

  fallbackInject() {
    console.log('🔄 Using fallback injection methods...');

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
        if (this.currentSite === 'freepik') {
          this.createFreepikButton(container);
        } else {
          this.createButton(container);
        }
        console.log('✅ Fallback button injected near:', selector);
        return;
      }
    }

    // Try to inject in any suitable container
    for (const containerSelector of buttonContainers) {
      const container = document.querySelector(containerSelector);
      if (container) {
        if (this.currentSite === 'freepik') {
          this.createFreepikButton(container);
        } else {
          this.createButton(container);
        }
        console.log('✅ Fallback button injected in:', containerSelector);
        return;
      }
    }

    // Last resort: create floating button
    console.log('🔄 All injection methods failed - creating floating button');
    this.createFloatingButton();
  }

  createButton(container) {
    // Double-check no button exists before creating
    if (document.querySelector('.dmosmm-btn')) {
      console.log('⚠️ Button already exists, skipping creation');
      return;
    }

    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn';
    btn.innerHTML = '📥 تحميل DMOSMM';

    btn.onclick = () => this.handleDownload(btn);

    container.appendChild(btn);
    console.log('✅ Button injected');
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

    btn.onclick = () => this.handleDownload(btn);

    // Insert the button right after the target button
    targetButton.parentNode.insertBefore(btn, targetButton.nextSibling);
    console.log('✅ DMOSMM button inserted next to target button');
  }

  createFreepikButton(container) {
    // Double-check no button exists before creating
    if (document.querySelector('.dmosmm-btn')) {
      console.log('⚠️ Button already exists, skipping creation');
      return;
    }

    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-freepik';
    btn.innerHTML = '📥 DMOSMM Download';

    // Style the button to match Freepik's UI better
    btn.style.cssText = `
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 8px !important;
      padding: 12px 20px !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      transition: all 0.3s ease !important;
      margin: 8px 0 !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px !important;
      min-width: 140px !important;
      box-shadow: 0 2px 8px rgba(255, 107, 53, 0.25) !important;
      text-decoration: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
      position: relative !important;
    `;

    // Add hover effects
    btn.onmouseover = () => {
      btn.style.transform = 'translateY(-2px)';
      btn.style.boxShadow = '0 4px 12px rgba(255, 107, 53, 0.4)';
    };

    btn.onmouseout = () => {
      btn.style.transform = 'translateY(0)';
      btn.style.boxShadow = '0 2px 8px rgba(255, 107, 53, 0.25)';
    };

    btn.onclick = () => this.handleDownload(btn);

    container.appendChild(btn);
    console.log('✅ Freepik-styled button injected');
  }

  createThumbnailButton(thumbnail, index) {
    // Check if this thumbnail already has a button
    if (thumbnail.querySelector('.dmosmm-btn')) {
      return;
    }

    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-thumbnail';
    btn.innerHTML = '📥 DMOSMM';

    // Style for thumbnail overlay
    btn.style.cssText = `
      position: absolute !important;
      top: 8px !important;
      right: 8px !important;
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 4px !important;
      padding: 4px 8px !important;
      font-size: 10px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      opacity: 0.9 !important;
      transition: all 0.2s ease !important;
      max-width: 80px !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      white-space: nowrap !important;
      border: 1px solid rgba(255, 255, 255, 0.2) !important;
      backdrop-filter: blur(2px) !important;
    `;

    btn.onmouseover = () => {
      btn.style.opacity = '1';
      btn.style.transform = 'scale(1.05)';
    };

    btn.onmouseout = () => {
      btn.style.opacity = '0.9';
      btn.style.transform = 'scale(1)';
    };

    // Extract data from thumbnail
    const resourceId =
      thumbnail.getAttribute('data-resource-id') ||
      thumbnail.getAttribute('data-id') ||
      thumbnail
        .querySelector('[data-resource-id]')
        ?.getAttribute('data-resource-id');

    if (resourceId) {
      btn.setAttribute('data-resource-id', resourceId);
    }

    btn.onclick = (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.handleDownload(btn);
    };

    // Ensure thumbnail has relative positioning and proper containment
    if (getComputedStyle(thumbnail).position === 'static') {
      thumbnail.style.position = 'relative';
    }

    // Ensure the thumbnail container clips overflow to prevent buttons from escaping
    thumbnail.style.overflow = 'visible';

    // Create a wrapper to contain the button properly
    const buttonWrapper = document.createElement('div');
    buttonWrapper.style.cssText = `
      position: absolute !important;
      top: 0 !important;
      right: 0 !important;
      width: 100% !important;
      height: 100% !important;
      pointer-events: none !important;
      z-index: 100 !important;
    `;

    // Make only the button clickable
    btn.style.pointerEvents = 'auto';

    buttonWrapper.appendChild(btn);
    thumbnail.appendChild(buttonWrapper);
    console.log(`✅ Thumbnail button ${index + 1} injected`);
  }

  injectModalButton(modal) {
    console.log('🎭 Injecting button into modal...');

    // Look for download button in modal to inject next to
    const modalDownloadBtn =
      modal.querySelector('button[data-cy="download-button"]') ||
      Array.from(modal.querySelectorAll('button')).find(
        (btn) =>
          btn.textContent && btn.textContent.toLowerCase().includes('download')
      );

    if (modalDownloadBtn) {
      console.log('🎯 Found download button in modal');
      this.createFreepikModalButtonNextTo(modalDownloadBtn, modal);
      return true;
    }

    // Fallback: inject in modal header/actions area
    const modalContainers = [
      'header',
      '.header',
      '[class*="header"]',
      '[class*="actions"]',
      '[class*="buttons"]',
    ];

    for (const selector of modalContainers) {
      const container = modal.querySelector(selector);
      if (container) {
        this.createFreepikModalButton(null, modal, container);
        console.log('✅ Modal button injected in:', selector);
        return true;
      }
    }

    console.log('⚠️ Could not find suitable modal injection point');
    return false;
  }

  createFreepikModalButtonNextTo(targetButton, modal) {
    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-freepik-modal-inline';
    btn.innerHTML = '📥';

    // Style to match target button in modal
    const targetStyles = window.getComputedStyle(targetButton);
    btn.style.cssText = `
      background: linear-gradient(135deg, #f7931e 0%, #f7931e 100%) !important;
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
      z-index: 999999 !important;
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

    // Store modal context for data extraction
    btn.modalContext = modal;
    btn.onclick = () => this.handleModalDownload(btn);

    // Insert next to the download button
    targetButton.parentNode.insertBefore(btn, targetButton.nextSibling);
    console.log('✅ DMOSMM modal button inserted next to download button');
  }

  createFreepikButtonNextTo(targetButton) {
    // Global check: Don't inject if ANY button exists on the page
    const existingButtons = document.querySelectorAll('.dmosmm-btn');
    if (existingButtons.length > 0) {
      console.log(
        '✅ DMOSMM button already exists on page, skipping injection'
      );
      return;
    }

    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-freepik-inline';
    btn.innerHTML = '📥 تحميل DMOSMM';

    // Style the button to match the target download button exactly
    const targetStyles = window.getComputedStyle(targetButton);
    btn.style.cssText = `
      background: linear-gradient(135deg, #f7931e 0%, #f7931e 100%) !important;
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
      z-index: 9999 !important;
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

    btn.onclick = () => this.handleDownload(btn);

    // Insert the button right after the target download button
    targetButton.parentNode.insertBefore(btn, targetButton.nextSibling);
    console.log('✅ DMOSMM button inserted next to download button');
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

    btn.onclick = () => this.handleDownload(btn);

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

      // Set loading state
      const originalText = btn.innerHTML;
      btn.innerHTML = '⏳ جاري التحميل...';
      btn.disabled = true;
      btn.classList.add('downloading');
      btn.style.opacity = '0.7';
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

        // Extract and validate image data (use modal data if available)
        const rawImageData = btn.imageData || this.extractImageData();
        console.log('🔍 Raw image data:', rawImageData);
        if (btn.imageData) {
          console.log('✅ Using modal-extracted image data');
        }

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

            await this.downloadFile(result.data.downloadUrl, finalFilename);

            // Show success message
            this.showNotification('✅ تم التحميل بنجاح!', 'success');

            // Change button to show success but keep it disabled
            btn.innerHTML = '✅ تم التحميل بنجاح!';
            btn.style.background =
              'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
            btn.style.opacity = '1';
            btn.disabled = true;
            btn.classList.add('downloading');
            downloadSuccessful = true;

            console.log(
              '🎉 Download successful, button will stay disabled for 3 seconds'
            );

            setTimeout(() => {
              btn.innerHTML = originalText;
              btn.disabled = false;
              btn.classList.remove('downloading');
              btn.style.opacity = '1';
              btn.style.cursor = 'pointer';
              btn.style.background = '';
              console.log('✅ Button enabled again after 3 seconds');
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
        btn.innerHTML = originalText;
        btn.disabled = false;
        btn.classList.remove('downloading');
        btn.style.opacity = '1';
        btn.style.cursor = 'pointer';
        btn.style.background = '';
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

  async downloadFile(url, filename) {
    console.log('📥 Downloading file:', url, 'as:', filename);

    try {
      // First, try to fetch the file to ensure it's accessible
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `Failed to fetch file: ${response.status} ${response.statusText}`
        );
      }

      // Get the blob
      const blob = await response.blob();

      if (blob.size === 0) {
        throw new Error('Downloaded file is empty');
      }

      console.log('📦 File blob size:', blob.size, 'bytes');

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
      setTimeout(() => URL.revokeObjectURL(objectUrl), 100);

      console.log('✅ Download triggered successfully');
    } catch (error) {
      console.error('❌ Download failed:', error);

      // Fallback to simple anchor method
      console.log('🔄 Trying fallback download method');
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
    } else if (this.currentSite === 'freepik') {
      this.extractFreepikData(data, url);
    }

    // Fallback extraction if site-specific extraction failed
    if (!data.id) {
      this.extractGenericData(data, url);
    }

    // Get image element (site-agnostic)
    this.extractImageElement(data);

    // Get title (site-agnostic)
    this.extractTitle(data);

    data.url = url;

    console.log('🔍 Final extracted data:', data);
    return data;
  }

  extractShutterstockData(data, url) {
    console.log('🔍 Extracting Shutterstock data...');

    let match;

    // Shutterstock patterns
    // Pattern 1: /image-something-123456
    match = url.match(/image-[^/]*-(\d+)/);
    if (match) {
      data.id = match[1];
      console.log('🎯 Found Shutterstock ID with pattern 1:', data.id);
      return;
    }

    // Pattern 2: /photo-123456
    match = url.match(/photo[\/-](\d+)/);
    if (match) {
      data.id = match[1];
      console.log('🎯 Found Shutterstock ID with pattern 2:', data.id);
      return;
    }
  }

  extractFreepikData(data, url) {
    console.log('🔍 Extracting Freepik data...');

    let match;

    // Freepik patterns - Enhanced to support all file types
    // Pattern 1: /premium-psd/model-house-hand_411872283.htm
    match = url.match(
      /(?:premium-psd|free-psd|premium-photo|free-photo|premium-vector|free-vector)[\/_-].*?_(\d{6,})/
    );
    if (match) {
      data.id = match[1];
      console.log(
        '🎯 Found Freepik ID with pattern 1 (PSD/Photo/Vector):',
        data.id
      );
      return;
    }

    // Pattern 2: freepik.com/.../123456 or freepik.com/.../.../123456
    match = url.match(/freepik\.com\/.*?\/(\d{6,})(?:[\/.#?]|$)/);
    if (match) {
      data.id = match[1];
      console.log('🎯 Found Freepik ID with pattern 2 (direct ID):', data.id);
      return;
    }

    // Pattern 3: Look for underscore followed by digits (common Freepik pattern)
    match = url.match(/_(\d{6,})(?:\.htm|\.html|$|#|\?)/);
    if (match) {
      data.id = match[1];
      console.log(
        '🎯 Found Freepik ID with pattern 3 (underscore pattern):',
        data.id
      );
      return;
    }

    // Pattern 4: Any sequence of 6+ digits before file extension or end
    match = url.match(/(\d{6,})(?:\.htm|\.html|$|#|\?)/);
    if (match) {
      data.id = match[1];
      console.log('🎯 Found Freepik ID with pattern 4 (fallback):', data.id);
      return;
    }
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
    } else if (this.currentSite === 'freepik') {
      img = document.querySelector(
        'img[src*="freepik"], img[src*="image.freepik"], img[alt*="freepik"], .preview img, [class*="preview"] img'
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

  showNotification(message, type) {
    // Remove existing notifications
    document
      .querySelectorAll('.dmosmm-notification')
      .forEach((n) => n.remove());

    const notification = document.createElement('div');
    notification.className = `dmosmm-notification ${type}`;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => notification.remove(), 4000);
  }

  watchForChanges() {
    let timeout;
    let currentUrl = window.location.href;

    new MutationObserver((mutations) => {
      // Immediate check for modal changes - no timeout delay
      this.checkForModalChanges(mutations);

      // Debounced check for other changes
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        // Check if URL has changed (for SPA navigation)
        const newUrl = window.location.href;
        if (newUrl !== currentUrl) {
          console.log('🔄 URL changed from', currentUrl, 'to', newUrl);
          currentUrl = newUrl;

          // Remove existing buttons
          document
            .querySelectorAll('.dmosmm-btn')
            .forEach((btn) => btn.remove());

          // Recheck page validity and inject if appropriate
          if (this.isValidPageForInjection()) {
            this.injectButtons(); // Immediate injection
          } else {
            console.log('🚫 New page is not valid for injection');
          }
        } else {
          // For search pages, check if new thumbnails were added and inject on them
          const url = window.location.href;
          const isSearchPage =
            url.includes('/search?') ||
            url.includes('query=') ||
            url.includes('page=');

          if (this.currentSite === 'freepik' && isSearchPage) {
            // On search pages, always try to inject on new thumbnails
            console.log(
              '🔍 Search page - checking for new thumbnails to inject on'
            );
            this.injectOnSearchThumbnails();
          } else {
            // Just re-inject if page is valid and no button exists
            if (
              this.isValidPageForInjection() &&
              !document.querySelector('.dmosmm-btn')
            ) {
              this.injectButtons();
            }
          }
        }
      }, 100); // Very fast response
    }).observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true, // Watch for attribute changes
      attributeFilter: ['class', 'style', 'data-testid', 'data-cy'], // Specific attributes
      characterData: false, // Don't watch text changes to reduce noise
    });

    // Also listen for history changes (back/forward buttons)
    window.addEventListener('popstate', () => {
      console.log('🔄 History changed - rechecking page validity');
      document.querySelectorAll('.dmosmm-btn').forEach((btn) => btn.remove());

      if (this.isValidPageForInjection()) {
        this.injectButtons();
      }
    });
  }

  checkForModalChanges(mutations) {
    // Enhanced modal detection for dynamic content
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        for (const addedNode of mutation.addedNodes) {
          if (addedNode.nodeType === Node.ELEMENT_NODE) {
            console.log('🔍 Checking added node:', {
              tagName: addedNode.tagName,
              className: addedNode.className,
              id: addedNode.id,
            });

            // Check for new search result thumbnails being added
            const url = window.location.href;
            const isSearchPage =
              url.includes('/search?') ||
              url.includes('query=') ||
              url.includes('page=');

            if (this.currentSite === 'freepik' && isSearchPage) {
              // Check if this new node or its children look like thumbnails
              const newThumbnails = addedNode.querySelectorAll
                ? addedNode.querySelectorAll(
                    'figure, [data-resource-id], [data-id]'
                  )
                : [];

              if (
                newThumbnails.length > 0 ||
                addedNode.matches?.('figure') ||
                addedNode.getAttribute?.('data-resource-id') ||
                addedNode.getAttribute?.('data-id')
              ) {
                console.log('🔍 New thumbnails detected, injecting buttons');
                setTimeout(() => this.injectOnSearchThumbnails(), 100); // Small delay for DOM to settle
              }
            }

            // Modal detection for non-search pages
            if (!isSearchPage && !document.querySelector('.dmosmm-btn')) {
              // Check if this looks like a modal or overlay with download capability
              if (this.isModal(addedNode)) {
                console.log(
                  '🎭 Modal detected, checking for download capability'
                );
                const hasDownload =
                  addedNode.querySelector(
                    'button[data-cy="download-button"]'
                  ) ||
                  Array.from(addedNode.querySelectorAll('button')).some(
                    (btn) =>
                      btn.textContent &&
                      btn.textContent.toLowerCase().includes('download')
                  );

                if (hasDownload) {
                  console.log(
                    '🎭 Modal has download capability, injecting button'
                  );
                  this.injectButtons();
                }
              }
            }

            // Freepik modal injection (Scenario 3: Preview modals)
            if (this.currentSite === 'freepik') {
              // Check if this is a modal with download capability
              if (this.isModal(addedNode)) {
                const hasDownloadButton =
                  addedNode.querySelector(
                    'button[data-cy="download-button"]'
                  ) ||
                  Array.from(addedNode.querySelectorAll('button')).some(
                    (btn) =>
                      btn.textContent &&
                      btn.textContent.toLowerCase().includes('download')
                  );

                if (
                  hasDownloadButton &&
                  !addedNode.querySelector('.dmosmm-btn')
                ) {
                  console.log(
                    '🎭 Freepik modal with download detected - injecting button'
                  );
                  this.injectModalButton(addedNode);
                }
              }
            }
          }
        }
      }

      // Also check for attribute changes that might indicate modal visibility
      if (mutation.type === 'attributes') {
        const target = mutation.target;
        if (target.nodeType === Node.ELEMENT_NODE) {
          // Check if element became visible or got modal-like attributes
          const style = window.getComputedStyle(target);
          if (
            (style.display === 'block' || style.display === 'flex') &&
            (style.position === 'fixed' || style.position === 'absolute') &&
            parseInt(style.zIndex) > 100 &&
            !document.querySelector('.dmosmm-btn')
          ) {
            // Only if no button exists
            console.log(
              '🎭 Element attribute changed to modal-like state:',
              target
            );
            if (this.isModal(target)) {
              // Only inject if modal has download capability
              const hasDownload =
                target.querySelector('button[data-cy="download-button"]') ||
                Array.from(target.querySelectorAll('button')).some(
                  (btn) =>
                    btn.textContent &&
                    btn.textContent.toLowerCase().includes('download')
                );

              if (hasDownload) {
                console.log('🎭 Modal with download capability detected');
                this.injectButtons();
              }
            }
          }
        }
      }
    }
  }

  getModalSelectors() {
    return [
      '[role="dialog"]',
      '[role="modal"]',
      '.modal',
      '[class*="modal"]',
      '.overlay',
      '[class*="overlay"]',
      '.popup',
      '[class*="popup"]',
      '[class*="lightbox"]',
      '[class*="preview"]',
      '[data-testid*="modal"]',
      '[data-testid*="dialog"]',
      '[data-testid*="overlay"]',
      // Freepik-specific modal selectors
      '[data-testid="resource-preview"]',
      '[data-testid*="preview"]',
      '[class*="resource-preview"]',
      '[class*="cross-selling"]',
      '[class*="photo-preview"]',
      '[class*="image-preview"]',
      '[class*="asset-preview"]',
      '[id*="preview"]',
      '[id*="modal"]',
      // Cross-selling and recommendation modals
      '[class*="cross"]',
      '[class*="recommendation"]',
      '[class*="similar"]',
      '[class*="related"]',
      // Additional patterns for dynamic modals
      'div[style*="position: fixed"]',
      'div[style*="z-index"]',
      // Very broad selectors for any large overlay
      'div[style*="position: absolute"][style*="top: 0"]',
      'div[style*="position: absolute"][style*="left: 0"]'
    ];
  }

  isModal(element) {
    // Enhanced modal detection for Freepik preview modals
    const modalSelectors = this.getModalSelectors();

    // Check if the element itself matches modal patterns
    for (const selector of modalSelectors) {
      if (element.matches && element.matches(selector)) {
        console.log('🎯 Modal detected by selector:', selector);
        return true;
      }
    }

    // Get computed styles
    const style = window.getComputedStyle(element);
    const hasFixedPosition = style.position === 'fixed';
    const hasAbsolutePosition = style.position === 'absolute';
    const hasHighZIndex = parseInt(style.zIndex) > 50; // Even lower threshold for cross-selling modals
    const coversScreen =
      element.offsetWidth > window.innerWidth * 0.2 && // Much lower threshold
      element.offsetHeight > window.innerHeight * 0.2;

    // Check for download button within the element (expanded search)
    const hasDownloadButton =
      element.querySelector &&
      (element.querySelector('button[data-cy="download-button"]') ||
        element.querySelector('[data-testid="download-button"]') ||
        element.querySelector('[class*="download"]') ||
        element.querySelector('button[class*="premium"]') ||
        element.querySelector('button[class*="download"]') ||
        Array.from(element.querySelectorAll('button, [role="button"], a[class*="download"], a[class*="premium"]')).some(
          (btn) =>
            btn.textContent &&
            (btn.textContent.toLowerCase().includes('download') ||
             btn.textContent.toLowerCase().includes('premium') ||
             btn.textContent.toLowerCase().includes('free') ||
             btn.textContent.toLowerCase().includes('descargar') ||
             btn.textContent.toLowerCase().includes('télécharger'))
        ));

    // Check for Freepik-specific indicators (expanded)
    const hasFreepikModalClass = 
      element.className && (
        element.className.includes('modal') ||
        element.className.includes('preview') ||
        element.className.includes('overlay') ||
        element.className.includes('dialog') ||
        element.className.includes('cross') ||
        element.className.includes('selling') ||
        element.className.includes('lightbox')
      );

    // Check if it's a large overlay covering significant screen area
    const isSignificantOverlay = 
      (hasFixedPosition || hasAbsolutePosition) &&
      element.offsetWidth > window.innerWidth * 0.4 &&
      element.offsetHeight > window.innerHeight * 0.4;

    // Check for modal-like behavior indicators
    const hasModalBehavior = 
      element.querySelector && (
        element.querySelector('[class*="close"]') ||
        element.querySelector('[class*="dismiss"]') ||
        element.querySelector('button[aria-label*="close"]') ||
        element.querySelector('[role="button"][aria-label*="close"]')
      );

    // Very relaxed criteria for Freepik modals (including cross-selling)
    const isLikelyModal = 
      (hasFixedPosition && hasHighZIndex) ||
      (hasAbsolutePosition && hasHighZIndex && coversScreen) ||
      (hasDownloadButton && (hasFixedPosition || hasAbsolutePosition)) ||
      hasFreepikModalClass ||
      isSignificantOverlay ||
      (hasModalBehavior && (hasFixedPosition || hasAbsolutePosition));

    if (isLikelyModal) {
      console.log('🎯 Element detected as modal:', {
        hasFixedPosition,
        hasAbsolutePosition,
        hasHighZIndex,
        zIndex: style.zIndex,
        coversScreen,
        hasDownloadButton,
        hasFreepikModalClass,
        isSignificantOverlay,
        hasModalBehavior,
        className: element.className,
        tagName: element.tagName,
        offsetWidth: element.offsetWidth,
        offsetHeight: element.offsetHeight
      });
    }

    return isLikelyModal;
  }
  createFreepikModalButton(targetButton, modal, container = null) {
    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-freepik-modal';
    btn.innerHTML = '📥 تحميل DMOSMM';

    // Style for modal context with higher z-index
    btn.style.cssText = `
      background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%) !important;
      color: white !important;
      border: none !important;
      border-radius: 8px !important;
      padding: 12px 20px !important;
      font-size: 14px !important;
      font-weight: 600 !important;
      cursor: pointer !important;
      transition: all 0.3s ease !important;
      margin: 8px !important;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 8px !important;
      min-width: 140px !important;
      box-shadow: 0 4px 12px rgba(255, 107, 53, 0.3) !important;
      text-decoration: none !important;
      user-select: none !important;
      -webkit-user-select: none !important;
      position: relative !important;
      z-index: 999999 !important;
    `;

    // Add hover effects
    btn.onmouseover = () => {
      btn.style.transform = 'translateY(-2px)';
      btn.style.boxShadow = '0 6px 16px rgba(255, 107, 53, 0.4)';
    };

    btn.onmouseout = () => {
      btn.style.transform = 'translateY(0)';
      btn.style.boxShadow = '0 4px 12px rgba(255, 107, 53, 0.3)';
    };

    // Store modal reference for data extraction
    btn.modalContext = modal;
    btn.onclick = () => this.handleModalDownload(btn);

    // Inject the button
    if (targetButton) {
      // Insert next to target button
      targetButton.parentNode.insertBefore(btn, targetButton.nextSibling);
      console.log('✅ DMOSMM modal button inserted next to download button');
    } else if (container) {
      // Insert in container
      container.appendChild(btn);
      console.log('✅ DMOSMM modal button inserted in container');
    }
  }

  async handleModalDownload(btn) {
    try {
      // Extract image data from modal context
      const modal = btn.modalContext;
      const modalImageData = this.extractModalImageData(modal);

      console.log('🔍 Modal image data extracted:', modalImageData);

      // If we found modal-specific data, use it; otherwise fall back to normal extraction
      const imageData = modalImageData.id
        ? modalImageData
        : this.extractImageData();

      // Store the image data temporarily on the button for the download handler
      btn.imageData = imageData;

      // Use the regular download handler
      return this.handleDownload(btn);
    } catch (error) {
      console.error('❌ Modal download failed:', error);
      return this.handleDownload(btn); // Fallback to regular handler
    }
  }

  extractModalImageData(modal) {
    const data = {};

    console.log('🔍 Extracting image data from modal:', modal);

    // Try to find image ID from modal elements
    const imgElements = modal.querySelectorAll(
      'img[data-id], img[data-asset-id], img[data-image-id], img[data-resource-id], img[src*="freepik"]'
    );

    for (const img of imgElements) {
      // Check data attributes first
      const imgId =
        img.getAttribute('data-id') ||
        img.getAttribute('data-asset-id') ||
        img.getAttribute('data-image-id') ||
        img.getAttribute('data-resource-id');

      if (imgId && /\d{6,}/.test(imgId)) {
        data.id = imgId;
        data.src = img.src;
        data.alt = img.alt;
        console.log('🎯 Found modal image ID from data attribute:', data.id);
        break;
      }

      // Check image src for ID patterns
      if (img.src) {
        const srcMatch = img.src.match(/(\d{6,})/);
        if (srcMatch) {
          data.id = srcMatch[1];
          data.src = img.src;
          data.alt = img.alt;
          console.log('🎯 Found modal image ID from src:', data.id);
          break;
        }
      }
    }

    // Try to find ID from modal's own attributes or content
    if (!data.id) {
      const modalId =
        modal.getAttribute('data-id') ||
        modal.getAttribute('data-resource-id') ||
        modal.getAttribute('data-asset-id');

      if (modalId && /\d{6,}/.test(modalId)) {
        data.id = modalId;
        console.log('🎯 Found modal ID from modal attributes:', data.id);
      }
    }

    // Look for ID patterns in modal's text content or class names
    if (!data.id) {
      const modalContent = modal.textContent || '';
      const modalClasses = modal.className || '';
      const combinedText = modalContent + ' ' + modalClasses;

      const idMatch = combinedText.match(/(\d{6,})/);
      if (idMatch) {
        data.id = idMatch[1];
        console.log('🎯 Found modal ID from content/classes:', data.id);
      }
    }

    // Get modal title
    const titleElements = modal.querySelectorAll(
      'h1, h2, h3, .title, [class*="title"], [data-testid*="title"]'
    );
    for (const titleEl of titleElements) {
      if (titleEl.textContent && titleEl.textContent.trim()) {
        data.title = titleEl.textContent.trim();
        console.log('📝 Found modal title:', data.title);
        break;
      }
    }

    // Use current page URL as fallback
    data.url = window.location.href;

    console.log('🔍 Final modal image data:', data);
    return data;
  }
}

// Start the extension
new MultiSiteDownloader();
