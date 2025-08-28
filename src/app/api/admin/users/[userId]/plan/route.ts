import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function PUT(
  request: NextRequest,
  { params }: { params: { userId: string } }
) {
  try {
    const session = await getServerSession(authOptions);

    // Check if user is authenticated and is admin
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'غير مصرح لك بالوصول' }, { status: 401 });
    }

    // Get the admin user
    const adminUser = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!adminUser || (adminUser.role !== 'ADMIN' && adminUser.role !== 'SUPER_ADMIN')) {
      return NextResponse.json({ error: 'يجب أن تكون مديراً للوصول لهذه الصفحة' }, { status: 403 });
    }

    const { userId } = params;
    const body = await request.json();
    const { action, reason } = body;

    // Validate required fields
    if (!action || !['suspend', 'remove', 'activate'].includes(action)) {
      return NextResponse.json({ error: 'إجراء غير صحيح' }, { status: 400 });
    }

    // Get the target user
    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        plan: true,
        userSubscriptions: {
          where: {
            status: {
              in: ['ACTIVE', 'SUSPENDED']
            }
          }
        }
      }
    });

    if (!targetUser) {
      return NextResponse.json({ error: 'المستخدم غير موجود' }, { status: 404 });
    }

    // Check if user has a plan
    if (targetUser.planType === 'NONE') {
      return NextResponse.json({ error: 'المستخدم ليس لديه خطة نشطة' }, { status: 400 });
    }

    let updatedUser: any;
    const actionReason = reason || `${action === 'suspend' ? 'تعليق' : action === 'remove' ? 'إزالة' : 'تفعيل'} الخطة من لوحة الإدارة`;

    switch (action) {
      case 'suspend':
        // Suspend the user's active subscriptions
        if (targetUser.userSubscriptions.length > 0) {
          await prisma.userSubscription.updateMany({
            where: {
              userId: userId,
              status: 'ACTIVE'
            },
            data: {
              status: 'SUSPENDED',
              updatedAt: new Date()
            }
          });
        }

        updatedUser = await prisma.user.update({
          where: { id: userId },
          data: {
            updatedAt: new Date()
          },
          include: {
            plan: true
          }
        });

        // Log the admin action
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            action: 'SUSPEND_PLAN',
            targetUserId: userId,
            details: JSON.stringify({
              reason: actionReason,
              previousStatus: 'ACTIVE',
              newStatus: 'SUSPENDED'
            }),
            ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
          }
        });

        break;

      case 'remove':
        // Remove the plan completely and reset credits
        await prisma.$transaction(async (tx) => {
          // Update user subscriptions to cancelled
          if (targetUser.userSubscriptions.length > 0) {
            await tx.userSubscription.updateMany({
              where: {
                userId: userId,
                status: {
                  in: ['ACTIVE', 'SUSPENDED']
                }
              },
              data: {
                status: 'CANCELLED',
                updatedAt: new Date()
              }
            });
          }

          // Reset user plan and credits
          updatedUser = await tx.user.update({
            where: { id: userId },
            data: {
              planType: 'NONE',
              planId: null,
              planStartDate: null,
              planEndDate: null,
              planCredits: null,
              credits: 0,
              updatedAt: new Date()
            },
            include: {
              plan: true
            }
          });

          // Create credit transaction record for the reset
          if (targetUser.credits > 0) {
            await tx.creditTransaction.create({
              data: {
                userId: userId,
                amount: -targetUser.credits,
                type: 'ADMIN_ADJUSTMENT',
                description: `إزالة الخطة وإعادة تعيين الاعتمادات - ${actionReason}`,
                adminId: adminUser.id
              }
            });
          }
        });

        // Log the admin action
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            action: 'REMOVE_PLAN',
            targetUserId: userId,
            details: JSON.stringify({
              reason: actionReason,
              previousPlanType: targetUser.planType,
              previousCredits: targetUser.credits,
              planRemoved: targetUser.plan?.name || 'Unknown'
            }),
            ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
          }
        });

        break;

      case 'activate':
        // Activate suspended subscriptions
        if (targetUser.userSubscriptions.length > 0) {
          await prisma.userSubscription.updateMany({
            where: {
              userId: userId,
              status: 'SUSPENDED'
            },
            data: {
              status: 'ACTIVE',
              updatedAt: new Date()
            }
          });
        }

        updatedUser = await prisma.user.update({
          where: { id: userId },
          data: {
            updatedAt: new Date()
          },
          include: {
            plan: true
          }
        });

        // Log the admin action
        await prisma.adminLog.create({
          data: {
            adminId: adminUser.id,
            action: 'ACTIVATE_PLAN',
            targetUserId: userId,
            details: JSON.stringify({
              reason: actionReason,
              previousStatus: 'SUSPENDED',
              newStatus: 'ACTIVE'
            }),
            ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
          }
        });

        break;

      default:
        return NextResponse.json({ error: 'إجراء غير مدعوم' }, { status: 400 });
    }

    if (!updatedUser) {
      return NextResponse.json({ error: 'خطأ في تحديث بيانات المستخدم' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: `تم ${action === 'suspend' ? 'تعليق' : action === 'remove' ? 'إزالة' : 'تفعيل'} الخطة بنجاح`,
      data: {
        user: {
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          planType: updatedUser.planType,
          credits: updatedUser.credits,
          plan: updatedUser.plan
        },
        action: action,
        reason: actionReason
      }
    });

  } catch (error) {
    console.error('Plan management error:', error);
    return NextResponse.json({ 
      error: 'خطأ في الخادم الداخلي',
      details: process.env.NODE_ENV === 'development' ? (error instanceof Error ? error.message : 'Unknown error') : undefined
    }, { status: 500 });
  } finally {
    await prisma.$disconnect();
  }
}
