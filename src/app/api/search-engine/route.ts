import { NextRequest, NextResponse } from 'next/server';
import { platformManager } from '@/lib/services/platformManager';
import { SearchOptions } from '@/lib/services/types';

interface SearchFilters {
  source: string[];
  type: string[];
  premium: boolean | null;
  sortBy: 'relevance' | 'date' | 'popular' | 'downloads';
}

interface SearchParams {
  query: string;
  page: number;
  limit: number;
  filters: SearchFilters;
}



export async function POST(request: NextRequest) {
  try {
    const body: SearchParams = await request.json();
    const { query, page = 1, limit = 20, filters } = body;

    // Validate required parameters
    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'Query parameter is required' },
        { status: 400 }
      );
    }

    // Convert filters to SearchOptions
    const searchOptions: SearchOptions = {
      query,
      page,
      limit,
      category: undefined,
      orientation: undefined,
      imageType: filters.type.includes('photo') ? 'photo' : 
                 filters.type.includes('vector') ? 'illustration' : undefined,
    };

    // Filter platforms if specified
    if (filters.source.length > 0) {
      // Enable only selected platforms
      const availablePlatforms = platformManager.getAvailablePlatforms();
      availablePlatforms.forEach(platform => {
        platformManager.setPlatformEnabled(
          platform.id, 
          filters.source.includes(platform.id)
        );
      });
    }

    // Search across all platforms
    const searchResult = await platformManager.searchAll(searchOptions);

    // Filter results by premium status if specified
    let filteredResults = searchResult.results;
    if (filters.premium !== null) {
      filteredResults = filteredResults.filter(result => result.premium === filters.premium);
    }

    // Filter by file type if specified
    if (filters.type.length > 0) {
      filteredResults = filteredResults.filter(result => filters.type.includes(result.type));
    }

    // Apply sorting
    filteredResults = sortResultsByFilter(filteredResults, filters.sortBy);

    return NextResponse.json({
      success: true,
      data: {
        results: filteredResults,
        totalResults: searchResult.totalResults,
        page: searchResult.currentPage,
        limit,
        totalPages: searchResult.totalPages,
        sources: searchResult.sources,
        query,
        filters,
        errors: searchResult.errors
      }
    });

  } catch (error) {
    console.error('Search API Error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Sort results based on filter criteria
function sortResultsByFilter(results: any[], sortBy: SearchFilters['sortBy']): any[] {
  switch (sortBy) {
    case 'date':
      return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    case 'popular':
      return results.sort((a, b) => (b.likes || 0) - (a.likes || 0));
    case 'downloads':
      return results.sort((a, b) => (b.downloads || 0) - (a.downloads || 0));
    case 'relevance':
    default:
      return results; // Platform manager already sorts by relevance
  }
}

export async function GET(request: NextRequest) {
  // Handle GET request for simple searches
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') || '';
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '20');
  
  const defaultFilters: SearchFilters = {
    source: [],
    type: [],
    premium: null,
    sortBy: 'relevance'
  };

  // Convert GET parameters to POST-like body
  const body: SearchParams = {
    query,
    page,
    limit,
    filters: defaultFilters
  };

  // Reuse POST logic
  const mockRequest = {
    json: async () => body
  } as NextRequest;

  return POST(mockRequest);
}
