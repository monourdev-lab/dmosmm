/**
 * DMOSMM Extension - Background Service Worker
 * Handles background tasks and extension lifecycle
 */

console.log('🔧 DMOSMM Extension background service worker loaded');

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('🎉 DMOSMM Extension installed/updated:', details.reason);
  
  if (details.reason === 'install') {
    console.log('🆕 First-time installation');
  } else if (details.reason === 'update') {
    console.log('🔄 Extension updated from version:', details.previousVersion);
  }
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('📨 Background received message:', message);
  
  // Handle different message types
  switch (message.type) {
    case 'GET_EXTENSION_INFO':
      sendResponse({
        version: chrome.runtime.getManifest().version,
        isActive: true
      });
      break;
      
    default:
      console.warn('⚠️ Unknown message type:', message.type);
      sendResponse({ error: 'Unknown message type' });
  }
  
  return true; // Keep message channel open for async response
});
