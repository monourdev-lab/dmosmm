const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

async function resetPassword() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔄 Resetting password for nour@dmosmm.com...');
    
    // Hash the new password
    const newPassword = 'admin123';
    const hashedPassword = await bcrypt.hash(newPassword, 12);
    
    // Update the user's password
    const updatedUser = await prisma.user.update({
      where: { email: 'nour@dmosmm.com' },
      data: { password: hashedPassword },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        role: true,
      }
    });
    
    console.log('✅ Password updated successfully!');
    console.log('📧 Email:', updatedUser.email);
    console.log('🔑 New Password:', newPassword);
    console.log('👤 User Status:', updatedUser.status);
    console.log('🏷️ Role:', updatedUser.role);
    
    // Test the new password
    console.log('\n🧪 Testing new password...');
    const testUser = await prisma.user.findUnique({
      where: { email: 'nour@dmosmm.com' },
      select: { password: true }
    });
    
    const isValid = await bcrypt.compare(newPassword, testUser.password);
    console.log('🔍 Password validation:', isValid ? '✅ PASS' : '❌ FAIL');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

resetPassword();
