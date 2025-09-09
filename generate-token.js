require('dotenv').config({ path: '.env.local' });
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function generateToken() {
  try {
    console.log('Environment variables loaded:');
    console.log('NEXTAUTH_SECRET:', process.env.NEXTAUTH_SECRET?.substring(0, 10) + '...');
    console.log('JWT_SECRET:', process.env.JWT_SECRET?.substring(0, 10) + '...');
    
    const adminUser = await prisma.user.findUnique({
      where: { email: 'nour@dmosmm.com' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true
      }
    });
    
    if (!adminUser) {
      console.error('User not found');
      return;
    }
    
    console.log('Found user:', adminUser);
    
    // Generate JWT token
    const secret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET || 'dev-secret-key-change-in-production';
    console.log('Using JWT secret (first 10 chars):', secret.substring(0, 10) + '...');
    
    const token = jwt.sign(
      {
        userId: adminUser.id,
        email: adminUser.email,
        role: adminUser.role,
      },
      secret,
      { expiresIn: '24h' }
    );
    
    console.log('Generated token:');
    console.log(token);
    
    // Verify the token
    try {
      const decoded = jwt.verify(token, secret);
      console.log('Token verification successful:', decoded);
    } catch (verifyError) {
      console.error('Token verification failed:', verifyError.message);
    }
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

generateToken().catch(console.error);
