import { NextRequest, NextResponse } from 'next/server'
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { productId: string } }
) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  try {
    const product = await prisma.marketplaceProduct.findUnique({
      where: { id: params.productId },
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
        },
        orders: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        }
      }
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ product })
  } catch (error) {
    console.error('Error fetching marketplace product:', error)
    return NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { productId: string } }
) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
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
      isActive,
      isFeatured,
      stockCount,
      deliveryTime,
      deliveryTimeAr,
      instructions,
      instructionsAr,
      sortOrder
    } = body

    // Check if product exists
    const existingProduct = await prisma.marketplaceProduct.findUnique({
      where: { id: params.productId }
    })

    if (!existingProduct) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    // Validation
    const missingFields = [];
    if (!name) missingFields.push('name');
    if (!nameAr) missingFields.push('nameAr');
    if (!description) missingFields.push('description');
    if (!descriptionAr) missingFields.push('descriptionAr');
    if (!categoryId) missingFields.push('categoryId');
    if (!price) missingFields.push('price');
    
    if (missingFields.length > 0) {
      console.error('Missing required fields for product update:', missingFields, { body });
      return NextResponse.json(
        { 
          error: 'Missing required fields', 
          missingFields,
          received: { name, nameAr, description, descriptionAr, categoryId, price }
        },
        { status: 400 }
      )
    }

    // Validate category exists
    const category = await prisma.marketplaceCategory.findUnique({
      where: { id: categoryId }
    })

    if (!category) {
      console.error('Category not found:', categoryId);
      return NextResponse.json(
        { error: 'Category not found', categoryId },
        { status: 400 }
      )
    }

    // Convert features to JSON arrays if they're not already
    let processedFeatures = features
    let processedFeaturesAr = featuresAr
    
    if (features) {
      try {
        // Test if it's already valid JSON
        JSON.parse(features)
        processedFeatures = features
      } catch (e) {
        // Convert plain text to JSON array by splitting on commas
        const featuresArray = features.split(',').map((f: string) => f.trim()).filter((f: string) => f.length > 0)
        processedFeatures = JSON.stringify(featuresArray)
        console.log('Converted features from text to JSON:', { original: features, converted: processedFeatures })
      }
    }
    
    if (featuresAr) {
      try {
        // Test if it's already valid JSON
        JSON.parse(featuresAr)
        processedFeaturesAr = featuresAr
      } catch (e) {
        // Convert plain text to JSON array by splitting on commas
        const featuresArArray = featuresAr.split(',').map((f: string) => f.trim()).filter((f: string) => f.length > 0)
        processedFeaturesAr = JSON.stringify(featuresArArray)
        console.log('Converted featuresAr from text to JSON:', { original: featuresAr, converted: processedFeaturesAr })
      }
    }

    const updatedProduct = await prisma.marketplaceProduct.update({
      where: { id: params.productId },
      data: {
        name,
        nameAr,
        description,
        descriptionAr,
        categoryId,
        price: parseFloat(price),
        originalPrice: originalPrice ? parseFloat(originalPrice) : null,
        currency: currency || existingProduct.currency,
        duration: duration || existingProduct.duration,
        durationAr: durationAr || existingProduct.durationAr,
        features: processedFeatures || existingProduct.features,
        featuresAr: processedFeaturesAr || existingProduct.featuresAr,
        image: image !== undefined ? image : existingProduct.image,
        isActive: isActive !== undefined ? isActive : existingProduct.isActive,
        isFeatured: isFeatured !== undefined ? isFeatured : existingProduct.isFeatured,
        stockCount: stockCount !== undefined ? (stockCount ? parseInt(stockCount) : null) : existingProduct.stockCount,
        deliveryTime: deliveryTime || existingProduct.deliveryTime,
        deliveryTimeAr: deliveryTimeAr || existingProduct.deliveryTimeAr,
        instructions: instructions !== undefined ? instructions : existingProduct.instructions,
        instructionsAr: instructionsAr !== undefined ? instructionsAr : existingProduct.instructionsAr,
        sortOrder: sortOrder !== undefined ? parseInt(sortOrder) : existingProduct.sortOrder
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

    return NextResponse.json({ product: updatedProduct })
  } catch (error) {
    console.error('Error updating marketplace product:', error)
    return NextResponse.json(
      { error: 'Failed to update product' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { productId: string } }
) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  try {
    // Check if product exists and has orders
    const product = await prisma.marketplaceProduct.findUnique({
      where: { id: params.productId },
      include: {
        _count: {
          select: { orders: true }
        }
      }
    })

    if (!product) {
      return NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
    }

    if (product._count.orders > 0) {
      return NextResponse.json(
        { error: 'Cannot delete product with existing orders. Consider deactivating instead.' },
        { status: 400 }
      )
    }

    await prisma.marketplaceProduct.delete({
      where: { id: params.productId }
    })

    return NextResponse.json({ message: 'Product deleted successfully' })
  } catch (error) {
    console.error('Error deleting marketplace product:', error)
    return NextResponse.json(
      { error: 'Failed to delete product' },
      { status: 500 }
    )
  }
}
