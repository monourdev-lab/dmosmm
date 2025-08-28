console.log('🚀 DMOSMM Download Button Extension loaded on:', window.location.href);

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
    
    // For Freepik: Allow injection anywhere we can find a download button
    if (this.currentSite === 'freepik') {
      console.log('✅ Valid Freepik page - will look for download buttons to inject next to');
      return true;
    }
    
    // For Shutterstock
    if (this.currentSite === 'shutterstock') {
      // Allow individual image pages
      if (url.includes('/image-') || url.includes('/photo-') || url.includes('/photos/')) {
        console.log('✅ Valid Shutterstock individual image page');
        return true;
      }
      
      // Block obvious search/browse pages
      if (url.includes('/search?') || url.includes('/browse') || 
          url.includes('/category') || pathname === '/' || 
          url.includes('page=')) {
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
    } else if (url.includes('/premium-vector/') || url.includes('/free-vector/')) {
      return 'eps'; // or 'ai' or 'svg' - vectors usually come as EPS
    } else if (url.includes('/premium-photo/') || url.includes('/free-photo/')) {
      return 'jpg';
    } else if (url.includes('/premium-ai-image/')) {
      return 'jpg'; // AI generated images are typically JPG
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
    } else if (bodyText.includes('ai file') || bodyText.includes('illustrator')) {
      return 'ai';
    }
    
    // Default to jpg
    return 'jpg';
  }

  async init() {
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

    // Wait for page to load and inject buttons
    setTimeout(() => this.injectButtons(), 2000);
    
    // Watch for page changes
    this.watchForChanges();
  }

  injectButtons() {
    console.log('💉 Injecting download buttons...');
    
    // Remove existing buttons
    document.querySelectorAll('.dmosmm-btn').forEach(btn => btn.remove());

    // Find places to inject buttons
    this.findAndInject();
  }

  findAndInject() {
    // Only inject if we haven't already
    if (document.querySelector('.dmosmm-btn')) {
      console.log('✅ Button already exists');
      return;
    }
    
    console.log('🎯 Injecting for site:', this.currentSite);
    
    let injected = false;
    
    if (this.currentSite === 'shutterstock') {
      injected = this.injectForShutterstock();
    } else if (this.currentSite === 'freepik') {
      injected = this.injectForFreepik();
    }
    
    // Fallback injection if site-specific injection failed
    if (!injected) {
      this.fallbackInject();
    }
  }
  
  injectForShutterstock() {
    // Target Shutterstock's action buttons container
    const selectors = [
      '.mui-1u1dgkq-assetDetailsActionContainers',
      '[class*="assetDetailsActionContainers"]',
      '[class*="actionContainer"]',
      '[data-automation-id="asset-actions"]'
    ];
    
    for (const selector of selectors) {
      const container = document.querySelector(selector);
      if (container) {
        this.createButton(container);
        console.log('✅ Shutterstock button injected in:', selector);
        return true;
      }
    }
    
    return false;
  }
  
  injectForFreepik() {
    console.log('🔍 Looking for Freepik download buttons...');
    
    // Debug: Log all buttons on the page
    const allButtons = document.querySelectorAll('button');
    console.log('🔍 Found', allButtons.length, 'buttons on page');
    allButtons.forEach((btn, index) => {
      console.log(`Button ${index + 1}:`, {
        textContent: btn.textContent?.trim(),
        className: btn.className,
        dataCy: btn.getAttribute('data-cy'),
        id: btn.id
      });
    });
    
    // First priority: Look for the specific download button with data-cy
    const specificDownloadBtn = document.querySelector('[data-cy="download-button"]');
    if (specificDownloadBtn) {
      console.log('🎯 Found specific download button with data-cy="download-button"');
      this.createFreepikButtonNextTo(specificDownloadBtn);
      console.log('✅ Freepik button injected next to specific download button');
      return true;
    }
    
    // Second priority: Look for Download button by text (more aggressive)
    const downloadBtnByText = Array.from(document.querySelectorAll('button')).find(btn => 
      btn.textContent && btn.textContent.trim().toLowerCase() === 'download'
    );
    
    if (downloadBtnByText) {
      console.log('🎯 Found Download button by exact text match');
      this.createFreepikButtonNextTo(downloadBtnByText);
      console.log('✅ Freepik button injected next to Download button');
      return true;
    }
    
    // Third priority: Look for any button containing "download"
    const downloadBtn = Array.from(document.querySelectorAll('button')).find(btn => 
      btn.textContent && btn.textContent.toLowerCase().includes('download') && 
      !btn.textContent.toLowerCase().includes('dmosmm')
    );
    
    if (downloadBtn) {
      console.log('🎯 Found button containing "download":', downloadBtn.textContent);
      this.createFreepikButtonNextTo(downloadBtn);
      console.log('✅ Freepik button injected next to download button');
      return true;
    }
    
    // Fourth priority: Target Freepik's download/action area - more specific selectors
    const selectors = [
      '[data-testid="resource-actions"]',
      '.resource__actions',
      '[class*="resource-actions"]',
      '[class*="download-actions"]',
      '.download-buttons',
      '[class*="actions"]:not([class*="search"]):not([class*="filter"])',
      '.download-section',
      '[class*="download-section"]',
      'header',
      '.header'
    ];
    
    for (const selector of selectors) {
      const container = document.querySelector(selector);
      if (container) {
        this.createFreepikButton(container);
        console.log('✅ Freepik button injected in:', selector);
        return true;
      }
    }
    
    // Fifth priority: Look for premium/buy buttons
    const premiumBtn = Array.from(document.querySelectorAll('button, .btn, [class*="btn"], [class*="button"]')).find(btn => 
      (btn.textContent && (
        btn.textContent.toLowerCase().includes('premium') ||
        btn.textContent.toLowerCase().includes('get premium') ||
        btn.textContent.toLowerCase().includes('buy')
      )) && !btn.textContent.toLowerCase().includes('dmosmm')
    );
    
    if (premiumBtn) {
      const container = premiumBtn.parentElement;
      this.createFreepikButton(container);
      console.log('✅ Freepik button injected near premium button');
      return true;
    }
    
    // Sixth priority: Look for the right sidebar or header
    const containers = [
      '.sidebar', 
      '[class*="sidebar"]', 
      '.right-panel', 
      '[class*="right-panel"]', 
      '[class*="aside"]',
      'header',
      '.top-bar',
      '[class*="top-bar"]'
    ];
    
    for (const selector of containers) {
      const container = document.querySelector(selector);
      if (container) {
        this.createFreepikButton(container);
        console.log('✅ Freepik button injected in container:', selector);
        return true;
      }
    }
    
    console.log('⚠️ No suitable Freepik injection point found');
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
      'body'
    ];
    
    // General fallback: Look for Save/Try/Download buttons area
    const buttonSelectors = ['save', 'download', 'try', 'premium', 'buy', 'free'];
    
    for (const selector of buttonSelectors) {
      const btn = Array.from(document.querySelectorAll('button, .btn, [class*="btn"]')).find(btn => 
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
    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn';
    btn.innerHTML = '📥 تحميل DMOSMM';
    
    btn.onclick = () => this.handleDownload(btn);
    
    container.appendChild(btn);
    console.log('✅ Button injected');
  }

  createFreepikButton(container) {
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
      z-index: 1000 !important;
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

  createFreepikButtonNextTo(targetButton) {
    const btn = document.createElement('button');
    btn.className = 'dmosmm-btn dmosmm-freepik-inline';
    btn.innerHTML = '📥 DMOSMM';
    
    // Style the button to match the target download button exactly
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
      z-index: 1000 !important;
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
          const userToken = prompt(`To use DMOSMM extension, you need a token.\n\n1. Go to http://localhost:3000/dashboard/settings\n2. Generate an Extension Token\n3. Copy and paste it here\n\nEnter your extension token:`);
          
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
          selectedPlan: 'credit'
        };
        
        console.log('🔍 Request body:', requestBody);
        console.log('🔍 Token status:', this.token ? 'Token available' : 'No token');

        // Make API call with secure headers
        const response = await fetch(this.apiUrl, {
          method: 'POST',
          headers: this.security.getSecureHeaders(this.token),
          body: JSON.stringify(requestBody)
        });

        console.log('🔍 API response status:', response.status);
        
        if (response.ok) {
          const result = await response.json();
          console.log('🔍 API response:', result);
          
          if (result.success && result.data && result.data.downloadUrl) {
            // Debug: Log the raw download URL
            console.log('🔍 Raw download URL from API:', result.data.downloadUrl);
            
            // TRUST THE API - Don't override the filename!
            // The server API already determined the correct filename and extension
            let finalFilename = 'download'; // Safe fallback
            
            // Check if API provided a filename hint in the response
            if (result.data.fileName) {
              finalFilename = result.data.fileName;
              console.log('✅ Using filename from API response:', finalFilename);
            } else {
              // Fallback: Try to get filename from download URL Content-Disposition header
              console.log('⚠️ No filename in API response, will let browser determine from download URL');
              finalFilename = null; // Let browser determine from headers
            }
            
            console.log('🔍 Final filename to use:', finalFilename);
            
            await this.downloadFile(result.data.downloadUrl, finalFilename);
            
            // Show success message
            this.showNotification('✅ تم التحميل بنجاح!', 'success');
            
            // Change button to show success but keep it disabled
            btn.innerHTML = '✅ تم التحميل بنجاح!';
            btn.style.background = 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)';
            btn.style.opacity = '1';
            btn.disabled = true;
            btn.classList.add('downloading');
            downloadSuccessful = true;
            
            console.log('🎉 Download successful, button will stay disabled for 3 seconds');
            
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
        
        const safeErrorMessage = this.security.handleSecureError(error, 'download');
        console.log('🔍 Safe error message:', safeErrorMessage);
        
        // Show both safe and actual error for debugging
        this.showNotification(`❌ ${error.message || safeErrorMessage}`, 'error');
        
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
      const safeMessage = this.security.handleSecureError(securityError, 'security');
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
        throw new Error(`Failed to fetch file: ${response.status} ${response.statusText}`);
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
    
    console.log('🔍 Extracting image data from URL:', url, 'Site:', this.currentSite);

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
    
    // Freepik patterns - Enhanced to support all file types including AI images
    // Pattern 1: /premium-psd/model-house-hand_411872283.htm
    match = url.match(/(?:premium-psd|free-psd|premium-photo|free-photo|premium-vector|free-vector|premium-ai-image)[\/_-].*?_(\d{6,})/);
    if (match) {
      data.id = match[1];
      console.log('🎯 Found Freepik ID with pattern 1 (PSD/Photo/Vector/AI):', data.id);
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
      console.log('🎯 Found Freepik ID with pattern 3 (underscore pattern):', data.id);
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
    const imgElements = document.querySelectorAll('img[data-id], [data-asset-id], [data-image-id], [data-resource-id]');
    for (const img of imgElements) {
      const imgId = img.getAttribute('data-id') || 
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
      const elements = document.querySelectorAll('[id*="image"], [class*="image"], [data-resource]');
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
      img = document.querySelector('img[src*="shutterstock"], img[src*="image.shutterstock"], img[alt*="shutterstock"]');
    } else if (this.currentSite === 'freepik') {
      img = document.querySelector('img[src*="freepik"], img[src*="image.freepik"], img[alt*="freepik"], .preview img, [class*="preview"] img');
    }
    
    // Fallback: any main image
    if (!img) {
      img = document.querySelector('main img, .main-content img, [role="main"] img');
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
      '[data-testid*="title"]'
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
    document.querySelectorAll('.dmosmm-notification').forEach(n => n.remove());
    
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
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        // Check if URL has changed (for SPA navigation)
        const newUrl = window.location.href;
        if (newUrl !== currentUrl) {
          console.log('🔄 URL changed from', currentUrl, 'to', newUrl);
          currentUrl = newUrl;
          
          // Remove existing buttons
          document.querySelectorAll('.dmosmm-btn').forEach(btn => btn.remove());
          
          // Recheck page validity and inject if appropriate
          if (this.isValidPageForInjection()) {
            setTimeout(() => this.injectButtons(), 1000);
          } else {
            console.log('😫 New page is not valid for injection');
          }
        } else {
          // Check for modal/overlay changes (Freepik previews)
          this.checkForModalChanges(mutations);
          
          // Just re-inject if page is valid and no button exists
          if (this.isValidPageForInjection() && !document.querySelector('.dmosmm-btn')) {
            this.injectButtons();
          }
        }
      }, 500); // Reduced timeout for faster modal detection
    }).observe(document.body, { childList: true, subtree: true });
    
    // Also listen for history changes (back/forward buttons)
    window.addEventListener('popstate', () => {
      console.log('🔄 History changed - rechecking page validity');
      document.querySelectorAll('.dmosmm-btn').forEach(btn => btn.remove());
      
      setTimeout(() => {
        if (this.isValidPageForInjection()) {
          this.injectButtons();
        }
      }, 1000);
    });
    
    // Additional aggressive modal detection for Freepik
    if (this.currentSite === 'freepik') {
      // Check every 2 seconds for new download buttons in modals
      setInterval(() => {
        if (!document.querySelector('.dmosmm-btn')) {
          console.log('🔍 Periodic check for new modals/content...');
          this.scanForNewDownloadButtons();
        }
      }, 2000);
    }
  }

  checkForModalChanges(mutations) {
    // Check if a modal or overlay has been added to the page
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        for (const addedNode of mutation.addedNodes) {
          if (addedNode.nodeType === Node.ELEMENT_NODE) {
            // Check if this looks like a modal or overlay
            if (this.isModal(addedNode)) {
              console.log('🎦 Modal detected, attempting injection');
              setTimeout(() => this.injectIntoModal(addedNode), 500);
            }
            
            // Also check for modals within the added node
            const modals = addedNode.querySelectorAll && addedNode.querySelectorAll(this.getModalSelectors().join(','));
            if (modals && modals.length > 0) {
              console.log('🎦 Found', modals.length, 'modals within added content');
              modals.forEach(modal => {
                setTimeout(() => this.injectIntoModal(modal), 500);
              });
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
      '[class*="resource-detail"]',
      '[class*="detail-modal"]',
      '[class*="preview-modal"]',
      '[class*="asset-modal"]',
      '[data-cy*="modal"]',
      '[data-cy*="preview"]'
    ];
  }

  isModal(element) {
    // Check if the element looks like a modal
    const modalSelectors = this.getModalSelectors();
    
    // Check if the element itself matches modal patterns
    for (const selector of modalSelectors) {
      if (element.matches && element.matches(selector)) {
        return true;
      }
    }
    
    // Check common modal characteristics
    const style = window.getComputedStyle(element);
    const hasFixedPosition = style.position === 'fixed';
    const hasHighZIndex = parseInt(style.zIndex) > 1000;
    const coversScreen = element.offsetWidth > window.innerWidth * 0.5 && element.offsetHeight > window.innerHeight * 0.5;
    
    // Check for download button within the element
    const hasDownloadButton = element.querySelector && (
      element.querySelector('button[data-cy="download-button"]') ||
      Array.from(element.querySelectorAll('button')).some(btn => 
        btn.textContent && btn.textContent.toLowerCase().includes('download')
      )
    );
    
    return (hasFixedPosition && hasHighZIndex) || (coversScreen && hasDownloadButton);
  }

  injectIntoModal(modal) {
    console.log('🎯 Injecting into modal:', modal);
    
    // Skip if we already have a button in this modal
    if (modal.querySelector('.dmosmm-btn')) {
      console.log('✅ Modal already has DMOSMM button');
      return;
    }
    
    // Look for download button specifically in this modal
    const modalDownloadBtn = modal.querySelector('[data-cy="download-button"]') ||
      Array.from(modal.querySelectorAll('button')).find(btn => 
        btn.textContent && btn.textContent.toLowerCase().includes('download') &&
        !btn.textContent.toLowerCase().includes('dmosmm')
      );
    
    if (modalDownloadBtn) {
      console.log('🎯 Found download button in modal, injecting DMOSMM button');
      this.createFreepikButtonNextTo(modalDownloadBtn);
      return;
    }
    
    // Look for other injection points in the modal
    const modalSelectors = [
      'header',
      '.header',
      '[class*="header"]',
      '[class*="actions"]',
      '[class*="buttons"]',
      '[class*="toolbar"]'
    ];
    
    for (const selector of modalSelectors) {
      const container = modal.querySelector(selector);
      if (container) {
        this.createFreepikButton(container);
        console.log('✅ DMOSMM button injected into modal container:', selector);
        return;
      }
    }
    
    // Last resort: inject at the top of the modal
    if (modal.firstElementChild) {
      this.createFreepikButton(modal);
      console.log('✅ DMOSMM button injected at top of modal');
    }
  }
  
  scanForNewDownloadButtons() {
    console.log('🔍 Scanning for new download buttons...');
    
    // Look for any download buttons that might have appeared
    const downloadButtons = [
      ...document.querySelectorAll('[data-cy="download-button"]'),
      ...Array.from(document.querySelectorAll('button')).filter(btn => 
        btn.textContent && btn.textContent.toLowerCase().includes('download') &&
        !btn.textContent.toLowerCase().includes('dmosmm')
      )
    ];
    
    if (downloadButtons.length > 0 && !document.querySelector('.dmosmm-btn')) {
      console.log('🎯 Found', downloadButtons.length, 'download buttons, injecting DMOSMM button');
      // Inject next to the first download button found
      this.createFreepikButtonNextTo(downloadButtons[0]);
      return true;
    }
    
    // Check for any modals that might have appeared
    const modals = document.querySelectorAll(this.getModalSelectors().join(','));
    for (const modal of modals) {
      if (!modal.querySelector('.dmosmm-btn')) {
        console.log('🎯 Found modal without DMOSMM button, attempting injection');
        this.injectIntoModal(modal);
      }
    }
    
    return false;
  }
}

// Start the extension
new MultiSiteDownloader();
