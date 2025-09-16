/**
 * Smart Site Detection Module
 * Handles intelligent detection of supported sites and pages
 */

class SiteDetector {
  constructor() {
    this.siteConfigs = new Map([
      ['shutterstock', {
        name: 'Shutterstock',
        hostPatterns: ['shutterstock.com'],
        assetPagePatterns: [
          /\/image-[^/]*-(\d+)/,
          /\/photo[/-](\d+)/,
          /\/vector[/-](\d+)/,
          /\/illustration[/-](\d+)/,
          /\/ai-image-generator\/image\?id=(\d+)/,
          /\/image\/(\d+)/,
          /\/g\/[^/]*\/(\d+)/,
          /\/(\d{8,})(?:\/|$)/,
          /[?&]id=(\d+)/,
          /\/(\d+)-[^/]*$/
        ],
        searchPagePatterns: [
          /\/search\?/,
          /\/s\//,
          /[?&]term=/,
          /[?&]searchterm=/
        ],
        blockPatterns: [
          /\/account/,
          /\/pricing/,
          /\/login/,
          /\/signup/,
          /\/help/,
          /\/about/
        ],
        selectors: {
          downloadButton: [
            'button[data-automation-id*="download"]',
            'button[aria-label*="download"]',
            'button[aria-label*="Download"]',
            'button[class*="download"]',
            'button[class*="Download"]',
            '[data-testid*="download"] button',
            'button[type="button"][class*="download"]',
            '[class*="download-button"]',
            'button[title*="Download"]',
            'button[title*="download"]'
          ],
          assetImage: [
            'img[data-automation-id*="asset"]',
            'img[src*="shutterstock"]', 
            'img[alt*="shutterstock"]',
            'main img',
            '[data-testid*="image"] img',
            '.asset-preview img',
            '.image-preview img',
            'picture img',
            'figure img',
            'img[src*="image.shutterstock.com"]'
          ],
          assetTitle: [
            'h1[data-automation-id*="asset-title"]',
            'h1[data-testid*="title"]',
            'h1[class*="title"]',
            'main h1',
            '.asset-title h1',
            '.image-title h1',
            'h1',
            '[data-testid*="title"]'
          ],
          assetContainer: [
            '[data-testid*="asset"]',
            '[data-testid*="image"]',
            '.asset-container',
            '.image-container',
            '.asset-preview',
            '.image-preview',
            'main section',
            'main > div:first-child',
            '[role="main"]',
            '.main-content'
          ]
        }
      }],
      
      ['freepik', {
        name: 'Freepik',
        hostPatterns: ['freepik.com'],
        assetPagePatterns: [
          /\/premium-(?:psd|photo|vector)\/.*_(\d{6,})/,
          /\/free-(?:psd|photo|vector)\/.*_(\d{6,})/,
          /_(\d{6,})\.htm/,
          /\/(\d{6,})$/
        ],
        searchPagePatterns: [
          /\/search\?/,
          /[?&]query=/,
          /[?&]term=/
        ],
        blockPatterns: [
          /\/profile/,
          /\/pricing/,
          /\/login/,
          /\/signup/,
          /\/help/
        ],
        selectors: {
          downloadButton: [
            'button[data-cy="download-button"]',
            'button[class*="Download"]',
            'button[class*="download"]'
          ],
          assetImage: [
            '.preview img',
            'img[src*="freepik"]',
            'main img'
          ],
          assetTitle: [
            'h1',
            '[data-testid*="title"]',
            '.resource-title'
          ],
          thumbnails: [
            'figure[data-resource-id]',
            '[data-id] figure',
            '.search-result figure'
          ]
        }
      }]
    ]);
  }

  /**
   * Detect current site and page type
   * @returns {Object} Site detection result
   */
  detectCurrentSite() {
    const url = window.location.href;
    const hostname = window.location.hostname;
    const pathname = window.location.pathname;

    console.log('🔍 Detecting site for:', { url, hostname, pathname });

    // Find matching site configuration
    for (const [siteKey, config] of this.siteConfigs) {
      const matchesHost = config.hostPatterns.some(pattern => 
        hostname.includes(pattern)
      );

      if (matchesHost) {
        const pageType = this.detectPageType(url, config);
        const assetId = this.extractAssetId(url, config);
        
        const result = {
          site: siteKey,
          siteName: config.name,
          pageType,
          assetId,
          isSupported: pageType !== 'unsupported',
          config
        };

        console.log('✅ Site detected:', result);
        return result;
      }
    }

    return {
      site: 'unknown',
      siteName: 'Unknown',
      pageType: 'unsupported',
      assetId: null,
      isSupported: false,
      config: null
    };
  }

  /**
   * Detect the type of page we're on
   * @param {string} url - Current page URL
   * @param {Object} config - Site configuration
   * @returns {string} Page type
   */
  detectPageType(url, config) {
    // Check if page is blocked
    const isBlocked = config.blockPatterns.some(pattern => pattern.test(url));
    if (isBlocked) {
      return 'blocked';
    }

    // Check if it's an asset page
    const isAssetPage = config.assetPagePatterns.some(pattern => pattern.test(url));
    if (isAssetPage) {
      return 'asset';
    }

    // Check if it's a search page
    const isSearchPage = config.searchPagePatterns.some(pattern => pattern.test(url));
    if (isSearchPage) {
      return 'search';
    }

    // Check if page contains asset content by DOM analysis
    if (this.hasAssetContent()) {
      return 'asset';
    }

    return 'other';
  }

  /**
   * Extract asset ID from URL
   * @param {string} url - Page URL
   * @param {Object} config - Site configuration
   * @returns {string|null} Asset ID
   */
  extractAssetId(url, config) {
    for (const pattern of config.assetPagePatterns) {
      const match = url.match(pattern);
      if (match && match[1]) {
        console.log('🎯 Asset ID extracted:', match[1], 'using pattern:', pattern);
        return match[1];
      }
    }

    // Fallback: look for any long number sequence
    const fallbackMatch = url.match(/(\d{6,})/);
    if (fallbackMatch) {
      console.log('🎯 Asset ID extracted (fallback):', fallbackMatch[1]);
      return fallbackMatch[1];
    }

    return null;
  }

  /**
   * Check if current page has asset content using DOM analysis
   * @returns {boolean} True if page contains asset content
   */
  hasAssetContent() {
    const indicators = [
      // Look for download buttons
      () => document.querySelector('button[class*="download"], button[class*="Download"], button[data-cy*="download"], button[aria-label*="download"], button[aria-label*="Download"]'),
      
      // Look for asset metadata
      () => document.querySelector('[data-asset-id], [data-resource-id], [data-image-id]'),
      
      // Look for large images (likely asset previews)
      () => {
        const images = document.querySelectorAll('img');
        return Array.from(images).some(img => 
          img.offsetWidth > 200 && img.offsetHeight > 200 && 
          !img.closest('nav, header, footer, .advertisement, [class*="ad-"]')
        );
      },
      
      // Look for asset-related text
      () => {
        const text = document.body.textContent.toLowerCase();
        return /\b(download|license|premium|royalty.free|stock\s+photo|resolution)\b/.test(text);
      }
    ];

    const positiveIndicators = indicators.filter(indicator => indicator()).length;
    return positiveIndicators >= 2; // Require at least 2 positive indicators
  }

  /**
   * Get selectors for current site
   * @param {string} siteKey - Site identifier
   * @param {string} type - Selector type
   * @returns {Array} Array of selectors
   */
  getSelectors(siteKey, type) {
    const config = this.siteConfigs.get(siteKey);
    return config?.selectors[type] || [];
  }

  /**
   * Find element using site-specific selectors
   * @param {string} siteKey - Site identifier
   * @param {string} selectorType - Type of selector
   * @returns {Element|null} Found element
   */
  findElement(siteKey, selectorType) {
    const selectors = this.getSelectors(siteKey, selectorType);
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) {
        console.log('✅ Found element:', { selectorType, selector, element });
        return element;
      }
    }
    
    console.log('❌ No element found for:', { siteKey, selectorType, selectors });
    return null;
  }

  /**
   * Find all elements using site-specific selectors
   * @param {string} siteKey - Site identifier  
   * @param {string} selectorType - Type of selector
   * @returns {NodeList} Found elements
   */
  findElements(siteKey, selectorType) {
    const selectors = this.getSelectors(siteKey, selectorType);
    const allElements = [];
    
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      allElements.push(...elements);
    }
    
    // Remove duplicates
    return [...new Set(allElements)];
  }

  /**
   * Check if current page should have download functionality
   * @returns {boolean} True if download should be available
   */
  shouldInjectDownloadButton() {
    const detection = this.detectCurrentSite();
    
    if (!detection.isSupported) {
      console.log('🚫 Site not supported for download injection');
      return false;
    }

    const shouldInject = ['asset', 'search'].includes(detection.pageType);
    console.log(`${shouldInject ? '✅' : '🚫'} Download injection ${shouldInject ? 'allowed' : 'blocked'} for page type: ${detection.pageType}`);
    
    return shouldInject;
  }
}

// Export for use in other modules
window.SiteDetector = SiteDetector;
