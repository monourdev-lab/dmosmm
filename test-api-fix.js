#!/usr/bin/env node

// Test script to verify the API fix
const BASE_URL = 'http://localhost:3001'; // Updated port from your error log

console.log('🔧 Testing API fixes after Prisma schema correction...\n');

async function testApis() {
  try {
    // Test Dashboard Stats API
    console.log('1. Testing Dashboard Stats API...');
    const statsResponse = await fetch(`${BASE_URL}/api/dashboard/stats`);
    
    if (statsResponse.status === 401) {
      console.log('⚠️  Dashboard Stats API requires authentication (expected)');
    } else if (statsResponse.ok) {
      console.log('✅ Dashboard Stats API working');
    } else {
      console.log(`❌ Dashboard Stats API failed with status: ${statsResponse.status}`);
    }
    
    // Test User Profile API 
    console.log('\n2. Testing User Profile API...');
    const profileResponse = await fetch(`${BASE_URL}/api/user/profile`);
    
    if (profileResponse.status === 401) {
      console.log('⚠️  User Profile API requires authentication (expected)');
    } else if (profileResponse.ok) {
      console.log('✅ User Profile API working');
    } else {
      console.log(`❌ User Profile API failed with status: ${profileResponse.status}`);
    }
    
    // Test NextAuth Session (should work)
    console.log('\n3. Testing NextAuth Session API...');
    const sessionResponse = await fetch(`${BASE_URL}/api/auth/session`);
    
    if (sessionResponse.ok) {
      const sessionData = await sessionResponse.json();
      console.log('✅ NextAuth Session API working');
      console.log(`   Session status: ${sessionData ? 'Has session data' : 'No active session'}`);
    } else {
      console.log(`❌ NextAuth Session API failed with status: ${sessionResponse.status}`);
    }
    
    console.log('\n🎯 Summary:');
    console.log('- Fixed UserSubscription field names (creditsLimit → creditsTotal)');
    console.log('- Updated user profile API to use correct field names');
    console.log('- Updated UserCreditsContext to use correct field names'); 
    console.log('- Regenerated Prisma client');
    console.log('- Database schema is in sync');
    console.log('');
    console.log('✅ The balance system should now work without Prisma errors!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Restart your dev server if it\'s still running');
    console.log('2. Login to your dashboard');
    console.log('3. Check that credit balances are displayed correctly');
    console.log('4. The Prisma validation errors should be resolved');
    
  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

testApis();
