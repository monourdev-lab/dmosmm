const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');
  
  try {
    // Create plans first
    let creditPlan;
    try {
      creditPlan = await prisma.plan.findFirst({
        where: { name: 'باقة نقاط بلا انتهاء' }
      });
      if (!creditPlan) {
        creditPlan = await prisma.plan.create({
          data: {
            name: 'باقة نقاط بلا انتهاء',
            type: 'CREDIT_BASED',
            credits: 100,
            price: 0,
            durationDays: null,
            isActive: true
          }
        });
      }
    } catch (error) {
      console.log('Error creating credit plan:', error.message);
    }

    let monthlyPlan;
    try {
      monthlyPlan = await prisma.plan.findFirst({
        where: { name: 'صالح لمدة 1 شهر' }
      });
      if (!monthlyPlan) {
        monthlyPlan = await prisma.plan.create({
          data: {
            name: 'صالح لمدة 1 شهر',
            type: 'TIME_BASED',
            credits: 500,
            price: 0,
            durationDays: 30,
            isActive: true
          }
        });
      }
    } catch (error) {
      console.log('Error creating monthly plan:', error.message);
    }

    console.log('✅ Plans created:', creditPlan.name, monthlyPlan.name);
    
    // Create super admin user if doesn't exist
    const adminEmail = process.env.ADMIN_EMAIL || 'nour@dmosmm.com';
    const adminPassword = process.env.ADMIN_PASSWORD || 'Nour@010';
    const adminName = process.env.ADMIN_NAME || 'Nour';
    
    const existingAdmin = await prisma.user.findUnique({
      where: { email: adminEmail }
    });
    
    let adminUser;
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash(adminPassword, 12);
      
      adminUser = await prisma.user.create({
        data: {
          name: adminName,
          email: adminEmail,
          password: hashedPassword,
          role: 'SUPER_ADMIN',
          status: 'ACTIVE',
          planId: creditPlan.id,
          emailVerified: new Date(),
          credits: 10000 // Give super admin plenty of credits
        }
      });
      
      console.log('✅ Super Admin user created:', adminUser.email);
    } else {
      adminUser = existingAdmin;
      // Update existing user to super admin if not already
      if (existingAdmin.role !== 'SUPER_ADMIN') {
        const hashedPassword = await bcrypt.hash(adminPassword, 12);
        adminUser = await prisma.user.update({
          where: { email: adminEmail },
          data: {
            role: 'SUPER_ADMIN',
            status: 'ACTIVE',
            password: hashedPassword,
            planId: creditPlan.id,
            credits: 10000
          }
        });
        console.log('✅ Updated user to super admin:', adminEmail);
      } else {
        console.log('ℹ️ Super Admin user already exists:', adminEmail);
      }
    }

    // Create user subscriptions for admin
    try {
      const existingCreditSub = await prisma.userSubscription.findFirst({
        where: {
          userId: adminUser.id,
          planId: creditPlan.id
        }
      });
      if (!existingCreditSub) {
        await prisma.userSubscription.create({
          data: {
            userId: adminUser.id,
            planId: creditPlan.id,
            type: 'CREDIT_BASED',
            status: 'ACTIVE',
            creditsTotal: 100,
            creditsUsed: 91, // 9 out of 100 credits remaining
            startDate: new Date(),
          }
        });
      }
    } catch (error) {
      console.log('Error creating credit subscription:', error.message);
    }

    try {
      const existingMonthlySub = await prisma.userSubscription.findFirst({
        where: {
          userId: adminUser.id,
          planId: monthlyPlan.id
        }
      });
      if (!existingMonthlySub) {
        await prisma.userSubscription.create({
          data: {
            userId: adminUser.id,
            planId: monthlyPlan.id,
            type: 'TIME_BASED',
            status: 'ACTIVE',
            creditsTotal: 500,
            creditsUsed: 100, // 400 out of 500 credits remaining
            startDate: new Date(),
            endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          }
        });
      }
    } catch (error) {
      console.log('Error creating monthly subscription:', error.message);
    }

    console.log('✅ Admin subscriptions created');

    // Create marketplace categories
    try {
      const existingUSCategory = await prisma.marketplaceCategory.findFirst({
        where: { name: 'الأسهم الأمريكية' }
      });
      if (!existingUSCategory) {
        await prisma.marketplaceCategory.create({
          data: {
            name: 'الأسهم الأمريكية',
            nameAr: 'الأسهم الأمريكية',
            description: 'بيانات الأسهم الأمريكية',
            isActive: true
          }
        });
      }
    } catch (error) {
      console.log('Error creating US category:', error.message);
    }

    try {
      const existingSACategory = await prisma.marketplaceCategory.findFirst({
        where: { name: 'الأسهم السعودية' }
      });
      if (!existingSACategory) {
        await prisma.marketplaceCategory.create({
          data: {
            name: 'الأسهم السعودية',
            nameAr: 'الأسهم السعودية',
            description: 'بيانات الأسهم السعودية',
            isActive: true
          }
        });
      }
    } catch (error) {
      console.log('Error creating SA category:', error.message);
    }

    console.log('✅ Marketplace categories created');

    // Add some system configurations
    await prisma.systemConfig.upsert({
      where: { key: 'maintenance_mode' },
      update: {},
      create: {
        key: 'maintenance_mode',
        value: 'false',
        description: 'Enable/disable maintenance mode'
      }
    });

    await prisma.systemConfig.upsert({
      where: { key: 'max_download_size' },
      update: {},
      create: {
        key: 'max_download_size',
        value: '100MB',
        description: 'Maximum download file size'
      }
    });

    console.log('✅ System configurations created');

    // Initialize API Credit balance
    try {
      const existingApiCredit = await prisma.apiCredit.findFirst();
      if (!existingApiCredit) {
        await prisma.apiCredit.create({
          data: {
            currentBalance: 10000.0, // Start with $10,000 balance
            totalUsed: 0.0
          }
        });
        console.log('✅ API Credit balance initialized: $10,000');
      } else {
        console.log('ℹ️ API Credit balance already exists:', existingApiCredit.currentBalance);
      }
    } catch (error) {
      console.log('Error initializing API credits:', error.message);
    }
    
    console.log('🎉 Seeding completed successfully!');
    console.log('👤 Super Admin user:', adminEmail, '(Password: Nour@010)');
    console.log('💰 User Credits: 10,000');
    console.log('💳 API Balance: $10,000');
    console.log('📦 Plans: Credit plan (9/100), Monthly plan (400/500)');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
