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
    
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'application/json',
      'Accept-Language': 'en-US,en;q=0.9,ar;q=0.8',
      ...options?.headers,
    };

    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return response;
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
