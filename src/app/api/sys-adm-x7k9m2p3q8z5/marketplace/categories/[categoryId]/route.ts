import { NextRequest, NextResponse } from 'next/server'
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { categoryId: string } }
) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  try {
    const category = await prisma.marketplaceCategory.findUnique({
      where: { id: params.categoryId },
      include: {
        _count: {
          select: { products: true }
        },
        products: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            price: true,
            isActive: true
          }
        }
      }
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ category })
  } catch (error) {
    console.error('Error fetching marketplace category:', error)
    return NextResponse.json(
      { error: 'Failed to fetch category' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { categoryId: string } }
) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  try {
    const body = await request.json()
    const { name, nameAr, description, icon, isActive, sortOrder } = body

    // Validation
    if (!name || !nameAr) {
      return NextResponse.json(
        { error: 'Name in both languages is required' },
        { status: 400 }
      )
    }

    // Check if category exists
    const existingCategory = await prisma.marketplaceCategory.findUnique({
      where: { id: params.categoryId }
    })

    if (!existingCategory) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    // Check for duplicate names (excluding current category)
    const duplicateCategory = await prisma.marketplaceCategory.findFirst({
      where: {
        AND: [
          { id: { not: params.categoryId } },
          {
            OR: [
              { name: name },
              { nameAr: nameAr }
            ]
          }
        ]
      }
    })

    if (duplicateCategory) {
      return NextResponse.json(
        { error: 'Category with this name already exists' },
        { status: 400 }
      )
    }

    const updatedCategory = await prisma.marketplaceCategory.update({
      where: { id: params.categoryId },
      data: {
        name,
        nameAr,
        description,
        icon,
        isActive: isActive !== undefined ? isActive : existingCategory.isActive,
        sortOrder: sortOrder !== undefined ? sortOrder : existingCategory.sortOrder
      }
    })

    return NextResponse.json({ category: updatedCategory })
  } catch (error) {
    console.error('Error updating marketplace category:', error)
    return NextResponse.json(
      { error: 'Failed to update category' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { categoryId: string } }
) {
  // Admin authentication
  const middlewareResponse = await adminMiddleware(request)
  if (!isAdminAuthSuccess(middlewareResponse)) {
    return middlewareResponse
  }

  try {
    // Check if category exists and has products
    const category = await prisma.marketplaceCategory.findUnique({
      where: { id: params.categoryId },
      include: {
        _count: {
          select: { products: true }
        }
      }
    })

    if (!category) {
      return NextResponse.json(
        { error: 'Category not found' },
        { status: 404 }
      )
    }

    if (category._count.products > 0) {
      return NextResponse.json(
        { error: 'Cannot delete category with existing products' },
        { status: 400 }
      )
    }

    await prisma.marketplaceCategory.delete({
      where: { id: params.categoryId }
    })

    return NextResponse.json({ message: 'Category deleted successfully' })
  } catch (error) {
    console.error('Error deleting marketplace category:', error)
    return NextResponse.json(
      { error: 'Failed to delete category' },
      { status: 500 }
    )
  }
}
