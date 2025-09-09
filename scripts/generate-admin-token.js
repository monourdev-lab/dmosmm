require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const jwt = require('jsonwebtoken');

const prisma = new PrismaClient();

async function generateAdminToken() {
  try {
    console.log('🔍 Finding admin user...');
    
    // Find the admin user
    const adminUser = await prisma.user.findFirst({
      where: {
        role: {
          in: ['ADMIN', 'SUPER_ADMIN']
        }
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true
      }
    });

    if (!adminUser) {
      console.error('❌ No admin user found!');
      return;
    }

    console.log('👤 Found admin user:', adminUser);

    // Generate JWT token
    const token = jwt.sign(
      { userId: adminUser.id },
      process.env.JWT_SECRET || 'default-jwt-secret',
      { expiresIn: '24h' }
    );

    console.log('🔑 Generated admin token:');
    console.log(token);
    console.log('\n📋 Use this token in Authorization header as:');
    console.log(`Authorization: Bearer ${token}`);

    return token;
  } catch (error) {
    console.error('❌ Error generating token:', error);
  } finally {
    await prisma.$disconnect();
  }
}

generateAdminToken();
