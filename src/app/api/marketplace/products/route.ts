import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma'
import { sanitizePlainText, securityHeaders, checkRateLimit } from '@/lib/security'

export async function GET(request: NextRequest) {
  try {
    // Rate limiting: 100 requests per minute per IP
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 100
    });
    
    if (!rateLimitResult.allowed) {
      const response = NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const { searchParams } = new URL(request.url)
    const page = Math.max(1, Math.min(100, parseInt(searchParams.get('page') || '1'))) // Limit page range
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get('limit') || '12'))) // Limit results per page
    
    // Sanitize search inputs to prevent injection
    const rawSearch = searchParams.get('search') || ''
    const rawCategoryId = searchParams.get('categoryId')
    const rawSortBy = searchParams.get('sortBy') || 'name'
    const rawSortOrder = searchParams.get('sortOrder') || 'asc'
    
    const search = sanitizePlainText(rawSearch).slice(0, 100) // Limit search length
    const categoryId = rawCategoryId ? sanitizePlainText(rawCategoryId) : null
    const isFeatured = searchParams.get('isFeatured')
    
    // Validate sort parameters to prevent injection
    const allowedSortBy = ['name', 'price', 'newest']
    const allowedSortOrder = ['asc', 'desc']
    const sortBy = allowedSortBy.includes(rawSortBy) ? rawSortBy : 'name'
    const sortOrder = allowedSortOrder.includes(rawSortOrder) ? rawSortOrder : 'asc'

    const skip = (page - 1) * limit

    const where = {
      isActive: true,
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { nameAr: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } }
        ]
      }),
      ...(categoryId && { categoryId }),
      ...(isFeatured === 'true' && { isFeatured: true })
    }

    // Build order by clause
    let orderBy: any = { name: 'asc' }
    if (sortBy === 'price') {
      orderBy = { price: sortOrder }
    } else if (sortBy === 'name') {
      orderBy = { name: sortOrder }
    } else if (sortBy === 'newest') {
      orderBy = { createdAt: 'desc' }
    }

    const [products, total] = await Promise.all([
      prisma.marketplaceProduct.findMany({
        where,
        include: {
          category: {
            select: {
              id: true,
              name: true,
              nameAr: true
            }
          }
        },
        orderBy: [orderBy, { sortOrder: 'asc' }],
        skip,
        take: limit
      }),
      prisma.marketplaceProduct.count({ where })
    ])

    const response = NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (error) {
    console.error('Error fetching marketplace products:', error)
    const response = NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
