require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const logCategories = [
  'AUTH', 'NOHAT_API', 'SYSTEM', 'DATABASE', 'EXTERNAL_API', 'API'
];

const logMessages = [
  {
    level: 'INFO',
    category: 'AUTH',
    message: 'User session validated successfully',
    statusCode: 200,
    endpoint: '/api/auth/validate',
    method: 'POST'
  },
  {
    level: 'INFO',
    category: 'NOHAT_API',
    message: 'API balance check completed',
    statusCode: 200,
    endpoint: '/api/admin/check-balance',
    method: 'GET'
  },
  {
    level: 'INFO',
    category: 'DATABASE',
    message: 'Database maintenance completed',
    statusCode: null,
    endpoint: 'system/maintenance',
    method: 'SYSTEM'
  },
  {
    level: 'WARN',
    category: 'SYSTEM',
    message: 'Memory usage above 80%',
    statusCode: null,
    endpoint: 'system/monitor',
    method: 'SYSTEM'
  },
  {
    level: 'INFO',
    category: 'API',
    message: 'Download request processed',
    statusCode: 200,
    endpoint: '/api/download',
    method: 'POST'
  },
  {
    level: 'WARN',
    category: 'EXTERNAL_API',
    message: 'Adobe Stock API rate limit approaching',
    statusCode: 429,
    endpoint: 'external/adobe-stock',
    method: 'GET'
  }
];

function getRandomLogEntry() {
  const template = logMessages[Math.floor(Math.random() * logMessages.length)];
  const timestamp = new Date();
  
  return {
    level: template.level,
    message: template.message,
    code: template.level === 'WARN' ? 'WARNING' : null,
    statusCode: template.statusCode,
    userId: null,
    ipAddress: Math.random() > 0.5 ? '127.0.0.1' : '192.168.1.' + Math.floor(Math.random() * 255),
    userAgent: Math.random() > 0.5 ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' : 'system-monitor',
    endpoint: template.endpoint,
    method: template.method,
    details: {
      category: template.category,
      timestamp: timestamp.toISOString(),
      randomData: Math.random() > 0.5 ? { value: Math.floor(Math.random() * 100) } : null
    },
    severity: template.level === 'WARN' ? 'MEDIUM' : 'LOW',
    resolved: false,
    createdAt: timestamp
  };
}

async function generateLiveLog() {
  try {
    const logEntry = getRandomLogEntry();
    
    await prisma.errorLog.create({
      data: logEntry
    });
    
    console.log(`✅ Generated log: [${logEntry.level}] ${logEntry.message}`);
    
  } catch (error) {
    console.error('❌ Error generating log:', error);
  }
}

async function startLiveLogging() {
  console.log('🚀 Starting live log generation...');
  console.log('📊 New logs will be generated every 15-30 seconds');
  console.log('⏹️  Press Ctrl+C to stop');
  
  // Generate initial logs
  for (let i = 0; i < 3; i++) {
    await generateLiveLog();
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  // Continue generating logs at random intervals
  setInterval(async () => {
    await generateLiveLog();
  }, 15000 + Math.random() * 15000); // 15-30 seconds
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n🛑 Stopping live log generation...');
  await prisma.$disconnect();
  process.exit(0);
});

startLiveLogging().catch(console.error);
