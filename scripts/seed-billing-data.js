const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function seedBillingData() {
  try {
    console.log('🌱 Seeding billing data...');

    // Create some test plans if they don't exist
    const planData = [
      {
        name: 'الباقة الأساسية',
        type: 'TIME_BASED',
        credits: 1000,
        durationDays: 30,
        price: 19.99,
        description: 'باقة أساسية مناسبة للمبتدئين',
        isActive: true
      },
      {
        name: 'الباقة الذهبية',
        type: 'TIME_BASED',
        credits: 5000,
        durationDays: 90,
        price: 89.99,
        description: 'الباقة الأكثر شعبية مع المزيد من المزايا',
        isActive: true
      },
      {
        name: 'الباقة الماسية',
        type: 'TIME_BASED',
        credits: 10000,
        durationDays: 180,
        price: 159.99,
        description: 'باقة احترافية للاستخدام الكثيف',
        isActive: true
      }
    ];

    const plans = [];
    for (const plan of planData) {
      // Check if plan exists first
      const existingPlan = await prisma.plan.findFirst({
        where: { name: plan.name }
      });
      
      if (existingPlan) {
        plans.push(existingPlan);
      } else {
        const createdPlan = await prisma.plan.create({ data: plan });
        plans.push(createdPlan);
      }
    }

    console.log('✅ Plans created:', plans.length);

    // Find a test user (you can modify this email to match your test user)
    const testEmail = 'test@example.com'; // Change this to your test user email
    let user = await prisma.user.findUnique({
      where: { email: testEmail }
    });

    if (!user) {
      // Create a test user if not exists
      user = await prisma.user.create({
        data: {
          name: 'Test User',
          email: testEmail,
          password: 'hashedpassword', // In reality this should be properly hashed
          credits: 2500,
          totalCreditsUsed: 1500,
          role: 'USER',
          status: 'ACTIVE'
        }
      });
      console.log('✅ Test user created');
    }

    // Create an active subscription for the user
    const activeSubscription = await prisma.userSubscription.create({
      data: {
        userId: user.id,
        planId: plans[1].id, // Golden plan
        type: 'TIME_BASED',
        startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
        endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days from now
        creditsTotal: 5000,
        creditsUsed: 1500,
        status: 'ACTIVE'
      }
    });

    console.log('✅ Active subscription created');

    // Create some credit transactions
    const transactions = await Promise.all([
      prisma.creditTransaction.create({
        data: {
          userId: user.id,
          amount: -1500, // Credits spent
          type: 'SPENT',
          description: 'تحميل ملفات من Shutterstock',
          reference: 'download-batch-001',
          createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days ago
        }
      }),
      prisma.creditTransaction.create({
        data: {
          userId: user.id,
          amount: 5000, // Credits earned
          type: 'EARNED',
          description: 'شراء الباقة الذهبية - 5000 نقطة',
          reference: activeSubscription.id,
          createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // 30 days ago
        }
      }),
      prisma.creditTransaction.create({
        data: {
          userId: user.id,
          amount: 500, // Bonus credits
          type: 'BONUS',
          description: 'مكافأة العضو الجديد',
          reference: 'welcome-bonus',
          createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000) // 35 days ago
        }
      })
    ]);

    console.log('✅ Credit transactions created:', transactions.length);

    // Create some download records
    const downloads = await Promise.all([
      prisma.download.create({
        data: {
          userId: user.id,
          source: 'shutterstock',
          imageId: '2234567890',
          url: 'https://www.shutterstock.com/image-photo/sample-image',
          thumbnail: 'https://image.shutterstock.com/display_pic_with_logo/1000/2234567890.jpg',
          status: 'COMPLETED',
          creditUsed: 15,
          createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
        }
      }),
      prisma.download.create({
        data: {
          userId: user.id,
          source: 'freepik',
          imageId: 'free123456',
          url: 'https://www.freepik.com/free-photo/sample',
          thumbnail: '/placeholder-image.svg',
          status: 'COMPLETED',
          creditUsed: 2,
          createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
        }
      })
    ]);

    console.log('✅ Downloads created:', downloads.length);

    console.log('🎉 Billing data seeding completed successfully!');
    console.log(`📧 Test user email: ${testEmail}`);
    console.log(`💳 Active subscription: ${plans[1].name}`);
    console.log(`💰 User credits: ${user.credits}`);

  } catch (error) {
    console.error('❌ Error seeding billing data:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seeding function
seedBillingData();
