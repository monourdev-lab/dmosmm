import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { handleApiError } from '@/lib/errorHandler';

export async function GET(
  request: NextRequest,
  { params }: { params: { paymentIntentId: string } }
) {
  try {
    // Get user session
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: 'غير مسموح بالوصول' },
        { status: 401 }
      );
    }

    const { paymentIntentId } = params;

    if (!paymentIntentId) {
      return NextResponse.json(
        { success: false, error: 'معرف الدفع مطلوب' },
        { status: 400 }
      );
    }

    // Find order by payment intent ID
    const order = await prisma.marketplaceOrder.findFirst({
      where: {
        paymentId: paymentIntentId,
        user: {
          email: session.user.email
        }
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            image: true,
            price: true
          }
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'لم يتم العثور على الطلب' },
        { status: 404 }
      );
    }

    // Format the response
    const orderDetails = {
      id: order.id,
      status: order.status,
      totalAmount: order.totalAmount,
      quantity: order.quantity,
      createdAt: order.createdAt.toISOString(),
      paymentIntentId: order.paymentId,
      product: {
        id: order.product.id,
        name: order.product.name,
        nameAr: order.product.nameAr,
        image: order.product.image,
        price: order.product.price
      }
    };

    return NextResponse.json({
      success: true,
      data: orderDetails
    });

  } catch (error) {
    console.error('Error fetching order by payment intent:', error);
    return handleApiError(error);
  }
}
