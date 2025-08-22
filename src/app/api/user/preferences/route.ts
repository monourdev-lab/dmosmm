import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

interface UserPreferences {
  language: 'ar' | 'en';
  theme: 'light' | 'dark' | 'auto';
  emailNotifications: boolean;
  downloadNotifications: boolean;
  marketingEmails: boolean;
  autoDownload: boolean;
  twoFactorEnabled: boolean;
  sessionTimeout: number;
}

const DEFAULT_PREFERENCES: UserPreferences = {
  language: 'ar',
  theme: 'light',
  emailNotifications: true,
  downloadNotifications: true,
  marketingEmails: false,
  autoDownload: false,
  twoFactorEnabled: false,
  sessionTimeout: 30
};

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // TODO: Fetch from your database
    // For now, return default preferences
    const preferences = DEFAULT_PREFERENCES;

    return NextResponse.json({
      success: true,
      data: preferences
    });
  } catch (error) {
    console.error('Get preferences error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    
    // Validate preferences
    const validLanguages = ['ar', 'en'];
    const validThemes = ['light', 'dark', 'auto'];
    
    if (body.language && !validLanguages.includes(body.language)) {
      return NextResponse.json(
        { error: 'Invalid language preference' },
        { status: 400 }
      );
    }
    
    if (body.theme && !validThemes.includes(body.theme)) {
      return NextResponse.json(
        { error: 'Invalid theme preference' },
        { status: 400 }
      );
    }

    if (body.sessionTimeout && (body.sessionTimeout < 5 || body.sessionTimeout > 120)) {
      return NextResponse.json(
        { error: 'Session timeout must be between 5 and 120 minutes' },
        { status: 400 }
      );
    }

    // TODO: Update in your database
    // For now, we'll just return the updated data
    const updatedPreferences = {
      ...DEFAULT_PREFERENCES,
      ...body,
      updatedAt: new Date().toISOString()
    };

    return NextResponse.json({
      success: true,
      message: 'Preferences updated successfully',
      data: updatedPreferences
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
