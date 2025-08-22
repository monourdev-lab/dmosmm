#!/usr/bin/env node

// Test script to verify the balance system functionality
// Run with: node test-balance-system.js

const BASE_URL = 'http://localhost:3000';

async function testBalanceSystem() {
  console.log('🧪 Testing Balance System...\n');
  
  try {
    // 1. Test Dashboard Stats API
    console.log('1. Testing Dashboard Stats API...');
    const statsResponse = await fetch(`${BASE_URL}/api/dashboard/stats`, {
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'next-auth.session-token=test-session' // You'll need to replace this with a real session
      }
    });
    
    if (statsResponse.ok) {
      const statsData = await statsResponse.json();
      console.log('✅ Dashboard Stats API working');
      console.log(`   Current Credits: ${statsData.stats?.currentCredits || 0}`);
    } else {
      console.log('❌ Dashboard Stats API failed');
      console.log(`   Status: ${statsResponse.status}`);
    }
    
    // 2. Test User Profile API
    console.log('\n2. Testing User Profile API...');
    const profileResponse = await fetch(`${BASE_URL}/api/user/profile`, {
      headers: {
        'Content-Type': 'application/json',
        'Cookie': 'next-auth.session-token=test-session' // You'll need to replace this with a real session
      }
    });
    
    if (profileResponse.ok) {
      const profileData = await profileResponse.json();
      console.log('✅ User Profile API working');
      console.log(`   User Credits: ${profileData.user?.credits || 0}`);
      console.log(`   Plan Type: ${profileData.user?.planType || 'NONE'}`);
      console.log(`   Active Subscriptions: ${profileData.user?.userSubscriptions?.length || 0}`);
    } else {
      console.log('❌ User Profile API failed');
      console.log(`   Status: ${profileResponse.status}`);
    }
    
    // 3. Test Supported Sites API (should work without authentication)
    console.log('\n3. Testing Supported Sites API...');
    const sitesResponse = await fetch(`${BASE_URL}/api/supported-sites`);
    
    if (sitesResponse.ok) {
      const sitesData = await sitesResponse.json();
      console.log('✅ Supported Sites API working');
      console.log(`   Number of sites: ${Object.keys(sitesData).length}`);
    } else {
      console.log('❌ Supported Sites API failed');
      console.log(`   Status: ${sitesResponse.status}`);
    }
    
    console.log('\n🎯 Balance System Test Summary:');
    console.log('- Dashboard Stats API: Provides total credits');
    console.log('- User Profile API: Provides plan-specific credit distribution');
    console.log('- Download API: Handles credit deduction with plan selection');
    console.log('- UserCreditsContext: Manages credit state in React components');
    console.log('- Downloads page: Shows both plan balances and refreshes after downloads');
    
    console.log('\n📋 To fully test the system:');
    console.log('1. Start the development server: npm run dev');
    console.log('2. Login to your dashboard');
    console.log('3. Go to the downloads page');
    console.log('4. Check that credit balances are displayed correctly');
    console.log('5. Try downloading a file and verify credits are deducted');
    console.log('6. Check that the balance updates in real-time after download');
    
  } catch (error) {
    console.error('❌ Test failed with error:', error.message);
  }
}

// Check command line arguments
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log('Balance System Test Script');
  console.log('Usage: node test-balance-system.js');
  console.log('');
  console.log('This script tests the balance system APIs to ensure they work correctly.');
  console.log('Make sure your development server is running on localhost:3000');
  console.log('');
  console.log('Note: Some tests require authentication and will show 401 errors if not logged in.');
  process.exit(0);
}

testBalanceSystem();
