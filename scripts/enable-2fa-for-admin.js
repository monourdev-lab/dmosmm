/**
 * Script to Enable 2FA for Admin Users
 * سكريبت لتفعيل المصادقة الثنائية للمستخدمين الإداريين
 */

const { PrismaClient } = require('@prisma/client');
const readline = require('readline');

const prisma = new PrismaClient();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(prompt) {
  return new Promise((resolve) => {
    rl.question(prompt, resolve);
  });
}

async function enableTwoFactorForAdmin() {
  console.log('🔐 سكريبت تفعيل المصادقة الثنائية للمديرين\n');

  try {
    // عرض المديرين المتاحين
    const admins = await prisma.user.findMany({
      where: {
        role: {
          in: ['ADMIN', 'SUPER_ADMIN']
        },
        status: 'ACTIVE'
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        adminTwoFactor: {
          select: {
            enabled: true
          }
        }
      }
    });

    if (admins.length === 0) {
      console.log('❌ لا توجد حسابات إدارية نشطة');
      return;
    }

    console.log('📋 الحسابات الإدارية المتاحة:\n');
    admins.forEach((admin, index) => {
      const twoFactorStatus = admin.adminTwoFactor?.enabled ? '✅ مفعلة' : '❌ غير مفعلة';
      console.log(`${index + 1}. ${admin.name} (${admin.email})`);
      console.log(`   الدور: ${admin.role}`);
      console.log(`   المصادقة الثنائية: ${twoFactorStatus}\n`);
    });

    const choice = await question('أدخل رقم المستخدم الذي تريد تعديل 2FA له: ');
    const adminIndex = parseInt(choice) - 1;

    if (adminIndex < 0 || adminIndex >= admins.length) {
      console.log('❌ اختيار غير صالح');
      return;
    }

    const selectedAdmin = admins[adminIndex];
    console.log(`\nتم اختيار: ${selectedAdmin.name} (${selectedAdmin.email})\n`);

    const currentStatus = selectedAdmin.adminTwoFactor?.enabled;
    
    if (currentStatus) {
      console.log('⚠️ المصادقة الثنائية مفعلة بالفعل لهذا المستخدم');
      const resetChoice = await question('هل تريد إعادة تعيينها؟ (y/n): ');
      
      if (resetChoice.toLowerCase() === 'y' || resetChoice.toLowerCase() === 'yes') {
        // إعادة تعيين 2FA
        await prisma.adminTwoFactor.delete({
          where: {
            userId: selectedAdmin.id
          }
        });
        console.log('✅ تم إعادة تعيين المصادقة الثنائية');
      } else {
        console.log('تم الإلغاء');
        return;
      }
    }

    console.log('\n📝 تعليمات تفعيل المصادقة الثنائية:');
    console.log('1. سجل دخول كإداري إلى النظام');
    console.log('2. اذهب إلى /admin/2fa-setup');
    console.log('3. اتبع التعليمات لإعداد المصادقة الثنائية');
    console.log('4. امسح رمز QR بتطبيق المصادقة على هاتفك');
    console.log('5. أدخل الرمز للتأكيد\n');

    console.log('🔑 أو يمكنك جعل المصادقة الثنائية إجبارية لجميع الإداريين:');
    
    const enforceChoice = await question('هل تريد جعل 2FA إجبارية لجميع الإداريين؟ (y/n): ');
    
    if (enforceChoice.toLowerCase() === 'y' || enforceChoice.toLowerCase() === 'yes') {
      // تحديث إعدادات النظام
      await prisma.systemConfig.upsert({
        where: { key: 'FORCE_2FA_FOR_ADMINS' },
        update: { 
          value: 'true',
          description: 'إجبار المصادقة الثنائية للإداريين' 
        },
        create: { 
          key: 'FORCE_2FA_FOR_ADMINS',
          value: 'true',
          description: 'إجبار المصادقة الثنائية للإداريين'
        }
      });

      console.log('✅ تم جعل المصادقة الثنائية إجبارية لجميع الإداريين');
      console.log('   سيتم توجيه الإداريين لإعداد 2FA عند تسجيل دخولهم القادم\n');
    }

    // عرض إحصائيات 2FA
    const twoFactorStats = await prisma.adminTwoFactor.aggregate({
      where: {
        enabled: true
      },
      _count: {
        id: true
      }
    });

    const totalAdmins = await prisma.user.count({
      where: {
        role: {
          in: ['ADMIN', 'SUPER_ADMIN']
        },
        status: 'ACTIVE'
      }
    });

    console.log('📊 إحصائيات المصادقة الثنائية:');
    console.log(`   - إجمالي الإداريين: ${totalAdmins}`);
    console.log(`   - لديهم 2FA مفعلة: ${twoFactorStats._count.id}`);
    console.log(`   - نسبة التفعيل: ${((twoFactorStats._count.id / totalAdmins) * 100).toFixed(1)}%\n`);

    if (twoFactorStats._count.id < totalAdmins) {
      console.log('⚠️ توصية: تأكد من تفعيل المصادقة الثنائية لجميع الإداريين');
      console.log('   يمكنك إرسال تذكيرات لهم أو جعلها إجبارية');
    }

  } catch (error) {
    console.error('❌ خطأ:', error.message);
    console.error(error.stack);
  } finally {
    rl.close();
    await prisma.$disconnect();
  }
}

// تشغيل السكريبت
if (require.main === module) {
  enableTwoFactorForAdmin();
}

module.exports = { enableTwoFactorForAdmin };
