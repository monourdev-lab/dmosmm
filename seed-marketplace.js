const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedMarketplace() {
  console.log('🌱 Seeding marketplace data...');
  
  try {
    // First, let's create better categories - using findFirst + create pattern
    const categoriesData = [
      {
        name: 'Design Software',
        nameAr: 'برامج التصميم',
        description: 'Professional design and creative software subscriptions',
        icon: '🎨',
        isActive: true,
        sortOrder: 1
      },
      {
        name: 'Stock Media',
        nameAr: 'وسائط الستوك',
        description: 'Stock photos, videos, and graphics subscriptions',
        icon: '📸',
        isActive: true,
        sortOrder: 2
      },
      {
        name: 'Development Tools',
        nameAr: 'أدوات التطوير',
        description: 'Programming and development tool subscriptions',
        icon: '💻',
        isActive: true,
        sortOrder: 3
      },
      {
        name: 'Business Tools',
        nameAr: 'أدوات الأعمال',
        description: 'Productivity and business software subscriptions',
        icon: '📊',
        isActive: true,
        sortOrder: 4
      }
    ];
    
    const categories = [];
    for (const catData of categoriesData) {
      let category = await prisma.marketplaceCategory.findFirst({
        where: { name: catData.name }
      });
      
      if (!category) {
        category = await prisma.marketplaceCategory.create({
          data: catData
        });
        console.log(`✅ Created category: ${catData.nameAr}`);
      } else {
        console.log(`ℹ️ Category already exists: ${catData.nameAr}`);
      }
      
      categories.push(category);
    }
    
    console.log('✅ Categories created successfully');
    
    // Now let's create products for each category
    const products = [
      // Design Software Products
      {
        name: 'Adobe Creative Cloud',
        nameAr: 'Adobe Creative Cloud',
        description: 'Complete creative suite with Photoshop, Illustrator, After Effects, Premiere Pro and more',
        descriptionAr: 'مجموعة إبداعية شاملة تحتوي على Photoshop و Illustrator و After Effects و Premiere Pro والمزيد',
        categoryName: 'Design Software',
        price: 52.99,
        originalPrice: 79.99,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: 'All CC Apps, 100GB Cloud Storage, Adobe Fonts, Premium Templates',
        featuresAr: 'جميع تطبيقات CC، تخزين سحابي 100 جيجا، خطوط Adobe، قوالب مميزة',
        image: 'https://via.placeholder.com/400x300/FF6B6B/FFFFFF?text=Adobe+CC',
        isActive: true,
        isFeatured: true,
        credits: 100,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        instructions: 'Login credentials will be sent to your email within minutes',
        instructionsAr: 'سيتم إرسال بيانات تسجيل الدخول إلى بريدك الإلكتروني خلال دقائق'
      },
      
      {
        name: 'Canva Pro',
        nameAr: 'Canva Pro',
        description: 'Professional design platform with premium templates and tools',
        descriptionAr: 'منصة تصميم احترافية مع قوالب وأدوات مميزة',
        categoryName: 'Design Software',
        price: 12.99,
        originalPrice: 15.99,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: 'Premium Templates, Brand Kit, Background Remover, Unlimited Storage',
        featuresAr: 'قوالب مميزة، مجموعة العلامة التجارية، إزالة الخلفية، تخزين غير محدود',
        image: 'https://via.placeholder.com/400x300/4ECDC4/FFFFFF?text=Canva+Pro',
        isActive: true,
        isFeatured: false,
        credits: 25,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري'
      },
      
      {
        name: 'Figma Professional',
        nameAr: 'Figma احترافي',
        description: 'Collaborative design tool for UI/UX design teams',
        descriptionAr: 'أداة تصميم تعاونية لفرق تصميم واجهات المستخدم',
        categoryName: 'Design Software',
        price: 12.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: 'Unlimited Projects, Version History, Team Libraries, Dev Mode',
        featuresAr: 'مشاريع غير محدودة، تاريخ الإصدارات، مكتبات الفريق، وضع المطور',
        image: 'https://via.placeholder.com/400x300/9B59B6/FFFFFF?text=Figma+Pro',
        isActive: true,
        isFeatured: false,
        credits: 25
      },
      
      // Stock Media Products
      {
        name: 'Shutterstock Standard',
        nameAr: 'Shutterstock Standard',
        description: 'Access to millions of high-quality stock photos and vectors',
        descriptionAr: 'وصول لملايين الصور والرسوم المتجهة عالية الجودة',
        categoryName: 'Stock Media',
        price: 29.00,
        originalPrice: 39.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: '10 Downloads/Month, Standard License, Images & Vectors',
        featuresAr: '10 تحميلات شهرياً، ترخيص قياسي، صور ورسوم متجهة',
        image: 'https://via.placeholder.com/400x300/E74C3C/FFFFFF?text=Shutterstock',
        isActive: true,
        isFeatured: true,
        credits: 60,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري'
      },
      
      {
        name: 'Adobe Stock',
        nameAr: 'Adobe Stock',
        description: 'Premium stock content integrated with Creative Cloud',
        descriptionAr: 'محتوى ستوك مميز متكامل مع Creative Cloud',
        categoryName: 'Stock Media',
        price: 29.99,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: '10 Standard Assets, Creative Cloud Integration, Premium Content',
        featuresAr: '10 ملفات قياسية، تكامل Creative Cloud، محتوى مميز',
        image: 'https://via.placeholder.com/400x300/3498DB/FFFFFF?text=Adobe+Stock',
        isActive: true,
        isFeatured: false,
        credits: 65
      },
      
      {
        name: 'Envato Elements',
        nameAr: 'Envato Elements',
        description: 'Unlimited downloads of creative assets and templates',
        descriptionAr: 'تحميلات غير محدودة للأصول الإبداعية والقوالب',
        categoryName: 'Stock Media',
        price: 16.50,
        originalPrice: 33.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: 'Unlimited Downloads, Stock Photos, Graphics, Templates, Music',
        featuresAr: 'تحميلات غير محدودة، صور ستوك، رسومات، قوالب، موسيقى',
        image: 'https://via.placeholder.com/400x300/27AE60/FFFFFF?text=Envato',
        isActive: true,
        isFeatured: true,
        credits: 35
      },
      
      // Development Tools Products
      {
        name: 'GitHub Pro',
        nameAr: 'GitHub Pro',
        description: 'Advanced collaboration features for developers',
        descriptionAr: 'ميزات تعاون متقدمة للمطورين',
        categoryName: 'Development Tools',
        price: 4.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: 'Unlimited Private Repos, Advanced Insights, Protected Branches',
        featuresAr: 'مستودعات خاصة غير محدودة، رؤى متقدمة، فروع محمية',
        image: 'https://via.placeholder.com/400x300/34495E/FFFFFF?text=GitHub+Pro',
        isActive: true,
        isFeatured: false,
        credits: 10
      },
      
      {
        name: 'JetBrains All Products',
        nameAr: 'JetBrains جميع المنتجات',
        description: 'Access to all JetBrains IDEs and tools',
        descriptionAr: 'وصول لجميع بيئات التطوير وأدوات JetBrains',
        categoryName: 'Development Tools',
        price: 24.90,
        originalPrice: 49.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: 'All IDEs, IntelliJ IDEA, WebStorm, PyCharm, PhpStorm',
        featuresAr: 'جميع بيئات التطوير، IntelliJ IDEA، WebStorm، PyCharm، PhpStorm',
        image: 'https://via.placeholder.com/400x300/F39C12/FFFFFF?text=JetBrains',
        isActive: true,
        isFeatured: true,
        credits: 50
      },
      
      // Business Tools Products
      {
        name: 'Microsoft 365 Business',
        nameAr: 'Microsoft 365 للأعمال',
        description: 'Complete productivity suite for businesses',
        descriptionAr: 'مجموعة إنتاجية شاملة للأعمال',
        categoryName: 'Business Tools',
        price: 12.50,
        originalPrice: 22.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: 'Word, Excel, PowerPoint, Teams, OneDrive, Exchange',
        featuresAr: 'Word، Excel، PowerPoint، Teams، OneDrive، Exchange',
        image: 'https://via.placeholder.com/400x300/2980B9/FFFFFF?text=Microsoft+365',
        isActive: true,
        isFeatured: true,
        credits: 30
      },
      
      {
        name: 'Notion Pro',
        nameAr: 'Notion Pro',
        description: 'All-in-one workspace for notes, tasks, and collaboration',
        descriptionAr: 'مساحة عمل شاملة للملاحظات والمهام والتعاون',
        categoryName: 'Business Tools',
        price: 8.00,
        originalPrice: 10.00,
        currency: 'USD',
        duration: '1 Month',
        durationAr: 'شهر واحد',
        features: 'Unlimited Blocks, File Uploads, Version History, Guest Access',
        featuresAr: 'كتل غير محدودة، رفع الملفات، تاريخ الإصدارات، وصول الضيوف',
        image: 'https://via.placeholder.com/400x300/8E44AD/FFFFFF?text=Notion+Pro',
        isActive: true,
        isFeatured: false,
        credits: 20
      }
    ];
    
    console.log('📦 Creating products...');
    
    // Create products
    for (const productData of products) {
      const category = categories.find(cat => cat.name === productData.categoryName);
      if (!category) {
        console.log(`❌ Category not found: ${productData.categoryName}`);
        continue;
      }
      
      const { categoryName, ...productDetails } = productData;
      
      await prisma.marketplaceProduct.create({
        data: {
          ...productDetails,
          categoryId: category.id,
          sortOrder: 0
        }
      });
      
      console.log(`✅ Created product: ${productData.nameAr}`);
    }
    
    console.log('🎉 Marketplace seeding completed successfully!');
    
    // Show summary
    const [finalCategories, finalProducts] = await Promise.all([
      prisma.marketplaceCategory.findMany(),
      prisma.marketplaceProduct.findMany({ include: { category: true } })
    ]);
    
    console.log(`\n📊 Final Summary:`);
    console.log(`Categories: ${finalCategories.length}`);
    console.log(`Products: ${finalProducts.length}`);
    console.log(`\n🛒 Featured Products:`);
    finalProducts.filter(p => p.isFeatured).forEach(p => {
      console.log(`  - ${p.nameAr} - $${p.price}`);
    });
    
  } catch (error) {
    console.error('❌ Error seeding marketplace:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedMarketplace();
