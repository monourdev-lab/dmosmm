#!/usr/bin/env node

// Quick balance checker - shows what's in the database vs live API
// Run with: node check-balance.js

require('dotenv').config({ path: '.env.local' });
require('dotenv').config();

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkBalance() {
  console.log('🔍 Balance Status Check\n');
  
  try {
    // 1. Check current database balance
    console.log('📊 Database Status:');
    const apiCreditRecord = await prisma.apiCredit.findFirst();
    
    if (apiCreditRecord) {
      console.log(`💾 Current Balance in DB: ${apiCreditRecord.currentBalance}`);
      console.log(`🕐 Last Updated: ${apiCreditRecord.lastUpdated}`);
    } else {
      console.log('❌ No API credit record found in database');
    }
    
    // 2. Check live API balance
    console.log('\n🌐 Live API Status:');
    const API_BASE_URL = process.env.MAIN_API_URL;
    const API_KEY = process.env.MAIN_API_KEY;
    
    const response = await fetch(`${API_BASE_URL}/me`, {
      method: 'GET',
      headers: {
        'X-Api-Key': API_KEY,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      const liveBalance = data.success && data.balance !== undefined ? 
        parseFloat(String(data.balance)) : 0;
      
      console.log(`🔗 Live API Balance: ${liveBalance}`);
      
      // 3. Compare values
      console.log('\n📈 Balance Comparison:');
      if (apiCreditRecord) {
        const dbBalance = parseFloat(String(apiCreditRecord.currentBalance));
        const difference = Math.abs(liveBalance - dbBalance);
        
        if (difference < 0.01) {
          console.log('✅ Database and API are in sync!');
        } else {
          console.log(`⚠️  Database (${dbBalance}) differs from API (${liveBalance}) by ${difference.toFixed(2)}`);
          console.log('💡 The admin dashboard will show the database value until it updates');
        }
      }
      
    } else {
      console.log(`❌ Failed to fetch from API: ${response.status}`);
    }
    
    // 4. Provide next steps
    console.log('\n🎯 Next Steps:');
    console.log('1. If the admin dashboard shows the old balance (403.09), refresh the page');
    console.log('2. The dashboard fetches balance from the database on each load');
    console.log('3. The database balance updates when the admin dashboard API is called');
    console.log('4. Check if the user is logged in as admin and can access the dashboard');
    
  } catch (error) {
    console.error('❌ Error during balance check:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkBalance();
