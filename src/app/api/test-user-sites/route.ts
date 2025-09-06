import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';
import { supportedSites } from '@/data/supportedSites';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Testing user-sites API...');

    // Test 1: Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      console.log('❌ Auth failed:', authResponse);
      return authResponse;
    }
    console.log('✅ Auth successful');

    // Test 2: Check user ID parameter
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    console.log('📋 User ID:', userId);

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Test 3: Check if user exists
    console.log('🔍 Checking if user exists...');
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true }
    });
    console.log('👤 User found:', user);

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Test 4: Check supportedSites
    console.log('📚 Total supported sites:', supportedSites.length);

    // Test 5: Check database permissions table
    console.log('🔍 Checking user permissions...');
    const permissions = await prisma.userSitePermission.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });
    console.log('📊 Found permissions:', permissions.length);

    // Test 6: Map permissions
    const permissionMap = new Map(permissions.map(p => [p.siteId, p.status]));
    console.log('🗺️ Permission map size:', permissionMap.size);

    // Test 7: Create response data
    const sitesWithPermissions = supportedSites.slice(0, 5).map(site => ({
      id: site.id,
      name: site.name,
      domain: site.domain,
      category: site.category,
      status: site.status,
      premium: site.premium,
      description: site.description,
      permission: permissionMap.get(site.id) || 'ENABLED'
    }));

    console.log('✅ Test completed successfully');

    return NextResponse.json({
      success: true,
      user,
      sites: sitesWithPermissions,
      totalSites: supportedSites.length,
      disabledSites: permissions.filter(p => p.status === 'DISABLED').length,
      debug: {
        permissionsFound: permissions.length,
        supportedSitesCount: supportedSites.length,
        permissionMapSize: permissionMap.size
      }
    });

  } catch (error) {
    console.error('❌ Test API error:', error);
    return NextResponse.json({ 
      error: 'Internal server error',
      details: error.message,
      stack: error.stack
    }, { status: 500 });
  }
}
