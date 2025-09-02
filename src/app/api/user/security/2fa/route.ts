import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import crypto from 'crypto';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's 2FA settings
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: {
        twoFactorEnabled: user.twoFactorEnabled || false,
        backupCodes: user.backupCodes ? (Array.isArray(user.backupCodes) ? (user.backupCodes as any[]).filter((code: any) => !code.used) : []) : [],
        hasBackupCodes: user.backupCodes && Array.isArray(user.backupCodes) && (user.backupCodes as any[]).length > 0
      }
    });

  } catch (error) {
    console.error('Failed to fetch 2FA settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch 2FA settings' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, token, password } = body;
    
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (action === 'enable') {
      // Generate secret for TOTP
      const secret = speakeasy.generateSecret({
        name: `DMS (${session.user.email})`,
        issuer: 'DMS'
      });

      // Generate QR code
      const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url!);

      // Store temporary secret (not enabled yet)
      await prisma.user.update({
        where: { email: session.user.email },
        data: {
          tempTwoFactorSecret: secret.base32,
          twoFactorSetupStarted: new Date()
        }
      });

      return NextResponse.json({
        success: true,
        data: {
          secret: secret.base32,
          qrCode: qrCodeUrl,
          manualEntryKey: secret.base32
        }
      });

    } else if (action === 'verify') {
      // Verify TOTP token and enable 2FA
      if (!user.tempTwoFactorSecret) {
        return NextResponse.json(
          { success: false, error: 'No 2FA setup in progress' },
          { status: 400 }
        );
      }

      const verified = speakeasy.totp.verify({
        secret: user.tempTwoFactorSecret,
        encoding: 'base32',
        token: token,
        window: 2
      });

      if (!verified) {
        return NextResponse.json(
          { success: false, error: 'Invalid verification code' },
          { status: 400 }
        );
      }

      // Generate backup codes
      const backupCodes = Array.from({ length: 8 }, () => ({
        code: crypto.randomBytes(4).toString('hex').toUpperCase(),
        used: false,
        createdAt: new Date()
      }));

      // Enable 2FA
      await prisma.user.update({
        where: { email: session.user.email },
        data: {
          twoFactorEnabled: true,
          twoFactorSecret: user.tempTwoFactorSecret,
          backupCodes: backupCodes,
          twoFactorEnabledAt: new Date(),
          tempTwoFactorSecret: null,
          twoFactorSetupStarted: null
        }
      });

      return NextResponse.json({
        success: true,
        data: {
          enabled: true,
          backupCodes: backupCodes.map(bc => bc.code)
        },
        message: '2FA enabled successfully'
      });

    } else if (action === 'disable') {
      // Verify password before disabling 2FA
      const bcrypt = require('bcryptjs');
      const passwordValid = await bcrypt.compare(password, user.password);
      
      if (!passwordValid) {
        return NextResponse.json(
          { success: false, error: 'Invalid password' },
          { status: 400 }
        );
      }

      await prisma.user.update({
        where: { email: session.user.email },
        data: {
          twoFactorEnabled: false,
          twoFactorSecret: null,
          backupCodes: Prisma.JsonNull,
          twoFactorEnabledAt: null
        }
      });

      return NextResponse.json({
        success: true,
        message: '2FA disabled successfully'
      });

    } else if (action === 'regenerate-codes') {
      if (!user.twoFactorEnabled) {
        return NextResponse.json(
          { success: false, error: '2FA not enabled' },
          { status: 400 }
        );
      }

      // Generate new backup codes
      const backupCodes = Array.from({ length: 8 }, () => ({
        code: crypto.randomBytes(4).toString('hex').toUpperCase(),
        used: false,
        createdAt: new Date()
      }));

      await prisma.user.update({
        where: { email: session.user.email },
        data: { backupCodes: backupCodes }
      });

      return NextResponse.json({
        success: true,
        data: {
          backupCodes: backupCodes.map(bc => bc.code)
        },
        message: 'Backup codes regenerated successfully'
      });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid action' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Failed to manage 2FA:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to manage 2FA' },
      { status: 500 }
    );
  }
}
