const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function seedMarketplace() {
  try {
    console.log('🌱 Seeding marketplace data...')

    // Create categories
    const categoryData = [
      {
        name: 'Adobe Products',
        nameAr: 'منتجات أدوبي',
        description: 'Professional creative software from Adobe',
        icon: '🎨',
        sortOrder: 1
      },
      {
        name: 'AI Tools',
        nameAr: 'أدوات الذكاء الاصطناعي',
        description: 'Advanced AI-powered tools and platforms',
        icon: '🤖',
        sortOrder: 2
      },
      {
        name: 'Design Tools',
        nameAr: 'أدوات التصميم',
        description: 'Professional design and prototyping tools',
        icon: '🛠️',
        sortOrder: 3
      },
      {
        name: 'Development Tools',
        nameAr: 'أدوات التطوير',
        description: 'Developer tools and IDEs',
        icon: '💻',
        sortOrder: 4
      }
    ]

    const categories = []
    for (const data of categoryData) {
      let category = await prisma.marketplaceCategory.findFirst({
        where: { name: data.name }
      })
      
      if (!category) {
        category = await prisma.marketplaceCategory.create({ data })
        console.log(`➕ Created category: ${data.name}`)
      } else {
        console.log(`✅ Category already exists: ${data.name}`)
      }
      
      categories.push(category)
    }

    console.log(`✅ Created ${categories.length} categories`)

    // Create products
    const products = [
      {
        name: 'Adobe Creative Cloud All Apps',
        nameAr: 'أدوبي كريتيف كلاود - جميع التطبيقات',
        description: 'Access to all Adobe Creative Cloud applications including Photoshop, Illustrator, After Effects, Premiere Pro, and more.',
        descriptionAr: 'الوصول إلى جميع تطبيقات أدوبي كريتيف كلاود بما في ذلك فوتوشوب وإلستريتر وأفتر إفكتس وبريمير برو والمزيد.',
        categoryId: categories[0].id,
        price: 299.99,
        originalPrice: 359.99,
        currency: 'USD',
        duration: '1 Year',
        durationAr: 'سنة واحدة',
        features: JSON.stringify([
          'All Creative Cloud Apps',
          '100GB Cloud Storage',
          'Adobe Fonts',
          'Premium Support'
        ]),
        featuresAr: JSON.stringify([
          'جميع تطبيقات كريتيف كلاود',
          '100 جيجا تخزين سحابي',
          'خطوط أدوبي',
          'دعم فني مميز'
        ]),
        image: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=400&fit=crop&crop=center',
        isFeatured: true,
        deliveryTime: '1-24 hours',
        deliveryTimeAr: '1-24 ساعة',
        instructions: 'Account credentials will be provided via email after purchase.',
        instructionsAr: 'سيتم توفير بيانات الحساب عبر البريد الإلكتروني بعد الشراء.',
        sortOrder: 1
      },
      {
        name: 'ChatGPT Plus',
        nameAr: 'تشات جي بي تي بلس',
        description: 'Enhanced ChatGPT experience with GPT-4, faster response times, and priority access.',
        descriptionAr: 'تجربة محسنة لتشات جي بي تي مع GPT-4 وأوقات استجابة أسرع ووصول أولوي.',
        categoryId: categories[1].id,
        price: 20.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: JSON.stringify([
          'GPT-4 Access',
          'Faster Response Times',
          'Priority Access',
          'Plugin Access'
        ]),
        featuresAr: JSON.stringify([
          'الوصول إلى GPT-4',
          'أوقات استجابة أسرع',
          'وصول أولوي',
          'الوصول إلى الإضافات'
        ]),
        image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=400&fit=crop&crop=center',
        isFeatured: true,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        instructions: 'Login credentials will be sent to your email immediately.',
        instructionsAr: 'سيتم إرسال بيانات تسجيل الدخول إلى بريدك الإلكتروني فوراً.',
        sortOrder: 1
      },
      {
        name: 'Figma Professional',
        nameAr: 'فيجما احترافي',
        description: 'Professional design tool for UI/UX design, prototyping, and collaboration.',
        descriptionAr: 'أداة تصميم احترافية لتصميم واجهة المستخدم والنماذج الأولية والتعاون.',
        categoryId: categories[2].id,
        price: 144.00,
        originalPrice: 180.00,
        currency: 'USD',
        duration: '1 Year',
        durationAr: 'سنة واحدة',
        features: JSON.stringify([
          'Unlimited Projects',
          'Version History',
          'Team Collaboration',
          'Advanced Prototyping'
        ]),
        featuresAr: JSON.stringify([
          'مشاريع غير محدودة',
          'تاريخ الإصدارات',
          'تعاون الفريق',
          'النماذج الأولية المتقدمة'
        ]),
        image: 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400&h=400&fit=crop&crop=center',
        deliveryTime: '2-6 hours',
        deliveryTimeAr: '2-6 ساعات',
        instructions: 'Account access will be provided within 6 hours.',
        instructionsAr: 'سيتم توفير الوصول للحساب خلال 6 ساعات.',
        sortOrder: 2
      },
      {
        name: 'GitHub Copilot',
        nameAr: 'جيت هب كوبايلوت',
        description: 'AI-powered code completion and programming assistant.',
        descriptionAr: 'مساعد برمجة وإكمال كود مدعوم بالذكاء الاصطناعي.',
        categoryId: categories[3].id,
        price: 120.00,
        currency: 'USD',
        duration: '1 Year',
        durationAr: 'سنة واحدة',
        features: JSON.stringify([
          'AI Code Suggestions',
          'Multiple Language Support',
          'IDE Integration',
          'Context-Aware Coding'
        ]),
        featuresAr: JSON.stringify([
          'اقتراحات كود بالذكاء الاصطناعي',
          'دعم لغات متعددة',
          'تكامل مع بيئات التطوير',
          'برمجة واعية للسياق'
        ]),
        image: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?w=400&h=400&fit=crop&crop=center',
        deliveryTime: '1-4 hours',
        deliveryTimeAr: '1-4 ساعات',
        instructions: 'GitHub account integration details will be provided.',
        instructionsAr: 'سيتم توفير تفاصيل تكامل حساب جيت هب.',
        sortOrder: 1
      }
    ]

    for (const productData of products) {
      let product = await prisma.marketplaceProduct.findFirst({
        where: { name: productData.name }
      })
      
      if (!product) {
        product = await prisma.marketplaceProduct.create({ data: productData })
        console.log(`➕ Created product: ${productData.name}`)
      } else {
        console.log(`✅ Product already exists: ${productData.name}`)
      }
    }

    console.log(`✅ Processed ${products.length} products`)
    console.log('🎉 Marketplace seeding completed!')

  } catch (error) {
    console.error('❌ Error seeding marketplace:', error)
    throw error
  }
}

seedMarketplace()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
