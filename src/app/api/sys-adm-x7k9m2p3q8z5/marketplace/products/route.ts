import { NextRequest, NextResponse } from 'next/server'
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin'
import { prisma } from '@/lib/prisma'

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
    const categoryId = searchParams.get('categoryId')
    const isActive = searchParams.get('isActive')
    const isFeatured = searchParams.get('isFeatured')

    const skip = (page - 1) * limit

    const where = {
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' as const } },
          { nameAr: { contains: search, mode: 'insensitive' as const } },
          { description: { contains: search, mode: 'insensitive' as const } }
        ]
      }),
      ...(categoryId && { categoryId }),
      ...(isActive !== null && { isActive: isActive === 'true' }),
      ...(isFeatured !== null && { isFeatured: isFeatured === 'true' })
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
          },
          _count: {
            select: { orders: true }
          }
        },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        skip,
        take: limit
      }),
      prisma.marketplaceProduct.count({ where })
    ])

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching marketplace products:', error)
    return NextResponse.json(
      { error: 'Failed to fetch products' },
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
    const {
      name,
      nameAr,
      description,
      descriptionAr,
      categoryId,
      price,
      originalPrice,
      currency,
      duration,
      durationAr,
      features,
      featuresAr,
      image,
      stockCount,
      deliveryTime,
      deliveryTimeAr,
      instructions,
      instructionsAr,
      isFeatured,
      sortOrder
    } = body

    // Validation
    if (!name || !nameAr || !description || !descriptionAr || !categoryId || !price) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Validate category exists
    const category = await prisma.marketplaceCategory.findUnique({
      where: { id: categoryId }
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 400 }
      )
    }

    // Validate features are valid JSON arrays
    try {
      if (features) JSON.parse(features)
      if (featuresAr) JSON.parse(featuresAr)
    } catch (e) {
      return NextResponse.json(
        { error: 'Features must be valid JSON arrays' },
        { status: 400 }
      )
    }

    const product = await prisma.marketplaceProduct.create({
      data: {
        name,
        nameAr,
        description,
        descriptionAr,
        categoryId,
        price: parseFloat(price),
        originalPrice: originalPrice ? parseFloat(originalPrice) : null,
        currency: currency || 'USD',
        duration: duration || '',
        durationAr: durationAr || '',
        features: features || JSON.stringify([]),
        featuresAr: featuresAr || JSON.stringify([]),
        image: image || '',
        stockCount: stockCount ? parseInt(stockCount) : null,
        deliveryTime: deliveryTime || 'Instant',
        deliveryTimeAr: deliveryTimeAr || 'فوري',
        instructions: instructions || '',
        instructionsAr: instructionsAr || '',
        isFeatured: Boolean(isFeatured),
        sortOrder: sortOrder ? parseInt(sortOrder) : 0
      },
      include: {
        category: {
          select: {
            id: true,
            name: true,
            nameAr: true
          }
        }
      }
    })

    return NextResponse.json({ product })
  } catch (error) {
    console.error('Error creating marketplace product:', error)
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    )
  }
}
