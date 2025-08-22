import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';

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
    const { page = 1, limit = 20 } = options;

    // TODO: Implement Freepik API integration when API credentials are available
    console.log('Freepik API not yet implemented - waiting for API credentials');
    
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
export const freepikService = new FreepikService();
