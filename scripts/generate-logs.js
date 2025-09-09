require('dotenv').config({ path: '.env.local' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function generateLogs() {
  console.log('🔄 Generating sample log entries...');

  const logEntries = [
    {
      level: 'INFO',
      message: 'User authentication successful',
      code: null,
      statusCode: 200,
      userId: null,
      ipAddress: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      endpoint: '/api/auth/signin',
      method: 'POST',
      details: {
        category: 'AUTH',
        userEmail: 'nour@dmosmm.com',
        loginType: 'credentials',
        timestamp: new Date().toISOString()
      },
      severity: 'LOW',
      resolved: false
    },
    {
      level: 'INFO',
      message: 'NOHAT API balance sync completed successfully',
      code: null,
      statusCode: 200,
      userId: null,
      ipAddress: '127.0.0.1',
      userAgent: 'api-service',
      endpoint: '/api/admin/sync-balance',
      method: 'POST',
      details: {
        category: 'NOHAT_API',
        balance: 387.48,
        previousBalance: 385.20,
        syncDuration: '1.2s',
        timestamp: new Date().toISOString()
      },
      severity: 'LOW',
      resolved: false
    },
    {
      level: 'WARN',
      message: 'High API usage detected',
      code: 'HIGH_USAGE',
      statusCode: null,
      userId: null,
      ipAddress: '127.0.0.1',
      userAgent: 'system-monitor',
      endpoint: 'system/monitor',
      method: 'SYSTEM',
      details: {
        category: 'SYSTEM',
        usage: '85%',
        threshold: '80%',
        apiCallsCount: 850,
        timeWindow: '1h',
        timestamp: new Date().toISOString()
      },
      severity: 'MEDIUM',
      resolved: false
    },
    {
      level: 'ERROR',
      message: 'Failed to download image from Adobe Stock',
      code: 'DOWNLOAD_FAILED',
      statusCode: 500,
      userId: null,
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
      endpoint: '/api/download',
      method: 'POST',
      stack: 'Error: Connection timeout\n    at AdobeStockService.download\n    at /src/services/download.ts:45:12',
      details: {
        category: 'EXTERNAL_API',
        imageId: 'adobe_12345',
        source: 'adobe_stock',
        error: 'Connection timeout after 30s',
        retryAttempt: 3,
        timestamp: new Date().toISOString()
      },
      severity: 'HIGH',
      resolved: false
    },
    {
      level: 'DEBUG',
      message: 'Database connection established',
      code: null,
      statusCode: null,
      userId: null,
      ipAddress: '127.0.0.1',
      userAgent: 'prisma-client',
      endpoint: 'database/connect',
      method: 'SYSTEM',
      details: {
        category: 'DATABASE',
        connectionPool: 5,
        activeConnections: 2,
        databaseUrl: 'sqlite:///data.db',
        timestamp: new Date().toISOString()
      },
      severity: 'LOW',
      resolved: false
    },
    {
      level: 'WARN',
      message: 'Rate limit approaching for user',
      code: 'RATE_LIMIT',
      statusCode: 429,
      userId: null,
      ipAddress: '203.0.113.45',
      userAgent: 'PostmanRuntime/7.32.3',
      endpoint: '/api/download',
      method: 'POST',
      details: {
        category: 'API',
        requests: 95,
        limit: 100,
        timeWindow: '1h',
        userEmail: 'user@example.com',
        timestamp: new Date().toISOString()
      },
      severity: 'MEDIUM',
      resolved: false
    },
    {
      level: 'ERROR',
      message: 'External service unavailable',
      code: 'SERVICE_UNAVAILABLE',
      statusCode: 503,
      userId: null,
      ipAddress: '127.0.0.1',
      userAgent: 'service-monitor',
      endpoint: 'external/freepik',
      method: 'GET',
      stack: 'ServiceError: Freepik API returned 503\n    at FreepikService.checkStatus\n    at /src/services/external.ts:78:15',
      details: {
        category: 'EXTERNAL_API',
        service: 'freepik',
        lastSuccessfulCall: '2024-01-15T10:30:00Z',
        downtime: '5 minutes',
        timestamp: new Date().toISOString()
      },
      severity: 'HIGH',
      resolved: false
    }
  ];

  // Add timestamps spread over the last 24 hours
  const now = new Date();
  const hoursAgo = [0, 1, 3, 6, 12, 18, 24];

  for (let i = 0; i < logEntries.length; i++) {
    const hoursBack = hoursAgo[i % hoursAgo.length];
    const timestamp = new Date(now.getTime() - (hoursBack * 60 * 60 * 1000));
    logEntries[i].createdAt = timestamp;
  }

  try {
    // Create all log entries
    for (const entry of logEntries) {
      await prisma.errorLog.create({
        data: entry
      });
      console.log(`✅ Created log: ${entry.message}`);
    }

    console.log(`🎉 Successfully generated ${logEntries.length} log entries!`);
  } catch (error) {
    console.error('❌ Error generating logs:', error);
  } finally {
    await prisma.$disconnect();
  }
}

generateLogs();
