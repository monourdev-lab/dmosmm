import * as cheerio from 'cheerio';
import { getShutterstockThumbnail } from './thumbnailValidator';
import { getSafeFetchOptions } from './secureUrlValidator';

export interface ScrapedMetadata {
  title?: string;
  description?: string;
  image?: string;
  type?: string;
  url?: string;
  siteName?: string;
  author?: string;
  publishedTime?: string;
}

export async function scrapeMetadata(url: string): Promise<ScrapedMetadata | null> {
  try {
    // Use secure fetch options
    const response = await fetch(url, getSafeFetchOptions());

    if (!response.ok) {
      // Log the specific error but don't return null immediately for 403s
      const errorMsg = `Failed to fetch ${url}: ${response.status} ${response.statusText}`;
      
      if (response.status === 403) {
        console.warn(errorMsg + ' - Site may be blocking bots, using fallback data');
      } else {
        console.warn(errorMsg);
      }
      
      // For 403 errors, we'll still return null but the calling function can handle fallback
      return null;
    }

    // Check content type to avoid processing binary files
    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('text/html')) {
      console.warn(`Non-HTML content type: ${contentType}`);
      return null;
    }

    // Limit response size to prevent memory attacks
    const contentLength = response.headers.get('content-length');
    if (contentLength && parseInt(contentLength) > 5 * 1024 * 1024) { // 5MB limit
      console.warn('Response too large:', contentLength);
      return null;
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    const metadata: ScrapedMetadata = {};

    // Extract OpenGraph metadata
    metadata.title = 
      $('meta[property="og:title"]').attr('content') ||
      $('meta[name="twitter:title"]').attr('content') ||
      $('title').text() ||
      undefined;

    metadata.description = 
      $('meta[property="og:description"]').attr('content') ||
      $('meta[name="twitter:description"]').attr('content') ||
      $('meta[name="description"]').attr('content') ||
      undefined;

    metadata.image = 
      $('meta[property="og:image"]').attr('content') ||
      $('meta[name="twitter:image"]').attr('content') ||
      $('meta[name="twitter:image:src"]').attr('content') ||
      undefined;

    metadata.type = 
      $('meta[property="og:type"]').attr('content') ||
      undefined;

    metadata.url = 
      $('meta[property="og:url"]').attr('content') ||
      $('link[rel="canonical"]').attr('href') ||
      url;

    metadata.siteName = 
      $('meta[property="og:site_name"]').attr('content') ||
      undefined;

    metadata.author = 
      $('meta[name="author"]').attr('content') ||
      $('meta[property="article:author"]').attr('content') ||
      undefined;

    metadata.publishedTime = 
      $('meta[property="article:published_time"]').attr('content') ||
      undefined;

    // Clean up the data
    if (metadata.title) {
      metadata.title = metadata.title.trim();
    }
    if (metadata.description) {
      metadata.description = metadata.description.trim();
    }
    if (metadata.image && !metadata.image.startsWith('http')) {
      // Convert relative URLs to absolute
      try {
        const baseUrl = new URL(url);
        metadata.image = new URL(metadata.image, baseUrl.origin).href;
      } catch (e) {
        metadata.image = undefined;
      }
    }

    return metadata;
  } catch (error) {
    console.error('Error scraping metadata from', url, error);
    return null;
  }
}

// Specific scraper for Shutterstock
export async function scrapeShutterstockData(url: string): Promise<ScrapedMetadata | null> {
  try {
    // First try basic metadata scraping
    const metadata = await scrapeMetadata(url);
    
    // Even if basic scraping fails, we can extract some info from the URL
    const fallbackData = await extractShutterstockDataFromUrl(url);
    
    // Merge scraped data with URL-based data
    return {
      ...fallbackData,
      ...metadata, // scraped data overrides URL data if available
    };
  } catch (error) {
    console.warn('Shutterstock scraping failed, using URL-based data:', error);
    // Return data extracted from URL structure
    return await extractShutterstockDataFromUrl(url);
  }
}

// Extract data from Shutterstock URL structure
async function extractShutterstockDataFromUrl(url: string): Promise<ScrapedMetadata> {
  try {
    // Extract ID and type from URL
    const idMatch = url.match(/-(\d+)$/);
    const id = idMatch?.[1];
    
    const typeMatch = url.match(/image-(photo|vector|illustration)/);
    const type = typeMatch?.[1];
    
    // Extract title from URL path
    const titleMatch = url.match(/\/([^/]+)-(\d+)$/);
    const urlSlug = titleMatch?.[1]?.replace(/-/g, ' ') || '';
    
    let fileType = 'image';
    let fileTypeName = 'Photo';
    
    if (type === 'vector' || type === 'illustration') {
      fileType = 'vector';
      fileTypeName = 'Vector';
    }
    
    // Generate a meaningful title from URL
    const cleanTitle = urlSlug
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    
    // Try to get real Shutterstock thumbnail
    let thumbnailUrl = 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400&h=300&fit=crop'; // fallback
    
    try {
      const realThumbnail = await getShutterstockThumbnail(url);
      if (realThumbnail) {
        thumbnailUrl = realThumbnail;
        console.log('Found real Shutterstock thumbnail:', realThumbnail);
      } else {
        console.log('Could not find real Shutterstock thumbnail, using fallback');
      }
    } catch (error) {
      console.warn('Error getting Shutterstock thumbnail:', error);
    }
    
    return {
      title: cleanTitle || `${fileTypeName} Design ${id ? `#${id}` : ''}`,
      description: `High-quality ${fileType} from Shutterstock - ${cleanTitle || 'Professional design asset'}`,
      type: fileType,
      siteName: 'Shutterstock',
      image: thumbnailUrl,
    };
  } catch (error) {
    return {
      title: 'Shutterstock Design Asset',
      description: 'Professional design asset from Shutterstock',
      type: 'image',
      siteName: 'Shutterstock',
      image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400&h=300&fit=crop',
    };
  }
}

// Generic image scraper for getting basic image info
export async function scrapeImageInfo(imageUrl: string): Promise<{ width?: number; height?: number; size?: number } | null> {
  try {
    const response = await fetch(imageUrl, {
      method: 'HEAD',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return null;

    const contentLength = response.headers.get('content-length');
    const contentType = response.headers.get('content-type');

    return {
      size: contentLength ? parseInt(contentLength) : undefined,
      contentType: contentType || undefined,
    } as any;
  } catch (error) {
    console.error('Error getting image info:', error);
    return null;
  }
}
