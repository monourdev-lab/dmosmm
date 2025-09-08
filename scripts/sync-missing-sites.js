const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// These are the missing sites based on the user dashboard mappings
const missingSites = [
  // Video sites
  { siteId: 'adobestock_v4k', name: 'Adobe Stock 4K Video', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'adobestock_vhd', name: 'Adobe Stock HD Video', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'vshutter4k', name: 'Video Shutter 4K', category: 'VIDEO', status: 'ONLINE' },
  { siteId: 'vshutter', name: 'Video Shutter', category: 'VIDEO', status: 'ONLINE' },
  { siteId: 'vshutterSelect4K', name: 'Video Shutter Select 4K', category: 'VIDEO', status: 'ONLINE' },
  { siteId: 'vshutterSelectHD', name: 'Video Shutter Select HD', category: 'VIDEO', status: 'ONLINE' },
  { siteId: 'istockphoto_video_fullhd', name: 'iStock Video Full HD', category: 'VIDEO', status: 'ONLINE' },
  { siteId: 'istockphoto_video_4k', name: 'iStock Video 4K', category: 'VIDEO', status: 'ONLINE' },
  { siteId: 'istockphoto_video_hdweb_essentials', name: 'iStock Video HD Web Essentials', category: 'VIDEO', status: 'ONLINE' },
  { siteId: 'depositphotos_video', name: 'Depositphotos Video', category: 'VIDEO', status: 'ONLINE' },
  { siteId: 'artgrid_LOG', name: 'Artgrid LOG', category: 'VIDEO', status: 'ONLINE' },
  
  // Design sites
  { siteId: 'mockupcloud', name: 'MockupCloud', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'designi', name: 'Designi', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'pixelbuddha', name: 'PixelBuddha', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'designbr', name: 'DesignBR', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'uihut', name: 'UIHut', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'vfreepik', name: 'Video Freepik', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'mshutter', name: 'Mobile Shutter', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'baixardesign', name: 'Baixar Design', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'pixeden', name: 'Pixeden', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'mrmockup', name: 'Mr. Mockup', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'lovepik', name: 'Lovepik', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'deeezy', name: 'Deeezy', category: 'DESIGN', status: 'ONLINE' },
  { siteId: 'flaticonpack', name: 'Flaticon Pack', category: 'ICONS', status: 'ONLINE' }
];

async function syncMissingSites() {
  console.log('🔄 Starting sync of missing websites...\n');
  
  let addedCount = 0;
  let skippedCount = 0;
  
  for (const site of missingSites) {
    try {
      // Check if site already exists
      const existing = await prisma.siteManagement.findUnique({
        where: { siteId: site.siteId }
      });
      
      if (existing) {
        console.log(`⏭️  Skipped ${site.siteId} (already exists)`);
        skippedCount++;
        continue;
      }
      
      // Create the missing site
      await prisma.siteManagement.create({
        data: {
          siteId: site.siteId,
          name: site.name,
          category: site.category,
          status: site.status,
          isActive: true,
          isPremium: false,
          isFeatured: false,
          creditsRequired: 1.0,
          priceType: 'CREDITS',
          iconType: 'EMOJI',
          sortOrder: 0,
          popularity: 0,
          quality: 'GOOD',
          downloadSpeed: 'FAST',
          successRate: 95.0,
          features: [],
          featuresAr: [],
          tags: [],
          supportedFormats: [],
          keywords: [],
          description: `Download content from ${site.name}`,
          descriptionAr: `تحميل المحتوى من ${site.name}`,
        }
      });
      
      // Also create pricing record for compatibility
      await prisma.sitePricing.upsert({
        where: { siteId: site.siteId },
        update: {
          siteName: site.name,
          creditsRequired: 1.0,
        },
        create: {
          siteId: site.siteId,
          siteName: site.name,
          creditsRequired: 1.0,
        }
      });
      
      console.log(`✅ Added ${site.siteId} - ${site.name}`);
      addedCount++;
      
    } catch (error) {
      console.error(`❌ Error adding ${site.siteId}:`, error.message);
    }
  }
  
  console.log(`\n🎉 Sync completed!`);
  console.log(`✅ Added: ${addedCount} websites`);
  console.log(`⏭️  Skipped: ${skippedCount} websites`);
  
  // Show final count
  const totalSites = await prisma.siteManagement.count();
  const activeSites = await prisma.siteManagement.count({ where: { isActive: true } });
  
  console.log(`\n📊 Database now has:`);
  console.log(`   Total sites: ${totalSites}`);
  console.log(`   Active sites: ${activeSites}`);
}

async function main() {
  try {
    await syncMissingSites();
  } catch (error) {
    console.error('❌ Sync failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
