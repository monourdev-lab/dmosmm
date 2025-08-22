const { shutterstockScraperService } = require('./src/lib/services/shutterstock-scraper.ts');

async function testShutterstockScraper() {
  console.log('🧪 Testing Shutterstock Scraper...');
  console.log('=' .repeat(50));

  try {
    const searchOptions = {
      query: 'calligraphy',
      page: 1,
      limit: 10,
    };

    console.log(`🔍 Searching for: "${searchOptions.query}"`);
    console.log(`📄 Page: ${searchOptions.page}, Limit: ${searchOptions.limit}`);
    console.log('');

    const startTime = Date.now();
    const response = await shutterstockScraperService.search(searchOptions);
    const endTime = Date.now();

    console.log(`⚡ Search completed in ${endTime - startTime}ms`);
    console.log('');

    // Display results summary
    console.log('📊 RESULTS SUMMARY:');
    console.log(`Total Results: ${response.totalResults.toLocaleString()}`);
    console.log(`Current Page: ${response.currentPage}`);
    console.log(`Total Pages: ${response.totalPages}`);
    console.log(`Has More: ${response.hasMore}`);
    console.log(`Results Retrieved: ${response.results.length}`);
    console.log('');

    // Display first few results
    if (response.results.length > 0) {
      console.log('🎨 SAMPLE RESULTS:');
      console.log('-'.repeat(50));
      
      response.results.slice(0, 3).forEach((result, index) => {
        console.log(`${index + 1}. ${result.title}`);
        console.log(`   Source: ${result.source}`);
        console.log(`   Type: ${result.type}`);
        console.log(`   Author: ${result.author.name}`);
        console.log(`   Downloads: ${result.downloads?.toLocaleString() || 'N/A'}`);
        console.log(`   Likes: ${result.likes?.toLocaleString() || 'N/A'}`);
        console.log(`   Tags: ${result.tags.slice(0, 3).join(', ')}...`);
        console.log(`   Thumbnail: ${result.thumbnail ? 'Available' : 'Missing'}`);
        console.log(`   Original URL: ${result.originalUrl}`);
        console.log('');
      });
    }

    // Check for common issues
    console.log('🔍 QUALITY CHECKS:');
    console.log('-'.repeat(30));
    
    const missingThumbnails = response.results.filter(r => !r.thumbnail);
    const missingTitles = response.results.filter(r => !r.title || r.title.trim() === '');
    const missingAuthors = response.results.filter(r => !r.author?.name);
    
    console.log(`✅ Results with thumbnails: ${response.results.length - missingThumbnails.length}/${response.results.length}`);
    console.log(`✅ Results with titles: ${response.results.length - missingTitles.length}/${response.results.length}`);
    console.log(`✅ Results with authors: ${response.results.length - missingAuthors.length}/${response.results.length}`);
    
    if (missingThumbnails.length > 0) {
      console.log(`⚠️ Missing thumbnails in: ${missingThumbnails.map(r => r.id).join(', ')}`);
    }
    
    if (missingTitles.length > 0) {
      console.log(`⚠️ Missing titles in: ${missingTitles.map(r => r.id).join(', ')}`);
    }
    
    if (missingAuthors.length > 0) {
      console.log(`⚠️ Missing authors in: ${missingAuthors.map(r => r.id).join(', ')}`);
    }
    
    console.log('');
    console.log('🎉 Test completed successfully!');
    
    return response;
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack trace:', error.stack);
    return null;
  }
}

// Run the test
testShutterstockScraper()
  .then((result) => {
    if (result) {
      console.log('✅ Shutterstock scraper is working correctly!');
      process.exit(0);
    } else {
      console.log('❌ Shutterstock scraper test failed!');
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error('💥 Unexpected error:', error);
    process.exit(1);
  });
