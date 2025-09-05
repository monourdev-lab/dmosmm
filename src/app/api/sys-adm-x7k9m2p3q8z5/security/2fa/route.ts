import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import crypto from 'crypto';

// Get 2FA status and setup info
export async function GET(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const admin = await prisma.user.findUnique({
      where: { id: adminUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    if (!admin) {
      return NextResponse.json({ error: 'Admin not found' }, { status: 404 });
    }

    // Mock 2FA data since we don't have these fields in User model
    // In production, you would add these fields to User model or create a separate admin settings table
    const mockTwoFactorEnabled = false; // You can store this in a separate table or add to User model
    
    if (mockTwoFactorEnabled) {
      return NextResponse.json({
        success: true,
        data: {
          enabled: true,
          backupCodesRemaining: 8, // Mock data
          setupDate: new Date('2024-01-01') // Mock data
        }
      });
    }

    // If requesting setup, generate secret and QR code
    const secret = speakeasy.generateSecret({
      name: `${admin.email} - Admin Dashboard`,
      issuer: 'DokanMosmm Admin',
      length: 32
    });

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url!);

    // In production, store temporary secret in a separate admin settings table
    // For now, we'll just return the QR data without storing
    console.log(`Generated 2FA setup for admin ${admin.name} (${admin.email})`);

    return NextResponse.json({
      success: true,
      data: {
        enabled: false,
        secret: secret.base32,
        qrCode: qrCodeUrl,
        manualEntryKey: secret.base32
      }
    });
  } catch (error) {
    console.error('Error fetching 2FA status:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch 2FA status' 
    }, { status: 500 });
  }
}

// Enable/Disable/Verify 2FA (Mock Implementation)
export async function POST(request: NextRequest) {
  try {
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }
    const adminUser = authResponse.user;

    const body = await request.json();
    const { action, token, backupCode } = body;

    const admin = await prisma.user.findUnique({
      where: { id: adminUser.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true
      }
    });

    if (!admin) {
      return NextResponse.json({ error: 'Admin not found' }, { status: 404 });
    }

    // Mock responses for different actions
    switch (action) {
      case 'enable': {
        if (!token) {
          return NextResponse.json({ 
            error: 'Verification token is required' 
          }, { status: 400 });
        }

        // Mock verification - in real app, verify against stored secret
        if (token.length !== 6) {
          return NextResponse.json({ 
            error: 'Invalid verification token' 
          }, { status: 400 });
        }

        // Generate mock backup codes
        const backupCodes = Array.from({ length: 10 }, () => 
          crypto.randomBytes(4).toString('hex').toUpperCase()
        );

        // Log the security event
        try {
          await prisma.adminLog.create({
            data: {
              adminId: admin.id,
              action: 'security_config_changed',
              details: `Admin ${admin.name} enabled two-factor authentication`,
              ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
            }
          });
        } catch (logError) {
          console.warn('Failed to log 2FA enable event:', logError);
        }

        return NextResponse.json({
          success: true,
          message: '2FA enabled successfully (Mock)',
          data: {
            backupCodes,
            enabled: true
          }
        });
      }

      case 'disable': {
        if (!token && !backupCode) {
          return NextResponse.json({ 
            error: 'Verification token or backup code is required' 
          }, { status: 400 });
        }

        // Mock verification
        if (token && token.length !== 6) {
          return NextResponse.json({ 
            error: 'Invalid verification code' 
          }, { status: 400 });
        }

        // Log the security event
        try {
          await prisma.adminLog.create({
            data: {
              adminId: admin.id,
              action: 'security_config_changed',
              details: `Admin ${admin.name} disabled two-factor authentication`,
              ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
            }
          });
        } catch (logError) {
          console.warn('Failed to log 2FA disable event:', logError);
        }

        return NextResponse.json({
          success: true,
          message: '2FA disabled successfully (Mock)',
          data: { enabled: false }
        });
      }

      case 'verify': {
        if (!token && !backupCode) {
          return NextResponse.json({ 
            error: 'Verification token or backup code is required' 
          }, { status: 400 });
        }

        // Mock verification
        if (token && token.length !== 6) {
          return NextResponse.json({ 
            error: 'Invalid verification code' 
          }, { status: 400 });
        }

        return NextResponse.json({
          success: true,
          message: 'Verification successful (Mock)',
          data: { 
            verified: true,
            usedBackupCode: !!backupCode,
            remainingBackupCodes: 8
          }
        });
      }

      case 'regenerate_backup_codes': {
        if (!token) {
          return NextResponse.json({ 
            error: 'Current 2FA token is required' 
          }, { status: 400 });
        }

        // Mock verification
        if (token.length !== 6) {
          return NextResponse.json({ 
            error: 'Invalid verification token' 
          }, { status: 400 });
        }

        // Generate new mock backup codes
        const newBackupCodes = Array.from({ length: 10 }, () => 
          crypto.randomBytes(4).toString('hex').toUpperCase()
        );

        // Log the security event
        try {
          await prisma.adminLog.create({
            data: {
              adminId: admin.id,
              action: 'security_config_changed',
              details: `Admin ${admin.name} regenerated 2FA backup codes`,
              ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
            }
          });
        } catch (logError) {
          console.warn('Failed to log 2FA backup codes regeneration:', logError);
        }

        return NextResponse.json({
          success: true,
          message: 'Backup codes regenerated successfully (Mock)',
          data: { backupCodes: newBackupCodes }
        });
      }

      default:
        return NextResponse.json({ 
          error: 'Invalid action' 
        }, { status: 400 });
    }
  } catch (error) {
    console.error('Error processing 2FA action:', error);
    return NextResponse.json({ 
      error: 'Failed to process 2FA action' 
    }, { status: 500 });
  }
}
