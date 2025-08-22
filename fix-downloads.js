// Fix existing download records with missing thumbnails and long imageIds
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

function extractIdFromUrl(url, source) {
  if (!url) return null;
  
  const hostname = new URL(url).hostname.toLowerCase();
  
  try {
    // Shutterstock patterns
    if (hostname.includes('shutterstock.com')) {
      const match = url.match(/shutterstock\.com\/[^/]+\/[^-]+-([0-9]+)/) || 
                   url.match(/shutterstock\.com\/.*?([0-9]{8,})/) ||
                   url.match(/([0-9]{8,})/);
      return match ? match[1] : null;
    }
    
    // Adobe Stock patterns
    if (hostname.includes('adobestock.com') || hostname.includes('stock.adobe.com')) {
      const match = url.match(/stock\.adobe\.com\/.*?\/([0-9]{6,})/) ||
                   url.match(/stock\.adobe\.com\/([0-9]{6,})/) ||
                   url.match(/adobestock\.com\/.*?([0-9]{6,})/) ||
                   url.match(/([0-9]{6,})/);
      return match ? match[1] : null;
    }
    
    // Freepik patterns
    if (hostname.includes('freepik.com')) {
      const match = url.match(/freepik\.com\/.*?_([0-9]+)\.htm/) ||
                   url.match(/freepik\.com\/.*?-([0-9]+)/) ||
                   url.match(/_([0-9]+)\.htm/);
      return match ? match[1] : null;
    }
    
    // iStock patterns
    if (hostname.includes('istockphoto.com')) {
      const match = url.match(/istockphoto\.com\/.*?gm([0-9]+)/) ||
                   url.match(/istockphoto\.com\/.*?-([0-9]{8,})/) ||
                   url.match(/gm([0-9]+)/);
      return match ? match[1] : null;
    }
    
    // Generic fallback - try to find any sequence of 6+ digits
    const genericMatch = url.match(/([0-9]{6,})/);
    return genericMatch ? genericMatch[1] : null;
    
  } catch (error) {
    console.error('Error parsing URL:', error);
    return null;
  }
}

function generateThumbnailUrl(provider, imageId) {
  if (!provider || !imageId) return '/placeholder-image.svg';
  
  switch (provider.toLowerCase()) {
    case 'shutterstock':
      return `https://image.shutterstock.com/display_pic_with_logo/1/1000/stock-photo-${imageId}.jpg`;
    case 'adobestock':
    case 'adobe':
      return `https://t4.ftcdn.net/jpg/00/${imageId.substring(0, 2)}/${imageId.substring(2, 4)}/${imageId}_240_F_${imageId}_placeholder.jpg`;
    case 'freepik':
      return `https://img.freepik.com/free-photo/placeholder_${imageId}.jpg`;
    case 'istockphoto':
    case 'istock':
      return `https://media.istockphoto.com/photos/${imageId}-stock-photo.jpg?s=170x170`;
    default:
      return '/placeholder-image.svg';
  }
}

async function fixDownloadRecords() {
  try {
    console.log('🔍 Finding download records that need fixing...');
    
    // Find downloads with missing thumbnails or long imageIds (URLs)
    const downloadsToFix = await prisma.download.findMany({
      where: {
        OR: [
          { thumbnail: null },
          { thumbnail: '' },
          { imageId: { contains: 'http' } } // imageId contains URL
        ]
      }
    });
    
    console.log(`📋 Found ${downloadsToFix.length} records that need fixing`);
    
    let fixedCount = 0;
    
    for (const download of downloadsToFix) {
      const updates = {};
      
      // Fix imageId if it's a URL
      if (download.imageId && download.imageId.includes('http')) {
        const cleanId = extractIdFromUrl(download.imageId, download.source);
        if (cleanId) {
          updates.imageId = cleanId;
          console.log(`🆔 Fixed imageId: ${download.imageId} → ${cleanId}`);
        }
      }
      
      // Generate thumbnail if missing
      if (!download.thumbnail) {
        const imageId = updates.imageId || download.imageId;
        const thumbnailUrl = generateThumbnailUrl(download.source, imageId);
        if (thumbnailUrl) {
          updates.thumbnail = thumbnailUrl;
          console.log(`🖼️  Generated thumbnail for ${download.source}:${imageId}`);
        }
      }
      
      // Apply updates if any
      if (Object.keys(updates).length > 0) {
        await prisma.download.update({
          where: { id: download.id },
          data: updates
        });
        fixedCount++;
        console.log(`✅ Updated record ${download.id}`);
      }
    }
    
    console.log(`🎉 Successfully fixed ${fixedCount} download records!`);
    
  } catch (error) {
    console.error('❌ Error fixing download records:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the fix
fixDownloadRecords();
