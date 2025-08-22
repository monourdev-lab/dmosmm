const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function checkUsers() {
  try {
    console.log('🔍 Checking current database state...\n');
    
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        planType: true,
        credits: true,
        createdAt: true
      }
    });

    if (users.length === 0) {
      console.log('❌ No users found in database');
      return;
    }

    console.log(`✅ Found ${users.length} user(s):\n`);
    
    users.forEach((user, index) => {
      console.log(`👤 User ${index + 1}:`);
      console.log(`   📧 Email: ${user.email}`);
      console.log(`   👤 Name: ${user.name}`);
      console.log(`   🔐 Role: ${user.role}`);
      console.log(`   📊 Status: ${user.status}`);
      console.log(`   📋 Plan: ${user.planType}`);
      console.log(`   💳 Credits: ${user.credits}`);
      console.log(`   📅 Created: ${user.createdAt}`);
      console.log('');
    });

    // Test password for admin user
    const admin = users.find(u => u.role === 'SUPER_ADMIN' || u.role === 'ADMIN');
    if (admin) {
      console.log(`🔑 Testing password for admin user (${admin.email})...`);
      
      const userWithPassword = await prisma.user.findUnique({
        where: { email: admin.email },
        select: { password: true }
      });
      
      if (userWithPassword) {
        const testPassword = 'admin123456';
        const isValid = await bcrypt.compare(testPassword, userWithPassword.password);
        console.log(`   Password '${testPassword}': ${isValid ? '✅ CORRECT' : '❌ INCORRECT'}`);
      }
    }

  } catch (error) {
    console.error('❌ Error checking users:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();
