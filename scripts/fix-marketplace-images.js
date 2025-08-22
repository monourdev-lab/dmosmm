const { PrismaClient } = require('@prisma/client')
const fs = require('fs')
const path = require('path')

const prisma = new PrismaClient()

async function fixMarketplaceImages() {
  try {
    console.log('🔧 Fixing marketplace product images...')
    
    // Get all uploaded product images
    const uploadsDir = path.join(process.cwd(), 'public/uploads/product')
    const uploadedImages = fs.existsSync(uploadsDir) 
      ? fs.readdirSync(uploadsDir).filter(file => 
          file.match(/\.(jpg|jpeg|png|gif|webp)$/i)
        )
      : []
    
    console.log(`📸 Found ${uploadedImages.length} uploaded images:`, uploadedImages.slice(0, 5))
    
    // Get all products from database
    const products = await prisma.marketplaceProduct.findMany({
      orderBy: { createdAt: 'asc' }
    })
    
    console.log(`📦 Found ${products.length} products in database`)
    
    // Map products to high-quality placeholder images with proper themes
    const imageMap = {
      'Adobe Creative Cloud': 'https://images.unsplash.com/photo-1611262588024-d12430b98920?w=400&h=300&fit=crop&auto=format',
      'Canva Pro': 'https://images.unsplash.com/photo-1561070791-2526d30994b5?w=400&h=300&fit=crop&auto=format',
      'Figma Professional': 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=400&h=300&fit=crop&auto=format',
      'Adobe Stock': 'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?w=400&h=300&fit=crop&auto=format',
      'Shutterstock Standard': 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&h=300&fit=crop&auto=format',
      'Envato Elements': 'https://images.unsplash.com/photo-1561070791-36954ac11ed1?w=400&h=300&fit=crop&auto=format',
      'JetBrains All Products': 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400&h=300&fit=crop&auto=format',
      'GitHub Pro': 'https://images.unsplash.com/photo-1618477388954-7852f32655ec?w=400&h=300&fit=crop&auto=format',
      'Microsoft 365 Business': 'https://images.unsplash.com/photo-1553877522-43269d4ea984?w=400&h=300&fit=crop&auto=format',
      'Notion Pro': 'https://images.unsplash.com/photo-1611224923853-80b023f02d71?w=400&h=300&fit=crop&auto=format'
    }
    
    // Update each product
    let updatedCount = 0
    for (const product of products) {
      const mappedImage = imageMap[product.name]
      let imageUrl = null
      
      if (mappedImage) {
        imageUrl = mappedImage
        console.log(`✅ Mapping ${product.name} -> ${imageUrl}`)
      } else {
        // Use a fallback placeholder
        imageUrl = 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400&h=300&fit=crop&auto=format'
        console.log(`🎲 Fallback mapping ${product.name} -> ${imageUrl}`)
      }
      
      await prisma.marketplaceProduct.update({
        where: { id: product.id },
        data: { image: imageUrl }
      })
      
      updatedCount++
    }
    
    console.log(`✅ Successfully updated ${updatedCount} products with local images`)
    
    // Verify the updates
    const updatedProducts = await prisma.marketplaceProduct.findMany({
      select: { name: true, image: true },
      orderBy: { name: 'asc' }
    })
    
    console.log('📋 Updated products:')
    updatedProducts.forEach(product => {
      console.log(`  - ${product.name}: ${product.image}`)
    })
    
  } catch (error) {
    console.error('❌ Error fixing marketplace images:', error)
    throw error
  } finally {
    await prisma.$disconnect()
  }
}

if (require.main === module) {
  fixMarketplaceImages()
    .then(() => {
      console.log('🎉 Marketplace images fixed successfully!')
      process.exit(0)
    })
    .catch(error => {
      console.error('💥 Failed to fix marketplace images:', error)
      process.exit(1)
    })
}

module.exports = { fixMarketplaceImages }
