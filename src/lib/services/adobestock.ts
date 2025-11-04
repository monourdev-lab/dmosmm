import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';
import * as cheerio from 'cheerio';

export class AdobeStockService extends BasePlatformService {
  constructor() {
    super({
      name: 'Adobe Stock',
      baseUrl: 'https://stock.adobe.io/Rest/Media/1',
      apiKey: process.env.ADOBE_STOCK_API_KEY || '',
      clientId: process.env.ADOBE_STOCK_CLIENT_ID || '',
      rateLimitPerMinute: 100,
      enabled: true,
      hasPublicApi: true,
      requiresAuth: true,
    });
  }

  async search(options: SearchOptions): Promise<SearchResponse> {
    const { page = 1, limit = 20, query } = options;

    // If official API keys are provided, we could use them later.
    // For now, scrape the public search page to get real thumbnails and titles.
    const searchUrl = `https://stock.adobe.com/search?k=${encodeURIComponent(query)}&page=${page}`;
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

    // Collect asset cards; Adobe pages often include ftcdn (Adobe CDN) thumbnails
    $('a[href*="/stock-"], a[href*="/image"], a[href*="/photo"], a[href*="/vectors"], a[href*="/video"]').each((_, el) => {
      if (items.length >= limit) return;
      const anchor = $(el);
      let href = anchor.attr('href') || '';
      const imgEl = anchor.find('img');
      const alt = imgEl.attr('alt') || anchor.attr('title') || '';
      let thumb = imgEl.attr('src') || imgEl.attr('data-src') || '';

      if (!href) return;
      if (href.startsWith('/')) href = `https://stock.adobe.com${href}`;
      if (!thumb) {
        // Try srcset
        const srcset = imgEl.attr('srcset') || '';
        const match = srcset.split(',').map(s => s.trim().split(' ')[0]).find(u => u && (u.includes('ftcdn.net') || u.includes('stock.adobe.com')));
        if (match) thumb = match;
      }
      if (thumb && thumb.startsWith('//')) thumb = 'https:' + thumb;
      if (thumb && thumb.startsWith('/')) thumb = `https://stock.adobe.com${thumb}`;

      const urlLower = href.toLowerCase();
      let type: SearchResult['type'] = 'photo';
      if (urlLower.includes('/vectors/') || urlLower.includes('vector')) type = 'vector';
      else if (urlLower.includes('/video/')) type = 'video';

      const idMatch = href.match(/\/([0-9]{6,})(?:[\/?#]|$)/);
      const id = idMatch ? idMatch[1] : String(Date.now());
      const title = (alt || 'Adobe Stock Asset').trim();

      items.push({
        id,
        title,
        description: title,
        thumbnail: thumb || 'https://t4.ftcdn.net/jpg/00/99/99/99/240_F_99999999_TEST.jpg',
        originalUrl: href,
        source: 'adobe-stock',
        type,
        tags: [],
        createdAt: new Date().toISOString(),
        premium: true,
        author: { name: 'Adobe Stock Contributor' },
        fileInfo: { format: type === 'vector' ? ['AI', 'EPS'] : type === 'video' ? ['MP4'] : ['JPG'] },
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
    // Unused for scraping-based search; return type matches directly in search
    return rawData as SearchResult;
  }
}

// Service instance
export const adobeStockService = new AdobeStockService();
