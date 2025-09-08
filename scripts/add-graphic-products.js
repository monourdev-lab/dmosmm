const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('🚀 إضافة منتجات الجرافيك والحزم المتخصصة...');

  try {
    // إنشاء فئات جديدة
    const categories = [
      {
        name: 'Graphic Bundles',
        nameAr: 'حزم الجرافيك',
        description: 'Curated graphic bundles for specific themes and occasions',
        icon: '📦',
        sortOrder: 1
      },
      {
        name: 'Islamic Graphics',
        nameAr: 'جرافيك إسلامي',
        description: 'Islamic themed graphics, calligraphy and illustrations',
        icon: '🕌',
        sortOrder: 2
      },
      {
        name: 'Arabic Typography',
        nameAr: 'الخطوط العربية',
        description: 'Arabic fonts and calligraphy collections',
        icon: '✍️',
        sortOrder: 3
      },
      {
        name: 'Photography Stock',
        nameAr: 'مكتبة الصور',
        description: 'Professional stock photography collections',
        icon: '📸',
        sortOrder: 4
      }
    ];

    // إنشاء الفئات
    const createdCategories = {};
    for (const category of categories) {
      const existingCategory = await prisma.marketplaceCategory.findFirst({
        where: { nameAr: category.nameAr }
      });

      if (!existingCategory) {
        const created = await prisma.marketplaceCategory.create({
          data: category
        });
        createdCategories[category.nameAr] = created.id;
        console.log(`✅ تم إنشاء فئة: ${category.nameAr}`);
      } else {
        createdCategories[category.nameAr] = existingCategory.id;
        console.log(`📋 فئة موجودة بالفعل: ${category.nameAr}`);
      }
    }

    // المنتجات والحزم
    const products = [
      // حزم متخصصة
      {
        name: 'Friday Calligraphy Bundle - 500 Designs',
        nameAr: 'حزمة مخطوطات يوم الجمعة - 500 مخطوطة من شترستوك',
        description: 'Professional collection of Friday Islamic calligraphy designs from Shutterstock premium collection',
        descriptionAr: 'مجموعة احترافية من مخطوطات الجمعة الإسلامية من مجموعة شترستوك المميزة',
        categoryId: createdCategories['حزم الجرافيك'],
        price: 49.99,
        originalPrice: 149.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'High-resolution PNG/SVG files, Commercial license, Print-ready quality, Instant download',
        featuresAr: 'ملفات عالية الدقة PNG/SVG، ترخيص تجاري، جودة جاهزة للطباعة، تحميل فوري',
        image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400',
        isFeatured: true,
        credits: 15,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        instructions: 'After purchase, you will receive download links via email within 5 minutes',
        instructionsAr: 'بعد الشراء، ستتلقى روابط التحميل عبر البريد الإلكتروني خلال 5 دقائق',
        sortOrder: 1
      },
      {
        name: 'Kaaba Images Collection - 1000 Photos',
        nameAr: 'حزمة صور الكعبة - 1000 صورة من شترستوك',
        description: 'Stunning collection of Kaaba and Mecca photography from Shutterstock professional photographers',
        descriptionAr: 'مجموعة مذهلة من صور الكعبة ومكة المكرمة من مصورين محترفين في شترستوك',
        categoryId: createdCategories['مكتبة الصور'],
        price: 79.99,
        originalPrice: 299.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: '4K Ultra HD quality, Commercial license, Various angles and seasons, Professional editing',
        featuresAr: 'جودة 4K فائقة الوضوح، ترخيص تجاري، زوايا ومواسم متنوعة، تحرير احترافي',
        image: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?w=400',
        isFeatured: true,
        credits: 25,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        instructions: 'Download archive will be available immediately after payment confirmation',
        instructionsAr: 'ستكون أرشيف التحميل متاحة فور تأكيد الدفع',
        sortOrder: 2
      },
      {
        name: 'Ramadan Graphics Bundle - 300 Designs',
        nameAr: 'حزمة جرافيك رمضان - 300 تصميم احترافي',
        description: 'Complete Ramadan graphics collection including banners, social media posts, and illustrations',
        descriptionAr: 'مجموعة كاملة من جرافيك رمضان تشمل بانرات، منشورات وسائل التواصل، ورسوم توضيحية',
        categoryId: createdCategories['جرافيك إسلامي'],
        price: 39.99,
        originalPrice: 119.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'Editable PSD files, Multiple formats, Social media ready, Print quality',
        featuresAr: 'ملفات PSD قابلة للتعديل، تنسيقات متعددة، جاهز لوسائل التواصل، جودة طباعة',
        image: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?w=400',
        isFeatured: true,
        credits: 12,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 3
      },
      {
        name: 'Premium Arabic Fonts Collection',
        nameAr: 'مجموعة الخطوط العربية المميزة - 50 خط',
        description: '50 premium Arabic fonts including modern and traditional calligraphy styles',
        descriptionAr: '50 خط عربي مميز يشمل أساليب الخط الحديثة والتقليدية',
        categoryId: createdCategories['الخطوط العربية'],
        price: 29.99,
        originalPrice: 89.99,
        duration: 'Lifetime License',
        durationAr: 'ترخيص مدى الحياة',
        features: 'OTF/TTF formats, Commercial license, Unicode support, Web font ready',
        featuresAr: 'تنسيقات OTF/TTF، ترخيص تجاري، دعم Unicode، جاهز للويب',
        image: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?w=400',
        isFeatured: false,
        credits: 10,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 4
      },
      {
        name: 'Islamic Patterns Vector Bundle',
        nameAr: 'حزمة الأنماط الإسلامية المتجهة - 200 نمط',
        description: 'Geometric Islamic patterns in vector format, perfect for architectural and design projects',
        descriptionAr: 'أنماط إسلامية هندسية بصيغة متجهة، مثالية للمشاريع المعمارية والتصميمية',
        categoryId: createdCategories['جرافيك إسلامي'],
        price: 34.99,
        originalPrice: 99.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'SVG/AI/EPS formats, Scalable vectors, Seamless patterns, Commercial use',
        featuresAr: 'تنسيقات SVG/AI/EPS، متجهات قابلة للتغيير، أنماط متسلسلة، استخدام تجاري',
        image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400',
        isFeatured: false,
        credits: 11,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 5
      },
      {
        name: 'Business Card Templates Arabic',
        nameAr: 'قوالب بطاقات أعمال عربية - 100 تصميم',
        description: 'Professional Arabic business card templates with modern and elegant designs',
        descriptionAr: 'قوالب بطاقات أعمال عربية احترافية بتصاميم حديثة وأنيقة',
        categoryId: createdCategories['حزم الجرافيك'],
        price: 24.99,
        originalPrice: 69.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'PSD/AI source files, Print ready 300 DPI, CMYK color mode, Multiple layouts',
        featuresAr: 'ملفات مصدر PSD/AI، جاهز للطباعة 300 DPI، نمط ألوان CMYK، تخطيطات متعددة',
        image: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=400',
        isFeatured: false,
        credits: 8,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 6
      },
      {
        name: 'Middle Eastern Architecture Photos',
        nameAr: 'صور العمارة الشرق أوسطية - 500 صورة',
        description: 'High-quality photographs of Middle Eastern architecture and historical buildings',
        descriptionAr: 'صور عالية الجودة للعمارة الشرق أوسطية والمباني التاريخية',
        categoryId: createdCategories['مكتبة الصور'],
        price: 59.99,
        originalPrice: 179.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'High resolution JPG, Commercial license, Diverse architectural styles, Professional photography',
        featuresAr: 'صور JPG عالية الدقة، ترخيص تجاري، أساليب معمارية متنوعة، تصوير احترافي',
        image: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?w=400',
        isFeatured: false,
        credits: 18,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 7
      },
      {
        name: 'Arabic Social Media Templates',
        nameAr: 'قوالب وسائل التواصل العربية - 150 قالب',
        description: 'Ready-to-use Arabic social media templates for Instagram, Facebook, and Twitter',
        descriptionAr: 'قوالب وسائل التواصل الاجتماعي العربية الجاهزة للاستخدام لإنستغرام وفيسبوك وتويتر',
        categoryId: createdCategories['حزم الجرافيك'],
        price: 19.99,
        originalPrice: 59.99,
        duration: 'Lifetime Access',
        durationAr: 'وصول مدى الحياة',
        features: 'Multiple platform sizes, Editable text, Modern designs, Canva compatible',
        featuresAr: 'أحجام منصات متعددة، نص قابل للتعديل، تصاميم حديثة، متوافق مع كانفا',
        image: 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400',
        isFeatured: false,
        credits: 6,
        deliveryTime: 'Instant',
        deliveryTimeAr: 'فوري',
        sortOrder: 8
      }
    ];

    // إضافة المنتجات
    let addedCount = 0;
    for (const product of products) {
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

    console.log(`\n🎉 تم الانتهاء! تم إضافة ${addedCount} منتج جديد من أصل ${products.length} منتج.`);

    // إحصائيات المنتجات حسب الفئة
    const stats = await prisma.marketplaceProduct.groupBy({
      by: ['categoryId'],
      _count: {
        id: true
      },
      where: {
        isActive: true
      }
    });

    console.log('\n📊 إحصائيات المنتجات:');
    for (const stat of stats) {
      const category = await prisma.marketplaceCategory.findUnique({
        where: { id: stat.categoryId }
      });
      console.log(`   ${category?.nameAr}: ${stat._count.id} منتج`);
    }

  } catch (error) {
    console.error('❌ خطأ في إضافة المنتجات:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
