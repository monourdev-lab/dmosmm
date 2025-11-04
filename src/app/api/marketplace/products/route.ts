import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sanitizePlainText, securityHeaders } from '@/lib/security'

export const dynamic = 'force-dynamic'

function addSecurityHeaders(response: NextResponse) {
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value)
  })
  return response
}

// Fallback sample products for graphic-related tools when DB is empty
function getSampleGraphicProducts() {
  const category = { id: 'graphic-tools', name: 'Graphic Tools', nameAr: 'أدوات التصميم' }
  const currency = 'USD'
const baseImage = 'https://placehold.co/1280x720?text=Product'

  return [
    {
      id: 'sample-adobe-cc',
      name: 'Adobe Creative Cloud (All Apps)',
      nameAr: 'أدوبي كرييتف كلاود (جميع التطبيقات)',
      description: 'Full suite of Adobe apps for designers, editors, and creators.',
      descriptionAr: 'حزمة كاملة من تطبيقات أدوبي للمصممين والمحررين والمبدعين.',
      price: 59.99,
      originalPrice: 69.99,
      currency,
      image: baseImage,
      isFeatured: true,
      category,
    },
    {
      id: 'sample-adobe-stock',
      name: 'Adobe Stock Credits (50 assets)',
      nameAr: 'رصيد أدوبي ستوك (50 صورة/مورد)',
      description: 'High-quality stock photos and vectors for professional graphics projects.',
      descriptionAr: 'صور وفكتورات عالية الجودة لمشاريع الجرافيك الاحترافية.',
      price: 39.0,
      originalPrice: 49.0,
      currency,
      image: baseImage,
      isFeatured: false,
      category,
    },
    {
      id: 'sample-autocad',
      name: 'Autodesk AutoCAD LT (1 Year)',
      nameAr: 'أوتوكاد إل تي من أوتوديسك (سنة واحدة)',
      description: 'Essential 2D CAD drafting tools for precise technical drawings.',
      descriptionAr: 'أدوات رسم هندسي ثنائية الأبعاد لإنشاء مخططات دقيقة.',
      price: 349.0,
      originalPrice: 399.0,
      currency,
      image: baseImage,
      isFeatured: true,
      category,
    },
    {
      id: 'sample-chatgpt-plus',
      name: 'ChatGPT Plus Subscription (Monthly)',
      nameAr: 'اشتراك شات جي بي تي بلس (شهري)',
      description: 'Priority access and advanced AI assistance for content and design workflows.',
      descriptionAr: 'وصول أولوية ومساعدة ذكاء اصطناعي متقدمة لعمليات المحتوى والتصميم.',
      price: 20.0,
      originalPrice: 25.0,
      currency,
      image: baseImage,
      isFeatured: false,
      category,
    },
  ]
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Sanitize and extract filters
    const search = sanitizePlainText(searchParams.get('search') || '')
    const categoryId = sanitizePlainText(searchParams.get('categoryId') || '')
    const sort = sanitizePlainText(searchParams.get('sort') || 'name')
    const order = (sanitizePlainText(searchParams.get('order') || 'asc') || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc'
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
    const skip = (page - 1) * limit

    // Build Prisma where clause
    const where: any = { isActive: true }
    if (categoryId) where.categoryId = categoryId
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { nameAr: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { descriptionAr: { contains: search, mode: 'insensitive' } },
      ]
    }

    const orderBy: any[] = []
    if (sort === 'price') orderBy.push({ price: order })
    else if (sort === 'createdAt') orderBy.push({ createdAt: order })
    else orderBy.push({ name: order })

    const [products, total] = await Promise.all([
      prisma.marketplaceProduct.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, nameAr: true } },
        },
        orderBy,
        skip,
        take: limit,
      }),
      prisma.marketplaceProduct.count({ where }),
    ])

    // If no active products exist, serve sample graphic products (no DB writes)
    if (!products || products.length === 0) {
      const response = NextResponse.json({
        products: getSampleGraphicProducts(),
        pagination: {
          page: 1,
          limit: 4,
          total: 4,
          totalPages: 1,
        },
        source: 'sample',
      })
      return addSecurityHeaders(response)
    }

    const response = NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      source: 'database',
    })
    return addSecurityHeaders(response)
  } catch (error) {
    console.error('Error fetching marketplace products:', error)
    const response = NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
    return addSecurityHeaders(response)
  }
}
