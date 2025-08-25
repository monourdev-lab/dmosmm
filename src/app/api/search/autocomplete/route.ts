import { NextRequest, NextResponse } from 'next/server'
import { semanticSearch } from '@/lib/search/semantic-search'

export async function GET(req: NextRequest) {
  try {
    // Rate limiting for autocomplete - simplified for now
    // TODO: Add proper rate limiting when security module is available

    const { searchParams } = new URL(req.url)
    const query = searchParams.get('q') || searchParams.get('query')

    if (!query) {
      return NextResponse.json(
        { error: 'Query parameter is required' },
        { status: 400 }
      )
    }

    if (query.length < 2) {
      return NextResponse.json({
        suggestions: [],
        query
      })
    }

    // Get autocomplete suggestions
    const suggestions = await semanticSearch.autoComplete(query)

    return NextResponse.json({
      suggestions,
      query
    }, {
      headers: {
        'Cache-Control': 'public, max-age=30, stale-while-revalidate=60',
        'X-Suggestions-Count': suggestions.length.toString(),
      }
    })

  } catch (error) {
    console.error('Autocomplete API error:', error)

    return NextResponse.json(
      { error: 'Autocomplete failed', suggestions: [] },
      { status: 500 }
    )
  }
}
