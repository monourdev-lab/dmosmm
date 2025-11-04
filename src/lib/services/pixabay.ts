import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';
import * as cheerio from 'cheerio';

export class PixabayService extends BasePlatformService {
  constructor() {
    super({
      name: 'Pixabay',
      baseUrl: 'https://pixabay.com/api',
      apiKey: process.env.PIXABAY_API_KEY || '',
      rateLimitPerMinute: 100,
      enabled: true,
      hasPublicApi: true,
      requiresAuth: true,
    });
  }

  async search(options: SearchOptions): Promise<SearchResponse> {
    const { page = 1, limit = 20, query } = options;

    // Scrape Pixabay search page for real images
    const searchUrl = `https://pixabay.com/images/search/${encodeURIComponent(query)}/?pagi=${page}`;
    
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

    // Pixabay uses specific selectors for image cards
    $('a[href*="/photos/"], a[href*="/vectors/"], a[href*="/videos/"]').each((_, el) => {
      if (items.length >= limit) return;
      const anchor = $(el);
      let href = anchor.attr('href') || '';
      const imgEl = anchor.find('img');
      const alt = imgEl.attr('alt') || '';
      let thumb = imgEl.attr('src') || imgEl.attr('data-src') || '';

      if (!href) return;
      if (href.startsWith('/')) href = `https://pixabay.com${href}`;
      if (thumb && thumb.startsWith('//')) thumb = 'https:' + thumb;

      const urlLower = href.toLowerCase();
      let type: SearchResult['type'] = 'photo';
      if (urlLower.includes('/vectors/')) type = 'vector';
      else if (urlLower.includes('/videos/')) type = 'video';

      const idMatch = href.match(/-([0-9]+)\//);
      const id = idMatch ? idMatch[1] : String(Date.now());
      const title = (alt || 'Pixabay Asset').trim();

      items.push({
        id,
        title,
        description: title,
        thumbnail: thumb || 'https://cdn.pixabay.com/photo/placeholder.jpg',
        originalUrl: href,
        source: 'pixabay',
        type,
        tags: [],
        createdAt: new Date().toISOString(),
        premium: false,
        author: { name: 'Pixabay Contributor' },
        fileInfo: { format: type === 'vector' ? ['SVG', 'PNG'] : type === 'video' ? ['MP4'] : ['JPG'] },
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

  protected normalizeResult(rawData: any, source: string): SearchResult {
    // This will be implemented when the API is integrated
    throw new Error('Not implemented - waiting for API integration');
  }
}

// Service instance
export const pixabayService = new PixabayService();
