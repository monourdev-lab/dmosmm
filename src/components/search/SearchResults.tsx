'use client'

import React, { useState } from 'react'
import { SearchResponse, SearchResult } from '@/lib/search/semantic-search'
import { Star, ShoppingCart, Eye, Clock, Filter, ChevronDown, Tag } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

interface SearchResultsProps {
  results: SearchResponse
  loading?: boolean
  onPageChange?: (page: number) => void
  currentPage?: number
  onFilterSelect?: (filter: { type: string; value: string }) => void
}

export function SearchResults({ 
  results, 
  loading = false, 
  onPageChange,
  currentPage = 1,
  onFilterSelect
}: SearchResultsProps) {
  const [showFacets, setShowFacets] = useState(true)

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Searching...</span>
        </div>
      </div>
    )
  }

  if (!results.results.length && results.query) {
    return (
      <div className="text-center py-12">
        <div className="mb-4">
          <div className="w-24 h-24 mx-auto bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-12 h-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">No results found</h3>
        <p className="text-gray-600 mb-6">
          Try adjusting your search terms or filters
        </p>
        {results.suggestions.length > 0 && (
          <div>
            <p className="text-sm text-gray-500 mb-2">Did you mean:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {results.suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => onFilterSelect?.({ type: 'query', value: suggestion })}
                  className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm hover:bg-blue-200 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const totalPages = Math.ceil(results.total / 20) // Assuming 20 results per page

  return (
    <div className="space-y-6">
      {/* Search Summary */}
      {results.query && (
        <div className="bg-white rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Search Results for "{results.query}"
              </h2>
              <p className="text-gray-600 mt-1">
                {results.total.toLocaleString()} results found in {results.searchTime}ms
              </p>
            </div>
            {results.suggestions.length > 0 && (
              <div className="text-sm">
                <span className="text-gray-500">Related: </span>
                {results.suggestions.slice(0, 3).map((suggestion, index) => (
                  <button
                    key={index}
                    onClick={() => onFilterSelect?.({ type: 'query', value: suggestion })}
                    className="text-blue-600 hover:text-blue-800 mr-2 underline"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="lg:grid lg:grid-cols-4 lg:gap-8">
        {/* Facets Sidebar */}
        {(results.facets.categories.length > 0 || results.facets.tags.length > 0 || results.facets.priceRanges.length > 0) && (
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border p-4 sticky top-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Refine Results
                </h3>
                <button
                  onClick={() => setShowFacets(!showFacets)}
                  className="lg:hidden p-1 hover:bg-gray-100 rounded"
                >
                  <ChevronDown className={`w-4 h-4 transition-transform ${showFacets ? 'rotate-180' : ''}`} />
                </button>
              </div>

              {showFacets && (
                <div className="space-y-6">
                  {/* Categories */}
                  {results.facets.categories.length > 0 && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Categories</h4>
                      <div className="space-y-1">
                        {results.facets.categories.slice(0, 8).map((category) => (
                          <button
                            key={category.name}
                            onClick={() => onFilterSelect?.({ type: 'category', value: category.name })}
                            className="w-full flex items-center justify-between text-sm text-gray-600 hover:text-blue-600 py-1 px-2 rounded hover:bg-gray-50"
                          >
                            <span>{category.name}</span>
                            <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs">
                              {category.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Price Ranges */}
                  {results.facets.priceRanges.length > 0 && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Price Range</h4>
                      <div className="space-y-1">
                        {results.facets.priceRanges.map((range, index) => (
                          <button
                            key={index}
                            onClick={() => onFilterSelect?.({ 
                              type: 'priceRange', 
                              value: `${range.min}-${range.max === Infinity ? 'max' : range.max}`
                            })}
                            className="w-full flex items-center justify-between text-sm text-gray-600 hover:text-blue-600 py-1 px-2 rounded hover:bg-gray-50"
                          >
                            <span>
                              ${range.min} - {range.max === Infinity ? '+' : `$${range.max}`}
                            </span>
                            <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs">
                              {range.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tags */}
                  {results.facets.tags.length > 0 && (
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-1">
                        <Tag className="w-4 h-4" />
                        Tags
                      </h4>
                      <div className="space-y-1 max-h-48 overflow-y-auto">
                        {results.facets.tags.slice(0, 12).map((tag) => (
                          <button
                            key={tag.name}
                            onClick={() => onFilterSelect?.({ type: 'tag', value: tag.name })}
                            className="w-full flex items-center justify-between text-sm text-gray-600 hover:text-blue-600 py-1 px-2 rounded hover:bg-gray-50"
                          >
                            <span>{tag.name}</span>
                            <span className="bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs">
                              {tag.count}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Results */}
        <div className={results.facets.categories.length > 0 || results.facets.tags.length > 0 || results.facets.priceRanges.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'}>
          <div className="space-y-4">
            {results.results.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center">
              <nav className="flex items-center gap-2">
                <button
                  onClick={() => onPageChange?.(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                
                {[...Array(Math.min(5, totalPages))].map((_, index) => {
                  const page = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + index
                  return (
                    <button
                      key={page}
                      onClick={() => onPageChange?.(page)}
                      className={`px-3 py-2 text-sm font-medium rounded-md ${
                        currentPage === page
                          ? 'bg-blue-600 text-white'
                          : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {page}
                    </button>
                  )
                })}
                
                <button
                  onClick={() => onPageChange?.(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// Product Card Component
function ProductCard({ product }: { product: SearchResult }) {
  return (
    <div className="bg-white border rounded-lg p-4 hover:shadow-md transition-shadow">
      <div className="flex gap-4">
        {/* Product Image */}
        <div className="flex-shrink-0 w-24 h-24 bg-gray-100 rounded-lg overflow-hidden">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.title}
              width={96}
              height={96}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-gray-400">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </div>

        {/* Product Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <Link 
                href={`/marketplace/product/${product.id}`}
                className="block"
              >
                <h3 
                  className="text-lg font-semibold text-gray-900 hover:text-blue-600 transition-colors"
                  dangerouslySetInnerHTML={{ __html: product.highlights.title || product.title }}
                />
              </Link>
              
              <p className="text-sm text-gray-600 mt-1">
                {product.category}
              </p>
              
              {product.description && (
                <p 
                  className="text-sm text-gray-700 mt-2 line-clamp-2"
                  dangerouslySetInnerHTML={{ __html: product.highlights.description || product.description }}
                />
              )}

              {/* Tags */}
              {product.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {product.tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      {tag}
                    </span>
                  ))}
                  {product.tags.length > 3 && (
                    <span className="text-xs text-gray-500">
                      +{product.tags.length - 3} more
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="ml-4 flex-shrink-0 text-right">
              <p className="text-2xl font-bold text-gray-900">
                ${product.price.toFixed(2)}
              </p>
              
              <div className="flex items-center gap-2 mt-2">
                <span className={`text-xs px-2 py-1 rounded-full ${
                  product.availability
                    ? 'bg-green-100 text-green-800'
                    : 'bg-red-100 text-red-800'
                }`}>
                  {product.availability ? 'Available' : 'Out of Stock'}
                </span>
              </div>

              {/* Relevance Score (for debugging) */}
              {process.env.NODE_ENV === 'development' && (
                <div className="mt-2 text-xs text-gray-400">
                  Score: {product.relevanceScore.toFixed(2)}
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-4">
            <Link
              href={`/marketplace/product/${product.id}`}
              className="flex items-center gap-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
            >
              <Eye className="w-4 h-4" />
              View Details
            </Link>
            
            {product.availability && (
              <button className="flex items-center gap-1 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm">
                <ShoppingCart className="w-4 h-4" />
                Add to Cart
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
