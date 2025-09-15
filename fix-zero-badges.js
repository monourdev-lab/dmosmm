#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Files that might contain badge counters
const filesToCheck = [
  'src/components/NotificationBell.tsx',
  'src/components/notifications/NotificationCenter.tsx', 
  'src/components/notifications/QueueNotifications.tsx',
  'src/components/dashboard/DashboardLayout.tsx',
  'src/app/dashboard/page.tsx',
  'src/app/dashboard/layout.tsx'
];

console.log('🔍 Checking for potential "0" badge displays...\n');

filesToCheck.forEach(filePath => {
  const fullPath = path.join(__dirname, filePath);
  
  if (fs.existsSync(fullPath)) {
    const content = fs.readFileSync(fullPath, 'utf8');
    
    // Check for potential badge patterns that might show "0"
    const patterns = [
      /\{.*Count.*\}/g,
      />\s*\{[^}]*\d+[^}]*\}\s*</g,
      /className.*badge.*\{.*\}/g,
      /absolute.*-top.*-right.*\{.*\}/g,
      /rounded.*\{.*Count.*\}/g
    ];
    
    console.log(`📁 Checking ${filePath}:`);
    
    patterns.forEach((pattern, index) => {
      const matches = content.match(pattern);
      if (matches) {
        console.log(`  ✅ Found pattern ${index + 1}: ${matches.join(', ')}`);
      }
    });
    
    // Look for hardcoded "0" in badges
    const hardcodedZeros = content.match(/>\s*0\s*</g);
    if (hardcodedZeros) {
      console.log(`  ⚠️  Found hardcoded zeros: ${hardcodedZeros.join(', ')}`);
    }
    
    // Look for count displays without conditions
    const unconditionedCounts = content.match(/\{[^}]*count[^}]*\}(?!\s*&&)/gi);
    if (unconditionedCounts) {
      console.log(`  ❌ Found unconditioned counts: ${unconditionedCounts.join(', ')}`);
    }
    
    console.log('');
  } else {
    console.log(`❌ File not found: ${filePath}`);
  }
});

console.log('\n💡 To fix "0" badges, ensure all count displays use:');
console.log('   {count > 0 && (<badge>{count}</badge>)}');
console.log('   instead of:');
console.log('   <badge>{count || 0}</badge>');
