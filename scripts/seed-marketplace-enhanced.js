const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function seedMarketplaceEnhanced() {
  try {
    console.log('🌱 Enhanced marketplace seeding started...')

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
      },
      {
        name: 'Office Suites',
        nameAr: 'حزم المكاتب',
        description: 'Productivity and office applications',
        icon: '📊',
        sortOrder: 5
      },
      {
        name: 'Security & VPN',
        nameAr: 'الأمان والشبكات الخاصة',
        description: 'Security, antivirus and VPN services',
        icon: '🔒',
        sortOrder: 6
      },
      {
        name: 'Cloud Storage',
        nameAr: 'التخزين السحابي',
        description: 'Cloud storage and backup services',
        icon: '☁️',
        sortOrder: 7
      },
      {
        name: 'Music & Audio',
        nameAr: 'الموسيقى والصوتيات',
        description: 'Music streaming and audio production tools',
        icon: '🎵',
        sortOrder: 8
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

    // Enhanced product catalog with more variety
    const products = [
      // Adobe Products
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
        name: 'Adobe Photoshop',
        nameAr: 'أدوبي فوتوشوب',
        description: 'Industry-standard photo editing and digital art creation software.',
        descriptionAr: 'برنامج تحرير الصور وإنشاء الفن الرقمي المعياري في الصناعة.',
        categoryId: categories[0].id,
        price: 239.88,
        currency: 'USD',
        duration: '1 Year',
        durationAr: 'سنة واحدة',
        features: JSON.stringify([
          'Professional Photo Editing',
          '100GB Cloud Storage',
          'Mobile & Desktop Access',
          'Premium Templates'
        ]),
        featuresAr: JSON.stringify([
          'تحرير صور احترافي',
          '100 جيجا تخزين سحابي',
          'وصول للجوال والحاسوب',
          'قوالب مميزة'
        ]),
        image: 'https://images.unsplash.com/photo-1586717799252-bd134ad00e26?w=400&h=400&fit=crop&crop=center',
        deliveryTime: '1-6 hours',
        deliveryTimeAr: '1-6 ساعات',
        instructions: 'Login details sent via email within 6 hours.',
        instructionsAr: 'سيتم إرسال بيانات الدخول عبر الإيميل خلال 6 ساعات.',
        sortOrder: 2
      },

      // AI Tools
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
        name: 'Midjourney Pro',
        nameAr: 'ميدجرني برو',
        description: 'AI image generation tool for creating stunning artwork and designs.',
        descriptionAr: 'أداة ذكية لتوليد الصور لإنشاء أعمال فنية وتصاميم مذهلة.',
        categoryId: categories[1].id,
        price: 30.00,
        originalPrice: 40.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: JSON.stringify([
          'Unlimited Image Generation',
          'High-Quality Outputs',
          'Commercial Use',
          'Fast Processing'
        ]),
        featuresAr: JSON.stringify([
          'توليد صور غير محدود',
          'مخرجات عالية الجودة',
          'استخدام تجاري',
          'معالجة سريعة'
        ]),
        image: 'https://images.unsplash.com/photo-1547954575-855750c57bd3?w=400&h=400&fit=crop&crop=center',
        isFeatured: true,
        deliveryTime: '2-4 hours',
        deliveryTimeAr: '2-4 ساعات',
        instructions: 'Discord server invite and account access provided.',
        instructionsAr: 'سيتم توفير دعوة خادم الديسكورد والوصول للحساب.',
        sortOrder: 2
      },

      // Design Tools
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
        sortOrder: 1
      },
      {
        name: 'Sketch Professional',
        nameAr: 'سكيتش احترافي',
        description: 'Vector-based design tool for creating digital products.',
        descriptionAr: 'أداة تصميم قائمة على الرسوميات المتجهة لإنشاء المنتجات الرقمية.',
        categoryId: categories[2].id,
        price: 99.00,
        currency: 'USD',
        duration: '1 Year',
        durationAr: 'سنة واحدة',
        features: JSON.stringify([
          'Vector Editing',
          'Symbol Libraries',
          'Prototyping',
          'Plugin Support'
        ]),
        featuresAr: JSON.stringify([
          'تحرير الرسوميات المتجهة',
          'مكتبات الرموز',
          'النماذج الأولية',
          'دعم الإضافات'
        ]),
        image: 'https://images.unsplash.com/photo-1541462608143-67571c6738dd?w=400&h=400&fit=crop&crop=center',
        deliveryTime: '3-8 hours',
        deliveryTimeAr: '3-8 ساعات',
        instructions: 'Download link and license key provided.',
        instructionsAr: 'سيتم توفير رابط التحميل ومفتاح الترخيص.',
        sortOrder: 2
      },

      // Development Tools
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
      },
      {
        name: 'JetBrains All Products Pack',
        nameAr: 'حزمة جميع منتجات جيت برينز',
        description: 'Complete suite of JetBrains IDEs for all programming languages.',
        descriptionAr: 'حزمة كاملة من بيئات التطوير المتكاملة لجميع لغات البرمجة.',
        categoryId: categories[3].id,
        price: 649.00,
        originalPrice: 799.00,
        currency: 'USD',
        duration: '1 Year',
        durationAr: 'سنة واحدة',
        features: JSON.stringify([
          'All JetBrains IDEs',
          'IntelliJ IDEA Ultimate',
          'WebStorm, PyCharm Pro',
          'Premium Support'
        ]),
        featuresAr: JSON.stringify([
          'جميع بيئات التطوير',
          'إنتيليج أيديا ألتيميت',
          'ويب ستورم، باي تشارم برو',
          'دعم فني مميز'
        ]),
        image: 'https://images.unsplash.com/photo-1629904853893-c2c8981a1dc5?w=400&h=400&fit=crop&crop=center',
        isFeatured: true,
        deliveryTime: '2-8 hours',
        deliveryTimeAr: '2-8 ساعات',
        instructions: 'License keys and download instructions provided.',
        instructionsAr: 'سيتم توفير مفاتيح الترخيص وتعليمات التحميل.',
        sortOrder: 2
      },

      // Office Suites
      {
        name: 'Microsoft Office 365 Business',
        nameAr: 'مايكروسوفت أوفيس 365 بزنس',
        description: 'Complete productivity suite with Word, Excel, PowerPoint, and more.',
        descriptionAr: 'حزمة إنتاجية كاملة مع وورد وإكسل وباوربوينت والمزيد.',
        categoryId: categories[4].id,
        price: 84.00,
        originalPrice: 99.00,
        currency: 'USD',
        duration: '1 Year',
        durationAr: 'سنة واحدة',
        features: JSON.stringify([
          'All Office Apps',
          '1TB OneDrive Storage',
          'Teams Integration',
          'Premium Templates'
        ]),
        featuresAr: JSON.stringify([
          'جميع تطبيقات الأوفيس',
          '1 تيرابايت تخزين وان درايف',
          'تكامل تيمز',
          'قوالب مميزة'
        ]),
        image: 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=400&h=400&fit=crop&crop=center',
        isFeatured: true,
        deliveryTime: '1-4 hours',
        deliveryTimeAr: '1-4 ساعات',
        instructions: 'Account credentials and setup guide provided.',
        instructionsAr: 'سيتم توفير بيانات الحساب ودليل الإعداد.',
        sortOrder: 1
      },

      // Security & VPN
      {
        name: 'NordVPN Premium',
        nameAr: 'نورد في بي إن مميز',
        description: 'Secure VPN service with worldwide servers and advanced security features.',
        descriptionAr: 'خدمة شبكة خاصة آمنة مع خوادم عالمية وميزات أمان متقدمة.',
        categoryId: categories[5].id,
        price: 47.88,
        originalPrice: 71.88,
        currency: 'USD',
        duration: '2 Years',
        durationAr: 'سنتان',
        features: JSON.stringify([
          '5400+ Servers',
          '60+ Countries',
          'No Logs Policy',
          '6 Devices'
        ]),
        featuresAr: JSON.stringify([
          '5400+ خادم',
          '60+ دولة',
          'سياسة عدم التسجيل',
          '6 أجهزة'
        ]),
        image: 'https://images.unsplash.com/photo-1614064641938-3bbee52942c7?w=400&h=400&fit=crop&crop=center',
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        instructions: 'Login credentials sent instantly to your email.',
        instructionsAr: 'سيتم إرسال بيانات الدخول فوراً لبريدك الإلكتروني.',
        sortOrder: 1
      },

      // Cloud Storage
      {
        name: 'Dropbox Professional',
        nameAr: 'دروب بوكس احترافي',
        description: 'Professional cloud storage with advanced sharing and security features.',
        descriptionAr: 'تخزين سحابي احترافي مع ميزات مشاركة وأمان متقدمة.',
        categoryId: categories[6].id,
        price: 199.00,
        currency: 'USD',
        duration: '1 Year',
        durationAr: 'سنة واحدة',
        features: JSON.stringify([
          '3TB Storage',
          'Smart Sync',
          'Advanced Sharing',
          'Version History'
        ]),
        featuresAr: JSON.stringify([
          '3 تيرابايت تخزين',
          'مزامنة ذكية',
          'مشاركة متقدمة',
          'تاريخ الإصدارات'
        ]),
        image: 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=400&h=400&fit=crop&crop=center',
        deliveryTime: '30 minutes',
        deliveryTimeAr: '30 دقيقة',
        instructions: 'Account access provided within 30 minutes.',
        instructionsAr: 'سيتم توفير وصول الحساب خلال 30 دقيقة.',
        sortOrder: 1
      },

      // Music & Audio
      {
        name: 'Spotify Premium Family',
        nameAr: 'سبوتيفاي بريميوم عائلي',
        description: '6 Premium accounts for family members with ad-free music.',
        descriptionAr: '6 حسابات مميزة لأفراد العائلة مع موسيقى خالية من الإعلانات.',
        categoryId: categories[7].id,
        price: 71.88,
        originalPrice: 95.88,
        currency: 'USD',
        duration: '6 Months',
        durationAr: '6 أشهر',
        features: JSON.stringify([
          '6 Accounts',
          'Ad-free Music',
          'Offline Downloads',
          'High Quality Audio'
        ]),
        featuresAr: JSON.stringify([
          '6 حسابات',
          'موسيقى خالية من الإعلانات',
          'تحميلات للاستخدام بدون إنترنت',
          'صوت عالي الجودة'
        ]),
        image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400&h=400&fit=crop&crop=center',
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        instructions: 'Invitation link sent immediately.',
        instructionsAr: 'سيتم إرسال رابط الدعوة فوراً.',
        sortOrder: 1
      }
    ]

    // Create products
    const createdProducts = []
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
      createdProducts.push(product)
    }

    console.log(`✅ Processed ${products.length} products`)

    // Create some fake users for orders (if they don't exist)
    const fakeUsers = [
      {
        name: 'أحمد محمد',
        email: 'ahmed@example.com',
        password: 'password123',
        phone: '+966501234567',
        credits: 50
      },
      {
        name: 'فاطمة علي',
        email: 'fatima@example.com',
        password: 'password123',
        phone: '+966501234568',
        credits: 75
      },
      {
        name: 'محمد سالم',
        email: 'mohammed@example.com',
        password: 'password123',
        phone: '+966501234569',
        credits: 100
      },
      {
        name: 'نور حسن',
        email: 'nour@example.com',
        password: 'password123',
        phone: '+966501234570',
        credits: 25
      }
    ]

    const createdUsers = []
    for (const userData of fakeUsers) {
      let user = await prisma.user.findFirst({
        where: { email: userData.email }
      })
      
      if (!user) {
        user = await prisma.user.create({ data: userData })
        console.log(`➕ Created user: ${userData.name}`)
      } else {
        console.log(`✅ User already exists: ${userData.name}`)
      }
      createdUsers.push(user)
    }

    // Create fake marketplace orders
    const orderStatuses = ['PENDING', 'CONFIRMED', 'PROCESSING', 'DELIVERED', 'CANCELLED']
    const paymentMethods = ['stripe', 'paypal', 'bank_transfer', 'crypto']
    
    const fakeOrders = []
    const now = new Date()
    
    // Generate 25-30 fake orders
    for (let i = 0; i < 28; i++) {
      const user = createdUsers[Math.floor(Math.random() * createdUsers.length)]
      const product = createdProducts[Math.floor(Math.random() * createdProducts.length)]
      const status = orderStatuses[Math.floor(Math.random() * orderStatuses.length)]
      const paymentMethod = paymentMethods[Math.floor(Math.random() * paymentMethods.length)]
      
      // Random date within the last 30 days
      const createdAt = new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      
      const orderData = {
        userId: user.id,
        productId: product.id,
        quantity: Math.random() > 0.8 ? 2 : 1, // 20% chance of quantity 2
        price: product.price,
        totalAmount: product.price * (Math.random() > 0.8 ? 2 : 1),
        currency: product.currency,
        status: status,
        paymentMethod: paymentMethod,
        paymentId: `pi_${Math.random().toString(36).substr(2, 24)}`,
        deliveryDetails: status === 'DELIVERED' ? 'Account credentials sent via email' : null,
        notes: Math.random() > 0.7 ? 'Special delivery instructions provided' : null,
        createdAt: createdAt,
        updatedAt: createdAt,
        deliveredAt: status === 'DELIVERED' ? new Date(createdAt.getTime() + Math.random() * 24 * 60 * 60 * 1000) : null,
        completedAt: ['DELIVERED', 'CONFIRMED'].includes(status) ? new Date(createdAt.getTime() + Math.random() * 12 * 60 * 60 * 1000) : null
      }
      
      fakeOrders.push(orderData)
    }

    // Create the orders
    for (const orderData of fakeOrders) {
      try {
        const order = await prisma.marketplaceOrder.create({ data: orderData })
        console.log(`➕ Created order ${order.id} for ${orderData.totalAmount} ${orderData.currency}`)
      } catch (error) {
        console.log(`⚠️  Skipped duplicate order`)
      }
    }

    console.log(`✅ Created ${fakeOrders.length} fake orders`)
    console.log('🎉 Enhanced marketplace seeding completed!')
    
    // Print summary
    console.log('\n📊 Summary:')
    console.log(`- Categories: ${categories.length}`)
    console.log(`- Products: ${createdProducts.length}`)
    console.log(`- Users: ${createdUsers.length}`)
    console.log(`- Orders: ${fakeOrders.length}`)

  } catch (error) {
    console.error('❌ Error in enhanced marketplace seeding:', error)
    throw error
  }
}

seedMarketplaceEnhanced()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
