const { default: fetch } = require('node-fetch');

async function triggerCleanup() {
  try {
    console.log('🔄 Triggering admin sites cleanup via API...');
    
    // Use the admin token we generated earlier
    const adminToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjbWZjN2c3dDIwMDAzbTE3ZnR3NjgydGFvIiwiaWF0IjoxNzU3NDA2NDY1LCJleHAiOjE3NTc0OTI4NjV9.nqFQW16G8qFy2UFvev18rLRoXAzbqHbNqXjCJF7iDz4';
    
    const response = await fetch('http://localhost:3001/api/admin/sites/cleanup', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    });

    console.log('📊 Response Status:', response.status);
    
    const data = await response.json();
    console.log('📋 Response Data:');
    console.log(JSON.stringify(data, null, 2));

    if (data.success) {
      console.log('✅ Cleanup completed successfully!');
      console.log(`📦 Final count: ${data.data.finalCount} sites`);
      console.log(`🆕 Created: ${data.data.syncResults.created} sites`);
      console.log(`🔄 Updated: ${data.data.syncResults.updated} sites`);
      console.log(`🗑️ Removed: ${data.data.syncResults.removed} sites`);
    } else {
      console.log('❌ Cleanup failed:', data.error);
    }
    
  } catch (error) {
    console.error('❌ Error triggering cleanup:', error.message);
  }
}

triggerCleanup();
