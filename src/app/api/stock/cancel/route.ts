import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ 
        success: false, 
        message: 'يجب تسجيل الدخول أولاً' 
      }, { status: 401 });
    }

    const { taskId } = await request.json();
    
    if (!taskId) {
      return NextResponse.json({ 
        success: false, 
        message: 'معرف المهمة مطلوب' 
      }, { status: 400 });
    }

    // Find the download record using debugId and userId
    // First get the user ID from email
    const user = await prisma.user.findUnique({
      where: { email: session.user.email },
      select: { id: true }
    });
    
    if (!user) {
      return NextResponse.json({ 
        success: false, 
        message: 'المستخدم غير موجود' 
      }, { status: 404 });
    }
    
    const downloadRecord = await prisma.download.findFirst({
      where: {
        debugId: taskId, // Use debugId as taskId identifier
        userId: user.id,
        status: 'PENDING' // Only allow cancellation of pending orders
      }
    });

    if (!downloadRecord) {
      return NextResponse.json({ 
        success: false, 
        message: 'المهمة غير موجودة أو لا يمكن إلغاؤها' 
      }, { status: 404 });
    }

    // Check if enough time has passed to allow cancellation (minimum 120 seconds)
    const timeSinceCreation = Date.now() - new Date(downloadRecord.createdAt).getTime();
    const minCancelTime = 120 * 1000; // 120 seconds in milliseconds
    
    if (timeSinceCreation < minCancelTime) {
      const remainingTime = Math.ceil((minCancelTime - timeSinceCreation) / 1000);
      return NextResponse.json({ 
        success: false, 
        message: `يمكن إلغاء الطلب بعد ${remainingTime} ثانية أخرى` 
      }, { status: 400 });
    }

    try {
      // Call the provider's cancel API
      const providerApiKey = process.env.STOCK_API_KEY;
      if (!providerApiKey) {
        throw new Error('مفتاح API غير متوفر');
      }

      const cancelResponse = await fetch(`https://nehtw.com/api/order/${taskId}/cancel`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${providerApiKey}`,
          'Content-Type': 'application/json',
        },
      });

      const cancelResult = await cancelResponse.json();
      
      if (cancelResult.success) {
        // Update the download record status to cancelled (using FAILED status)
        await prisma.download.update({
          where: { id: downloadRecord.id },
          data: { 
            status: 'FAILED',
            // Note: There's no error field in Download model, removing it
          }
        });

        // Refund credits to user (simplified - just refund to manual credits)
        const userToUpdate = await prisma.user.findUnique({
          where: { email: session.user.email }
        });
        
        if (userToUpdate) {
          await prisma.user.update({
            where: { id: userToUpdate.id },
            data: { 
              credits: userToUpdate.credits + downloadRecord.creditUsed
            }
          });
        }

        // Note: downloadLog model doesn't exist in schema, so removing logging

        return NextResponse.json({
          success: true,
          message: 'تم إلغاء الطلب بنجاح وإرجاع النقاط',
          data: {
            taskId: taskId,
            creditsRefunded: downloadRecord.creditUsed
          }
        });
        
      } else {
        // Provider API returned an error
        return NextResponse.json({ 
          success: false, 
          message: cancelResult.message || 'فشل في إلغاء الطلب من المزود' 
        }, { status: 400 });
      }
      
    } catch (providerError) {
      console.error('Provider cancel API error:', providerError);
      
      // Even if provider API fails, we might still want to mark as cancelled locally
      // after a certain time period
      const maxWaitTime = 600 * 1000; // 10 minutes
      if (timeSinceCreation > maxWaitTime) {
        await prisma.download.update({
          where: { id: downloadRecord.id },
          data: { 
            status: 'FAILED'
            // Note: Removed error and completedAt fields as they don't exist in Download model
          }
        });

        // Refund credits (simplified - just refund to manual credits)
        const userForRefund = await prisma.user.findUnique({
          where: { email: session.user.email }
        });
        
        if (userForRefund) {
          await prisma.user.update({
            where: { id: userForRefund.id },
            data: { 
              credits: userForRefund.credits + downloadRecord.creditUsed
            }
          });
        }

        return NextResponse.json({
          success: true,
          message: 'تم إلغاء الطلب المتأخر وإرجاع النقاط',
          data: {
            taskId: taskId,
            creditsRefunded: downloadRecord.creditUsed
          }
        });
      }
      
      return NextResponse.json({ 
        success: false, 
        message: 'فشل في الاتصال بمزود الخدمة لإلغاء الطلب' 
      }, { status: 500 });
    }

  } catch (error) {
    console.error('Cancel order error:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'حدث خطأ في الخادم' 
    }, { status: 500 });
  }
}
