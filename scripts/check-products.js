const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkProducts() {
  try {
    const products = await prisma.marketplaceProduct.findMany({
      select: {
        id: true,
        name: true,
        nameAr: true,
        categoryId: true,
        price: true,
        isActive: true
      }
    });
    
    console.log('📦 Current marketplace products:');
    products.forEach(product => {
      console.log(`- ID: ${product.id}`);
      console.log(`  Name: ${product.name}`);
      console.log(`  Name (AR): ${product.nameAr}`);
      console.log(`  Category: ${product.categoryId}`);
      console.log(`  Price: $${product.price}`);
      console.log(`  Active: ${product.isActive}`);
      console.log('---');
    });
    
    const categories = await prisma.marketplaceCategory.findMany({
      select: {
        id: true,
        name: true,
        nameAr: true
      }
    });
    
    console.log('📁 Current marketplace categories:');
    categories.forEach(category => {
      console.log(`- ID: ${category.id}`);
      console.log(`  Name: ${category.name}`);
      console.log(`  Name (AR): ${category.nameAr}`);
      console.log('---');
    });
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkProducts();
