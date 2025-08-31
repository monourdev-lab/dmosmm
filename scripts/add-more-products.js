const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Additional product variations
const additionalProducts = [
  {
    categoryName: 'برامج التصميم',
    products: [
      { name: 'Procreate Premium', nameAr: 'بروكرييت المميز', desc: 'Digital illustration app for iPad', price: 12.99 },
      { name: 'InDesign CC', nameAr: 'إن ديزاين سي سي', desc: 'Professional desktop publishing', price: 22.99 },
      { name: 'Illustrator CC', nameAr: 'إليستريتور سي سي', desc: 'Vector graphics editor', price: 22.99 },
      { name: 'CorelDRAW Suite', nameAr: 'كوريل درو سويت', desc: 'Complete design suite', price: 249.00 },
      { name: 'Blender Pro', nameAr: 'بليندر برو', desc: '3D creation suite', price: 0.00 }
    ]
  },
  {
    categoryName: 'تحرير الفيديو',
    products: [
      { name: 'Camtasia Studio', nameAr: 'كامتاسيا ستوديو', desc: 'Screen recording and video editing', price: 249.99 },
      { name: 'ScreenFlow', nameAr: 'سكرين فلو', desc: 'Mac screen recording and editing', price: 149.00 },
      { name: 'Vegas Pro', nameAr: 'فيغاس برو', desc: 'Professional video editing', price: 399.00 },
      { name: 'HitFilm Pro', nameAr: 'هيت فيلم برو', desc: 'Video editing with VFX', price: 349.00 }
    ]
  },
  {
    categoryName: 'التصوير الفوتوغرافي',
    products: [
      { name: 'VSCO Membership', nameAr: 'عضوية فيسكو', desc: 'Photo editing and filters', price: 19.99 },
      { name: 'RNI Films', nameAr: 'أر إن آي فيلمز', desc: 'Analog film emulation', price: 199.99 },
      { name: 'Exposure X7', nameAr: 'إكسبوجر إكس 7', desc: 'Creative photo editor', price: 149.00 },
      { name: 'Aurora HDR', nameAr: 'أورورا إتش دي آر', desc: 'HDR photo editing software', price: 99.00 }
    ]
  },
  {
    categoryName: 'تطوير المواقع',
    products: [
      { name: 'Sublime Text', nameAr: 'سبلايم تكست', desc: 'Sophisticated text editor', price: 99.00 },
      { name: 'Visual Studio Code Pro', nameAr: 'فيجوال ستوديو كود برو', desc: 'Advanced code editor', price: 0.00 },
      { name: 'JetBrains All Products', nameAr: 'جيت برينز جميع المنتجات', desc: 'Complete developer toolkit', price: 649.00 },
      { name: 'Adobe Dreamweaver', nameAr: 'أدوبي دريم ويفر', desc: 'Website design and development', price: 22.99 }
    ]
  },
  {
    categoryName: 'إنتاج الصوت',
    products: [
      { name: 'Cubase Pro', nameAr: 'كيوبيس برو', desc: 'Advanced music production', price: 579.00 },
      { name: 'Studio One Professional', nameAr: 'ستوديو ون المهني', desc: 'Complete music production suite', price: 399.95 },
      { name: 'Reason Studios', nameAr: 'ريزن ستوديوز', desc: 'Music making software', price: 399.00 },
      { name: 'Native Instruments Komplete', nameAr: 'نيتف إنسترومنتس كمبليت', desc: 'Complete production bundle', price: 599.00 }
    ]
  },
  {
    categoryName: 'أدوات الإنتاجية',
    products: [
      { name: 'Evernote Premium', nameAr: 'إيفرنوت المميز', desc: 'Note-taking and organization', price: 7.99 },
      { name: 'Todoist Premium', nameAr: 'تودويست المميز', desc: 'Task management and planning', price: 4.00 },
      { name: 'RescueTime Premium', nameAr: 'ريسكو تايم المميز', desc: 'Time tracking and analytics', price: 12.00 },
      { name: 'Focus App', nameAr: 'تطبيق التركيز', desc: 'Productivity and focus tool', price: 8.99 }
    ]
  },
  {
    categoryName: 'التسويق الرقمي',
    products: [
      { name: 'Sprout Social', nameAr: 'سبروت سوشيال', desc: 'Social media management platform', price: 249.00 },
      { name: 'ConvertKit', nameAr: 'كونفرت كت', desc: 'Email marketing for creators', price: 29.00 },
      { name: 'Leadpages', nameAr: 'ليد بيجز', desc: 'Landing page builder', price: 37.00 },
      { name: 'Hotjar', nameAr: 'هوت جار', desc: 'Website heatmaps and analytics', price: 32.00 }
    ]
  },
  {
    categoryName: 'برامج الحماية',
    products: [
      { name: 'ExpressVPN', nameAr: 'إكسبرس في بي إن', desc: 'Fast and secure VPN', price: 12.95 },
      { name: 'Surfshark VPN', nameAr: 'سيرف شارك في بي إن', desc: 'Unlimited devices VPN', price: 2.49 },
      { name: '1Password', nameAr: 'ون باسورد', desc: 'Password manager', price: 2.99 },
      { name: 'Dashlane Premium', nameAr: 'داش لين المميز', desc: 'Password manager and digital wallet', price: 4.99 }
    ]
  }
];

const getRandomDuration = () => {
  const durations = ['1 Month', '3 Months', '6 Months', '1 Year', 'Lifetime'];
  return durations[Math.floor(Math.random() * durations.length)];
};

const getRandomDurationAr = () => {
  const durationsAr = ['شهر واحد', '3 أشهر', '6 أشهر', 'سنة واحدة', 'مدى الحياة'];
  return durationsAr[Math.floor(Math.random() * durationsAr.length)];
};

const getRandomFeatures = () => {
  const features = [
    'Premium Support',
    'Free Updates',
    'Cloud Storage',
    'Multi-device Access',
    'Advanced Features',
    '24/7 Customer Support',
    'Money Back Guarantee',
    'Professional Templates',
    'Priority Support',
    'Exclusive Content',
    'Advanced Analytics',
    'Custom Integrations'
  ];
  
  const selectedFeatures = features
    .sort(() => 0.5 - Math.random())
    .slice(0, Math.floor(Math.random() * 5) + 3);
  
  return selectedFeatures.join(' • ');
};

const getRandomFeaturesAr = () => {
  const featuresAr = [
    'دعم مميز',
    'تحديثات مجانية',
    'تخزين سحابي',
    'وصول متعدد الأجهزة',
    'ميزات متقدمة',
    'دعم العملاء 24/7',
    'ضمان استرداد المال',
    'قوالب احترافية',
    'دعم أولوية',
    'محتوى حصري',
    'تحليلات متقدمة',
    'تكاملات مخصصة'
  ];
  
  const selectedFeatures = featuresAr
    .sort(() => 0.5 - Math.random())
    .slice(0, Math.floor(Math.random() * 5) + 3);
  
  return selectedFeatures.join(' • ');
};

const generateImageUrl = (icon, nameAr) => {
  const colors = ['6366F1', '8B5CF6', 'EC4899', 'EF4444', 'F97316', '22C55E', '06B6D4', '6B7280', 'F59E0B', '10B981'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const encodedName = encodeURIComponent(nameAr.substring(0, 10));
  
  return `https://via.placeholder.com/400x300/${color}/ffffff?text=${icon}+${encodedName}`;
};

async function addMoreProducts() {
  console.log('🌱 Adding more products to marketplace...');

  try {
    // Get existing categories
    const categories = await prisma.marketplaceCategory.findMany();
    const categoryMap = {};
    categories.forEach(cat => {
      categoryMap[cat.nameAr] = { id: cat.id, icon: cat.icon };
    });

    let totalAdded = 0;
    
    for (const categoryData of additionalProducts) {
      const category = categoryMap[categoryData.categoryName];
      if (!category) {
        console.log(`⚠️ Category ${categoryData.categoryName} not found, skipping...`);
        continue;
      }

      console.log(`📦 Adding products for ${categoryData.categoryName}...`);
      
      for (const productTemplate of categoryData.products) {
        const product = {
          name: productTemplate.name,
          nameAr: productTemplate.nameAr,
          description: productTemplate.desc,
          descriptionAr: `${productTemplate.desc} - منتج عالي الجودة مع ضمان الجودة والدعم الفني المتميز`,
          categoryId: category.id,
          price: productTemplate.price,
          originalPrice: Math.random() > 0.5 ? productTemplate.price * (1 + Math.random() * 0.8) : null,
          currency: 'USD',
          duration: getRandomDuration(),
          durationAr: getRandomDurationAr(),
          features: getRandomFeatures(),
          featuresAr: getRandomFeaturesAr(),
          image: generateImageUrl(category.icon, productTemplate.nameAr),
          isActive: true,
          isFeatured: Math.random() > 0.6,
          stockCount: Math.floor(Math.random() * 150) + 5,
          credits: Math.max(1, Math.floor(productTemplate.price / 3)),
          deliveryTime: productTemplate.price === 0 ? 'Free' : 'Instant',
          deliveryTimeAr: productTemplate.price === 0 ? 'مجاني' : 'فوري',
          instructions: productTemplate.price === 0 ? 'Free download available immediately' : 'Download link will be provided after purchase',
          instructionsAr: productTemplate.price === 0 ? 'التحميل المجاني متاح فوراً' : 'سيتم توفير رابط التحميل بعد الشراء',
          sortOrder: Math.floor(Math.random() * 100)
        };
        
        await prisma.marketplaceProduct.create({ data: product });
        totalAdded++;
      }
      
      console.log(`✅ Added ${categoryData.products.length} products for ${categoryData.categoryName}`);
    }

    // Get updated statistics
    const stats = {
      totalProducts: await prisma.marketplaceProduct.count(),
      featuredProducts: await prisma.marketplaceProduct.count({ where: { isFeatured: true } }),
      freeProducts: await prisma.marketplaceProduct.count({ where: { price: 0 } }),
      categories: await prisma.marketplaceCategory.count()
    };

    console.log(`\n🎉 Successfully added ${totalAdded} new products!`);
    console.log(`📊 Updated marketplace statistics:`);
    console.log(`   - Total Categories: ${stats.categories}`);
    console.log(`   - Total Products: ${stats.totalProducts}`);
    console.log(`   - Featured Products: ${stats.featuredProducts}`);
    console.log(`   - Free Products: ${stats.freeProducts}`);

    // Show some sample products
    const sampleProducts = await prisma.marketplaceProduct.findMany({
      take: 8,
      include: { category: true },
      orderBy: { createdAt: 'desc' }
    });

    console.log(`\n🆕 Recently added products:`);
    sampleProducts.forEach(product => {
      const priceText = product.price === 0 ? 'FREE' : `$${product.price}`;
      const featuredText = product.isFeatured ? '⭐' : '';
      console.log(`   ${featuredText} ${product.nameAr} (${product.category.nameAr}) - ${priceText}`);
    });

  } catch (error) {
    console.error('❌ Error adding products:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the script
if (require.main === module) {
  addMoreProducts()
    .then(() => {
      console.log('\n🚀 Marketplace has been enhanced! Visit http://localhost:3000/marketplace to see all products.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Enhancement failed:', error);
      process.exit(1);
    });
}

module.exports = { addMoreProducts };
