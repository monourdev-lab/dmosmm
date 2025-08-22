import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';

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
    const { page = 1, limit = 20 } = options;

    // TODO: Implement Pixabay API integration when API credentials are available
    console.log('Pixabay API not yet implemented - waiting for API credentials');
    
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
export const pixabayService = new PixabayService();
