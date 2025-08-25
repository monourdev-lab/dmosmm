import { NextRequest, NextResponse } from 'next/server'
import { semanticSearch, SearchQuerySchema } from '@/lib/search/semantic-search'
import { checkRateLimit, validate, securityHeaders, securityLogger, rateLimitConfigs, sanitizePlainText } from '@/lib/security';

export async function GET(req: NextRequest) {
  try {
    // Rate limiting for search requests
    const rateLimitResult = checkRateLimit(req, {
      windowMs: 60 * 1000, // 1 minute window
      maxRequests: 50 // 50 searches per minute
    });
    
    if (!rateLimitResult.allowed) {
      // Log security event for rate limit
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'LOW',
        ip: req.headers.get('x-forwarded-for') || req.headers.get('x-real-ip') || 'unknown',
        userAgent: req.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/search' }
      });
      
      const response = NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const { searchParams } = new URL(req.url)
    const rawQuery = searchParams.get('q') || searchParams.get('query')

    if (!rawQuery) {
      const response = NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    // Sanitize the search query
    const query = sanitizePlainText(rawQuery);

    // Parse search parameters
    const searchQuery = {
      query,
      filters: {
        category: searchParams.get('category') || undefined,
        priceMin: searchParams.get('priceMin') ? parseFloat(searchParams.get('priceMin')!) : undefined,
        priceMax: searchParams.get('priceMax') ? parseFloat(searchParams.get('priceMax')!) : undefined,
        tags: searchParams.get('tags') ? searchParams.get('tags')!.split(',') : undefined,
        availability: searchParams.get('availability') ? searchParams.get('availability') === 'true' : undefined,
      },
      sort: searchParams.get('sort') as any || 'relevance',
      page: searchParams.get('page') ? parseInt(searchParams.get('page')!) : 1,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
    }

    // Validate search query
    const validatedQuery = SearchQuerySchema.parse(searchQuery)

    // Perform search
    const searchResults = await semanticSearch.search(validatedQuery)

    // Log search analytics
    console.log('SEARCH_PERFORMED:', {
      query: validatedQuery.query,
      resultsCount: searchResults.results.length,
      totalResults: searchResults.total,
      searchTime: searchResults.searchTime,
    })

    const response = NextResponse.json(searchResults, {
      headers: {
        'Cache-Control': 'public, max-age=60, stale-while-revalidate=120',
        'X-Search-Time': searchResults.searchTime.toString(),
        'X-Total-Results': searchResults.total.toString(),
      }
    });
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;

  } catch (error) {
    console.error('Search API error:', error)

    if (error instanceof Error && error.message.includes('validation')) {
      const response = NextResponse.json(
        { error: 'Invalid search parameters', details: error.message },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const response = NextResponse.json(
      { error: 'Search failed' },
      { status: 500 }
    );
    
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
