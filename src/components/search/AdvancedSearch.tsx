'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Search, Filter, X, Clock, TrendingUp, Tag, MapPin } from 'lucide-react'
import { useDebounce } from '@/hooks/useDebounce'
import { SearchResult, SearchResponse } from '@/lib/search/semantic-search'

interface AdvancedSearchProps {
  onResults: (results: SearchResponse) => void
  onLoading: (loading: boolean) => void
  initialQuery?: string
  placeholder?: string
  showFilters?: boolean
  className?: string
}

interface SearchFilters {
  category?: string
  priceMin?: number
  priceMax?: number
  tags?: string[]
  availability?: boolean
}

export function AdvancedSearch({ 
  onResults, 
  onLoading, 
  initialQuery = '', 
  placeholder = 'Search products, categories, or keywords...',
  showFilters = true,
  className = ''
}: AdvancedSearchProps) {
  const [query, setQuery] = useState(initialQuery)
  const [filters, setFilters] = useState<SearchFilters>({})
  const [sort, setSort] = useState<'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'popular'>('relevance')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [showFiltersPanel, setShowFiltersPanel] = useState(false)
  const [searchHistory, setSearchHistory] = useState<string[]>([])
  const [isSearching, setIsSearching] = useState(false)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)
  const debouncedQuery = useDebounce(query, 300)
  const debouncedAutocomplete = useDebounce(query, 150)

  // Load search history from localStorage
  useEffect(() => {
    const history = localStorage.getItem('search_history')
    if (history) {
      setSearchHistory(JSON.parse(history))
    }
  }, [])

  // Auto-complete functionality
  useEffect(() => {
    if (debouncedAutocomplete.length >= 2 && showSuggestions) {
      fetchAutoComplete(debouncedAutocomplete)
    } else {
      setSuggestions([])
    }
  }, [debouncedAutocomplete, showSuggestions])

  // Search when query or filters change
  useEffect(() => {
    if (debouncedQuery.trim()) {
      performSearch(debouncedQuery, filters, sort)
    }
  }, [debouncedQuery, filters, sort])

  const fetchAutoComplete = async (searchQuery: string) => {
    try {
      const response = await fetch(`/api/search/autocomplete?q=${encodeURIComponent(searchQuery)}`)
      const data = await response.json()
      setSuggestions(data.suggestions || [])
    } catch (error) {
      console.error('Autocomplete error:', error)
      setSuggestions([])
    }
  }

  const performSearch = async (searchQuery: string, searchFilters: SearchFilters, sortBy: string) => {
    if (!searchQuery.trim()) return

    setIsSearching(true)
    onLoading(true)

    try {
      const params = new URLSearchParams({
        q: searchQuery,
        sort: sortBy
      })

      // Add filters to params
      if (searchFilters.category) params.append('category', searchFilters.category)
      if (searchFilters.priceMin) params.append('priceMin', searchFilters.priceMin.toString())
      if (searchFilters.priceMax) params.append('priceMax', searchFilters.priceMax.toString())
      if (searchFilters.tags?.length) params.append('tags', searchFilters.tags.join(','))
      if (searchFilters.availability !== undefined) params.append('availability', searchFilters.availability.toString())

      const response = await fetch(`/api/search?${params}`)
      const results = await response.json()

      if (response.ok) {
        onResults(results)
        
        // Add to search history
        const newHistory = [searchQuery, ...searchHistory.filter(h => h !== searchQuery)].slice(0, 10)
        setSearchHistory(newHistory)
        localStorage.setItem('search_history', JSON.stringify(newHistory))
      } else {
        console.error('Search error:', results.error)
      }
    } catch (error) {
      console.error('Search request failed:', error)
    } finally {
      setIsSearching(false)
      onLoading(false)
    }
  }

  const handleSearch = (searchQuery: string) => {
    setQuery(searchQuery)
    setShowSuggestions(false)
    if (searchQuery.trim()) {
      performSearch(searchQuery, filters, sort)
    }
  }

  const handleSuggestionClick = (suggestion: string) => {
    handleSearch(suggestion)
  }

  const handleInputFocus = () => {
    setShowSuggestions(true)
  }

  const handleInputBlur = () => {
    // Delay hiding suggestions to allow clicking on them
    setTimeout(() => setShowSuggestions(false), 200)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch(query)
    }
  }

  const clearSearch = () => {
    setQuery('')
    setSuggestions([])
    onResults({
      results: [],
      total: 0,
      query: '',
      suggestions: [],
      facets: { categories: [], priceRanges: [], tags: [] },
      searchTime: 0
    })
  }

  const clearHistory = () => {
    setSearchHistory([])
    localStorage.removeItem('search_history')
  }

  const updateFilter = (key: keyof SearchFilters, value: any) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }

  const clearFilters = () => {
    setFilters({})
  }

  const hasActiveFilters = Object.values(filters).some(value => 
    value !== undefined && value !== null && (Array.isArray(value) ? value.length > 0 : true)
  )

  return (
    <div className={`relative w-full ${className}`}>
      {/* Main Search Bar */}
      <div className="relative">
        <div className="relative flex items-center">
          <div className="absolute left-4 pointer-events-none">
            <Search className="w-5 h-5 text-gray-400" />
          </div>
          
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="w-full pl-12 pr-24 py-4 text-lg border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-colors bg-white shadow-sm"
          />
          
          <div className="absolute right-2 flex items-center gap-2">
            {query && (
              <button
                onClick={clearSearch}
                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            
            {showFilters && (
              <button
                onClick={() => setShowFiltersPanel(!showFiltersPanel)}
                className={`p-2 rounded-lg transition-colors ${
                  hasActiveFilters || showFiltersPanel
                    ? 'text-blue-600 bg-blue-100'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Filter className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Search Loading Indicator */}
        {isSearching && (
          <div className="absolute right-16 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
          </div>
        )}

        {/* Suggestions Dropdown */}
        {showSuggestions && (suggestions.length > 0 || searchHistory.length > 0) && (
          <div
            ref={suggestionsRef}
            className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg mt-2 z-50 max-h-80 overflow-y-auto"
          >
            {/* Auto-complete suggestions */}
            {suggestions.length > 0 && (
              <div className="p-3">
                <div className="flex items-center gap-2 text-sm text-gray-500 mb-2">
                  <TrendingUp className="w-4 h-4" />
                  Suggestions
                </div>
                {suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}

            {/* Search History */}
            {searchHistory.length > 0 && (
              <div className="p-3 border-t border-gray-100">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Clock className="w-4 h-4" />
                    Recent Searches
                  </div>
                  <button
                    onClick={clearHistory}
                    className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    Clear
                  </button>
                </div>
                {searchHistory.slice(0, 5).map((historyQuery, index) => (
                  <button
                    key={index}
                    onClick={() => handleSuggestionClick(historyQuery)}
                    className="w-full text-left px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-gray-600"
                  >
                    {historyQuery}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Advanced Filters Panel */}
      {showFilters && showFiltersPanel && (
        <div className="mt-4 p-4 bg-gray-50 rounded-xl border">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Advanced Filters</h3>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-sm text-blue-600 hover:text-blue-800 transition-colors"
              >
                Clear All
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Category Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
              <input
                type="text"
                value={filters.category || ''}
                onChange={(e) => updateFilter('category', e.target.value || undefined)}
                placeholder="Any category"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Price Range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Price</label>
              <input
                type="number"
                value={filters.priceMin || ''}
                onChange={(e) => updateFilter('priceMin', e.target.value ? parseFloat(e.target.value) : undefined)}
                placeholder="$0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Price</label>
              <input
                type="number"
                value={filters.priceMax || ''}
                onChange={(e) => updateFilter('priceMax', e.target.value ? parseFloat(e.target.value) : undefined)}
                placeholder="No limit"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              />
            </div>

            {/* Availability */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Availability</label>
              <select
                value={filters.availability === undefined ? '' : filters.availability.toString()}
                onChange={(e) => updateFilter('availability', e.target.value === '' ? undefined : e.target.value === 'true')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
              >
                <option value="">Any</option>
                <option value="true">Available</option>
                <option value="false">Out of Stock</option>
              </select>
            </div>
          </div>

          {/* Sort Options */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
            <div className="flex flex-wrap gap-2">
              {[
                { value: 'relevance', label: 'Most Relevant' },
                { value: 'price_asc', label: 'Price: Low to High' },
                { value: 'price_desc', label: 'Price: High to Low' },
                { value: 'newest', label: 'Newest' },
                { value: 'popular', label: 'Most Popular' },
              ].map(option => (
                <button
                  key={option.value}
                  onClick={() => setSort(option.value as any)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    sort === option.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-600 border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
