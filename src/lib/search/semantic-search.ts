import { PrismaClient } from '@prisma/client'
import { z } from 'zod'

const prisma = new PrismaClient()

// Search configuration
const SEARCH_CONFIG = {
  maxResults: 50,
  similarityThreshold: 0.7,
  typoTolerance: 2, // Levenshtein distance threshold
  boostFactors: {
    titleMatch: 2.0,
    categoryMatch: 1.5,
    descriptionMatch: 1.0,
    tagMatch: 1.3,
    priceRange: 1.2,
  }
}

// Search schemas
export const SearchQuerySchema = z.object({
  query: z.string().min(1),
  filters: z.object({
    category: z.string().optional(),
    priceMin: z.number().optional(),
    priceMax: z.number().optional(),
    tags: z.array(z.string()).optional(),
    availability: z.boolean().optional(),
  }).optional(),
  sort: z.enum(['relevance', 'price_asc', 'price_desc', 'newest', 'popular']).optional(),
  page: z.number().min(1).optional(),
  limit: z.number().min(1).max(100).optional(),
})

export type SearchQuery = z.infer<typeof SearchQuerySchema>

export interface SearchResult {
  id: string
  title: string
  description: string
  category: string
  price: number
  imageUrl?: string
  relevanceScore: number
  highlights: {
    title?: string
    description?: string
  }
  tags: string[]
  availability: boolean
}

export interface SearchResponse {
  results: SearchResult[]
  total: number
  query: string
  suggestions: string[]
  facets: {
    categories: Array<{ name: string; count: number }>
    priceRanges: Array<{ min: number; max: number; count: number }>
    tags: Array<{ name: string; count: number }>
  }
  searchTime: number
}

class SemanticSearchEngine {
  private stopWords = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
    'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
    'to', 'was', 'will', 'with', 'the', 'this', 'but', 'they', 'have',
    'had', 'what', 'said', 'each', 'which', 'their', 'time', 'will'
  ])

  // Calculate Levenshtein distance for typo correction
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null))

    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j

    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1, // deletion
          matrix[j - 1][i] + 1, // insertion
          matrix[j - 1][i - 1] + indicator // substitution
        )
      }
    }

    return matrix[str2.length][str1.length]
  }

  // Tokenize and clean search query
  private tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 1 && !this.stopWords.has(word))
  }

  // Generate n-grams for better matching
  private generateNGrams(text: string, n: number = 2): string[] {
    const words = this.tokenize(text)
    const ngrams: string[] = []
    
    for (let i = 0; i <= words.length - n; i++) {
      ngrams.push(words.slice(i, i + n).join(' '))
    }
    
    return ngrams
  }

  // Calculate text similarity using Jaccard coefficient
  private calculateSimilarity(query: string, text: string): number {
    const queryTokens = new Set(this.tokenize(query))
    const textTokens = new Set(this.tokenize(text))
    
    const intersection = new Set(Array.from(queryTokens).filter(x => textTokens.has(x)))
    const union = new Set([...Array.from(queryTokens), ...Array.from(textTokens)])
    
    return union.size === 0 ? 0 : intersection.size / union.size
  }

  // Fuzzy string matching with typo tolerance
  private fuzzyMatch(query: string, text: string): number {
    const queryWords = this.tokenize(query)
    const textWords = this.tokenize(text)
    
    let totalScore = 0
    let maxMatches = 0

    for (const queryWord of queryWords) {
      let bestMatch = 0
      for (const textWord of textWords) {
        const distance = this.levenshteinDistance(queryWord, textWord)
        const maxLength = Math.max(queryWord.length, textWord.length)
        const similarity = maxLength === 0 ? 1 : 1 - (distance / maxLength)
        
        if (distance <= SEARCH_CONFIG.typoTolerance) {
          bestMatch = Math.max(bestMatch, similarity)
        }
      }
      totalScore += bestMatch
      maxMatches++
    }

    return maxMatches === 0 ? 0 : totalScore / maxMatches
  }

  // Highlight matching terms in text
  private highlightMatches(text: string, query: string): string {
    const queryTokens = this.tokenize(query)
    let highlightedText = text

    for (const token of queryTokens) {
      const regex = new RegExp(`\\b${token}\\b`, 'gi')
      highlightedText = highlightedText.replace(regex, `<mark>$&</mark>`)
    }

    return highlightedText
  }

  // Calculate comprehensive relevance score
  private calculateRelevanceScore(product: any, query: string): number {
    const titleSimilarity = this.calculateSimilarity(query, product.name) * SEARCH_CONFIG.boostFactors.titleMatch
    const descSimilarity = this.calculateSimilarity(query, product.description || '') * SEARCH_CONFIG.boostFactors.descriptionMatch
    const categorySimilarity = this.calculateSimilarity(query, product.category?.name || '') * SEARCH_CONFIG.boostFactors.categoryMatch
    
    // Fuzzy matching for typo tolerance
    const titleFuzzy = this.fuzzyMatch(query, product.name) * SEARCH_CONFIG.boostFactors.titleMatch * 0.8
    const descFuzzy = this.fuzzyMatch(query, product.description || '') * SEARCH_CONFIG.boostFactors.descriptionMatch * 0.8

    return Math.max(
      titleSimilarity + descSimilarity + categorySimilarity,
      titleFuzzy + descFuzzy
    )
  }

  // Generate search suggestions
  private async generateSuggestions(query: string): Promise<string[]> {
    // Get popular search terms and product titles that are similar
    const popularProducts = await prisma.marketplaceProduct.findMany({
      select: {
        name: true,
        nameAr: true,
        categoryId: true,
        category: {
          select: {
            name: true,
            nameAr: true
          }
        }
      },
      take: 100,
      orderBy: {
        createdAt: 'desc'
      }
    })

    const suggestions: Set<string> = new Set()
    const queryLower = query.toLowerCase()

    for (const product of popularProducts) {
      // Check if product name contains query or is similar
      if (product.name.toLowerCase().includes(queryLower)) {
        suggestions.add(product.name)
      }
      
      // Add similar categories
      if (this.calculateSimilarity(query, product.category.name) > 0.3) {
        suggestions.add(product.category.name)
      }
    }

    return Array.from(suggestions).slice(0, 5)
  }

  // Main search function
  async search(searchQuery: SearchQuery): Promise<SearchResponse> {
    const startTime = Date.now()
    const { query, filters = {}, sort = 'relevance', page = 1, limit = 20 } = searchQuery

    // Build Prisma query
    const whereClause: any = {}
    
    // Apply filters
    if (filters.category) {
      whereClause.category = { name: { contains: filters.category, mode: 'insensitive' } }
    }
    if (filters.priceMin || filters.priceMax) {
      whereClause.price = {}
      if (filters.priceMin) whereClause.price.gte = filters.priceMin
      if (filters.priceMax) whereClause.price.lte = filters.priceMax
    }
    if (filters.availability !== undefined) {
      whereClause.isActive = filters.availability
    }

    // Get all matching products for semantic analysis
    const allProducts = await prisma.marketplaceProduct.findMany({
      where: whereClause,
      include: {
        category: {
          select: {
            name: true,
            nameAr: true
          }
        }
      }
    })

    // Calculate relevance scores and filter
    const scoredResults = allProducts
      .map(product => {
        const relevanceScore = this.calculateRelevanceScore(product, query)
        
        return {
          ...product,
          relevanceScore,
          highlights: {
            title: this.highlightMatches(product.name, query),
            description: product.description ? this.highlightMatches(product.description, query) : undefined
          }
        }
      })
      .filter(product => product.relevanceScore > SEARCH_CONFIG.similarityThreshold)

    // Sort results
    let sortedResults = scoredResults
    switch (sort) {
      case 'price_asc':
        sortedResults = scoredResults.sort((a, b) => a.price - b.price)
        break
      case 'price_desc':
        sortedResults = scoredResults.sort((a, b) => b.price - a.price)
        break
      case 'newest':
        sortedResults = scoredResults.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
      case 'popular':
        // For now, sort by relevance. In production, you'd track view/purchase counts
        sortedResults = scoredResults.sort((a, b) => b.relevanceScore - a.relevanceScore)
        break
      case 'relevance':
      default:
        sortedResults = scoredResults.sort((a, b) => b.relevanceScore - a.relevanceScore)
        break
    }

    // Pagination
    const skip = (page - 1) * limit
    const paginatedResults = sortedResults.slice(skip, skip + limit)

    // Format results
    const results: SearchResult[] = paginatedResults.map(product => ({
      id: product.id,
      title: product.name,
      description: product.description || '',
      category: product.category?.name || '',
      price: product.price,
      imageUrl: product.image || undefined,
      relevanceScore: product.relevanceScore,
      highlights: product.highlights,
      tags: [],
      availability: product.isActive
    }))

    // Generate facets
    const allCategories = allProducts.reduce((acc, product) => {
      if (product.category?.name) {
        acc[product.category.name] = (acc[product.category.name] || 0) + 1
      }
      return acc
    }, {} as Record<string, number>)

    const allTags = {} as Record<string, number>

    // Price ranges
    const prices = allProducts.map(p => p.price).sort((a, b) => a - b)
    const priceRanges = [
      { min: 0, max: 50, count: prices.filter(p => p <= 50).length },
      { min: 50, max: 200, count: prices.filter(p => p > 50 && p <= 200).length },
      { min: 200, max: 1000, count: prices.filter(p => p > 200 && p <= 1000).length },
      { min: 1000, max: Infinity, count: prices.filter(p => p > 1000).length }
    ]

    // Generate suggestions
    const suggestions = await this.generateSuggestions(query)

    const searchTime = Date.now() - startTime

    return {
      results,
      total: sortedResults.length,
      query,
      suggestions,
      facets: {
        categories: Object.entries(allCategories).map(([name, count]) => ({ name, count })),
        priceRanges: priceRanges.filter(range => range.count > 0),
        tags: []
      },
      searchTime
    }
  }

  // Auto-complete functionality
  async autoComplete(query: string): Promise<string[]> {
    if (query.length < 2) return []

    const products = await prisma.marketplaceProduct.findMany({
      select: {
        name: true,
        nameAr: true,
        category: {
          select: {
            name: true,
            nameAr: true
          }
        }
      },
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { nameAr: { contains: query, mode: 'insensitive' } },
          { category: { name: { contains: query, mode: 'insensitive' } } }
        ]
      },
      take: 10
    })

    const suggestions = new Set<string>()
    
    for (const product of products) {
      // Add name suggestions
      if (product.name.toLowerCase().includes(query.toLowerCase())) {
        suggestions.add(product.name)
      }
      
      // Add category suggestions
      if (product.category?.name.toLowerCase().includes(query.toLowerCase())) {
        suggestions.add(product.category.name)
      }
    }

    return Array.from(suggestions).slice(0, 8)
  }
}

// Export singleton instance
export const semanticSearch = new SemanticSearchEngine()
