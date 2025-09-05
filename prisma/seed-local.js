const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding local development database...');

  // Create admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@localhost.com' },
    update: {},
    create: {
      name: 'Local Admin',
      email: 'admin@localhost.com',
      password: adminPassword,
      role: 'ADMIN',
      credits: 1000,
      emailVerified: new Date(),
    },
  });

  console.log('✅ Created admin user:', adminUser.email);

  // Create test user
  const testPassword = await bcrypt.hash('test123', 10);
  
  const testUser = await prisma.user.upsert({
    where: { email: 'test@localhost.com' },
    update: {},
    create: {
      name: 'Test User',
      email: 'test@localhost.com',
      password: testPassword,
      role: 'USER',
      credits: 50,
      emailVerified: new Date(),
    },
  });

  console.log('✅ Created test user:', testUser.email);

  // Create system config
  const systemConfigs = [
    {
      key: 'SITE_NAME',
      value: 'DokanMosmm Beta',
      description: 'Site name for development',
    },
    {
      key: 'MAINTENANCE_MODE',
      value: 'false',
      description: 'Maintenance mode toggle',
    },
    {
      key: 'BETA_MODE',
      value: 'true',
      description: 'Beta testing mode',
    },
    {
      key: 'FREE_CREDITS_NEW_USER',
      value: '50',
      description: 'Free credits for new users',
    },
  ];

  for (const config of systemConfigs) {
    await prisma.systemConfig.upsert({
      where: { key: config.key },
      update: { value: config.value },
      create: config,
    });
  }

  console.log('✅ Created system configurations');

  // Create API credit record
  await prisma.apiCredit.upsert({
    where: { id: 'default' },
    update: {},
    create: {
      id: 'default',
      currentBalance: 1000.0,
      totalUsed: 0.0,
    },
  });

  console.log('✅ Created API credit record');

  // Create sample plans
  const plans = [
    {
      id: 'free-plan',
      name: 'خطة مجانية',
      type: 'NONE',
      credits: 0,
      price: 0,
      description: 'خطة مجانية للتجربة',
      isActive: true,
    },
    {
      id: 'basic-plan',
      name: 'الخطة الأساسية',
      type: 'MONTHLY',
      credits: 100,
      durationDays: 30,
      price: 29.99,
      description: 'خطة شهرية أساسية',
      isActive: true,
    },
    {
      id: 'pro-plan',
      name: 'الخطة الاحترافية',
      type: 'MONTHLY',
      credits: 500,
      durationDays: 30,
      price: 99.99,
      description: 'خطة شهرية احترافية',
      isActive: true,
    },
  ];

  for (const plan of plans) {
    await prisma.plan.upsert({
      where: { id: plan.id },
      update: {},
      create: plan,
    });
  }

  console.log('✅ Created sample plans');

  // Create sample downloads for testing
  const sampleDownloads = [
    {
      userId: testUser.id,
      source: 'shutterstock',
      imageId: '1234567890',
      url: 'https://example.com/image1.jpg',
      thumbnail: 'https://example.com/thumb1.jpg',
      status: 'COMPLETED',
      creditUsed: 1,
      fileName: 'sample-image-1.jpg',
      fileSize: '2.5 MB',
    },
    {
      userId: testUser.id,
      source: 'freepik',
      imageId: '0987654321',
      url: 'https://example.com/image2.jpg',
      thumbnail: 'https://example.com/thumb2.jpg',
      status: 'COMPLETED',
      creditUsed: 1,
      fileName: 'sample-image-2.jpg',
      fileSize: '1.8 MB',
    },
  ];

  for (const download of sampleDownloads) {
    await prisma.download.create({
      data: download,
    });
  }

  console.log('✅ Created sample downloads');

  // Create admin logs
  await prisma.adminLog.create({
    data: {
      adminId: adminUser.id,
      action: 'SYSTEM_INIT',
      details: 'Local development environment initialized',
      ipAddress: '127.0.0.1',
    },
  });

  console.log('✅ Created admin logs');

  console.log('');
  console.log('🎉 Local development database seeded successfully!');
  console.log('');
  console.log('👤 Login Credentials:');
  console.log('Admin: admin@localhost.com / admin123');
  console.log('User:  test@localhost.com / test123');
  console.log('');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
