import { NextRequest, NextResponse } from 'next/server';
import { withApiKeyAuth, AuthenticatedRequest } from '@/lib/apiKeyMiddleware';

/**
 * Protected API endpoint for searching designs
 * Requires API key authentication with 'search:read' permission
 */
async function searchHandler(req: AuthenticatedRequest): Promise<NextResponse> {
  try {
    const url = new URL(req.url);
    const query = url.searchParams.get('q') || '';
    const platform = url.searchParams.get('platform') || 'all';
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = Math.min(parseInt(url.searchParams.get('limit') || '20'), 100);
    
    if (!query.trim()) {
      return NextResponse.json(
        { 
          error: 'Bad Request',
          message: 'Search query parameter "q" is required.',
          code: 'MISSING_QUERY'
        },
        { status: 400 }
      );
    }

    // Your actual search logic would go here
    // For now, return sample data
    const sampleResults = Array.from({ length: limit }, (_, index) => ({
      id: `dms_${Date.now()}_${index}`,
      title: `Sample Design ${index + 1} - ${query}`,
      description: `A beautiful design related to "${query}" from ${platform}`,
      imageUrl: `https://placehold.co/400x300?text=Image+${index+1}`,
      thumbnailUrl: `https://placehold.co/200x150?text=Thumb+${index+1}`,
      platform: platform === 'all' ? ['pexels', 'shutterstock', 'adobe-stock'][index % 3] : platform,
      tags: [`${query}`, 'design', 'creative'],
      downloads: Math.floor(Math.random() * 1000),
      likes: Math.floor(Math.random() * 500),
      views: Math.floor(Math.random() * 5000),
      author: {
        name: `Designer ${index + 1}`,
        profileUrl: `#`,
        avatar: `https://i.pravatar.cc/40?img=${index + 1}`
      },
      license: 'free',
      premium: Math.random() > 0.7,
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
    }));

    const response = {
      success: true,
      data: {
        results: sampleResults,
        pagination: {
          page,
          limit,
          total: 1500, // Sample total
          totalPages: Math.ceil(1500 / limit),
          hasNext: page < Math.ceil(1500 / limit),
          hasPrev: page > 1
        },
        query: {
          text: query,
          platform,
          filters: {}
        },
        metadata: {
          searchTime: Math.floor(Math.random() * 200 + 50), // ms
          apiVersion: 'v1',
          userId: req.apiKey?.userId,
          keyId: req.apiKey?.id,
          timestamp: new Date().toISOString()
        }
      }
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Search API error:', error);
    return NextResponse.json(
      {
        error: 'Internal Server Error',
        message: 'An error occurred while processing your search request.',
        code: 'SEARCH_ERROR'
      },
      { status: 500 }
    );
  }
}

// Export the protected endpoint
export const GET = withApiKeyAuth(searchHandler, 'search:read');

/**
 * API Documentation:
 * 
 * GET /api/v1/search
 * 
 * Description: Search for designs across multiple platforms
 * Authentication: API Key required (Bearer token or X-API-Key header)
 * Permission: search:read
 * 
 * Query Parameters:
 * - q (required): Search query string
 * - platform (optional): Platform to search (all, pexels, shutterstock, adobe-stock)
 * - page (optional): Page number (default: 1)
 * - limit (optional): Results per page (default: 20, max: 100)
 * 
 * Example:
 * curl -H "Authorization: Bearer dms_your_api_key_here" \
 *      "https://yoursite.com/api/v1/search?q=landscape&platform=pexels&page=1&limit=10"
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "results": [...],
 *     "pagination": { ... },
 *     "query": { ... },
 *     "metadata": { ... }
 *   }
 * }
 */
