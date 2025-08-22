import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';

export class UnsplashService extends BasePlatformService {
  constructor() {
    super({
      name: 'Unsplash',
      baseUrl: 'https://api.unsplash.com',
      apiKey: process.env.UNSPLASH_ACCESS_KEY || '',
      rateLimitPerMinute: 50,
      enabled: true,
      hasPublicApi: true,
      requiresAuth: true,
    });
  }

  async search(options: SearchOptions): Promise<SearchResponse> {
    const { page = 1, limit = 20 } = options;

    // TODO: Implement Unsplash API integration when API credentials are available
    console.log('Unsplash API not yet implemented - waiting for API credentials');
    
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
export const unsplashService = new UnsplashService();
