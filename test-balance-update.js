// Load environment variables from .env.local first, then .env
require('dotenv').config({ path: '.env.local' });
require('dotenv').config(); // This will load .env but won't override existing variables

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function testBalanceUpdate() {
  console.log('🔍 Testing System Balance Update...\n');
  
  // Debug environment loading
  console.log('📝 Environment Variables Debug:');
  console.log('Available env vars:');
  console.log(`- DATABASE_URL: ${process.env.DATABASE_URL ? 'SET' : 'NOT SET'}`);
  console.log(`- MAIN_API_URL: ${process.env.MAIN_API_URL || 'NOT SET'}`);
  console.log(`- MAIN_API_KEY: ${process.env.MAIN_API_KEY ? 'SET' : 'NOT SET'}`);
  console.log('\n');
  
  const API_BASE_URL = process.env.MAIN_API_URL;
  const API_KEY = process.env.MAIN_API_KEY;
  
  console.log(`🌐 API Base URL: ${API_BASE_URL}`);
  console.log(`🔑 API Key: ${API_KEY ? API_KEY.substring(0, 10) + '...' : 'NOT SET'}\n`);
  
  if (!API_BASE_URL || !API_KEY) {
    console.log('❌ API configuration missing in environment variables');
    console.log('💡 Please check your .env.local file contains:');
    console.log('MAIN_API_URL="https://nehtw.com/api"');
    console.log('MAIN_API_KEY="your_api_key_here"');
    return;
  }
  
  try {
    // Step 1: Test API connection
    console.log('📡 Step 1: Testing API connection...');
    const response = await fetch(`${API_BASE_URL}/me`, {
      method: 'GET',
      headers: {
        'X-Api-Key': API_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    console.log(`📊 Response status: ${response.status}`);
    console.log(`📊 Response OK: ${response.ok}`);
    
    if (!response.ok) {
      console.log(`❌ API Error: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.log(`❌ Error details: ${errorText}`);
      return;
    }
    
    const data = await response.json();
    console.log('✅ API Response:', JSON.stringify(data, null, 2));
    
    // Step 2: Extract balance
    let balance = 0;
    if (data.success && data.balance !== undefined) {
      balance = parseFloat(String(data.balance));
    } else if (data.balance !== undefined) {
      balance = parseFloat(String(data.balance));
    } else {
      console.log('⚠️ Balance field not found in response');
      console.log('📋 Available fields:', Object.keys(data));
    }
    
    console.log(`\\n💰 Current API Balance: ${balance}`);
    
    // Step 3: Check database current state
    console.log('\\n📊 Step 3: Checking database...');
    const apiCreditRecord = await prisma.apiCredit.findFirst();
    
    if (apiCreditRecord) {
      console.log(`💾 Database current balance: ${apiCreditRecord.currentBalance}`);
      console.log(`🕐 Last updated: ${apiCreditRecord.lastUpdated}`);
      
      // Update the balance
      const updatedRecord = await prisma.apiCredit.update({
        where: { id: apiCreditRecord.id },
        data: { 
          currentBalance: balance,
          lastUpdated: new Date()
        }
      });
      
      console.log(`✅ Database updated! New balance: ${updatedRecord.currentBalance}`);
    } else {
      console.log('📝 No API credit record found, creating one...');
      const newRecord = await prisma.apiCredit.create({
        data: {
          currentBalance: balance,
          lastUpdated: new Date(),
          initialBalance: balance
        }
      });
      
      console.log(`✅ Database record created! Balance: ${newRecord.currentBalance}`);
    }
    
    // Step 4: Test the dashboard API
    console.log('\\n🎯 Step 4: Testing dashboard update...');
    const dashboardResponse = await fetch('http://localhost:3000/api/admin/dashboard', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        // Note: In real scenario, you'd need proper authentication
      }
    });
    
    if (dashboardResponse.ok) {
      const dashboardData = await dashboardResponse.json();
      console.log(`📈 Dashboard API balance: ${dashboardData.data?.credits?.apiBalance || 'N/A'}`);
    } else {
      console.log(`⚠️ Dashboard API requires authentication (${dashboardResponse.status})`);
    }
    
    console.log('\\n🎉 Balance update completed!');
    console.log('💡 The admin dashboard should now show the updated balance.');
    
  } catch (error) {
    console.error('❌ Error during balance update:', error);
    console.error('Stack trace:', error.stack);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the test
testBalanceUpdate();
