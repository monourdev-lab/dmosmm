import { SearchOptions, SearchResponse, SearchResult, BasePlatformService, PlatformError } from './types';
import { shutterstockService } from './shutterstock';
import { freepikService } from './freepik';
import { unsplashService } from './unsplash';
import { pixabayService } from './pixabay';
import { pexelsService } from './pexels';
import { adobeStockService } from './adobestock';
import { depositphotosService } from './depositphotos';

// Cache system
interface CacheEntry {
  data: SearchResponse;
  timestamp: number;
  expiresIn: number;
}

class SearchCache {
  private cache = new Map<string, CacheEntry>();
  private readonly DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes

  set(key: string, data: SearchResponse, ttl: number = this.DEFAULT_TTL): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      expiresIn: ttl,
    });
  }

  get(key: string): SearchResponse | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const isExpired = Date.now() - entry.timestamp > entry.expiresIn;
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  generateKey(service: string, options: SearchOptions): string {
    const { query, page = 1, limit = 20, category, orientation, imageType } = options;
    return `${service}:${query}:${page}:${limit}:${category || ''}:${orientation || ''}:${imageType || ''}`;
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }
}

export class PlatformManager {
  private services: Map<string, BasePlatformService>;
  private cache: SearchCache;
  private enabledServices: string[];

  constructor() {
    this.services = new Map<string, BasePlatformService>([
      // Clean API-ready services - waiting for API credentials
      ['shutterstock', shutterstockService],
      ['freepik', freepikService],
      ['unsplash', unsplashService],
      ['pixabay', pixabayService],
      ['pexels', pexelsService],
      ['adobe-stock', adobeStockService],
      ['depositphotos', depositphotosService],
    ]);

    this.cache = new SearchCache();
    this.enabledServices = Array.from(this.services.keys()).filter(key => 
      this.services.get(key)?.isEnabled()
    );
  }

  /**
   * Search across all enabled platforms
   */
  async searchAll(options: SearchOptions): Promise<{
    results: SearchResult[];
    totalResults: number;
    currentPage: number;
    totalPages: number;
    hasMore: boolean;
    sources: Array<{
      name: string;
      resultCount: number;
      error?: string;
    }>;
    errors: PlatformError[];
  }> {
    const { query, page = 1, limit = 20 } = options;
    const resultsPerService = Math.ceil(limit / this.enabledServices.length);
    
    // Execute searches in parallel
    const searchPromises = this.enabledServices.map(async (serviceName) => {
      const service = this.services.get(serviceName)!;
      const cacheKey = this.cache.generateKey(serviceName, options);
      
      try {
        // Check cache first
        const cachedResult = this.cache.get(cacheKey);
        if (cachedResult) {
          return {
            serviceName,
            response: cachedResult,
            error: null,
          };
        }

        // Make API call
        const response = await service.search({
          ...options,
          limit: resultsPerService,
        });

        // Cache the result
        this.cache.set(cacheKey, response);

        return {
          serviceName,
          response,
          error: null,
        };
      } catch (error) {
        console.error(`Error searching ${serviceName}:`, error);
        return {
          serviceName,
          response: null,
          error: error instanceof Error ? error.message : 'Unknown error',
        };
      }
    });

    const results = await Promise.allSettled(searchPromises);
    
    // Process results
    let allResults: SearchResult[] = [];
    let totalResults = 0;
    const sourceStats: Array<{ name: string; resultCount: number; error?: string }> = [];
    const errors: PlatformError[] = [];

    results.forEach((result, index) => {
      const serviceName = this.enabledServices[index];
      const service = this.services.get(serviceName)!;

      if (result.status === 'fulfilled') {
        const { response, error } = result.value;
        
        if (response && !error) {
          allResults.push(...response.results);
          totalResults += response.totalResults;
          sourceStats.push({
            name: service.getName(),
            resultCount: response.results.length,
          });
        } else if (error) {
          sourceStats.push({
            name: service.getName(),
            resultCount: 0,
            error,
          });
          errors.push({
            platform: serviceName,
            error,
          });
        }
      } else {
        const error = result.reason?.message || 'Service failed';
        sourceStats.push({
          name: service.getName(),
          resultCount: 0,
          error,
        });
        errors.push({
          platform: serviceName,
          error,
        });
      }
    });

    // Sort and limit results
    allResults = this.sortResults(allResults, options.query);
    allResults = allResults.slice(0, limit);

    return {
      results: allResults,
      totalResults,
      currentPage: page,
      totalPages: Math.ceil(totalResults / limit),
      hasMore: page < Math.ceil(totalResults / limit),
      sources: sourceStats,
      errors,
    };
  }

  /**
   * Search a specific platform
   */
  async searchPlatform(platform: string, options: SearchOptions): Promise<SearchResponse> {
    const service = this.services.get(platform);
    if (!service) {
      throw new Error(`Platform ${platform} not found`);
    }

    if (!service.isEnabled()) {
      throw new Error(`Platform ${platform} is disabled`);
    }

    const cacheKey = this.cache.generateKey(platform, options);
    
    // Check cache first
    const cachedResult = this.cache.get(cacheKey);
    if (cachedResult) {
      return cachedResult;
    }

    // Make API call
    const response = await service.search(options);
    
    // Cache the result
    this.cache.set(cacheKey, response);
    
    return response;
  }

  /**
   * Get available platforms
   */
  getAvailablePlatforms(): Array<{
    id: string;
    name: string;
    enabled: boolean;
    hasPublicApi: boolean;
    requiresAuth: boolean;
  }> {
    return Array.from(this.services.entries()).map(([id, service]) => ({
      id,
      name: service.getName(),
      enabled: service.isEnabled(),
      hasPublicApi: (service as any).config.hasPublicApi,
      requiresAuth: (service as any).config.requiresAuth,
    }));
  }

  /**
   * Enable/disable a platform
   */
  setPlatformEnabled(platform: string, enabled: boolean): void {
    const service = this.services.get(platform);
    if (service) {
      (service as any).config.enabled = enabled;
      
      // Update enabled services list
      this.enabledServices = Array.from(this.services.keys()).filter(key => 
        this.services.get(key)?.isEnabled()
      );
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; platforms: string[] } {
    return {
      size: this.cache.size(),
      platforms: this.enabledServices,
    };
  }

  /**
   * Sort results by relevance to query
   */
  private sortResults(results: SearchResult[], query: string): SearchResult[] {
    const queryWords = query.toLowerCase().split(/\s+/);
    
    return results.sort((a, b) => {
      // Calculate relevance score
      const scoreA = this.calculateRelevanceScore(a, queryWords);
      const scoreB = this.calculateRelevanceScore(b, queryWords);
      
      if (scoreA !== scoreB) {
        return scoreB - scoreA; // Higher score first
      }
      
      // Secondary sort by likes/downloads if available
      const popularityA = (a.likes || 0) + (a.downloads || 0);
      const popularityB = (b.likes || 0) + (b.downloads || 0);
      
      return popularityB - popularityA;
    });
  }

  private calculateRelevanceScore(result: SearchResult, queryWords: string[]): number {
    let score = 0;
    const title = result.title.toLowerCase();
    const description = result.description.toLowerCase();
    const tags = result.tags.map(t => t.toLowerCase()).join(' ');
    
    queryWords.forEach(word => {
      // Title matches (highest weight)
      if (title.includes(word)) {
        score += 10;
        if (title.startsWith(word)) score += 5; // Bonus for starting with word
      }
      
      // Tag matches (medium weight)
      if (tags.includes(word)) {
        score += 5;
      }
      
      // Description matches (lower weight)
      if (description.includes(word)) {
        score += 2;
      }
    });
    
    return score;
  }
}

// Export singleton instance
export const platformManager = new PlatformManager();
