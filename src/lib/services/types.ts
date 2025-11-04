// Base types for all platform integrations

export interface SearchResult {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  originalUrl: string;
  downloadUrl?: string;
  source: string;
  type: 'vector' | 'photo' | 'template' | 'video' | 'audio' | 'font';
  tags: string[];
  createdAt: string;
  downloads?: number;
  likes?: number;
  views?: number;
  premium: boolean;
  author: {
    name: string;
    profile?: string;
  };
  fileInfo: {
    size?: string;
    dimensions?: string;
    format: string[];
    resolution?: string;
  };
  pricing?: {
    credits?: number;
    price?: string;
    currency?: string;
  };
}

export interface SearchOptions {
  query: string;
  page?: number;
  limit?: number;
  category?: string;
  orientation?: 'horizontal' | 'vertical' | 'square';
  minWidth?: number;
  minHeight?: number;
  imageType?: 'photo' | 'illustration' | 'vector';
  mediaType?: 'image' | 'video';
  color?: string;
  safesearch?: boolean;
}

export interface SearchResponse {
  results: SearchResult[];
  totalResults: number;
  currentPage: number;
  totalPages: number;
  hasMore: boolean;
}

export interface PlatformConfig {
  name: string;
  baseUrl: string;
  apiKey?: string;
  clientId?: string;
  clientSecret?: string;
  rateLimitPerMinute: number;
  enabled: boolean;
  hasPublicApi: boolean;
  requiresAuth: boolean;
}

export abstract class BasePlatformService {
  protected config: PlatformConfig;
  protected requestCount: number = 0;
  protected lastResetTime: number = Date.now();

  constructor(config: PlatformConfig) {
    this.config = config;
  }

  abstract search(options: SearchOptions): Promise<SearchResponse>;
  
  protected async makeRequest(url: string, options?: RequestInit): Promise<Response> {
    // Rate limiting
    this.enforceRateLimit();
    
    // Resolve cookies for target host (if provided via env)
    const cookieHeader = this.getCookiesForUrl(url);

    // Base headers (overridden by options headers when provided)
    const baseHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'application/json',
      'Accept-Language': 'en-US,en;q=0.9,ar;q=0.8',
    };

    // Normalize RequestInit.headers (Headers | [string, string][] | Record<string,string>)
    const optionHeaders = this.normalizeHeaders(options?.headers);

    // Inject cookies if provided and not explicitly overridden
    if (cookieHeader && !optionHeaders['Cookie']) {
      optionHeaders['Cookie'] = cookieHeader;
      try {
        const { origin } = new URL(url);
        if (!optionHeaders['Referer']) optionHeaders['Referer'] = origin;
      } catch {}
    }

    const headers: Record<string, string> = {
      ...baseHeaders,
      ...optionHeaders,
    };

    const response = await fetch(url, {
      ...(options || {}),
      headers,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return response;
  }

  /**
   * Normalize various HeadersInit forms into a plain Record<string, string>.
   */
  protected normalizeHeaders(headersInit?: HeadersInit): Record<string, string> {
    const result: Record<string, string> = {};
    if (!headersInit) return result;

    // Headers instance
    if (typeof (headersInit as any)?.forEach === 'function' && typeof (headersInit as any)?.append === 'function') {
      (headersInit as Headers).forEach((value, key) => { result[key] = value; });
      return result;
    }

    // Array of tuples
    if (Array.isArray(headersInit)) {
      for (const [key, value] of headersInit) {
        result[String(key)] = String(value);
      }
      return result;
    }

    // Record<string, string> or similar object
    for (const key of Object.keys(headersInit as Record<string, any>)) {
      const value = (headersInit as Record<string, any>)[key];
      if (value !== undefined && value !== null) {
        result[key] = String(value);
      }
    }
    return result;
  }

  /**
   * Get cookie string for a given URL host from environment variables.
   * Supports both per-site and global cookie configuration.
   */
  protected getCookiesForUrl(url: string): string | undefined {
    try {
      const host = new URL(url).host;
      const domain = host.replace(/^www\./, '');

      // Map popular providers to env vars
      const envMap: Record<string, string | undefined> = {
        // Freepik
        'freepik.com': process.env.SCRAPER_COOKIES_FREEPIK,
        // Adobe Stock (public site host)
        'stock.adobe.com': process.env.SCRAPER_COOKIES_ADOBE_STOCK,
        // Adobe image CDN (sometimes used during navigation)
        't4.ftcdn.net': process.env.SCRAPER_COOKIES_ADOBE_STOCK,
        // Shutterstock
        'shutterstock.com': process.env.SCRAPER_COOKIES_SHUTTERSTOCK,
        // Pixabay
        'pixabay.com': process.env.SCRAPER_COOKIES_PIXABAY,
        // Pexels
        'pexels.com': process.env.SCRAPER_COOKIES_PEXELS,
        // Depositphotos
        'depositphotos.com': process.env.SCRAPER_COOKIES_DEPOSITPHOTOS,
      };

      const perSiteCookies = envMap[domain];
      const globalCookies = process.env.SCRAPER_COOKIES_GLOBAL;

      return (perSiteCookies || globalCookies || undefined) || undefined;
    } catch {
      return process.env.SCRAPER_COOKIES_GLOBAL || undefined;
    }
  }

  protected enforceRateLimit(): void {
    const now = Date.now();
    const timeWindow = 60 * 1000; // 1 minute

    if (now - this.lastResetTime > timeWindow) {
      this.requestCount = 0;
      this.lastResetTime = now;
    }

    if (this.requestCount >= this.config.rateLimitPerMinute) {
      const waitTime = timeWindow - (now - this.lastResetTime);
      throw new Error(`Rate limit exceeded. Try again in ${Math.ceil(waitTime / 1000)} seconds.`);
    }

    this.requestCount++;
  }

  protected normalizeResult(rawData: any, source: string): SearchResult {
    // This should be implemented by each service
    throw new Error('normalizeResult must be implemented by subclass');
  }

  protected detectFileType(url: string, tags: string[] = [], title: string = ''): SearchResult['type'] {
    const urlLower = url.toLowerCase();
    const tagsLower = tags.map(t => t.toLowerCase()).join(' ');
    const titleLower = title.toLowerCase();
    
    if (urlLower.includes('vector') || tagsLower.includes('vector') || titleLower.includes('vector')) {
      return 'vector';
    }
    if (urlLower.includes('video') || tagsLower.includes('video') || titleLower.includes('video')) {
      return 'video';
    }
    if (urlLower.includes('audio') || tagsLower.includes('audio') || titleLower.includes('music')) {
      return 'audio';
    }
    if (urlLower.includes('font') || tagsLower.includes('font') || titleLower.includes('typography')) {
      return 'font';
    }
    if (urlLower.includes('template') || tagsLower.includes('template') || titleLower.includes('template')) {
      return 'template';
    }
    
    return 'photo'; // Default fallback
  }

  public isEnabled(): boolean {
    return this.config.enabled;
  }

  public getName(): string {
    return this.config.name;
  }
}

export interface PlatformError {
  platform: string;
  error: string;
  statusCode?: number;
  retryAfter?: number;
}
