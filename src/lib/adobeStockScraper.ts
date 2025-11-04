/**
 * Adobe Stock Web Scraper
 * Extracts metadata from Adobe Stock pages when the API is down
 */

export interface AdobeStockMetadata {
  title: string;
  description?: string;
  image?: string;
  author?: string;
  fileType?: string;
  category?: string;
  keywords?: string[];
}

export async function scrapeAdobeStockMetadata(url: string): Promise<AdobeStockMetadata | null> {
  try {
    console.log(`Scraping Adobe Stock metadata from: ${url}`);
    
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      },
      signal: AbortSignal.timeout(10000) // 10 second timeout
    });
    
    if (!response.ok) {
      console.error(`Failed to fetch Adobe Stock page: ${response.status}`);
      return null;
    }
    
    const html = await response.text();
    
    // Extract metadata using regex patterns
    const metadata: AdobeStockMetadata = {
      title: extractTitle(html, url),
    };
    
    // Extract description
    const description = extractDescription(html);
    if (description) {
      metadata.description = description;
    }
    
    // Extract image URL
    const image = extractImageUrl(html, url);
    if (image) {
      metadata.image = image;
    }
    
    // Extract author
    const author = extractAuthor(html);
    if (author) {
      metadata.author = author;
    }
    
    // Extract file type
    const fileType = extractFileType(html, url);
    if (fileType) {
      metadata.fileType = fileType;
    }
    
    // Extract keywords
    const keywords = extractKeywords(html);
    if (keywords.length > 0) {
      metadata.keywords = keywords;
    }
    
    console.log('Adobe Stock metadata extracted:', metadata);
    return metadata;
    
  } catch (error) {
    console.error('Error scraping Adobe Stock metadata:', error);
    return null;
  }
}

function extractTitle(html: string, url: string): string {
  // Try multiple patterns for title extraction
  const patterns = [
    /<title[^>]*>([^<]+)/i,
    /<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i,
    /<meta[^>]+name="title"[^>]+content="([^"]+)"/i,
    /<h1[^>]*>([^<]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      let title = match[1].trim();
      // Clean up title
      title = title.replace(/\s*\|\s*Adobe Stock.*$/i, '');
      title = title.replace(/\s*-\s*Adobe Stock.*$/i, '');
      title = title.replace(/Stock Vector.*$/i, '');
      if (title.length > 10) {
        return title;
      }
    }
  }
  
  // Fallback: extract from URL
  const urlMatch = url.match(/\/([^\/]+)\/(\d+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1].replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  }
  
  return 'Adobe Stock Image';
}

function extractDescription(html: string): string | undefined {
  const patterns = [
    /<meta[^>]+property="og:description"[^>]+content="([^"]+)"/i,
    /<meta[^>]+name="description"[^>]+content="([^"]+)"/i,
    /<meta[^>]+name="twitter:description"[^>]+content="([^"]+)"/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      const description = match[1].trim();
      if (description.length > 20) {
        return description;
      }
    }
  }
  
  return undefined;
}

function extractImageUrl(html: string, url: string): string | undefined {
  // Try a broad set of patterns commonly used on Adobe Stock pages
  const patterns = [
    // Standard social meta tags
    /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i,
    /<meta[^>]+property="og:image:secure_url"[^>]+content="([^"]+)"/i,
    /<meta[^>]+name="twitter:image"[^>]+content="([^"]+)"/i,
    /<meta[^>]+name="twitter:image:src"[^>]+content="([^"]+)"/i,
    // Preloaded image resources
    /<link[^>]+rel="preload"[^>]+as="image"[^>]+href="([^"]+)"/i,
    // Common preview image classes
    /<img[^>]+class="[^"]*preview[^"]*"[^>]+src="([^"]+)"/i,
    // Any img that references ftcdn or stock images with 240 thumbnail markers
    /<img[^>]+src="([^"]*ftcdn\.net[^"]+)"/i,
    /<img[^>]+src="([^"]*stock\.adobe\.com[^"]*240[^"]+)"/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      let imageUrl = match[1].trim();
      
      // Make sure it's a full URL
      if (imageUrl.startsWith('//')) {
        imageUrl = 'https:' + imageUrl;
      } else if (imageUrl.startsWith('/')) {
        imageUrl = 'https://stock.adobe.com' + imageUrl;
      }
      
      // Prefer Adobe/ftcdn domains
      if (imageUrl.includes('ftcdn.net') || imageUrl.includes('stock.adobe.com')) {
        return imageUrl;
      }
    }
  }
  
  // JSON-LD often contains image or thumbnailUrl fields on Adobe pages
  try {
    const ldJsonMatch = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/i);
    if (ldJsonMatch && ldJsonMatch[1]) {
      const raw = ldJsonMatch[1].trim();
      // Avoid crashing on invalid JSON by using regex extraction
      const imageInJson = raw.match(/"image"\s*:\s*"(https:[^"]+ftcdn[^"]+)"/i) || raw.match(/"thumbnailUrl"\s*:\s*"(https:[^"]+ftcdn[^"]+)"/i) || raw.match(/"image"\s*:\s*"(https:[^"]+stock\.adobe[^"]+)"/i);
      if (imageInJson && imageInJson[1]) {
        return imageInJson[1];
      }
    }
  } catch (_) {}

  // As a final fallback, scan for ftcdn URLs anywhere in the HTML
  const ftcdnLoose = html.match(/https?:\/\/[^\s"']*ftcdn\.net[^\s"']*/i);
  if (ftcdnLoose) {
    return ftcdnLoose[0];
  }

  return undefined;
}

function extractAuthor(html: string): string | undefined {
  const patterns = [
    /by\s+([A-Za-z0-9_-]+)/i,
    /<span[^>]*class="[^"]*author[^"]*"[^>]*>([^<]+)/i,
    /<div[^>]*class="[^"]*author[^"]*"[^>]*>([^<]+)/i
  ];
  
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      const author = match[1].trim();
      if (author.length > 2 && author.length < 50) {
        return author;
      }
    }
  }
  
  return undefined;
}

function extractFileType(html: string, url: string): string | undefined {
  // Check URL path for file type indicators
  if (url.includes('/vectors/') || url.includes('/illustrations/')) {
    return 'vector';
  } else if (url.includes('/photos/') || url.includes('/images/')) {
    return 'image';
  } else if (url.includes('/videos/')) {
    return 'video';
  }
  
  // Check HTML content
  if (html.includes('FILE TYPE') && html.includes('AI/EPS')) {
    return 'vector';
  } else if (html.includes('Stock Vector')) {
    return 'vector';
  } else if (html.includes('Stock Photo')) {
    return 'image';
  } else if (html.includes('Stock Video')) {
    return 'video';
  }
  
  return 'image'; // Default fallback
}

function extractKeywords(html: string): string[] {
  const keywords: string[] = [];
  
  // Extract from meta keywords
  const metaKeywords = html.match(/<meta[^>]+name="keywords"[^>]+content="([^"]+)"/i);
  if (metaKeywords && metaKeywords[1]) {
    const metaKeys = metaKeywords[1].split(',').map(k => k.trim()).filter(k => k.length > 2);
    keywords.push(...metaKeys.slice(0, 10)); // Limit to 10 keywords
  }
  
  // Extract from SIMILAR KEYWORDS section
  const keywordsMatch = html.match(/SIMILAR KEYWORDS[^a-z]*([a-z\s,]+)/i);
  if (keywordsMatch && keywordsMatch[1]) {
    const extractedKeys = keywordsMatch[1]
      .split(/[\s,]+/)
      .filter(k => k.length > 2 && k.length < 20)
      .slice(0, 15);
    keywords.push(...extractedKeys);
  }
  
  // Remove duplicates and return
  return [...new Set(keywords)].slice(0, 12);
}
