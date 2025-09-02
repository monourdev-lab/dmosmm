#!/usr/bin/env ts-node

/**
 * Security Implementation Test Suite
 * Tests all the security enhancements implemented for the /dashboard/files page
 */

import { PrismaClient } from '@prisma/client';
import { 
  logFileAccess, 
  verifyFileOwnership, 
  detectSuspiciousActivity, 
  checkFileAccessRateLimit,
  generateCSRFToken,
  validateCSRFToken,
  getClientInfo 
} from '../src/lib/security/file-access';
import { nanoid } from 'nanoid';

const prisma = new PrismaClient();

interface TestResult {
  test: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  message: string;
  error?: any;
}

class SecurityTester {
  private results: TestResult[] = [];
  private testUserId: string | null = null;

  async runAllTests(): Promise<void> {
    console.log('🔒 Starting Security Implementation Tests\n');

    try {
      await this.setupTestData();
      await this.testFileAccessLogging();
      await this.testFileOwnershipVerification();
      await this.testRateLimiting();
      await this.testCSRFTokens();
      await this.testSuspiciousActivityDetection();
      await this.testDatabaseTables();
      await this.cleanupTestData();
    } catch (error) {
      console.error('Test suite error:', error);
    } finally {
      this.printResults();
      await prisma.$disconnect();
    }
  }

  private async setupTestData(): Promise<void> {
    try {
      // Create a test user if it doesn't exist
      const testUser = await prisma.user.upsert({
        where: { email: 'test-security@example.com' },
        update: {},
        create: {
          name: 'Test Security User',
          email: 'test-security@example.com',
          password: 'hashed-password',
          role: 'USER',
          status: 'ACTIVE'
        }
      });

      this.testUserId = testUser.id;
      
      // Create a test download record
      // Since Download model doesn't have a userId_source_imageId unique constraint,
      // we'll check if a record exists and create one if it doesn't
      const existingDownload = await prisma.download.findFirst({
        where: {
          userId: this.testUserId,
          source: 'test-source',
          imageId: 'test-image-123'
        }
      });

      if (!existingDownload) {
        await prisma.download.create({
          data: {
            userId: this.testUserId,
            source: 'test-source',
            imageId: 'test-image-123',
            url: 'https://example.com/test-image.jpg',
            status: 'COMPLETED',
            creditUsed: 1
          }
        });
      }

      this.addResult('Setup Test Data', 'PASS', 'Test user and download record created');
    } catch (error) {
      this.addResult('Setup Test Data', 'FAIL', 'Failed to create test data', error);
    }
  }

  private async testFileAccessLogging(): Promise<void> {
    if (!this.testUserId) {
      this.addResult('File Access Logging', 'SKIP', 'No test user available');
      return;
    }

    try {
      // Test logging a file access event
      await logFileAccess({
        userId: this.testUserId,
        imageId: 'test-image-123',
        source: 'test-source',
        action: 'VIEW',
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 Test Browser',
        success: true,
        metadata: { test: 'security-test' }
      });

      // Verify the log was created
      const log = await prisma.fileAccessLog.findFirst({
        where: {
          userId: this.testUserId,
          imageId: 'test-image-123',
          action: 'VIEW'
        }
      });

      if (log) {
        this.addResult('File Access Logging', 'PASS', 'File access event logged successfully');
      } else {
        this.addResult('File Access Logging', 'FAIL', 'File access log not found in database');
      }
    } catch (error) {
      this.addResult('File Access Logging', 'FAIL', 'Failed to log file access', error);
    }
  }

  private async testFileOwnershipVerification(): Promise<void> {
    if (!this.testUserId) {
      this.addResult('File Ownership Verification', 'SKIP', 'No test user available');
      return;
    }

    try {
      // Test with owned file
      const ownedResult = await verifyFileOwnership(this.testUserId, 'test-source', 'test-image-123');
      if (ownedResult.hasAccess) {
        this.addResult('File Ownership - Owned File', 'PASS', 'User can access owned file');
      } else {
        this.addResult('File Ownership - Owned File', 'FAIL', 'User cannot access owned file');
      }

      // Test with non-owned file
      const notOwnedResult = await verifyFileOwnership(this.testUserId, 'test-source', 'non-existent-image');
      if (!notOwnedResult.hasAccess) {
        this.addResult('File Ownership - Non-owned File', 'PASS', 'User correctly denied access to non-owned file');
      } else {
        this.addResult('File Ownership - Non-owned File', 'FAIL', 'User incorrectly granted access to non-owned file');
      }
    } catch (error) {
      this.addResult('File Ownership Verification', 'FAIL', 'Failed to verify file ownership', error);
    }
  }

  private async testRateLimiting(): Promise<void> {
    if (!this.testUserId) {
      this.addResult('Rate Limiting', 'SKIP', 'No test user available');
      return;
    }

    try {
      const config = { windowMs: 60000, maxRequests: 5 }; // 5 requests per minute

      // Test first request (should be allowed)
      const firstRequest = await checkFileAccessRateLimit(this.testUserId, 'test-action', config);
      if (firstRequest.allowed) {
        this.addResult('Rate Limiting - First Request', 'PASS', 'First request allowed');
      } else {
        this.addResult('Rate Limiting - First Request', 'FAIL', 'First request incorrectly blocked');
        return;
      }

      // Make 4 more requests to reach limit
      for (let i = 2; i <= 5; i++) {
        await checkFileAccessRateLimit(this.testUserId, 'test-action', config);
      }

      // Test request over limit (should be blocked)
      const overLimitRequest = await checkFileAccessRateLimit(this.testUserId, 'test-action', config);
      if (!overLimitRequest.allowed) {
        this.addResult('Rate Limiting - Over Limit', 'PASS', 'Request correctly blocked after exceeding limit');
      } else {
        this.addResult('Rate Limiting - Over Limit', 'FAIL', 'Request not blocked despite exceeding limit');
      }
    } catch (error) {
      this.addResult('Rate Limiting', 'FAIL', 'Failed to test rate limiting', error);
    }
  }

  private async testCSRFTokens(): Promise<void> {
    if (!this.testUserId) {
      this.addResult('CSRF Tokens', 'SKIP', 'No test user available');
      return;
    }

    try {
      // Generate CSRF token
      const token = await generateCSRFToken(this.testUserId);
      if (token && token.length > 0) {
        this.addResult('CSRF Token Generation', 'PASS', 'CSRF token generated successfully');
      } else {
        this.addResult('CSRF Token Generation', 'FAIL', 'Failed to generate CSRF token');
        return;
      }

      // Validate the token
      const isValid = await validateCSRFToken(this.testUserId, token);
      if (isValid) {
        this.addResult('CSRF Token Validation - Valid Token', 'PASS', 'Valid token correctly validated');
      } else {
        this.addResult('CSRF Token Validation - Valid Token', 'FAIL', 'Valid token incorrectly rejected');
      }

      // Test invalid token
      const isInvalid = await validateCSRFToken(this.testUserId, 'invalid-token');
      if (!isInvalid) {
        this.addResult('CSRF Token Validation - Invalid Token', 'PASS', 'Invalid token correctly rejected');
      } else {
        this.addResult('CSRF Token Validation - Invalid Token', 'FAIL', 'Invalid token incorrectly validated');
      }

      // Test token reuse (should fail)
      const reuse = await validateCSRFToken(this.testUserId, token);
      if (!reuse) {
        this.addResult('CSRF Token - One-time Use', 'PASS', 'Token correctly invalidated after use');
      } else {
        this.addResult('CSRF Token - One-time Use', 'FAIL', 'Token can be reused (security issue)');
      }
    } catch (error) {
      this.addResult('CSRF Tokens', 'FAIL', 'Failed to test CSRF tokens', error);
    }
  }

  private async testSuspiciousActivityDetection(): Promise<void> {
    if (!this.testUserId) {
      this.addResult('Suspicious Activity Detection', 'SKIP', 'No test user available');
      return;
    }

    try {
      // Create some failed access logs to simulate suspicious activity
      const testIP = '192.168.1.200';
      
      for (let i = 0; i < 15; i++) {
        await logFileAccess({
          userId: this.testUserId,
          imageId: `suspicious-test-${i}`,
          source: 'test-source',
          action: 'REDOWNLOAD',
          ipAddress: testIP,
          userAgent: 'Suspicious User Agent',
          success: false,
          metadata: { reason: 'test-suspicious-activity' }
        });
      }

      // Test suspicious activity detection
      const suspiciousResult = await detectSuspiciousActivity(this.testUserId, testIP);
      
      if (suspiciousResult.suspicious) {
        this.addResult('Suspicious Activity Detection', 'PASS', 
          `Suspicious activity detected: ${suspiciousResult.reasons.join(', ')}`);
      } else {
        this.addResult('Suspicious Activity Detection', 'FAIL', 
          'Failed to detect suspicious activity despite multiple failures');
      }
    } catch (error) {
      this.addResult('Suspicious Activity Detection', 'FAIL', 'Failed to test suspicious activity detection', error);
    }
  }

  private async testDatabaseTables(): Promise<void> {
    try {
      // Test if all security tables exist and are accessible
      const tables = [
        { name: 'FileAccessLog', testFn: () => prisma.fileAccessLog.count() },
        { name: 'SecurityEvent', testFn: () => prisma.securityEvent.count() },
        { name: 'FileAccessRateLimit', testFn: () => prisma.fileAccessRateLimit.count() },
        { name: 'CsrfToken', testFn: () => prisma.csrfToken.count() }
      ];

      for (const table of tables) {
        try {
          await table.testFn();
          this.addResult(`Database Table - ${table.name}`, 'PASS', 'Table exists and is accessible');
        } catch (error) {
          this.addResult(`Database Table - ${table.name}`, 'FAIL', 'Table not accessible', error);
        }
      }
    } catch (error) {
      this.addResult('Database Tables', 'FAIL', 'Failed to test database tables', error);
    }
  }

  private async cleanupTestData(): Promise<void> {
    if (!this.testUserId) return;

    try {
      // Clean up test data
      await Promise.all([
        prisma.fileAccessLog.deleteMany({ where: { userId: this.testUserId } }),
        prisma.fileAccessRateLimit.deleteMany({ where: { userId: this.testUserId } }),
        prisma.csrfToken.deleteMany({ where: { userId: this.testUserId } }),
        prisma.download.deleteMany({ where: { userId: this.testUserId } }),
        prisma.user.delete({ where: { id: this.testUserId } })
      ]);

      this.addResult('Cleanup Test Data', 'PASS', 'Test data cleaned up successfully');
    } catch (error) {
      this.addResult('Cleanup Test Data', 'FAIL', 'Failed to cleanup test data', error);
    }
  }

  private addResult(test: string, status: 'PASS' | 'FAIL' | 'SKIP', message: string, error?: any): void {
    this.results.push({ test, status, message, error });
    
    const emoji = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⏸️';
    console.log(`${emoji} ${test}: ${message}`);
    
    if (error && status === 'FAIL') {
      console.log(`   Error: ${error.message || error}`);
    }
  }

  private printResults(): void {
    const passed = this.results.filter(r => r.status === 'PASS').length;
    const failed = this.results.filter(r => r.status === 'FAIL').length;
    const skipped = this.results.filter(r => r.status === 'SKIP').length;
    const total = this.results.length;

    console.log('\n' + '='.repeat(60));
    console.log('🔒 SECURITY TEST RESULTS SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total Tests: ${total}`);
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`⏸️ Skipped: ${skipped}`);
    console.log(`Success Rate: ${total > 0 ? ((passed / (total - skipped)) * 100).toFixed(1) : 0}%`);
    
    if (failed > 0) {
      console.log('\n⚠️ FAILED TESTS:');
      this.results
        .filter(r => r.status === 'FAIL')
        .forEach(r => console.log(`   - ${r.test}: ${r.message}`));
    }
    
    console.log('\n' + (failed === 0 ? '🎉 All tests passed!' : '⚠️  Some tests failed. Please review.'));
  }
}

// Run the tests
const tester = new SecurityTester();
tester.runAllTests().catch(console.error);
