'use client'

import React, { useState, useEffect } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { AdvancedSearch } from '@/components/search/AdvancedSearch'
import { SearchResults } from '@/components/search/SearchResults'
import { SearchResponse } from '@/lib/search/semantic-search'
import { Sparkles, Zap, Brain, Target } from 'lucide-react'

export default function SearchPage() {
  const [searchResults, setSearchResults] = useState<SearchResponse>({
    results: [],
    total: 0,
    query: '',
    suggestions: [],
    facets: { categories: [], priceRanges: [], tags: [] },
    searchTime: 0
  })
  const [loading, setLoading] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  const searchParams = useSearchParams()
  const router = useRouter()
  const initialQuery = searchParams?.get('q') || ''

  // Handle search results
  const handleResults = (results: SearchResponse) => {
    setSearchResults(results)
    setCurrentPage(1)
    
    // Update URL with search query
    if (results.query) {
      const params = new URLSearchParams()
      params.set('q', results.query)
      router.push(`/search?${params.toString()}`, { scroll: false })
    }
  }

  // Handle pagination
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
    // In a real implementation, you'd refetch results for the new page
    // For now, we'll just update the page number
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Handle filter selection from facets
  const handleFilterSelect = (filter: { type: string; value: string }) => {
    // In a real implementation, you'd update the search with the new filter
    // For now, we'll just perform a new search with the filter value
    if (filter.type === 'query') {
      // Trigger new search with the selected suggestion
      const searchEvent = new CustomEvent('searchUpdate', { detail: filter.value })
      window.dispatchEvent(searchEvent)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2 flex items-center justify-center gap-2">
              <Brain className="w-8 h-8 text-blue-600" />
              AI-Powered Search
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Discover products with intelligent semantic search, typo correction, and personalized recommendations
            </p>
          </div>

          {/* Search Component */}
          <AdvancedSearch
            onResults={handleResults}
            onLoading={setLoading}
            initialQuery={initialQuery}
            showFilters={true}
            className="max-w-4xl mx-auto"
          />

          {/* Search Features */}
          {!searchResults.query && (
            <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Sparkles className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">Semantic Search</h3>
                <p className="text-sm text-gray-600">
                  Understands context and meaning beyond exact keywords
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Zap className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">Auto-Complete</h3>
                <p className="text-sm text-gray-600">
                  Intelligent suggestions as you type with search history
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Target className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">Typo Correction</h3>
                <p className="text-sm text-gray-600">
                  Finds results even with spelling mistakes and errors
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mx-auto mb-3">
                  <Brain className="w-6 h-6 text-orange-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1">Smart Filtering</h3>
                <p className="text-sm text-gray-600">
                  Advanced filters with faceted search and recommendations
                </p>
              </div>
            </div>
          )}

          {/* Popular Searches */}
          {!searchResults.query && (
            <div className="mt-12">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">
                Popular Searches
              </h3>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  'productivity software',
                  'design tools',
                  'mobile apps',
                  'web development',
                  'data analytics',
                  'creative assets',
                  'business tools',
                  'educational content'
                ].map((term) => (
                  <button
                    key={term}
                    onClick={() => {
                      const searchEvent = new CustomEvent('searchUpdate', { detail: term })
                      window.dispatchEvent(searchEvent)
                    }}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200 transition-colors text-sm"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <SearchResults
          results={searchResults}
          loading={loading}
          onPageChange={handlePageChange}
          currentPage={currentPage}
          onFilterSelect={handleFilterSelect}
        />
      </div>

      {/* Search Tips */}
      {!searchResults.query && (
        <div className="bg-white border-t border-gray-200 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Search Tips</h2>
              <p className="text-gray-600 max-w-3xl mx-auto">
                Get the most out of our AI-powered search with these helpful tips
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-blue-50 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-2">Use Natural Language</h3>
                  <p className="text-gray-600 text-sm mb-3">
                    Search like you would ask a friend: "design tool for creating logos" instead of just "logo design"
                  </p>
                  <div className="text-xs text-blue-600 bg-blue-100 rounded-full px-3 py-1 inline-block">
                    Example: "app for managing team projects"
                  </div>
                </div>
              </div>

              <div className="text-center">
                <div className="bg-green-50 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-2">Don't Worry About Typos</h3>
                  <p className="text-gray-600 text-sm mb-3">
                    Our AI understands misspellings and will still find relevant results
                  </p>
                  <div className="text-xs text-green-600 bg-green-100 rounded-full px-3 py-1 inline-block">
                    "photoshp" → finds "Photoshop" results
                  </div>
                </div>
              </div>

              <div className="text-center">
                <div className="bg-purple-50 rounded-lg p-6">
                  <h3 className="font-semibold text-gray-900 mb-2">Use Filters</h3>
                  <p className="text-gray-600 text-sm mb-3">
                    Narrow down results by category, price range, or availability for better matches
                  </p>
                  <div className="text-xs text-purple-600 bg-purple-100 rounded-full px-3 py-1 inline-block">
                    Filter by "Available" + "$0-$50"
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Listen for search updates */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            window.addEventListener('searchUpdate', (e) => {
              const searchInput = document.querySelector('input[type="text"]');
              if (searchInput) {
                searchInput.value = e.detail;
                searchInput.dispatchEvent(new Event('input', { bubbles: true }));
                searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
              }
            });
          `
        }}
      />
    </div>
  )
}
