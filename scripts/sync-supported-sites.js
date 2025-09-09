require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Import the supported sites data
const supportedSites = [
  {
    id: 'shutterstock',
    name: 'Shutterstock',
    domain: 'shutterstock.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium stock photos, vectors, and illustrations',
    descriptionAr: 'صور وفيكتور وتصاميم احترافية',
    features: ['High Quality', '4K Images', 'Commercial License'],
    downloadSpeed: 'premium',
    icon: '/icons/shutterstock.png'
  },
  {
    id: 'vecteezy',
    name: 'Vecteezy',
    domain: 'vecteezy.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Vector graphics and design resources',
    descriptionAr: 'رسومات فيكتورية وموارد التصميم',
    features: ['Vectors', 'Graphics', 'Design Resources'],
    downloadSpeed: 'fast',
    icon: '/icons/vecteezy.png'
  },
  {
    id: 'vectorstock',
    name: 'VectorStock',
    domain: 'vectorstock.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Royalty-free vector images',
    descriptionAr: 'صور فيكتور خالية من الحقوق',
    features: ['Vector Images', 'Commercial License'],
    downloadSpeed: 'fast',
    icon: '/icons/vectorstock.png'
  },
  {
    id: 'flaticon',
    name: 'Flaticon',
    domain: 'flaticon.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Vector icons and stickers',
    descriptionAr: 'أيقونات فيكتور وملصقات',
    features: ['Icons', 'Stickers', 'Collections'],
    downloadSpeed: 'fast',
    icon: '/icons/flaticon.png'
  },
  {
    id: 'iconscout',
    name: 'IconScout',
    domain: 'iconscout.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Icons, illustrations, and stock photos',
    descriptionAr: 'أيقونات ورسوم توضيحية وصور',
    features: ['Icons', 'Illustrations', 'Photos'],
    downloadSpeed: 'fast',
    icon: '/icons/iconscout.png'
  },
  {
    id: 'envato',
    name: 'Envato Elements',
    domain: 'elements.envato.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Unlimited creative assets',
    descriptionAr: 'أصول إبداعية غير محدودة',
    features: ['Templates', 'Graphics', 'Audio'],
    downloadSpeed: 'premium',
    icon: '/icons/envato.png'
  },
  {
    id: 'ui8',
    name: 'UI8',
    domain: 'ui8.net',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium design resources and UI kits',
    descriptionAr: 'موارد تصميم وحزم واجهات مستخدم مدفوعة',
    features: ['UI Kits', 'Templates', 'Design Systems'],
    downloadSpeed: 'premium',
    icon: '/icons/ui8.png'
  },
  {
    id: 'creativefabrica',
    name: 'Creative Fabrica',
    domain: 'creativefabrica.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Fonts, graphics, and crafting resources',
    descriptionAr: 'خطوط ورسومات وموارد الحرف اليدوية',
    features: ['Fonts', 'Graphics', 'Crafts'],
    downloadSpeed: 'premium',
    icon: '/icons/creativefabrica.png'
  },
  {
    id: 'yellowimages',
    name: 'Yellow Images',
    domain: 'yellowimages.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Premium mockups and creative objects',
    descriptionAr: 'نماذج أولية وكائنات إبداعية مدفوعة',
    features: ['Mockups', 'Objects', 'Scenes'],
    downloadSpeed: 'premium',
    icon: '/icons/yellowimages.png'
  },
  {
    id: 'rawpixel',
    name: 'Rawpixel',
    domain: 'rawpixel.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Design resources and stock photos',
    descriptionAr: 'موارد التصميم والصور المخزنة',
    features: ['Free Resources', 'Premium Content'],
    downloadSpeed: 'fast',
    icon: '/icons/rawpixel.png'
  },
  {
    id: 'dreamstime',
    name: 'Dreamstime',
    domain: 'dreamstime.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Stock photography and royalty-free images',
    descriptionAr: 'صور مخزنة وصور خالية من الحقوق',
    features: ['Photos', 'Illustrations', 'Vectors'],
    downloadSpeed: 'fast',
    icon: '/icons/dreamstime.png'
  },
  {
    id: 'freepik',
    name: 'Freepik',
    domain: 'freepik.com',
    category: 'design',
    status: 'online',
    premium: false,
    description: 'Free and premium vectors, photos, and PSD files',
    descriptionAr: 'فيكتور وصور وملفات PSD مجانية ومدفوعة',
    features: ['Vectors', 'Photos', 'PSD Templates'],
    downloadSpeed: 'fast',
    icon: '/icons/freepik.png'
  },
  {
    id: 'adobestock',
    name: 'Adobe Stock',
    domain: 'stock.adobe.com',
    category: 'design',
    status: 'online',
    premium: true,
    description: 'Creative assets integrated with Adobe CC',
    descriptionAr: 'أصول إبداعية متكاملة مع Adobe CC',
    features: ['CC Integration', '4K Videos', '3D Assets'],
    downloadSpeed: 'premium',
    icon: '/icons/adobestock.png'
  }
];

function mapDownloadSpeed(speed) {
  const mapping = {
    'slow': 'SLOW',
    'medium': 'MEDIUM', 
    'fast': 'FAST',
    'premium': 'VERY_FAST'
  };
  return mapping[speed] || 'FAST';
}

async function syncSupportedSites() {
  try {
    console.log('🔄 Starting supported sites sync...');
    
    let created = 0;
    let updated = 0;
    let errors = 0;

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
          icon: site.icon,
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

    console.log('\n🎉 Sync completed!');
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

  } catch (error) {
    console.error('💥 Sync failed:', error);
  } finally {
    await prisma.$disconnect();
  }
}

syncSupportedSites();
