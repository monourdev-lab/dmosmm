import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';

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
    const { page = 1, limit = 20 } = options;

    // TODO: Implement Adobe Stock API integration when API credentials are available
    console.log('Adobe Stock API not yet implemented - waiting for API credentials');
    
    return {
      results: [],
      totalResults: 0,
      currentPage: page,
      totalPages: 0,
      hasMore: false,
    };
  }

  protected normalizeResult(rawData: any, source: string): SearchResult {
    // This will be implemented when the API is integrated
    throw new Error('Not implemented - waiting for API integration');
  }
}

// Service instance
export const adobeStockService = new AdobeStockService();
