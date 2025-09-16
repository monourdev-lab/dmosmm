/**
 * Debug Test Script for DMOSMM Extension
 * Run this in browser console to test extension functionality
 */

console.log('🧪 DMOSMM Extension Debug Test');

// Test 1: Check if modules are loaded
console.log('📦 Module Availability Test:');
const modules = ['SiteDetector', 'ApiClient', 'UIManager', 'DownloadManager'];
modules.forEach(moduleName => {
  const available = typeof window[moduleName] !== 'undefined';
  console.log(`  ${available ? '✅' : '❌'} ${moduleName}: ${available ? 'Available' : 'Not Available'}`);
});

// Test 2: Check if extension is initialized
console.log('\n🔧 Extension Status:');
if (window.dmosmmExtension) {
  console.log('✅ Extension instance found');
  console.log('📊 Extension status:', window.dmosmmExtension.getStatus());
} else {
  console.log('❌ Extension instance not found');
}

// Test 3: Test site detection
console.log('\n🔍 Site Detection Test:');
if (window.SiteDetector) {
  const detector = new window.SiteDetector();
  const detection = detector.detectCurrentSite();
  console.log('🎯 Detection result:', detection);
  
  if (detection.isSupported) {
    console.log('✅ Site is supported');
    console.log('📄 Page type:', detection.pageType);
    console.log('🆔 Asset ID:', detection.assetId);
    
    // Test element finding
    console.log('\n🔍 Element Detection Test:');
    const assetImage = detector.findElement(detection.site, 'assetImage');
    console.log('🖼️ Asset image found:', !!assetImage);
    
    const assetTitle = detector.findElement(detection.site, 'assetTitle');
    console.log('📝 Asset title found:', !!assetTitle);
    
    const assetContainer = detector.findElement(detection.site, 'assetContainer');
    console.log('📦 Asset container found:', !!assetContainer);
  } else {
    console.log('❌ Site not supported');
  }
} else {
  console.log('❌ SiteDetector not available');
}

// Test 4: Check for existing buttons
console.log('\n🔘 Button Detection Test:');
const existingButtons = document.querySelectorAll('.dmosmm-download-btn, .dmosmm-thumbnail-btn, .dmosmm-floating-btn');
console.log(`📊 Found ${existingButtons.length} DMOSMM buttons on page`);

// Test 5: Check localStorage debug mode
console.log('\n🐛 Debug Mode Status:');
const debugMode = localStorage.getItem('dmosmm_debug') === 'true';
console.log(`${debugMode ? '✅' : '❌'} Debug mode: ${debugMode ? 'Enabled' : 'Disabled'}`);

// Test 6: Manual injection test
if (window.dmosmmExtension && window.dmosmmExtension.isInitialized) {
  console.log('\n💉 Manual Button Injection Test:');
  window.dmosmmExtension.injectDownloadButtons()
    .then(() => {
      console.log('✅ Manual injection completed');
    })
    .catch(error => {
      console.log('❌ Manual injection failed:', error);
    });
} else {
  console.log('\n❌ Cannot test manual injection - extension not initialized');
}

console.log('\n🏁 Debug test completed. Check the logs above for any issues.');
