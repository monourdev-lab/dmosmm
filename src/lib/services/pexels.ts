import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';

export class PexelsService extends BasePlatformService {
  constructor() {
    super({
      name: 'Pexels',
      baseUrl: 'https://api.pexels.com/v1',
      apiKey: process.env.PEXELS_API_KEY || '',
      rateLimitPerMinute: 200,
      enabled: true,
      hasPublicApi: true,
      requiresAuth: true,
    });
  }

  async search(options: SearchOptions): Promise<SearchResponse> {
    const { page = 1, limit = 20 } = options;

    // TODO: Implement Pexels API integration when API credentials are available
    console.log('Pexels API not yet implemented - waiting for API credentials');
    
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
export const pexelsService = new PexelsService();
