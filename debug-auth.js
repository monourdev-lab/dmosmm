const { PrismaClient } = require('@prisma/client');

async function debugAuth() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔍 Checking database connection...');
    
    // Count users
    const userCount = await prisma.user.count();
    console.log(`📊 Total users in database: ${userCount}`);
    
    // Get all users (limited for debugging)
    const users = await prisma.user.findMany({
      take: 5,
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        role: true,
        createdAt: true,
      }
    });
    
    console.log('👥 Users in database:');
    users.forEach(user => {
      console.log(`- ${user.email} (${user.status}) - Role: ${user.role}`);
    });
    
    // Check the actual user in database
    const mainUser = await prisma.user.findUnique({
      where: { email: 'nour@dmosmm.com' },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        role: true,
        password: true,
        createdAt: true,
      }
    });
    
    if (mainUser) {
      console.log('🔐 Found main user:', mainUser.email);
      console.log('   Status:', mainUser.status);
      console.log('   Role:', mainUser.role);
      console.log('   Has password:', !!mainUser.password);
      console.log('   Password hash (first 20 chars):', mainUser.password?.substring(0, 20) + '...');
      console.log('   Created:', mainUser.createdAt);
    } else {
      console.log('❌ No main user found (nour@dmosmm.com)');
    }
    
    // Test bcrypt comparison with common passwords
    if (mainUser?.password) {
      const bcrypt = require('bcryptjs');
      const commonPasswords = ['123456', 'password', 'admin', 'nour123', '123123', 'test'];
      
      console.log('\n🔍 Testing common passwords...');
      for (const testPassword of commonPasswords) {
        try {
          const isMatch = await bcrypt.compare(testPassword, mainUser.password);
          if (isMatch) {
            console.log(`✅ Password found: '${testPassword}'`);
            break;
          }
        } catch (error) {
          console.log(`❌ Error testing password '${testPassword}':`, error.message);
        }
      }
    }
    
  } catch (error) {
    console.error('❌ Database error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

debugAuth();
