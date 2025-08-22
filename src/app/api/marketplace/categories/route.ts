import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { prisma } from '@/lib/prisma'
import { securityHeaders } from '@/lib/security'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeProducts = searchParams.get('includeProducts') === 'true'

    const categories = await prisma.marketplaceCategory.findMany({
      where: {
        isActive: true
      },
      include: {
        ...(includeProducts && {
          products: {
            where: {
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
            orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
          }
        }),
        _count: {
          select: {
            products: {
              where: {
                isActive: true
              }
            }
          }
        }
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }]
    })

    const response = NextResponse.json({ categories })
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  } catch (error) {
    console.error('Error fetching marketplace categories:', error)
    const response = NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    )
    
    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });
    
    return response;
  }
}
