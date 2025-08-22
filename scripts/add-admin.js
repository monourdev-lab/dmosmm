const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function addAdminUser() {
  try {
    const email = 'nour@dmosmm.com';
    const password = 'Nour@010';
    const name = 'Nour';

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      console.log('❌ User already exists with email:', email);
      
      // Update existing user to admin
      const updatedUser = await prisma.user.update({
        where: { email },
        data: {
          role: 'ADMIN',
          status: 'ACTIVE',
          password: await bcrypt.hash(password, 12)
        }
      });
      
      console.log('✅ Updated existing user to admin:', updatedUser.email);
      return;
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create admin user
    const adminUser = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: 'ADMIN',
        status: 'ACTIVE',
        credits: 1000, // Give admin some credits
        planType: 'PREMIUM',
        emailVerified: new Date(), // Mark as verified
      }
    });

    console.log('✅ Admin user created successfully!');
    console.log('📧 Email:', adminUser.email);
    console.log('👤 Name:', adminUser.name);
    console.log('🔑 Role:', adminUser.role);
    console.log('💳 Credits:', adminUser.credits);
    console.log('📅 Created:', adminUser.createdAt);

  } catch (error) {
    console.error('❌ Error creating admin user:', error);
  } finally {
    await prisma.$disconnect();
  }
}

addAdminUser();
