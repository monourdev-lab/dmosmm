import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { apiKeyStore } from '@/lib/apiKeyStore';
import { maskApiKey } from '@/lib/apiKeys';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.email; // Using email as userId for now
    
    // Get user's API keys
    const userApiKeys = await apiKeyStore.getUserApiKeys(userId);
    
    if (userApiKeys.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          apiKey: null,
          message: 'لم يتم إنشاء مفتاح API بعد'
        }
      });
    }

    // Return the first (primary) API key - masked for security
    const primaryKey = userApiKeys[0];
    
    // Create a properly masked key for display
    const maskedKey = `dms_${'•'.repeat(60)}`;
    
    return NextResponse.json({
      success: true,
      data: {
        apiKey: maskedKey, // Show format but masked
        keyId: primaryKey.id,
        name: primaryKey.name,
        permissions: primaryKey.permissions,
        isActive: primaryKey.isActive,
        createdAt: primaryKey.createdAt,
        lastUsed: primaryKey.lastUsed,
        hasKey: true
      }
    });
  } catch (error) {
    console.error('Get API key error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.email; // Using email as userId for now
    
    // Check if user already has API keys and revoke them
    const existingKeys = await apiKeyStore.getUserApiKeys(userId);
    for (const key of existingKeys) {
      await apiKeyStore.revokeApiKey(key.id, userId);
    }

    // Generate a new secure API key
    const { apiKey: newApiKeyData, rawKey } = await apiKeyStore.createApiKey(
      userId, 
      'دكان مصمم API Key'
    );

    // Log this security event
    console.log(`🔑 New API key generated for user: ${userId} at ${new Date().toISOString()}`);
    
    // TODO: Send email notification about new API key generation
    
    return NextResponse.json({
      success: true,
      message: 'تم إنشاء مفتاح API جديد بنجاح',
      data: {
        apiKey: rawKey, // Return the actual key only once during generation
        keyId: newApiKeyData.id,
        name: newApiKeyData.name,
        permissions: newApiKeyData.permissions,
        createdAt: newApiKeyData.createdAt.toISOString(),
        lastUsed: null,
        expiresAt: newApiKeyData.expiresAt?.toISOString() || null
      }
    });
  } catch (error) {
    console.error('Generate API key error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
