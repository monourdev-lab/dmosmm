import { PrismaClient } from '@prisma/client';
import { supportedSites } from '../src/data/supportedSites';

const prisma = new PrismaClient();

// Mapping from supportedSites categories to Prisma enum values
const categoryMapping = {
  design: 'DESIGN' as const,
  filehost: 'FILEHOST' as const,
  cloud: 'CLOUD' as const,
  torrent: 'TORRENT' as const
};

// Mapping from supportedSites status to Prisma enum values
const statusMapping = {
  online: 'ONLINE' as const,
  offline: 'OFFLINE' as const,
  maintenance: 'MAINTENANCE' as const,
  limited: 'TESTING' as const
};

// Mapping from supportedSites downloadSpeed to Prisma enum values
const speedMapping = {
  slow: 'SLOW' as const,
  medium: 'MEDIUM' as const,
  fast: 'FAST' as const,
  premium: 'VERY_FAST' as const
};

async function seedSites() {
  console.log('🌱 Starting to seed site management data...');

  let created = 0;
  let updated = 0;

  for (let i = 0; i < supportedSites.length; i++) {
    const site = supportedSites[i];
    
    try {
      const siteData = {
        siteId: site.id,
        name: site.name,
        nameAr: site.descriptionAr ? site.name : undefined,
        domain: site.domain,
        category: categoryMapping[site.category as keyof typeof categoryMapping] || 'OTHER',
        description: site.description,
        descriptionAr: site.descriptionAr,
        icon: site.icon,
        iconType: (site.icon ? 'IMAGE' : 'EMOJI') as 'IMAGE' | 'EMOJI' | 'SVG',
        status: (statusMapping[site.status as keyof typeof statusMapping] || 'TESTING') as 'ONLINE' | 'OFFLINE' | 'MAINTENANCE' | 'DEPRECATED' | 'TESTING',
        isActive: site.status === 'online',
        isPremium: site.premium,
        isFeatured: ['shutterstock', 'adobe-stock', 'envato', 'freepik'].includes(site.id),
        creditsRequired: site.premium ? 2.0 : 1.0, // Premium sites cost 2 credits, others 1
        priceType: 'CREDITS' as 'CREDITS' | 'USD' | 'FREE',
        sortOrder: i + 1, // Use array index for initial ordering
        popularity: site.premium ? 80 : 60, // Premium sites get higher popularity
        quality: (site.premium ? 'EXCELLENT' : 'GOOD') as 'EXCELLENT' | 'GOOD' | 'FAIR' | 'POOR',
        features: site.features || [],
        featuresAr: [], // Can be populated later
        tags: [site.category, ...(site.premium ? ['premium'] : ['free'])],
        supportedFormats: site.category === 'design' ? ['JPG', 'PNG', 'SVG', 'PSD'] : ['ZIP', 'RAR', 'PDF'],
        downloadSpeed: speedMapping[site.downloadSpeed as keyof typeof speedMapping] || 'MEDIUM',
        successRate: site.status === 'online' ? (site.premium ? 98.0 : 95.0) : 75.0,
        avgResponseTime: site.downloadSpeed === 'premium' ? 500 : 1000,
        metaTitle: `Download from ${site.name} - ${site.description}`,
        metaDescription: site.description,
        keywords: [site.name.toLowerCase(), site.category, ...(site.premium ? ['premium', 'paid'] : ['free'])],
        notes: `Imported from supportedSites.ts - ${site.status}`,
        createdBy: 'system',
        lastUpdatedBy: 'system'
      };

      const existingSite = await prisma.siteManagement.findUnique({
        where: { siteId: site.id }
      });

      if (existingSite) {
        await prisma.siteManagement.update({
          where: { siteId: site.id },
          data: siteData
        });
        updated++;
      } else {
        await prisma.siteManagement.create({
          data: siteData
        });
        created++;
      }

      // Also create/update pricing record for compatibility
      await prisma.sitePricing.upsert({
        where: { siteId: site.id },
        update: {
          siteName: site.name,
          creditsRequired: site.premium ? 2.0 : 1.0,
          isActive: site.status === 'online',
          updatedBy: 'system'
        },
        create: {
          siteId: site.id,
          siteName: site.name,
          creditsRequired: site.premium ? 2.0 : 1.0,
          isActive: site.status === 'online',
          updatedBy: 'system'
        }
      });

    } catch (error) {
      console.error(`Error processing site ${site.id}:`, error);
    }
  }

  // Create some sample analytics data for demonstration
  console.log('📊 Creating sample analytics data...');
  const activeSites = await prisma.siteManagement.findMany({
    where: { isActive: true },
    take: 10 // Only for first 10 sites to avoid too much data
  });

  const now = new Date();
  for (const site of activeSites) {
    // Create analytics for the last 7 days
    for (let day = 0; day < 7; day++) {
      const date = new Date(now);
      date.setDate(date.getDate() - day);
      date.setHours(0, 0, 0, 0); // Set to start of day
      
      // Check if analytics already exists for this site and date
      const existingAnalytics = await prisma.siteAnalytics.findFirst({
        where: {
          siteId: site.siteId,
          date: date
        }
      });
      
      if (!existingAnalytics) {
        await prisma.siteAnalytics.create({
          data: {
            siteId: site.siteId,
            date: date,
            downloads: Math.floor(Math.random() * 50) + 10,
            successCount: Math.floor(Math.random() * 45) + 40,
            failureCount: Math.floor(Math.random() * 5),
            avgResponseTime: Math.floor(Math.random() * 1000) + 500,
            creditsEarned: (Math.random() * 100) + 20,
            popularityScore: Math.floor(Math.random() * 100) + 50
          }
        });
      }
    }
  }

  console.log(`✅ Site seeding completed!`);
  console.log(`📈 Created: ${created} sites`);
  console.log(`🔄 Updated: ${updated} sites`);
  console.log(`📊 Created analytics data for ${activeSites.length} sites`);
  console.log(`🎯 Total sites in database: ${created + updated}`);
}

async function main() {
  try {
    await seedSites();
  } catch (error) {
    console.error('❌ Error seeding sites:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('❌ Seed script failed:', error);
    process.exit(1);
  });
}
