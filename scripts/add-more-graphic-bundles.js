const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🎨 إضافة المزيد من الحزم والمنتجات الجرافيكية المتخصصة...');

  try {
    // البحث عن الفئات الموجودة
    const categories = await prisma.marketplaceCategory.findMany();
    const categoryMap = {};
    categories.forEach(cat => {
      categoryMap[cat.nameAr] = cat.id;
    });

    // إضافة فئة جديدة للمناسبات
    let occasionsCategory = await prisma.marketplaceCategory.findFirst({
      where: { nameAr: 'مناسبات وأعياد' }
    });
    
    if (!occasionsCategory) {
      occasionsCategory = await prisma.marketplaceCategory.create({
        data: {
          name: 'Occasions & Celebrations',
          nameAr: 'مناسبات وأعياد',
          description: 'Graphics and templates for special occasions and celebrations',
          icon: '🎉',
          sortOrder: 5
        }
      });
      console.log(`✅ تم إنشاء فئة: مناسبات وأعياد`);
    } else {
      console.log(`📋 فئة موجودة بالفعل: مناسبات وأعياد`);
    }
    categoryMap['مناسبات وأعياد'] = occasionsCategory.id;

    // المنتجات الجديدة
    const newProducts = [
      // حزم المناسبات
      {
        name: 'Eid Al-Fitr Graphics Bundle - 250 Designs',
        nameAr: 'حزمة جرافيك عيد الفطر - 250 تصميم احترافي',
        description: 'Complete Eid Al-Fitr celebration graphics including greetings, social posts, and decorative elements',
        descriptionAr: 'مجموعة شاملة من جرافيك عيد الفطر تشمل التهاني، منشورات السوشيال ميديا، والعناصر الزخرفية',
        categoryId: categoryMap['مناسبات وأعياد'],
        price: 44.99,
        originalPrice: 134.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'PSD/AI files, Multiple formats, Print ready, Social media optimized',
        featuresAr: 'ملفات PSD/AI، تنسيقات متعددة، جاهز للطباعة، محسن للسوشيال ميديا',
        image: 'https://images.unsplash.com/photo-1560707303-4e980ce876ad?w=400',
        isFeatured: true,
        credits: 14,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        instructions: 'Download links will be sent to your email immediately after purchase',
        instructionsAr: 'ستُرسل روابط التحميل إلى بريدك الإلكتروني فور الشراء',
        sortOrder: 9
      },
      {
        name: 'Arabic Wedding Templates - 180 Designs',
        nameAr: 'قوالب الأفراح العربية - 180 تصميم',
        description: 'Elegant Arabic wedding invitation templates, decorations, and ceremony graphics',
        descriptionAr: 'قوالب دعوات الأفراح العربية الأنيقة، الزخارف، وجرافيك الحفلات',
        categoryId: categoryMap['مناسبات وأعياد'],
        price: 54.99,
        originalPrice: 164.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'Editable templates, Multiple languages, Luxury designs, Print quality',
        featuresAr: 'قوالب قابلة للتعديل، لغات متعددة، تصاميم فاخرة، جودة طباعة',
        image: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400',
        isFeatured: true,
        credits: 17,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 10
      },
      {
        name: 'Professional Logo Templates Arabic',
        nameAr: 'قوالب شعارات احترافية عربية - 120 شعار',
        description: 'Professional Arabic logo templates for businesses, suitable for various industries',
        descriptionAr: 'قوالب شعارات عربية احترافية للأعمال، مناسبة لمختلف الصناعات',
        categoryId: categoryMap['حزم الجرافيك'],
        price: 39.99,
        originalPrice: 119.99,
        duration: 'Lifetime License',
        durationAr: 'ترخيص مدى الحياة',
        features: 'Vector AI/EPS files, Scalable design, Commercial license, Color variations',
        featuresAr: 'ملفات متجهة AI/EPS، تصميم قابل للتغيير، ترخيص تجاري، تنويعات ألوان',
        image: 'https://images.unsplash.com/photo-1634942537034-2531766767d1?w=400',
        isFeatured: false,
        credits: 12,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 11
      },
      {
        name: 'Arabic Calligraphy Masterpack - 400 Pieces',
        nameAr: 'مجموعة الخط العربي الفاخرة - 400 قطعة',
        description: 'Exclusive collection of Arabic calligraphy from master calligraphers, various styles included',
        descriptionAr: 'مجموعة حصرية من الخط العربي من كبار الخطاطين، تشمل أساليب متنوعة',
        categoryId: categoryMap['الخطوط العربية'],
        price: 69.99,
        originalPrice: 209.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'High-res PNG/SVG, Multiple calligraphy styles, Commercial use, Master crafted',
        featuresAr: 'PNG/SVG عالي الدقة، أساليب خط متعددة، استخدام تجاري، صناعة خبيرة',
        image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
        isFeatured: true,
        credits: 21,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 12
      },
      {
        name: 'Corporate Identity Arabic Bundle',
        nameAr: 'حزمة الهوية المؤسسية العربية - مجموعة شاملة',
        description: 'Complete corporate identity package including letterheads, business cards, presentations',
        descriptionAr: 'حزمة هوية مؤسسية متكاملة تشمل أوراق رسمية، بطاقات أعمال، عروض تقديمية',
        categoryId: categoryMap['حزم الجرافيك'],
        price: 64.99,
        originalPrice: 194.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'Complete branding package, Multiple file formats, Professional designs, Easy to customize',
        featuresAr: 'حزمة علامة تجارية متكاملة، تنسيقات ملفات متعددة، تصاميم احترافية، سهل التخصيص',
        image: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=400',
        isFeatured: false,
        credits: 20,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 13
      },
      {
        name: 'Islamic Art Patterns Collection',
        nameAr: 'مجموعة الفن الإسلامي والزخارف - 300 نمط',
        description: 'Traditional Islamic art patterns and decorative elements for modern design projects',
        descriptionAr: 'أنماط الفن الإسلامي التقليدي والعناصر الزخرفية للمشاريع التصميمية الحديثة',
        categoryId: categoryMap['جرافيك إسلامي'],
        price: 49.99,
        originalPrice: 149.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'Traditional patterns, Vector format, Seamless designs, Cultural authenticity',
        featuresAr: 'أنماط تقليدية، تنسيق متجه، تصاميم متسلسلة، أصالة ثقافية',
        image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400',
        isFeatured: false,
        credits: 15,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 14
      },
      {
        name: 'Arabic Menu Design Templates',
        nameAr: 'قوالب تصميم المنيو العربي - 80 قالب',
        description: 'Professional Arabic restaurant menu templates for cafes, restaurants, and food businesses',
        descriptionAr: 'قوالب منيو المطاعم العربية الاحترافية للمقاهي، المطاعم، وأعمال الطعام',
        categoryId: categoryMap['حزم الجرافيك'],
        price: 34.99,
        originalPrice: 104.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'Restaurant-ready designs, Editable text, Multiple layouts, Food photography spaces',
        featuresAr: 'تصاميم جاهزة للمطاعم، نص قابل للتعديل، تخطيطات متعددة، مساحات تصوير الطعام',
        image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400',
        isFeatured: false,
        credits: 11,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 15
      },
      {
        name: 'Arabic Book Cover Templates',
        nameAr: 'قوالب أغلفة الكتب العربية - 60 تصميم',
        description: 'Professional Arabic book cover templates for novels, educational books, and publications',
        descriptionAr: 'قوالب أغلفة الكتب العربية الاحترافية للروايات، الكتب التعليمية، والمنشورات',
        categoryId: categoryMap['حزم الجرافيك'],
        price: 29.99,
        originalPrice: 89.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'Publisher-ready templates, Multiple genres, Print specifications, Typography focused',
        featuresAr: 'قوالب جاهزة للناشرين، أنواع متعددة، مواصفات الطباعة، تركيز على الطباعة',
        image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400',
        isFeatured: false,
        credits: 9,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 16
      }
    ];

    // إضافة المنتجات الجديدة
    let addedCount = 0;
    for (const product of newProducts) {
      const existingProduct = await prisma.marketplaceProduct.findFirst({
        where: { nameAr: product.nameAr }
      });

      if (!existingProduct) {
        await prisma.marketplaceProduct.create({
          data: product
        });
        addedCount++;
        console.log(`✅ تم إضافة منتج: ${product.nameAr}`);
      } else {
        console.log(`📋 منتج موجود بالفعل: ${product.nameAr}`);
      }
    }

    console.log(`\n🎉 تم إضافة ${addedCount} منتج جديد من أصل ${newProducts.length} منتج.`);

    // تحديث إحصائيات عامة
    const totalProducts = await prisma.marketplaceProduct.count({
      where: { isActive: true }
    });
    
    const featuredProducts = await prisma.marketplaceProduct.count({
      where: { isActive: true, isFeatured: true }
    });

    console.log(`\n📊 الإحصائيات العامة:`);
    console.log(`   إجمالي المنتجات: ${totalProducts}`);
    console.log(`   المنتجات المميزة: ${featuredProducts}`);

    // إحصائيات المنتجات الجرافيكية فقط
    const graphicCategories = await prisma.marketplaceCategory.findMany({
      where: {
        nameAr: {
          in: ['حزم الجرافيك', 'جرافيك إسلامي', 'الخطوط العربية', 'مكتبة الصور', 'مناسبات وأعياد']
        }
      }
    });

    console.log(`\n🎨 إحصائيات المنتجات الجرافيكية:`);
    for (const category of graphicCategories) {
      const count = await prisma.marketplaceProduct.count({
        where: { 
          categoryId: category.id,
          isActive: true 
        }
      });
      console.log(`   ${category.nameAr}: ${count} منتج`);
    }

  } catch (error) {
    console.error('❌ خطأ في إضافة المنتجات:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
