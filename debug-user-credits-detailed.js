const { PrismaClient } = require('@prisma/client');

async function debugUserCredits() {
  const prisma = new PrismaClient();
  
  try {
    console.log('🔍 Debugging User Credits Issue...\n');
    
    // Get all users and their credits
    const users = await prisma.user.findMany({
      include: {
        plan: true,
        userSubscriptions: {
          where: {
            status: 'ACTIVE',
            OR: [
              { endDate: null },
              { endDate: { gte: new Date() } }
            ]
          }
        },
        creditTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      }
    });
    
    console.log(`Found ${users.length} users\n`);
    
    for (const user of users) {
      console.log(`👤 User: ${user.name} (${user.email})`);
      console.log(`   ID: ${user.id}`);
      console.log(`   Credits: ${user.credits}`);
      console.log(`   Plan Credits: ${user.planCredits}`);
      console.log(`   Plan Type: ${user.planType}`);
      console.log(`   Plan End Date: ${user.planEndDate}`);
      console.log(`   Total Credits Used: ${user.totalCreditsUsed || 0}`);
      
      if (user.plan) {
        console.log(`   📋 Plan Details:`);
        console.log(`      Name: ${user.plan.name}`);
        console.log(`      Type: ${user.plan.type}`);
        console.log(`      Credits: ${user.plan.credits}`);
      }
      
      if (user.userSubscriptions.length > 0) {
        console.log(`   🔄 Active Subscriptions:`);
        user.userSubscriptions.forEach(sub => {
          console.log(`      - ${sub.type}: ${sub.creditsTotal - (sub.creditsUsed || 0)} remaining of ${sub.creditsTotal}`);
        });
      }
      
      if (user.creditTransactions.length > 0) {
        console.log(`   💰 Recent Credit Transactions:`);
        user.creditTransactions.forEach(tx => {
          console.log(`      - ${tx.amount > 0 ? '+' : ''}${tx.amount}: ${tx.description} (${tx.createdAt.toISOString()})`);
        });
      }
      
      // Calculate what should be displayed
      let totalCredits = user.credits || 0;
      let subscriptionCredits = 0;
      let monthlyCredits = 0;
      
      // Check admin-created plans first
      if (user.planType && user.planType !== 'NONE') {
        const now = new Date();
        const adminPlanCredits = typeof user.planCredits === 'number' ? user.planCredits : null;
        
        if (user.planType === 'TIME_BASED') {
          const isActive = !user.planEndDate || new Date(user.planEndDate) > now;
          if (isActive) {
            monthlyCredits = (adminPlanCredits ?? user.credits ?? 0);
            if (adminPlanCredits !== null) {
              totalCredits = 0;
            }
          }
        } else if (user.planType === 'CREDIT_BASED') {
          const creditAmount = (adminPlanCredits ?? user.credits ?? 0);
          if (creditAmount > 0) {
            subscriptionCredits = creditAmount;
            totalCredits = 0;
          }
        }
      }
      
      // Add credits from userSubscriptions
      for (const subscription of user.userSubscriptions) {
        const remainingCredits = (subscription.creditsTotal || 0) - (subscription.creditsUsed || 0);
        if (subscription.type === 'TIME_BASED' && remainingCredits > 0) {
          monthlyCredits += remainingCredits;
        } else if (subscription.type === 'CREDIT_BASED' && remainingCredits > 0) {
          subscriptionCredits += remainingCredits;
        }
      }
      
      // Calculate what should be displayed
      let displayCredits = totalCredits;
      if (user.planType === 'CREDIT_BASED' && subscriptionCredits > 0) {
        displayCredits = subscriptionCredits;
      } else if (user.planType === 'TIME_BASED' && monthlyCredits > 0) {
        displayCredits = monthlyCredits;
      } else if (totalCredits === 0 && (subscriptionCredits > 0 || monthlyCredits > 0)) {
        displayCredits = subscriptionCredits + monthlyCredits;
      }
      
      console.log(`   🎯 Expected Display Credits: ${displayCredits}`);
      console.log(`   📊 Breakdown:`);
      console.log(`      Manual Credits: ${totalCredits}`);
      console.log(`      Subscription Credits: ${subscriptionCredits}`);
      console.log(`      Monthly Credits: ${monthlyCredits}`);
      
      console.log('\n' + '='.repeat(80) + '\n');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

debugUserCredits();
