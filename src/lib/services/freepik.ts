import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';
import * as cheerio from 'cheerio';

export class FreepikService extends BasePlatformService {
  constructor() {
    super({
      name: 'Freepik',
      baseUrl: 'https://www.freepik.com',
      apiKey: process.env.FREEPIK_API_KEY || '',
      rateLimitPerMinute: 30,
      enabled: true,
      hasPublicApi: false, // Will be updated when API is available
      requiresAuth: false,
    });
  }

  async search(options: SearchOptions): Promise<SearchResponse> {
    const { page = 1, limit = 20, query } = options;

    // Freepik doesn't expose a public API; scrape the search page safely
    const searchUrl = `https://www.freepik.com/search?format=search&query=${encodeURIComponent(query)}&page=${page}`;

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

    // Try multiple patterns to capture result cards reliably
    $('a[href*="_"], figure a').each((_, el) => {
      if (items.length >= limit) return;
      const anchor = $(el);
      let href = anchor.attr('href') || '';
      const titleAttr = anchor.attr('aria-label') || anchor.attr('title') || '';
      const imgEl = anchor.find('img');
      const thumb = imgEl.attr('data-src') || imgEl.attr('src') || '';

      if (!href || !href.includes('_')) return; // Freepik items include _<id>

      // Normalize URL
      if (href.startsWith('/')) href = `https://www.freepik.com${href}`;

      // Determine type from path
      const urlLower = href.toLowerCase();
      let type: SearchResult['type'] = 'photo';
      if (urlLower.includes('vector')) type = 'vector';
      else if (urlLower.includes('psd')) type = 'template';
      else if (urlLower.includes('video')) type = 'video';

      // Build title
      const cleanTitle = (titleAttr || imgEl.attr('alt') || 'Freepik Asset').trim();
      const idMatch = href.match(/_([0-9]+)/);
      const id = idMatch ? idMatch[1] : String(Date.now());

      const thumbnail = thumb && thumb.startsWith('http') ? thumb : (thumb ? `https:${thumb}` : '');

      const result: SearchResult = {
        id,
        title: cleanTitle,
        description: cleanTitle,
        thumbnail: thumbnail || 'https://img.freepik.com/free-photo/abstract-background_23-2148867858.jpg',
        originalUrl: href,
        source: 'freepik',
        type,
        tags: [],
        createdAt: new Date().toISOString(),
        premium: urlLower.includes('premium'),
        author: { name: 'Freepik Author' },
        fileInfo: { format: type === 'vector' ? ['EPS', 'SVG'] : type === 'template' ? ['PSD'] : ['JPG'] },
      };

      items.push(result);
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
export const freepikService = new FreepikService();
