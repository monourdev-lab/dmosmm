const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function addTestCredits() {
  try {
    console.log('💰 Adding test credits...')

    // Find a user to add credits to (or create one if needed)
    let user = await prisma.user.findFirst({
      where: {
        role: 'USER'
      }
    })

    if (!user) {
      // Create a test user if none exists
      user = await prisma.user.create({
        data: {
          name: 'Test User',
          email: 'test@test.com',
          password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LgHxtVch3w/H4Qxya', // password123
          credits: 1000,
          role: 'USER',
          status: 'ACTIVE'
        }
      })
      console.log(`➕ Created test user: ${user.email}`)
    } else {
      // Update existing user with more credits
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          credits: { increment: 1000 }
        }
      })
      console.log(`💰 Added 1000 credits to user: ${user.email}`)
    }

    // Create a credit transaction record
    await prisma.creditTransaction.create({
      data: {
        userId: user.id,
        amount: 1000,
        description: 'Test credits for marketplace testing',
        reference: 'test_credits'
      }
    })

    console.log(`✅ User ${user.email} now has ${user.credits} credits`)
    console.log('🎉 Test credits added successfully!')

  } catch (error) {
    console.error('❌ Error adding test credits:', error)
    throw error
  }
}

addTestCredits()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
