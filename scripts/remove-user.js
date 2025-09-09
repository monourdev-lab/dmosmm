const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function removeUser(email) {
  try {
    console.log(`🔍 Looking for user with email: ${email}...`);
    
    // First, find the user
    const user = await prisma.user.findUnique({
      where: { email: email },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true
      }
    });

    if (!user) {
      console.error(`❌ User with email ${email} not found!`);
      return;
    }

    console.log('👤 Found user:');
    console.log(`   📧 Email: ${user.email}`);
    console.log(`   👤 Name: ${user.name}`);
    console.log(`   🔐 Role: ${user.role}`);
    console.log(`   📊 Status: ${user.status}`);
    console.log(`   🆔 ID: ${user.id}`);

    // Show warning for admin users
    if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
      console.log('\n⚠️  WARNING: This is an admin user!');
    }

    console.log('\n🔍 Checking for related data...');

    // Check for related data that needs to be cleaned up
    const relatedData = await Promise.all([
      prisma.session.count({ where: { userId: user.id } }),
      prisma.download.count({ where: { userId: user.id } }),
      prisma.userActivity.count({ where: { userId: user.id } }),
      prisma.creditTransaction.count({ where: { userId: user.id } }),
      prisma.couponUsage.count({ where: { userId: user.id } }),
      prisma.userSubscription.count({ where: { userId: user.id } }),
      prisma.fileAccessLog.count({ where: { userId: user.id } }),
      prisma.marketplaceOrder.count({ where: { userId: user.id } })
    ]);

    const [sessions, downloads, activities, transactions, coupons, subscriptions, fileLogs, orders] = relatedData;

    console.log('📊 Related data found:');
    console.log(`   🔐 Sessions: ${sessions}`);
    console.log(`   📥 Downloads: ${downloads}`);
    console.log(`   📈 User Activities: ${activities}`);
    console.log(`   💰 Credit Transactions: ${transactions}`);
    console.log(`   🎫 Coupon Usage: ${coupons}`);
    console.log(`   📋 Subscriptions: ${subscriptions}`);
    console.log(`   📄 File Access Logs: ${fileLogs}`);
    console.log(`   🛒 Marketplace Orders: ${orders}`);

    const totalRelatedRecords = sessions + downloads + activities + transactions + coupons + subscriptions + fileLogs + orders;

    if (totalRelatedRecords > 0) {
      console.log(`\n⚠️  This user has ${totalRelatedRecords} related records that will also be deleted!`);
    }

    console.log('\n🗑️  Starting user deletion process...');

    // Delete in transaction to ensure data integrity
    await prisma.$transaction(async (tx) => {
      // Delete related records first (to avoid foreign key constraints)
      console.log('🧹 Cleaning up related data...');
      
      // Delete only confirmed tables with userId field
      if (sessions > 0) await tx.session.deleteMany({ where: { userId: user.id } });
      if (downloads > 0) await tx.download.deleteMany({ where: { userId: user.id } });
      if (activities > 0) await tx.userActivity.deleteMany({ where: { userId: user.id } });
      if (transactions > 0) await tx.creditTransaction.deleteMany({ where: { userId: user.id } });
      if (coupons > 0) await tx.couponUsage.deleteMany({ where: { userId: user.id } });
      if (subscriptions > 0) await tx.userSubscription.deleteMany({ where: { userId: user.id } });
      if (fileLogs > 0) await tx.fileAccessLog.deleteMany({ where: { userId: user.id } });
      if (orders > 0) await tx.marketplaceOrder.deleteMany({ where: { userId: user.id } });
      
      // Try to delete from other potential tables (ignore errors if they don't exist)
      try {
        await tx.extensionToken.deleteMany({ where: { userId: user.id } });
      } catch (e) { /* ignore if table doesn't exist or doesn't have userId */ }
      
      try {
        await tx.fileAccessRateLimit.deleteMany({ where: { userId: user.id } });
      } catch (e) { /* ignore if table doesn't exist or doesn't have userId */ }

      console.log('👤 Deleting user account...');
      
      // Finally, delete the user
      await tx.user.delete({
        where: { id: user.id }
      });
    });

    console.log('✅ User successfully deleted!');
    console.log(`📧 Removed user: ${user.email} (${user.name})`);

  } catch (error) {
    console.error('❌ Error removing user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Get email from command line argument
const email = process.argv[2];

if (!email) {
  console.error('❌ Please provide an email address as an argument');
  console.log('Usage: node remove-user.js user@example.com');
  process.exit(1);
}

removeUser(email);
