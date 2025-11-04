import { NextRequest, NextResponse } from 'next/server';
import { platformManager } from '@/lib/services/platformManager';
import { SearchOptions } from '@/lib/services/types';

interface SearchFilters {
  source: string[];
  type: string[];
  premium: boolean | null;
  sortBy: 'relevance' | 'date' | 'popular' | 'downloads' | 'random';
}

interface SearchParams {
  query: string;
  page: number;
  limit: number;
  filters: SearchFilters;
}

// Frontend result shape expected by SearchEnginePage
type FrontendResult = {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  source: string;
  sourceUrl: string;
  type: 'vector' | 'photo' | 'template' | 'video' | 'audio' | 'font';
  tags: string[];
  createdAt: string;
  downloads: number;
  likes: number;
  premium: boolean;
  author: string;
  fileSize?: string;
  dimensions?: string;
  format?: string[];
};

// Supported sources (match UI IDs/colors and names)
const FALLBACK_SOURCES = [
  { id: 'shutterstock', name: 'Shutterstock', domain: 'shutterstock.com' },
  { id: 'adobe-stock', name: 'Adobe Stock', domain: 'stock.adobe.com' },
  { id: 'depositphotos', name: 'Depositphotos', domain: 'depositphotos.com' },
  { id: 'freepik', name: 'Freepik', domain: 'freepik.com' },
  { id: 'istock', name: 'iStock', domain: 'istockphoto.com' },
  { id: 'getty-images', name: 'Getty Images', domain: 'gettyimages.com' },
  { id: 'vecteezy', name: 'Vecteezy', domain: 'vecteezy.com' },
  { id: '123rf', name: '123RF', domain: '123rf.com' },
  { id: 'dreamstime', name: 'Dreamstime', domain: 'dreamstime.com' },
];

function buildSourceSearchUrl(sourceId: string, domain: string, query: string) {
  const q = encodeURIComponent(query);
  switch (sourceId) {
    case 'shutterstock':
      return `https://www.${domain}/search/${q}`;
    case 'adobe-stock':
      return `https://${domain}/search/${q}`;
    case 'depositphotos':
      return `https://www.${domain}/stock-photos/${q}.html`;
    case 'freepik':
      return `https://www.${domain}/search?query=${q}`;
    case 'istock':
      return `https://www.${domain}/photos-illustrations/${q}`;
    case 'getty-images':
      return `https://www.${domain}/photos/${q}`;
    case 'vecteezy':
      return `https://www.${domain}/free-vector/${q}`;
    case '123rf':
      return `https://www.${domain}/search.php?word=${q}`;
    case 'dreamstime':
      return `https://www.${domain}/photos-images/${q}.html`;
    default:
      return `https://${domain}`;
  }
}

function transformToFrontendResult(result: any): FrontendResult {
  return {
    id: result.id,
    title: result.title,
    description: result.description || '',
    thumbnail: result.thumbnail,
    source: result.source,
    sourceUrl: result.originalUrl || result.sourceUrl || '',
    type: result.type,
    tags: Array.isArray(result.tags) ? result.tags : [],
    createdAt: result.createdAt || new Date().toISOString(),
    downloads: typeof result.downloads === 'number' ? result.downloads : 0,
    likes: typeof result.likes === 'number' ? result.likes : 0,
    premium: !!result.premium,
    author: result.author?.name || result.author || '',
    fileSize: result.fileInfo?.size,
    dimensions: result.fileInfo?.dimensions,
    format: result.fileInfo?.format,
  };
}

function buildMockResults(query: string, limit: number): FrontendResult[] {
  const types: FrontendResult['type'][] = ['vector', 'photo', 'template', 'video', 'audio', 'font'];
  const results: FrontendResult[] = [];
  for (let i = 0; i < limit; i++) {
    const source = FALLBACK_SOURCES[i % FALLBACK_SOURCES.length];
    const type = types[i % types.length];
    const id = `mock_${source.id}_${Date.now()}_${i}`;
    const createdAt = new Date(Date.now() - (i * 86400000)).toISOString(); // spread dates
    const thumbnail = `https://source.unsplash.com/random/800x600?${encodeURIComponent(query)}&sig=${i}`;
    const sourceUrl = buildSourceSearchUrl(source.id, source.domain, query);
    results.push({
      id,
      title: `${source.name} - ${query} #${i + 1}`,
      description: `نتيجة تجريبية متعلقة بـ "${query}" من ${source.name}`,
      thumbnail,
      source: source.id,
      sourceUrl,
      type,
      tags: [query, source.name.toLowerCase()],
      createdAt,
      downloads: Math.floor(Math.random() * 5000),
      likes: Math.floor(Math.random() * 2000),
      premium: ['shutterstock', 'adobe-stock', 'depositphotos', 'istock', 'getty-images'].includes(source.id),
      author: `${source.name} Contributor`,
      fileSize: undefined,
      dimensions: type === 'photo' ? '4000x3000' : undefined,
      format: type === 'vector' ? ['AI', 'SVG', 'EPS'] : type === 'photo' ? ['JPG'] : undefined,
    });
  }
  return results;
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
      mediaType: filters.type.includes('video') ? 'video' : 'image',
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

    // Transform to frontend shape
    let frontendResults: FrontendResult[] = filteredResults.map(transformToFrontendResult);

    // Optional: randomize when requested
    if (filters.sortBy === 'random') {
      frontendResults = shuffle(frontendResults);
    }

    return NextResponse.json({
      success: true,
      data: {
        results: frontendResults,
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
    case 'random':
      return shuffle(results);
    case 'relevance':
    default:
      return results; // Platform manager already sorts by relevance
  }
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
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
    sortBy: 'random'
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
