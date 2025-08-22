#!/usr/bin/env node

/**
 * Shutterstock API Connection Test
 * 
 * This script tests your Shutterstock API credentials and connection.
 * Run this after setting up your credentials in .env.local
 * 
 * Usage: node scripts/test-shutterstock-api.js
 */

require('dotenv').config({ path: '.env.local' });

async function testShutterstockAPI() {
  const clientId = process.env.SHUTTERSTOCK_CLIENT_ID;
  const clientSecret = process.env.SHUTTERSTOCK_CLIENT_SECRET;

  console.log('🔍 Testing Shutterstock API Connection...\n');

  // Check if credentials are provided
  if (!clientId || !clientSecret) {
    console.error('❌ Missing Shutterstock credentials!');
    console.log('Please add the following to your .env.local file:');
    console.log('SHUTTERSTOCK_CLIENT_ID=your_consumer_key');
    console.log('SHUTTERSTOCK_CLIENT_SECRET=your_consumer_secret');
    console.log('\nSee docs/SHUTTERSTOCK_API_SETUP.md for detailed instructions.');
    process.exit(1);
  }

  console.log('✅ Credentials found in environment');
  console.log(`   Client ID: ${clientId.substring(0, 8)}...`);
  console.log(`   Client Secret: ${clientSecret.substring(0, 8)}...\n`);

  try {
    // Create Basic Auth header
    const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    
    console.log('🔑 Testing authentication...');
    
    // Test API call - search for "nature"
    const searchUrl = 'https://api.shutterstock.com/v2/images/search?query=nature&per_page=5';
    
    const response = await fetch(searchUrl, {
      headers: {
        'Authorization': `Basic ${credentials}`,
        'Accept': 'application/json',
      },
    });

    console.log(`📡 API Response: ${response.status} ${response.statusText}`);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ API Error: ${errorText}`);
      
      if (response.status === 401) {
        console.log('\n💡 Troubleshooting:');
        console.log('- Double-check your Consumer Key and Consumer Secret');
        console.log('- Ensure there are no extra spaces in your .env.local file');
        console.log('- Verify your Shutterstock app is approved');
      }
      
      return;
    }

    const data = await response.json();
    
    console.log('✅ API connection successful!\n');
    console.log(`📊 Search Results:`);
    console.log(`   Total Results: ${data.total_count}`);
    console.log(`   Results Returned: ${data.data.length}`);
    console.log(`   Search ID: ${data.search_id}\n`);
    
    console.log('🖼️  Sample Results:');
    data.data.forEach((image, index) => {
      console.log(`   ${index + 1}. ${image.description || 'No description'}`);
      console.log(`      ID: ${image.id}`);
      console.log(`      By: ${image.contributor.name}`);
      console.log(`      Preview: ${image.assets.preview.url}`);
      console.log('');
    });

    console.log('🎉 Shutterstock API is working correctly!');
    console.log('Your search engine will now show real Shutterstock results.');
    
  } catch (error) {
    console.error('❌ Connection failed:', error.message);
    console.log('\n💡 Troubleshooting:');
    console.log('- Check your internet connection');
    console.log('- Verify the API endpoint is accessible');
    console.log('- Ensure your credentials are valid');
  }
}

// Run the test
testShutterstockAPI().catch(console.error);
