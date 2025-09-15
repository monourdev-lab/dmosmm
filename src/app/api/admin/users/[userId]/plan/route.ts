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
    const { action, reason, subscriptionId, targetType } = body;

    // Validate required fields
    if (!action || !['suspend', 'remove', 'activate'].includes(action)) {
      return NextResponse.json({ error: 'إجراء غير صحيح' }, { status: 400 });
    }

    // targetType can be 'all', 'manual', 'subscription'
    // If targetType is 'subscription', subscriptionId is required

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

    // Check if user has plans or subscriptions
    const hasPlans = targetUser.planType !== 'NONE' || targetUser.userSubscriptions.length > 0 || targetUser.credits > 0;
    if (!hasPlans) {
      return NextResponse.json({ error: 'المستخدم ليس لديه خطط أو اشتراكات نشطة' }, { status: 400 });
    }

    // If targeting specific subscription, validate it exists
    if (targetType === 'subscription' && subscriptionId) {
      const targetSubscription = targetUser.userSubscriptions.find(sub => sub.id === subscriptionId);
      if (!targetSubscription) {
        return NextResponse.json({ error: 'الاشتراك المحدد غير موجود' }, { status: 404 });
      }
    }

    let updatedUser: any;
    const actionReason = reason || `${action === 'suspend' ? 'تعليق' : action === 'remove' ? 'إزالة' : 'تفعيل'} ${targetType === 'subscription' ? 'الاشتراك المحدد' : targetType === 'manual' ? 'الاعتمادات اليدوية' : 'جميع الخطط'} من لوحة الإدارة`;

    switch (action) {
      case 'suspend':
        await prisma.$transaction(async (tx) => {
          if (targetType === 'subscription' && subscriptionId) {
            // Suspend specific subscription
            await tx.userSubscription.update({
              where: { id: subscriptionId },
              data: {
                status: 'SUSPENDED',
                updatedAt: new Date()
              }
            });
          } else if (targetType === 'all' || !targetType) {
            // Suspend all active subscriptions
            if (targetUser.userSubscriptions.length > 0) {
              await tx.userSubscription.updateMany({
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
          }
        });

        updatedUser = await prisma.user.update({
          where: { id: userId },
          data: {
            updatedAt: new Date()
          },
          include: {
            plan: true,
            userSubscriptions: true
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
              targetType: targetType || 'all',
              subscriptionId: subscriptionId || null,
              previousStatus: 'ACTIVE',
              newStatus: 'SUSPENDED'
            }),
            ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
          }
        });

        break;

      case 'remove':
        // Remove plans/subscriptions
        await prisma.$transaction(async (tx) => {
          if (targetType === 'subscription' && subscriptionId) {
            // Remove specific subscription
            const subscription = await tx.userSubscription.findUnique({
              where: { id: subscriptionId }
            });
            
            if (subscription) {
              await tx.userSubscription.update({
                where: { id: subscriptionId },
                data: {
                  status: 'CANCELLED',
                  updatedAt: new Date()
                }
              });
              
              // Create credit transaction for subscription removal
              if (subscription.creditsTotal - subscription.creditsUsed > 0) {
                await tx.creditTransaction.create({
                  data: {
                    userId: userId,
                    amount: -(subscription.creditsTotal - subscription.creditsUsed),
                    type: 'ADMIN_ADJUSTMENT',
                    description: `إزالة اشتراك محدد - ${actionReason}`,
                    adminId: adminUser.id
                  }
                });
              }
            }
          } else if (targetType === 'manual') {
            // Remove only manual credits
            if (targetUser.credits > 0) {
              await tx.creditTransaction.create({
                data: {
                  userId: userId,
                  amount: -targetUser.credits,
                  type: 'ADMIN_ADJUSTMENT',
                  description: `إزالة الاعتمادات اليدوية - ${actionReason}`,
                  adminId: adminUser.id
                }
              });
            }
            
            await tx.user.update({
              where: { id: userId },
              data: {
                credits: 0,
                updatedAt: new Date()
              }
            });
          } else {
            // Remove all plans and subscriptions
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
            if (targetUser.credits > 0) {
              await tx.creditTransaction.create({
                data: {
                  userId: userId,
                  amount: -targetUser.credits,
                  type: 'ADMIN_ADJUSTMENT',
                  description: `إزالة جميع الخطط وإعادة تعيين الاعتمادات - ${actionReason}`,
                  adminId: adminUser.id
                }
              });
            }
            
            await tx.user.update({
              where: { id: userId },
              data: {
                planType: 'NONE',
                planId: null,
                planStartDate: null,
                planEndDate: null,
                planCredits: null,
                credits: 0,
                updatedAt: new Date()
              }
            });
          }
        });

        updatedUser = await prisma.user.findUnique({
          where: { id: userId },
          include: {
            plan: true,
            userSubscriptions: true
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
              targetType: targetType || 'all',
              subscriptionId: subscriptionId || null,
              previousPlanType: targetUser.planType,
              previousCredits: targetUser.credits
            }),
            ipAddress: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
          }
        });

        break;

      case 'activate':
        await prisma.$transaction(async (tx) => {
          if (targetType === 'subscription' && subscriptionId) {
            // Activate specific subscription
            await tx.userSubscription.update({
              where: { id: subscriptionId },
              data: {
                status: 'ACTIVE',
                updatedAt: new Date()
              }
            });
          } else {
            // Activate all suspended subscriptions
            if (targetUser.userSubscriptions.length > 0) {
              await tx.userSubscription.updateMany({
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
          }
        });

        updatedUser = await prisma.user.update({
          where: { id: userId },
          data: {
            updatedAt: new Date()
          },
          include: {
            plan: true,
            userSubscriptions: true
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
              targetType: targetType || 'all',
              subscriptionId: subscriptionId || null,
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
