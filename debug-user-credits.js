const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function debugUserCredits() {
  try {
    console.log('=== Checking User Credits and Plans ===');
    
    const users = await prisma.user.findMany({
      include: {
        plan: true,
        userSubscriptions: {
          where: {
            status: 'ACTIVE'
          }
        }
      }
    });
    
    console.log(`Found ${users.length} users:`);
    
    for (const user of users) {
      console.log(`\n--- User: ${user.name} (${user.email}) ---`);
      console.log(`ID: ${user.id}`);
      console.log(`Credits: ${user.credits}`);
      console.log(`Plan Credentials: ${user.planCredits}`);
      console.log(`Plan Type: ${user.planType}`);
      console.log(`Plan ID: ${user.planId}`);
      console.log(`Plan Start Date: ${user.planStartDate}`);
      console.log(`Plan End Date: ${user.planEndDate}`);
      console.log(`Plan Details:`, user.plan);
      console.log(`User Subscriptions:`, user.userSubscriptions);
      
      // Simulate the API logic
      const adminPlanCredits = typeof user.planCredits === 'number' ? user.planCredits : null;
      const now = new Date();
      
      if (user.planType && user.planType !== 'NONE') {
        console.log(`\nSimulated API Response for ${user.name}:`);
        console.log(`Admin Plan Credits: ${adminPlanCredits}`);
        
        if (user.planType === 'TIME_BASED') {
          const isActive = !user.planEndDate || new Date(user.planEndDate) > now;
          const monthlyCredits = (adminPlanCredits ?? user.credits ?? 0);
          console.log(`TIME_BASED - Active: ${isActive}, Credits: ${monthlyCredits}`);
        } else if (user.planType === 'CREDIT_BASED') {
          const creditAmount = (adminPlanCredits ?? user.credits ?? 0);
          console.log(`CREDIT_BASED - Credits: ${creditAmount}`);
        }
      }
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugUserCredits();
