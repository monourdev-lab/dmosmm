import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sanitizePlainText, securityHeaders } from '@/lib/security'

export async function GET(
  request: NextRequest,
  { params }: { params: { productId: string } }
) {
  try {
    // Sanitize product ID to prevent injection
    const sanitizedProductId = sanitizePlainText(params.productId);
    
    if (!sanitizedProductId) {
      const response = NextResponse.json(
        { error: 'Invalid product ID' },
        { status: 400 }
      )
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    const product = await prisma.marketplaceProduct.findUnique({
      where: { 
        id: sanitizedProductId,
        isActive: true 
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

    if (!product) {
      const response = NextResponse.json(
        { error: 'Product not found' },
        { status: 404 }
      )
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    // Get related products from the same category
    const relatedProducts = await prisma.marketplaceProduct.findMany({
      where: {
        categoryId: product.categoryId,
        id: { not: product.id },
        isActive: true
      },
      select: {
        id: true,
        name: true,
        nameAr: true,
        price: true,
        originalPrice: true,
        currency: true,
        image: true,
        isFeatured: true
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      take: 6
    })

    const response = NextResponse.json({ 
      product,
      relatedProducts
    })
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (error) {
    console.error('Error fetching marketplace product:', error)
    const response = NextResponse.json(
      { error: 'Failed to fetch product' },
      { status: 500 }
    )
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
