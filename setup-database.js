#!/usr/bin/env node

/**
 * Database Setup Script for Production
 * 
 * Run this script after setting up your Supabase database
 * to create all necessary tables and seed initial data.
 */

const { execSync } = require('child_process');
require('dotenv').config({ path: '.env.local' });

async function setupDatabase() {
  console.log('🚀 Setting up production database...');
  
  const DATABASE_URL = process.env.DATABASE_URL;
  
  if (!DATABASE_URL) {
    console.error('❌ DATABASE_URL not found in environment variables');
    console.log('📋 Please add your DATABASE_URL to .env.local file:');
    console.log('DATABASE_URL="postgresql://postgres:[password]@db.xyz.supabase.co:5432/postgres"');
    process.exit(1);
  }

  try {
    console.log('📊 Pushing Prisma schema to database...');
    execSync('npx prisma db push', { stdio: 'inherit' });
    
    console.log('🔄 Generating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });
    
    console.log('🌱 Seeding database with initial data...');
    execSync('node scripts/seed-billing-data.js', { stdio: 'inherit' });
    
    console.log('✅ Database setup completed successfully!');
    console.log('');
    console.log('🔗 Next steps:');
    console.log('1. Add the DATABASE_URL to your Vercel environment variables');
    console.log('2. Redeploy your Vercel app');
    console.log('3. Your app will now use the real database!');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    console.log('');
    console.log('🔧 Troubleshooting:');
    console.log('1. Make sure your DATABASE_URL is correct');
    console.log('2. Check if Supabase project is running');
    console.log('3. Verify database password is correct');
    process.exit(1);
  }
}

if (require.main === module) {
  setupDatabase();
}

module.exports = { setupDatabase };
