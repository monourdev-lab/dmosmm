import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';
import * as cheerio from 'cheerio';

function buildShutterstockItemUrl(description: string, id: string, type: string): string {
  const slug = (description || '').toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
  const safeSlug = slug || 'stock-image';
  const imageType = type === 'vector' || type === 'illustration' ? 'image-vector' : 'image-photo';
  return `https://www.shutterstock.com/${imageType}/${safeSlug}-${id}`;
}

export class ShutterstockService extends BasePlatformService {
  constructor() {
    super({
      name: 'Shutterstock',
      baseUrl: 'https://api.shutterstock.com/v2',
      apiKey: process.env.SHUTTERSTOCK_API_KEY || '',
      clientId: process.env.SHUTTERSTOCK_CLIENT_ID || '',
      clientSecret: process.env.SHUTTERSTOCK_CLIENT_SECRET || '',
      rateLimitPerMinute: 100,
      enabled: true,
      hasPublicApi: true,
      requiresAuth: true,
    });
  }

  async searchByScraping(options: SearchOptions): Promise<SearchResponse> {
    const { page = 1, limit = 20, query } = options;
    
    const searchUrl = `https://www.shutterstock.com/search/${encodeURIComponent(query)}?page=${page}`;
    
    const response = await this.makeRequest(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.5',
        'Accept-Encoding': 'gzip, deflate, br',
        'DNT': '1',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Cache-Control': 'max-age=0',
      },
    });

    const html = await response.text();
    const $ = cheerio.load(html);

    const items: SearchResult[] = [];

    // Shutterstock uses data attributes and specific selectors
    $('a[href*="/image-"], a[href*="/image-photo"], a[href*="/image-vector"]').each((_, el) => {
      if (items.length >= limit) return;
      const anchor = $(el);
      let href = anchor.attr('href') || '';
      const imgEl = anchor.find('img');
      const alt = imgEl.attr('alt') || '';
      let thumb = imgEl.attr('src') || imgEl.attr('data-src') || '';

      if (!href || !href.includes('/image-')) return;
      if (href.startsWith('/')) href = `https://www.shutterstock.com${href}`;
      if (thumb && thumb.startsWith('//')) thumb = 'https:' + thumb;

      const urlLower = href.toLowerCase();
      let type: SearchResult['type'] = 'photo';
      if (urlLower.includes('vector')) type = 'vector';

      const idMatch = href.match(/-([0-9]+)(?:[\/?#]|$)/);
      const id = idMatch ? idMatch[1] : String(Date.now());
      const title = (alt || 'Shutterstock Asset').trim();

      items.push({
        id,
        title,
        description: title,
        thumbnail: thumb || 'https://image.shutterstock.com/image-photo/placeholder-260nw-1.jpg',
        originalUrl: href,
        source: 'shutterstock',
        type,
        tags: [],
        createdAt: new Date().toISOString(),
        premium: true,
        author: { name: 'Shutterstock Contributor' },
        fileInfo: { format: type === 'vector' ? ['EPS', 'AI'] : ['JPG'] },
      });
    });

    return {
      results: items.slice(0, limit),
      totalResults: items.length,
      currentPage: page,
      totalPages: Math.ceil(items.length / Math.max(limit, 1)),
      hasMore: items.length > limit,
    };
  }

  async search(options: SearchOptions): Promise<SearchResponse> {
    const { page = 1, limit = 20, query, orientation, imageType } = options;

    // Guard: require clientId/clientSecret for Basic auth, fallback to scraping
    if (!this.config.clientId || !this.config.clientSecret) {
      console.warn('Shutterstock credentials missing. Falling back to scraping...');
      return this.searchByScraping(options);
    }

    const params = new URLSearchParams();
    params.set('query', query);
    params.set('page', String(page));
    params.set('per_page', String(limit));
    params.set('sort', 'relevance');
    if (orientation) params.set('orientation', orientation);
    if (imageType) params.set('image_type', imageType);

    const url = `${this.config.baseUrl}/images/search?${params.toString()}`;

    const basicToken = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString('base64');

    const response = await this.makeRequest(url, {
      headers: {
        Authorization: `Basic ${basicToken}`,
      },
    });

    const data = await response.json();

    const results: SearchResult[] = Array.isArray(data?.data)
      ? data.data.map((item: any) => this.normalizeResult(item, 'shutterstock')).filter(Boolean as any)
      : [];

    const totalResults = typeof data?.total === 'number' ? data.total : results.length;

    return {
      results,
      totalResults,
      currentPage: page,
      totalPages: Math.ceil(totalResults / Math.max(limit, 1)),
      hasMore: page < Math.ceil(totalResults / Math.max(limit, 1)),
    };
  }

  protected normalizeResult(rawData: any, source: string): SearchResult {
    try {
      const id: string = String(rawData.id);
      const description: string = rawData.description || rawData?.assets?.caption || 'Shutterstock Image';
      const preview = rawData?.assets?.preview?.url || rawData?.assets?.small_thumb?.url || rawData?.assets?.preview_1000?.url;
      const contributorName = rawData?.contributor?.id ? `Contributor #${rawData.contributor.id}` : 'Shutterstock Contributor';
      const keywords: string[] = Array.isArray(rawData?.keywords) ? rawData.keywords : [];
      const mediaType: string = rawData?.image_type || rawData?.media_type || 'photo';

      const type: SearchResult['type'] = mediaType === 'vector' || mediaType === 'illustration' ? 'vector' : 'photo';

      const originalUrl = buildShutterstockItemUrl(description, id, type);

      return {
        id,
        title: description,
        description: description,
        thumbnail: preview || originalUrl, // as a fallback
        originalUrl,
        source,
        type,
        tags: keywords,
        createdAt: new Date().toISOString(),
        premium: true,
        author: {
          name: contributorName,
        },
        fileInfo: {
          format: type === 'vector' ? ['EPS', 'AI'] : ['JPG'],
        },
      };
    } catch (e) {
      console.warn('Failed to normalize Shutterstock result', e);
      // Skip invalid items
      throw e;
    }
  }
}

// Service instance
export const shutterstockService = new ShutterstockService();
