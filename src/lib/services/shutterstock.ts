import { BasePlatformService, SearchOptions, SearchResponse, SearchResult } from './types';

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

  async search(options: SearchOptions): Promise<SearchResponse> {
    const { page = 1, limit = 20 } = options;

    // TODO: Implement Shutterstock API integration when API credentials are available
    console.log('Shutterstock API not yet implemented - waiting for API credentials');
    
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
export const shutterstockService = new ShutterstockService();
