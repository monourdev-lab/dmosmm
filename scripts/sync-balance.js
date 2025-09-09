#!/usr/bin/env node

/**
 * Manual Balance Sync Script
 * Immediately syncs the API balance with the provider
 */

// Load environment variables from .env.local
require('dotenv').config({ path: './.env.local' });

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function syncBalance() {
  try {
    console.log('🔄 Starting manual balance sync...');
    
    // Fetch balance from provider
    const API_BASE_URL = 'https://nehtw.com/api';
    const API_KEY = process.env.MAIN_API_KEY;
    
    if (!API_KEY) {
      throw new Error('MAIN_API_KEY not found in environment variables');
    }
    
    const response = await fetch(`${API_BASE_URL}/me`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'X-API-KEY': API_KEY
      }
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    
    if (!data.success || !data.balance) {
      throw new Error('Invalid response from provider: ' + JSON.stringify(data));
    }
    
    const currentBalance = parseFloat(String(data.balance));
    console.log(`📡 Provider balance: ${currentBalance}`);
    
    // Get or create API credit record
    let apiCreditRecord = await prisma.apiCredit.findFirst();
    
    if (!apiCreditRecord) {
      // Create initial record
      apiCreditRecord = await prisma.apiCredit.create({
        data: {
          currentBalance: currentBalance,
          totalUsed: 0
        }
      });
      console.log(`💳 Created new API credit record with balance: ${currentBalance}`);
    } else {
      const oldBalance = parseFloat(String(apiCreditRecord.currentBalance));
      
      // Update existing record
      await prisma.apiCredit.update({
        where: { id: apiCreditRecord.id },
        data: { 
          currentBalance: currentBalance,
          lastUpdated: new Date()
        }
      });
      
      // Log balance change
      if (oldBalance !== currentBalance) {
        const change = currentBalance - oldBalance;
        console.log(`💰 Balance updated: ${oldBalance} → ${currentBalance} (${change > 0 ? '+' : ''}${change.toFixed(2)})`);
      } else {
        console.log(`💰 Balance unchanged: ${currentBalance}`);
      }
    }
    
    console.log('✅ Balance sync completed successfully!');
    
  } catch (error) {
    console.error('❌ Error syncing balance:', error.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

syncBalance();
