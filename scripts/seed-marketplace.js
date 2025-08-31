const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Sample categories data in Arabic and English
const categories = [
  {
    name: 'Design Software',
    nameAr: 'برامج التصميم',
    description: 'Professional design software and tools',
    icon: '🎨',
    sortOrder: 1
  },
  {
    name: 'Video Editing',
    nameAr: 'تحرير الفيديو',
    description: 'Video editing software and plugins',
    icon: '🎬',
    sortOrder: 2
  },
  {
    name: 'Photography',
    nameAr: 'التصوير الفوتوغرافي',
    description: 'Photography tools and presets',
    icon: '📸',
    sortOrder: 3
  },
  {
    name: 'Web Development',
    nameAr: 'تطوير المواقع',
    description: 'Web development tools and resources',
    icon: '💻',
    sortOrder: 4
  },
  {
    name: 'Audio Production',
    nameAr: 'إنتاج الصوت',
    description: 'Audio editing and production software',
    icon: '🎵',
    sortOrder: 5
  },
  {
    name: 'Productivity Tools',
    nameAr: 'أدوات الإنتاجية',
    description: 'Productivity and business software',
    icon: '⚡',
    sortOrder: 6
  },
  {
    name: 'Digital Marketing',
    nameAr: 'التسويق الرقمي',
    description: 'Digital marketing tools and resources',
    icon: '📈',
    sortOrder: 7
  },
  {
    name: 'Security Software',
    nameAr: 'برامج الحماية',
    description: 'Security and privacy software',
    icon: '🔐',
    sortOrder: 8
  }
];

// Sample products data
const generateProducts = (categoryId, categoryNameAr, categoryIcon) => {
  const productTemplates = {
    'برامج التصميم': [
      { name: 'Adobe Creative Suite', nameAr: 'حزمة أدوبي الإبداعية', desc: 'Complete creative suite for professionals', price: 52.99 },
      { name: 'Figma Pro', nameAr: 'فيغما برو', desc: 'Professional UI/UX design tool', price: 12.00 },
      { name: 'Sketch Premium', nameAr: 'سكيتش المتميز', desc: 'Advanced design tool for Mac', price: 9.00 },
      { name: 'Canva Pro', nameAr: 'كانفا برو', desc: 'Professional design platform', price: 12.99 },
      { name: 'Affinity Designer', nameAr: 'أفينيتي ديزاينر', desc: 'Professional graphic design software', price: 54.99 }
    ],
    'تحرير الفيديو': [
      { name: 'Final Cut Pro', nameAr: 'فاينال كت برو', desc: 'Professional video editing suite', price: 299.99 },
      { name: 'Adobe Premiere Pro', nameAr: 'أدوبي بريمير برو', desc: 'Industry standard video editor', price: 20.99 },
      { name: 'DaVinci Resolve', nameAr: 'دافينشي ريزولف', desc: 'Professional video editing and color correction', price: 295.00 },
      { name: 'Filmora Pro', nameAr: 'فيلمورا برو', desc: 'Easy-to-use video editing software', price: 79.99 },
      { name: 'After Effects', nameAr: 'أفتر إفكتس', desc: 'Motion graphics and visual effects', price: 22.99 }
    ],
    'التصوير الفوتوغرافي': [
      { name: 'Lightroom Presets Pack', nameAr: 'حزمة قوالب لايت روم', desc: 'Professional photo presets collection', price: 29.99 },
      { name: 'Photoshop Actions', nameAr: 'إجراءات فوتوشوب', desc: 'Time-saving Photoshop actions', price: 19.99 },
      { name: 'Capture One', nameAr: 'كابتشر ون', desc: 'Professional RAW photo editor', price: 299.00 },
      { name: 'Luminar Neo', nameAr: 'لومينار نيو', desc: 'AI-powered photo editing software', price: 79.00 },
      { name: 'ON1 Photo RAW', nameAr: 'أون ون فوتو رو', desc: 'Complete photo editing suite', price: 99.99 }
    ],
    'تطوير المواقع': [
      { name: 'WebStorm IDE', nameAr: 'ويب ستورم بيئة التطوير', desc: 'Smart JavaScript IDE', price: 129.00 },
      { name: 'Bootstrap Studio', nameAr: 'بوتستراب ستوديو', desc: 'Responsive web design tool', price: 60.00 },
      { name: 'WordPress Premium', nameAr: 'وردبريس المميز', desc: 'Premium WordPress hosting and tools', price: 25.00 },
      { name: 'Elementor Pro', nameAr: 'إليمينتور برو', desc: 'Advanced WordPress page builder', price: 49.00 },
      { name: 'GitHub Copilot', nameAr: 'جيت هاب كوبايلوت', desc: 'AI-powered code completion', price: 10.00 }
    ],
    'إنتاج الصوت': [
      { name: 'Logic Pro X', nameAr: 'لوجيك برو إكس', desc: 'Professional music production suite', price: 199.99 },
      { name: 'Pro Tools', nameAr: 'برو تولز', desc: 'Industry standard audio editing', price: 29.99 },
      { name: 'Ableton Live', nameAr: 'أبلتون لايف', desc: 'Music production and performance software', price: 449.00 },
      { name: 'FL Studio', nameAr: 'إف إل ستوديو', desc: 'Digital audio workstation', price: 199.00 },
      { name: 'Reaper', nameAr: 'ريبر', desc: 'Affordable professional DAW', price: 60.00 }
    ],
    'أدوات الإنتاجية': [
      { name: 'Notion Pro', nameAr: 'نوشن برو', desc: 'All-in-one workspace', price: 8.00 },
      { name: 'Microsoft Office', nameAr: 'مايكروسوفت أوفيس', desc: 'Complete office suite', price: 99.99 },
      { name: 'Slack Premium', nameAr: 'سلاك المميز', desc: 'Team communication platform', price: 6.67 },
      { name: 'Trello Business', nameAr: 'تريلو للأعمال', desc: 'Project management tool', price: 10.00 },
      { name: 'Zoom Pro', nameAr: 'زوم برو', desc: 'Professional video conferencing', price: 14.99 }
    ],
    'التسويق الرقمي': [
      { name: 'SEMrush Pro', nameAr: 'سيم رش برو', desc: 'SEO and marketing analytics', price: 119.95 },
      { name: 'Mailchimp Premium', nameAr: 'مايل تشيمب المميز', desc: 'Email marketing automation', price: 299.00 },
      { name: 'Hootsuite Professional', nameAr: 'هوت سوت المهني', desc: 'Social media management', price: 49.00 },
      { name: 'Ahrefs Standard', nameAr: 'أهريفس القياسي', desc: 'SEO toolset', price: 99.00 },
      { name: 'Buffer Pro', nameAr: 'بوفر برو', desc: 'Social media scheduling', price: 15.00 }
    ],
    'برامج الحماية': [
      { name: 'Norton 360 Deluxe', nameAr: 'نورتون 360 ديلوكس', desc: 'Complete security suite', price: 49.99 },
      { name: 'Kaspersky Total Security', nameAr: 'كاسبرسكي الحماية الشاملة', desc: 'Advanced antivirus protection', price: 39.99 },
      { name: 'Malwarebytes Premium', nameAr: 'مالوير بايتس المميز', desc: 'Anti-malware protection', price: 39.99 },
      { name: 'NordVPN', nameAr: 'نورد في بي إن', desc: 'Secure VPN service', price: 11.95 },
      { name: 'Bitdefender Total Security', nameAr: 'بيت ديفيندر الحماية الشاملة', desc: 'Complete cybersecurity solution', price: 44.99 }
    ]
  };

  const templates = productTemplates[categoryNameAr] || [];
  
  return templates.map((template, index) => ({
    name: template.name,
    nameAr: template.nameAr,
    description: template.desc,
    descriptionAr: `${template.desc} - منتج عالي الجودة مع ضمان الجودة والدعم الفني`,
    categoryId: categoryId,
    price: template.price,
    originalPrice: Math.random() > 0.6 ? template.price * (1 + Math.random() * 0.5) : null,
    currency: 'USD',
    duration: getRandomDuration(),
    durationAr: getRandomDurationAr(),
    features: getRandomFeatures(),
    featuresAr: getRandomFeaturesAr(),
    image: generateImageUrl(categoryIcon, template.nameAr),
    isActive: true,
    isFeatured: Math.random() > 0.7,
    stockCount: Math.floor(Math.random() * 100) + 10,
    credits: Math.floor(template.price / 5) + 1,
    deliveryTime: 'Instant',
    deliveryTimeAr: 'فوري',
    instructions: 'Download link will be provided after purchase',
    instructionsAr: 'سيتم توفير رابط التحميل بعد الشراء',
    sortOrder: index
  }));
};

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
    'Professional Templates'
  ];
  
  const selectedFeatures = features
    .sort(() => 0.5 - Math.random())
    .slice(0, Math.floor(Math.random() * 4) + 3);
  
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
    'قوالب احترافية'
  ];
  
  const selectedFeatures = featuresAr
    .sort(() => 0.5 - Math.random())
    .slice(0, Math.floor(Math.random() * 4) + 3);
  
  return selectedFeatures.join(' • ');
};

const generateImageUrl = (icon, nameAr) => {
  // Generate a placeholder image URL based on the category icon and product name
  const colors = ['4F46E5', '7C3AED', 'DB2777', 'DC2626', 'EA580C', '16A34A', '0891B2', '64748B'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const encodedName = encodeURIComponent(nameAr);
  
  return `https://via.placeholder.com/400x300/${color}/ffffff?text=${icon}+${encodedName}`;
};

async function seedMarketplace() {
  console.log('🌱 Starting marketplace seeding...');

  try {
    // Clear existing marketplace data
    console.log('🧹 Cleaning existing marketplace data...');
    await prisma.marketplaceProduct.deleteMany({});
    await prisma.marketplaceCategory.deleteMany({});

    // Create categories
    console.log('📁 Creating categories...');
    const createdCategories = [];
    
    for (const category of categories) {
      const createdCategory = await prisma.marketplaceCategory.create({
        data: category
      });
      createdCategories.push(createdCategory);
      console.log(`✅ Created category: ${createdCategory.nameAr}`);
    }

    // Create products for each category
    console.log('📦 Creating products...');
    let totalProducts = 0;
    
    for (const category of createdCategories) {
      const products = generateProducts(category.id, category.nameAr, category.icon);
      
      for (const product of products) {
        await prisma.marketplaceProduct.create({
          data: product
        });
        totalProducts++;
      }
      
      console.log(`✅ Created ${products.length} products for ${category.nameAr}`);
    }

    console.log(`🎉 Marketplace seeding completed!`);
    console.log(`📊 Summary:`);
    console.log(`   - Categories: ${createdCategories.length}`);
    console.log(`   - Products: ${totalProducts}`);
    console.log(`   - Featured products: ${await prisma.marketplaceProduct.count({ where: { isFeatured: true } })}`);

    // Display some sample data
    const sampleProducts = await prisma.marketplaceProduct.findMany({
      take: 5,
      include: {
        category: true
      },
      orderBy: {
        price: 'desc'
      }
    });

    console.log(`\n💎 Sample products (highest priced):`);
    sampleProducts.forEach(product => {
      console.log(`   - ${product.nameAr} (${product.category.nameAr}) - $${product.price}`);
    });

  } catch (error) {
    console.error('❌ Error seeding marketplace:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seeder
if (require.main === module) {
  seedMarketplace()
    .then(() => {
      console.log('\n🚀 Marketplace is ready! Visit http://localhost:3000/marketplace to see your products.');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedMarketplace };
