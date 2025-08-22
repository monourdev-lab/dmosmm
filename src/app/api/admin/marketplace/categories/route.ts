import { NextRequest, NextResponse } from 'next/server'
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin'
import { prisma } from '@/lib/prisma'
import { sanitizePlainText, sanitizeRichText, sanitizeNumber, securityHeaders } from '@/lib/security'

export async function GET(request: NextRequest) {
  // Admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const search = searchParams.get('search') || ''
    const isActive = searchParams.get('isActive')

    const skip = (page - 1) * limit

    const where = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { nameAr: { contains: search, mode: 'insensitive' as const } }
        ]
      }),
      ...(isActive !== null && { isActive: isActive === 'true' })
    }

    const [categories, total] = await Promise.all([
      prisma.marketplaceCategory.findMany({
        where,
        include: {
          _count: {
            select: { products: true }
          }
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        skip,
        take: limit
      }),
      prisma.marketplaceCategory.count({ where })
    ])

    return NextResponse.json({
      categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching marketplace categories:', error)
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  // Admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse;
  }

  try {
    const body = await request.json()
    const { name, nameAr, description, icon, sortOrder } = body

    // Sanitize all inputs to prevent XSS attacks
    const sanitizedName = sanitizePlainText(name);
    const sanitizedNameAr = sanitizePlainText(nameAr);
    const sanitizedDescription = sanitizeRichText(description || '');
    const sanitizedIcon = sanitizePlainText(icon || '');
    const sanitizedSortOrder = sanitizeNumber(sortOrder, { integer: true, min: 0 }) || 0;

    // Validation
    if (!sanitizedName || !sanitizedNameAr) {
      return NextResponse.json(
        { error: 'Name in both languages is required' },
        { status: 400 }
      )
    }

    // Additional validation
    if (sanitizedName.length > 100 || sanitizedNameAr.length > 100) {
      return NextResponse.json(
        { error: 'Category name too long (max 100 characters)' },
        { status: 400 }
      )
    }

    if (sanitizedDescription.length > 1000) {
      return NextResponse.json(
        { error: 'Description too long (max 1000 characters)' },
        { status: 400 }
      )
    }

    // Check if category already exists
    const existingCategory = await prisma.marketplaceCategory.findFirst({
      where: {
        OR: [
          { name: sanitizedName },
          { nameAr: sanitizedNameAr }
        ]
      }
    })

    if (existingCategory) {
      return NextResponse.json(
        { error: 'Category with this name already exists' },
        { status: 400 }
      )
    }

    const category = await prisma.marketplaceCategory.create({
      data: {
        name: sanitizedName,
        nameAr: sanitizedNameAr,
        description: sanitizedDescription,
        icon: sanitizedIcon,
        sortOrder: sanitizedSortOrder
      }
    })

    // Create response with security headers
    const response = NextResponse.json({ category });
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (error) {
    console.error('Error creating marketplace category:', error)
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    )
  }
}
