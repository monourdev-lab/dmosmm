require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function syncAllSupportedSites() {
  try {
    console.log('🔄 Starting full supported sites sync...');
    
    // Import the TypeScript file
    const { supportedSites } = require('../src/data/supportedSites.ts');
    
    console.log(`📦 Found ${supportedSites.length} sites to sync`);
    
    let created = 0;
    let updated = 0;
    let errors = 0;

    function mapDownloadSpeed(speed) {
      const mapping = {
        'slow': 'SLOW',
        'medium': 'MEDIUM', 
        'fast': 'FAST',
        'premium': 'VERY_FAST'
      };
      return mapping[speed] || 'FAST';
    }

    for (let i = 0; i < supportedSites.length; i++) {
      const site = supportedSites[i];
      try {
        console.log(`📦 Processing ${site.name} (${site.id})...`);

        // Check if site already exists
        const existingSite = await prisma.siteManagement.findUnique({
          where: { siteId: site.id },
        });

        const siteData = {
          name: site.name,
          nameAr: site.name, // Use same name for Arabic for now
          domain: site.domain,
          category: site.category.toUpperCase(),
          status: site.status.toUpperCase(),
          isPremium: site.premium,
          isActive: true,
          isFeatured: false,
          description: site.description,
          descriptionAr: site.descriptionAr,
          features: site.features,
          featuresAr: site.features, // Use same features for Arabic
          icon: site.icon || `/icons/${site.id}.png`,
          iconType: 'IMAGE',
          downloadSpeed: mapDownloadSpeed(site.downloadSpeed),
          sortOrder: i + 1,
          creditsRequired: 1.0, // Default credit cost
          priceType: 'CREDITS',
          quality: 'GOOD',
          successRate: 95.0,
          popularity: Math.floor(Math.random() * 100),
          tags: [site.category, site.premium ? 'premium' : 'free'],
          supportedFormats: ['JPG', 'PNG', 'SVG', 'AI', 'EPS'],
          keywords: [site.name.toLowerCase(), site.category],
          maxFileSize: site.maxFileSize,
        };

        if (existingSite) {
          await prisma.siteManagement.update({
            where: { siteId: site.id },
            data: siteData,
          });
          console.log(`✅ Updated ${site.name}`);
          updated++;
        } else {
          await prisma.siteManagement.create({
            data: {
              siteId: site.id,
              ...siteData,
            },
          });
          console.log(`🆕 Created ${site.name}`);
          created++;
        }

        // Also create/update pricing record for compatibility
        await prisma.sitePricing.upsert({
          where: { siteId: site.id },
          update: {
            siteName: site.name,
            creditsRequired: 1.0,
          },
          create: {
            siteId: site.id,
            siteName: site.name,
            creditsRequired: 1.0,
            updatedBy: 'system',
          },
        });

      } catch (error) {
        console.error(`❌ Error processing ${site.name}:`, error);
        errors++;
      }
    }

    console.log('\n🎉 Full sync completed!');
    console.log(`📊 Results:`);
    console.log(`   • Created: ${created} sites`);
    console.log(`   • Updated: ${updated} sites`);
    console.log(`   • Errors: ${errors} sites`);
    console.log(`   • Total: ${supportedSites.length} sites processed`);

    // Get final count from database
    const totalSites = await prisma.siteManagement.count({
      where: { isActive: true }
    });
    console.log(`   • Active sites in DB: ${totalSites}`);

    // Clean up any old sites that are no longer in the supported list
    const currentSiteIds = supportedSites.map(s => s.id);
    const deleteResult = await prisma.siteManagement.deleteMany({
      where: {
        siteId: {
          notIn: currentSiteIds
        }
      }
    });
    
    if (deleteResult.count > 0) {
      console.log(`🗑️ Removed ${deleteResult.count} obsolete sites from database`);
    }

  } catch (error) {
    console.error('💥 Full sync failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

syncAllSupportedSites();
