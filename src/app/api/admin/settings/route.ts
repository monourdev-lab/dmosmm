import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const settingsSchema = z.object({
  maintenanceMode: z.boolean().optional(),
  registrationEnabled: z.boolean().optional(),
  maxCreditsPerUser: z.number().int().min(0).optional(),
  defaultUserCredits: z.number().int().min(0).optional(),
  apiRateLimit: z.number().int().min(1).optional(),
  maxDownloadsPerDay: z.number().int().min(1).optional(),
  systemMessage: z.string().max(500).optional(),
  emailNotifications: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse; // This will be a NextResponse with error
  }

  // Extract admin user info from auth response
  const adminUser = authResponse.user;

  try {
    // Get all system settings
    const settings = await prisma.systemConfig.findMany({
      select: {
        key: true,
        value: true,
        updatedAt: true
      }
    });

    // Transform settings array to object
    const settingsObject = settings.reduce((acc, setting) => {
      // Parse values based on key
      let parsedValue: any = setting.value;
      try {
        if (['maintenanceMode', 'registrationEnabled', 'emailNotifications'].includes(setting.key)) {
          parsedValue = JSON.parse(setting.value);
        } else if ([
          'maxCreditsPerUser', 'defaultUserCredits', 'apiRateLimit', 'maxDownloadsPerDay'
        ].includes(setting.key)) {
          parsedValue = parseInt(setting.value);
        }
      } catch {
        // Keep as string if parsing fails
      }

      acc[setting.key] = {
        value: parsedValue,
        updatedAt: setting.updatedAt
      };
      return acc;
    }, {} as Record<string, any>);

    // Set defaults for missing settings
    const defaultSettings = {
      maintenanceMode: false,
      registrationEnabled: true,
      maxCreditsPerUser: 1000,
      defaultUserCredits: 10,
      apiRateLimit: 100,
      maxDownloadsPerDay: 50,
      systemMessage: '',
      emailNotifications: true
    };

    Object.keys(defaultSettings).forEach(key => {
      if (!settingsObject[key]) {
        settingsObject[key] = {
          value: defaultSettings[key as keyof typeof defaultSettings],
          updatedAt: null
        };
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        settings: settingsObject
      }
    });

  } catch (error) {
    console.error('Get settings error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch settings' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  // Check admin authentication
  const authResponse = await adminMiddleware(request);
  if (!isAdminAuthSuccess(authResponse)) {
    return authResponse; // This will be a NextResponse with error
  }

  // Extract admin user info from auth response
  const adminUser = authResponse.user;

  try {
    const adminId = adminUser.id;
    const body = await request.json();
    const validatedData = settingsSchema.parse(body);

    // Get current admin for super admin check (some settings might be restricted)
    const currentAdmin = await prisma.user.findUnique({
      where: { id: adminId },
      select: { role: true }
    });

    // Restricted settings that only super admin can change
    const restrictedSettings = ['maintenanceMode', 'registrationEnabled', 'maxCreditsPerUser'];
    
    for (const key of restrictedSettings) {
      if (key in validatedData && currentAdmin?.role !== 'SUPER_ADMIN') {
        return NextResponse.json(
          { error: `Only super admins can change ${key}` },
          { status: 403 }
        );
      }
    }

    const updatedSettings: any[] = [];
    const settingUpdates = [];

    // Process each setting
    for (const [key, value] of Object.entries(validatedData)) {
      if (value !== undefined) {
        const stringValue = typeof value === 'boolean' || typeof value === 'number' 
          ? JSON.stringify(value) 
          : String(value);

        settingUpdates.push(
          prisma.systemConfig.upsert({
            where: { key },
            update: { 
              value: stringValue,
              updatedBy: adminId
            },
            create: { 
              key, 
              value: stringValue,
              updatedBy: adminId
            }
          })
        );

        updatedSettings.push({
          key,
          value,
          previousValue: null // We could fetch previous value if needed
        });
      }
    }

    // Execute all updates in transaction
    const results = await prisma.$transaction([
      ...settingUpdates,
      // Log admin action
      prisma.adminLog.create({
        data: {
          adminId,
          action: 'SETTINGS_UPDATED',
          details: JSON.stringify({
            updatedSettings,
            timestamp: new Date().toISOString()
          }),
          ipAddress: request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip') || 
                     'unknown'
        }
      })
    ]);

    return NextResponse.json({
      success: true,
      message: `Successfully updated ${updatedSettings.length} setting(s)`,
      data: {
        updatedSettings,
        totalUpdated: updatedSettings.length
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          error: 'Validation failed', 
          details: error.issues.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
        },
        { status: 400 }
      );
    }

    console.error('Update settings error:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
