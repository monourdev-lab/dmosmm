/**
 * Advanced URL utilities for DMOSMM
 * Enhanced URL handling, bulk import, and pattern recognition
 */

import { z } from 'zod';

export interface ParsedUrl {
  url: string;
  site: string | null;
  id: string | null;
  status: 'pending' | 'loading' | 'preview' | 'downloading' | 'completed' | 'error';
  info?: any;
  taskId?: string;
  error?: string;
  downloadLink?: string;
  confidence?: number; // Confidence in URL parsing (0-1)
  metadata?: {
    title?: string;
    description?: string;
    author?: string;
    tags?: string[];
    category?: string;
    fileType?: string;
    quality?: string;
    dimensions?: string;
    size?: string;
  };
}

export interface BulkImportResult {
  urls: ParsedUrl[];
  errors: string[];
  totalProcessed: number;
  validUrls: number;
  duplicates: number;
}

export interface URLPattern {
  pattern: string;
  site: string;
  baseUrl: string;
  idPattern: RegExp;
  examples: string[];
}

// Enhanced site patterns with more detailed matching
const SITE_PATTERNS: URLPattern[] = [
  // Stock Photo Sites
  {
    pattern: 'shutterstock.com',
    site: 'shutterstock',
    baseUrl: 'https://www.shutterstock.com',
    idPattern: /(?:image-photo|image-vector|image-illustration)\/[^\/]+?-(\d+)/,
    examples: [
      'https://www.shutterstock.com/image-photo/beautiful-sunset-123456789',
      'https://www.shutterstock.com/image-vector/modern-design-987654321'
    ]
  },
  {
    pattern: 'stock.adobe.com',
    site: 'adobestock',
    baseUrl: 'https://stock.adobe.com',
    idPattern: /stock\.adobe\.com\/(?:[a-z]{2}\/)?(?:photo|image|video|images|illustrations|vectors)\/[^\/]*?\/?([0-9]+)(?:\/|\?|$)|stock\.adobe\.com\/.*?\/([0-9]+)(?:\/|\?|$)|stock\.adobe\.com\/(?:stock-photo|stock-video|stock-illustration)\/id\/(\d+)(?:\/|\?|$)/,
    examples: [
      'https://stock.adobe.com/photo/mountain-landscape/123456789',
      'https://stock.adobe.com/image/business-meeting/987654321',
      'https://stock.adobe.com/uk/images/germany-map-icon-germany-country-icons-collection-german-map-isolated-signs-vector-elements/582495336',
      'https://stock.adobe.com/fr/images/some-title/123456',
      'https://stock.adobe.com/illustrations/abstract-design/789012',
      'https://stock.adobe.com/vectors/business-icons/345678',
      'https://stock.adobe.com/uk/images/grey-plane-map-of-the-world-on-white-background/499605625',
      'https://stock.adobe.com/stock-photo/id/1083339567'
    ]
  },
  {
    pattern: 'istockphoto.com',
    site: 'istockphoto', 
    baseUrl: 'https://www.istockphoto.com',
    idPattern: /(?:photo|vector|illustration)\/[^\/]+?-gm(\d+)/,
    examples: [
      'https://www.istockphoto.com/photo/city-skyline-gm123456789',
      'https://www.istockphoto.com/vector/abstract-design-gm987654321'
    ]
  },
  {
    pattern: 'freepik.com',
    site: 'freepik',
    baseUrl: 'https://www.freepik.com',
    idPattern: /(?:free-photo|free-vector|free-psd|premium-photo|premium-vector|premium-psd|premium-ai-image)\/[^\/]+?_(\d+)/,
    examples: [
      'https://www.freepik.com/free-photo/nature-landscape_123456',
      'https://www.freepik.com/free-vector/business-template_987654',
      'https://www.freepik.com/premium-vector/islamic-culture-illustrations_412045198',
      'https://www.freepik.com/premium-photo/beautiful-sunset_789012',
      'https://www.freepik.com/premium-ai-image/ai-generated-artwork_123456789'
    ]
  },
  {
    pattern: 'depositphotos.com',
    site: 'depositphotos',
    baseUrl: 'https://depositphotos.com',
    idPattern: /(?:photos|stock-photo)\/[^\/]+?-(\d+)\.html/,
    examples: [
      'https://depositphotos.com/photos/sunset-beach-123456789.html',
      'https://depositphotos.com/stock-photo/business-concept-987654321.html'
    ]
  },
  {
    pattern: 'dreamstime.com',
    site: 'dreamstime',
    baseUrl: 'https://www.dreamstime.com',
    idPattern: /(?:photos|image)\/[^\/]+?-image(\d+)/,
    examples: [
      'https://www.dreamstime.com/photos-image123456789',
      'https://www.dreamstime.com/image/nature-photo-image987654321'
    ]
  },
  {
    pattern: 'vectorstock.com',
    site: 'vectorstock',
    baseUrl: 'https://www.vectorstock.com',
    idPattern: /vector\/[^\/]+?-(\d+)/,
    examples: [
      'https://www.vectorstock.com/vector/abstract-background-123456789',
      'https://www.vectorstock.com/vector/business-icons-987654321'
    ]
  },
  {
    pattern: 'gettyimages.com',
    site: 'gettyimages',
    baseUrl: 'https://www.gettyimages.com',
    idPattern: /(?:photo|detail)\/[^\/]+?-(\d+)/,
    examples: [
      'https://www.gettyimages.com/photo/business-meeting-123456789',
      'https://www.gettyimages.com/detail/nature-photo-987654321'
    ]
  },
  {
    pattern: 'pond5.com',
    site: 'pond5',
    baseUrl: 'https://www.pond5.com',
    idPattern: /item\/(\d+)-/,
    examples: [
      'https://www.pond5.com/item/123456789-business-video',
      'https://www.pond5.com/item/987654321-nature-footage'
    ]
  },
  {
    pattern: 'storyblocks.com',
    site: 'storyblocks',
    baseUrl: 'https://www.storyblocks.com',
    idPattern: /(?:video|audio|images)\/[^\/]+?\/(\d+)/,
    examples: [
      'https://www.storyblocks.com/video/business-meeting/123456789',
      'https://www.storyblocks.com/audio/upbeat-music/987654321'
    ]
  },
  {
    pattern: 'vecteezy.com',
    site: 'vecteezy',
    baseUrl: 'https://www.vecteezy.com',
    idPattern: /(?:vector-art|free-vector|free-photo|photo)\/([0-9]+)-/,
    examples: [
      'https://www.vecteezy.com/vector-art/40557906-islamic-arabic-style-white-and-golden-book-cover',
      'https://www.vecteezy.com/free-vector/123456-business-template-design',
      'https://www.vecteezy.com/free-photo/789012-nature-landscape-photography'
    ]
  },
  {
    pattern: '123rf.com',
    site: '123rf',
    baseUrl: 'https://www.123rf.com',
    idPattern: /123rf\.com\/.*?_([0-9]+)_/,
    examples: [
      'https://www.123rf.com/photo_238933622_destruction-city-with-fires-explosion.html',
      'https://www.123rf.com/clipart-vector/business-design_123456789_abstract-design.html',
      'https://www.123rf.com/stock-photo/nature-landscape_987654321_beautiful-nature.html'
    ]
  },
  {
    pattern: 'elements.envato.com',
    site: 'envato',
    baseUrl: 'https://elements.envato.com',
    idPattern: /-([A-Z0-9]{6,})(?:\/|\?|$)/,
    examples: [
      'https://elements.envato.com/islamic-arabic-style-white-and-golden-book-cover-9ABCDEF',
      'https://elements.envato.com/business-template-design-HIJKLMN',
      'https://elements.envato.com/premium-vector-islamic-ramadan-golden-crescent-moon-with-mosque-silhouette-and-ornamental-mandala-decoration-background-DRYLCR8'
    ]
  }
];

// URL shortener services to expand
const URL_SHORTENERS = [
  'bit.ly', 'tinyurl.com', 'short.link', 't.co', 'goo.gl', 'ow.ly', 
  'buff.ly', 'is.gd', 'v.gd', 'tiny.cc', 'rebrand.ly', 'bitly.com'
];

/**
 * Enhanced URL parsing with pattern recognition and confidence scoring
 */
export function parseStockUrlAdvanced(url: string): ParsedUrl {
  if (!url || typeof url !== 'string') {
    return {
      url: '',
      site: null,
      id: null,
      status: 'error',
      confidence: 0,
      error: 'Invalid URL'
    };
  }

  const cleanUrl = url.trim().toLowerCase();
  let bestMatch: ParsedUrl = {
    url: url.trim(),
    site: null,
    id: null,
    status: 'pending',
    confidence: 0
  };

  // Try to match against known patterns
  for (const pattern of SITE_PATTERNS) {
    if (cleanUrl.includes(pattern.pattern)) {
      const match = url.match(pattern.idPattern);
      // Support patterns with multiple alternative capture groups by selecting the first non-empty one
      const capturedId = match ? match.slice(1).find((g) => !!g) : undefined;
      if (capturedId) {
        const confidence = calculateConfidence(url, pattern);
        if (confidence > bestMatch.confidence!) {
          bestMatch = {
            url: url.trim(),
            site: pattern.site,
            id: capturedId,
            status: 'pending',
            confidence,
            metadata: extractMetadataFromUrl(url, pattern)
          };
        }
      }
    }
  }

  // If no exact match, try fuzzy matching
  if (bestMatch.confidence! < 0.5) {
    const fuzzyMatch = fuzzyPatternMatch(url);
    if (fuzzyMatch.confidence! > bestMatch.confidence!) {
      bestMatch = fuzzyMatch;
    }
  }

  return bestMatch;
}

/**
 * Calculate confidence score for URL pattern match
 */
function calculateConfidence(url: string, pattern: URLPattern): number {
  let confidence = 0.5; // Base confidence

  // Check if URL structure matches expected pattern
  if (url.includes(pattern.baseUrl.replace('https://www.', '').replace('https://', ''))) {
    confidence += 0.3;
  }

  // Check for HTTPS
  if (url.startsWith('https://')) {
    confidence += 0.1;
  }

  // Check URL structure quality
  const urlParts = url.split('/');
  if (urlParts.length >= 4) { // domain + at least 2 path parts
    confidence += 0.1;
  }

  return Math.min(1.0, confidence);
}

/**
 * Extract metadata from URL structure
 */
function extractMetadataFromUrl(url: string, pattern: URLPattern): any {
  const metadata: any = {};
  
  try {
    const urlParts = url.split('/');
    const lastPart = urlParts[urlParts.length - 1];
    
    // Try to extract title from URL slug
    const titleMatch = lastPart.match(/([^-]+(?:-[^-]+)*)-\d+/);
    if (titleMatch) {
      metadata.title = titleMatch[1]
        .split('-')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    }
    
    // Detect file type from URL
    if (url.includes('photo') || url.includes('image')) {
      metadata.fileType = 'image';
    } else if (url.includes('vector')) {
      metadata.fileType = 'vector';
    } else if (url.includes('video')) {
      metadata.fileType = 'video';
    } else if (url.includes('audio')) {
      metadata.fileType = 'audio';
    }
    
    // Detect quality hints
    if (url.includes('4k') || url.includes('uhd')) {
      metadata.quality = '4K';
    } else if (url.includes('hd') || url.includes('1080')) {
      metadata.quality = 'HD';
    }
    
  } catch (error) {
    console.warn('Error extracting metadata from URL:', error);
  }
  
  return metadata;
}

/**
 * Fuzzy pattern matching for partial matches
 */
function fuzzyPatternMatch(url: string): ParsedUrl {
  const result: ParsedUrl = {
    url: url.trim(),
    site: null,
    id: null,
    status: 'pending',
    confidence: 0
  };

  // Check for numeric IDs in URL
  const numericMatches = url.match(/(\d{6,})/g);
  if (numericMatches) {
    // Check if URL contains stock site keywords
    const stockKeywords = ['stock', 'photo', 'image', 'vector', 'download'];
    const hasStockKeyword = stockKeywords.some(keyword => 
      url.toLowerCase().includes(keyword)
    );
    
    if (hasStockKeyword) {
      result.confidence = 0.3;
      result.id = numericMatches[0];
      result.metadata = {
        title: 'Potential stock media',
        fileType: 'unknown'
      };
    }
  }

  return result;
}

/**
 * Expand shortened URLs
 */
export async function expandShortenedUrl(url: string): Promise<string> {
  const domain = extractDomain(url);
  
  if (!URL_SHORTENERS.includes(domain)) {
    return url; // Not a known shortener
  }

  try {
    // Use a HEAD request to get the redirect without downloading content
    const response = await fetch(url, { 
      method: 'HEAD',
      redirect: 'manual'
    });
    
    const location = response.headers.get('location');
    if (location) {
      return location;
    }
  } catch (error) {
    console.warn('Failed to expand shortened URL:', error);
  }
  
  return url; // Return original if expansion fails
}

/**
 * Extract domain from URL
 */
function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url.startsWith('http') ? url : `https://${url}`);
    return urlObj.hostname.replace('www.', '');
  } catch {
    return '';
  }
}

/**
 * Validate URL format and accessibility
 */
export async function validateUrl(url: string): Promise<{
  isValid: boolean;
  isAccessible: boolean;
  error?: string;
  redirectedUrl?: string;
}> {
  // Basic URL format validation
  try {
    const urlObj = new URL(url);
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return {
        isValid: false,
        isAccessible: false,
        error: 'Only HTTP and HTTPS URLs are supported'
      };
    }
  } catch {
    return {
      isValid: false,
      isAccessible: false,
      error: 'Invalid URL format'
    };
  }

  // Check accessibility (optional - can be disabled for performance)
  try {
    const response = await fetch(url, { 
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(5000) // 5 second timeout
    });
    
    const finalUrl = response.headers.get('location') || url;
    
    return {
      isValid: true,
      isAccessible: response.ok || response.status === 301 || response.status === 302,
      redirectedUrl: finalUrl !== url ? finalUrl : undefined
    };
  } catch (error) {
    return {
      isValid: true,
      isAccessible: false,
      error: 'URL not accessible'
    };
  }
}

/**
 * Parse URLs from various text formats
 */
export function extractUrlsFromText(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;
  const matches = text.match(urlRegex) || [];
  
  // Clean and deduplicate URLs
  const cleanUrls = matches
    .map(url => url.trim().replace(/[.,;!?]+$/, '')) // Remove trailing punctuation
    .filter((url, index, array) => array.indexOf(url) === index); // Remove duplicates
  
  return cleanUrls;
}

/**
 * Bulk import from CSV format
 */
export async function importFromCSV(csvText: string): Promise<BulkImportResult> {
  const result: BulkImportResult = {
    urls: [],
    errors: [],
    totalProcessed: 0,
    validUrls: 0,
    duplicates: 0
  };

  try {
    const lines = csvText.split('\n').filter(line => line.trim());
    const seenUrls = new Set<string>();
    
    for (let i = 0; i < lines.length; i++) {
      result.totalProcessed++;
      
      const line = lines[i].trim();
      if (!line) continue;
      
      // Parse CSV line (simple comma separation for now)
      const columns = line.split(',').map(col => col.trim().replace(/^["']|["']$/g, ''));
      const url = columns[0]; // First column is URL
      
      if (!url) {
        result.errors.push(`Line ${i + 1}: No URL found`);
        continue;
      }
      
      if (seenUrls.has(url)) {
        result.duplicates++;
        continue;
      }
      
      seenUrls.add(url);
      
      const parsed = parseStockUrlAdvanced(url);
      if (parsed.site && parsed.id) {
        result.validUrls++;
        
        // Add metadata from CSV columns if available
        if (columns.length > 1) {
          parsed.metadata = {
            ...parsed.metadata,
            title: columns[1] || parsed.metadata?.title,
            description: columns[2] || parsed.metadata?.description,
            tags: columns[3] ? columns[3].split(';') : parsed.metadata?.tags
          };
        }
      }
      
      result.urls.push(parsed);
    }
  } catch (error) {
    result.errors.push(`CSV parsing error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  return result;
}

/**
 * Bulk import from JSON format
 */
export async function importFromJSON(jsonText: string): Promise<BulkImportResult> {
  const result: BulkImportResult = {
    urls: [],
    errors: [],
    totalProcessed: 0,
    validUrls: 0,
    duplicates: 0
  };

  try {
    const data = JSON.parse(jsonText);
    const urls = Array.isArray(data) ? data : (data.urls || []);
    const seenUrls = new Set<string>();
    
    for (const item of urls) {
      result.totalProcessed++;
      
      const url = typeof item === 'string' ? item : item.url;
      if (!url) {
        result.errors.push('Invalid item: missing URL');
        continue;
      }
      
      if (seenUrls.has(url)) {
        result.duplicates++;
        continue;
      }
      
      seenUrls.add(url);
      
      const parsed = parseStockUrlAdvanced(url);
      if (parsed.site && parsed.id) {
        result.validUrls++;
        
        // Add metadata from JSON if available
        if (typeof item === 'object') {
          parsed.metadata = {
            ...parsed.metadata,
            title: item.title || parsed.metadata?.title,
            description: item.description || parsed.metadata?.description,
            author: item.author || parsed.metadata?.author,
            tags: item.tags || parsed.metadata?.tags,
            category: item.category || parsed.metadata?.category
          };
        }
      }
      
      result.urls.push(parsed);
    }
  } catch (error) {
    result.errors.push(`JSON parsing error: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  return result;
}

/**
 * Bulk import from plain text
 */
export async function importFromText(text: string): Promise<BulkImportResult> {
  const result: BulkImportResult = {
    urls: [],
    errors: [],
    totalProcessed: 0,
    validUrls: 0,
    duplicates: 0
  };

  const urls = extractUrlsFromText(text);
  const seenUrls = new Set<string>();
  
  for (const url of urls) {
    result.totalProcessed++;
    
    if (seenUrls.has(url)) {
      result.duplicates++;
      continue;
    }
    
    seenUrls.add(url);
    
    const parsed = parseStockUrlAdvanced(url);
    if (parsed.site && parsed.id) {
      result.validUrls++;
    }
    
    result.urls.push(parsed);
  }

  return result;
}

/**
 * Smart gallery URL detection - detect and extract multiple URLs from gallery pages
 */
export function detectGalleryUrls(html: string, baseUrl: string): string[] {
  const urls: string[] = [];
  
  try {
    // Common patterns for stock site galleries
    const patterns = [
      // Shutterstock
      /href="(\/image-photo\/[^"]+)"/g,
      /href="(\/image-vector\/[^"]+)"/g,
      // Adobe Stock  
      /href="(\/photo\/[^"]+)"/g,
      /href="(\/image\/[^"]+)"/g,
      // iStock
      /href="(\/photo\/[^"]+)"/g,
      /href="(\/vector\/[^"]+)"/g,
      // Generic patterns
      /href="([^"]*(?:photo|image|vector|download)[^"]*-\d+[^"]*)"/g
    ];
    
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(html)) !== null) {
        const relativePath = match[1];
        const fullUrl = new URL(relativePath, baseUrl).toString();
        if (!urls.includes(fullUrl)) {
          urls.push(fullUrl);
        }
      }
    }
  } catch (error) {
    console.warn('Error detecting gallery URLs:', error);
  }
  
  return urls.slice(0, 50); // Limit to 50 URLs
}

/**
 * URL pattern suggestions based on partial input
 */
export function suggestUrlPatterns(partialUrl: string): string[] {
  const suggestions: string[] = [];
  const input = partialUrl.toLowerCase().trim();
  
  if (input.length < 3) return suggestions;
  
  // Find matching site patterns
  const matchingPatterns = SITE_PATTERNS.filter(pattern => 
    pattern.pattern.includes(input) || 
    pattern.site.includes(input) ||
    input.includes(pattern.pattern.split('.')[0])
  );
  
  // Add example URLs from matching patterns
  for (const pattern of matchingPatterns) {
    suggestions.push(...pattern.examples);
  }
  
  // Add generic suggestions based on input
  if (input.includes('shutterstock')) {
    suggestions.push(
      'https://www.shutterstock.com/image-photo/',
      'https://www.shutterstock.com/image-vector/'
    );
  } else if (input.includes('adobe')) {
    suggestions.push(
      'https://stock.adobe.com/photo/',
      'https://stock.adobe.com/image/'
    );
  } else if (input.includes('istock')) {
    suggestions.push(
      'https://www.istockphoto.com/photo/',
      'https://www.istockphoto.com/vector/'
    );
  } else if (input.includes('envato') || input.includes('elements')) {
    suggestions.push(
      'https://elements.envato.com/graphics/',
      'https://elements.envato.com/photos/',
      'https://elements.envato.com/video/'
    );
  }
  
  return suggestions.slice(0, 10); // Limit to 10 suggestions
}

/**
 * Get supported sites information
 */
export function getSupportedSites(): {
  site: string;
  pattern: string;
  baseUrl: string;
  examples: string[];
}[] {
  return SITE_PATTERNS.map(pattern => ({
    site: pattern.site,
    pattern: pattern.pattern,
    baseUrl: pattern.baseUrl,
    examples: pattern.examples
  }));
}

/**
 * Clean and normalize URL
 */
export function normalizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    
    // Remove tracking parameters
    const trackingParams = [
      'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content',
      'ref', 'referrer', 'source', 'medium', 'campaign',
      'gclid', 'fbclid', 'msclkid'
    ];
    
    trackingParams.forEach(param => {
      urlObj.searchParams.delete(param);
    });
    
    // Normalize domain
    urlObj.hostname = urlObj.hostname.toLowerCase();
    
    return urlObj.toString();
  } catch {
    return url.trim();
  }
}

/**
 * Detect file type from URL or content
 */
export function detectFileType(url: string): 'image' | 'vector' | 'video' | 'audio' | 'unknown' {
  const lowerUrl = url.toLowerCase();
  
  if (lowerUrl.includes('photo') || lowerUrl.includes('image') || lowerUrl.includes('picture')) {
    return 'image';
  } else if (lowerUrl.includes('vector') || lowerUrl.includes('illustration') || lowerUrl.includes('svg')) {
    return 'vector';
  } else if (lowerUrl.includes('video') || lowerUrl.includes('footage') || lowerUrl.includes('clip')) {
    return 'video';
  } else if (lowerUrl.includes('audio') || lowerUrl.includes('sound') || lowerUrl.includes('music')) {
    return 'audio';
  }
  
  return 'unknown';
}
