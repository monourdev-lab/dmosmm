import { NextRequest, NextResponse } from 'next/server';
import { adminMiddleware, isAdminAuthSuccess } from '@/app/middleware/admin';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

// GET - Get user site permissions for a specific user
export async function GET(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse; // This will be a NextResponse with error
    }

    // Extract admin user info from auth response
    const adminUser = authResponse.user;

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Get user's site permissions
    const permissions = await prisma.userSitePermission.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' }
    });

    // Create a map of site permissions
    const permissionMap = new Map(permissions.map(p => [p.siteId, p.status]));

    // Fetch sites from database with admin-defined ordering
    const sitesFromDB = await prisma.siteManagement.findMany({
      where: {
        isActive: true // Only include active sites
      },
      orderBy: [
        { sortOrder: 'asc' }, // Primary: admin-defined order
        { name: 'asc' }       // Secondary: alphabetical by name
      ],
      select: {
        siteId: true,
        name: true,
        domain: true,
        category: true,
        status: true,
        isPremium: true,
        description: true,
        descriptionAr: true
      }
    });

    // Transform database sites to match expected format and add permissions
    const sitesWithPermissions = sitesFromDB.map(site => ({
      id: site.siteId,
      name: site.name,
      domain: site.domain || '',
      category: site.category.toLowerCase() as 'design' | 'filehost' | 'cloud' | 'torrent',
      status: site.status.toLowerCase() as 'online' | 'offline' | 'maintenance' | 'limited',
      premium: site.isPremium,
      description: site.description || '',
      permission: permissionMap.get(site.siteId) || 'ENABLED' // Default to enabled
    }));

    return NextResponse.json({
      user,
      sites: sitesWithPermissions,
      totalSites: sitesFromDB.length,
      disabledSites: permissions.filter(p => p.status === 'DISABLED').length
    });

  } catch (error) {
    console.error('Error fetching user site permissions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST - Update site permissions for a user
export async function POST(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    // Extract admin user info from auth response
    const adminUser = authResponse.user;

    const { userId, siteId, status, note } = await request.json();

    if (!userId || !siteId || !status) {
      return NextResponse.json({ 
        error: 'User ID, site ID, and status are required' 
      }, { status: 400 });
    }

    if (status !== 'ENABLED' && status !== 'DISABLED') {
      return NextResponse.json({ 
        error: 'Status must be ENABLED or DISABLED' 
      }, { status: 400 });
    }

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Verify site exists in database
    const site = await prisma.siteManagement.findUnique({
      where: { siteId },
      select: {
        siteId: true,
        name: true,
        domain: true
      }
    });
    if (!site) {
      return NextResponse.json({ error: 'Site not found' }, { status: 404 });
    }

    // Update or create permission
    const permission = await prisma.userSitePermission.upsert({
      where: {
        userId_siteId: {
          userId,
          siteId
        }
      },
      update: {
        status,
        note,
        updatedAt: new Date(),
        createdBy: adminUser.id
      },
      create: {
        userId,
        siteId,
        status,
        note,
        createdBy: adminUser.id
      }
    });

    // Log admin action
    await prisma.adminLog.create({
      data: {
        adminId: adminUser.id,
        targetUserId: userId,
        action: 'SITE_PERMISSION_UPDATE',
        details: `${status === 'ENABLED' ? 'Enabled' : 'Disabled'} site ${site.name} (${site.domain || 'N/A'}) for user ${user.email}${note ? `. Note: ${note}` : ''}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    return NextResponse.json({
      message: 'Site permission updated successfully',
      permission,
        site: {
          id: site.siteId,
          name: site.name,
          domain: site.domain
        }
    });

  } catch (error) {
    console.error('Error updating site permission:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT - Bulk update site permissions for a user
export async function PUT(request: NextRequest) {
  try {
    // Check admin authentication
    const authResponse = await adminMiddleware(request);
    if (!isAdminAuthSuccess(authResponse)) {
      return authResponse;
    }

    // Extract admin user info from auth response
    const adminUser = authResponse.user;

    const { userId, permissions, note } = await request.json();

    if (!userId || !permissions || !Array.isArray(permissions)) {
      return NextResponse.json({ 
        error: 'User ID and permissions array are required' 
      }, { status: 400 });
    }

    // Verify user exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true }
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const results = [];
    const adminUserId = adminUser.id;

    for (const { siteId, status } of permissions) {
      if (status !== 'ENABLED' && status !== 'DISABLED') {
        continue; // Skip invalid statuses
      }

      // Verify site exists in database
      const site = await prisma.siteManagement.findUnique({
        where: { siteId },
        select: {
          siteId: true,
          name: true
        }
      });
      if (!site) {
        continue; // Skip invalid sites
      }

      try {
        const permission = await prisma.userSitePermission.upsert({
          where: {
            userId_siteId: {
              userId,
              siteId
            }
          },
          update: {
            status,
            note,
            updatedAt: new Date(),
            createdBy: adminUserId
          },
          create: {
            userId,
            siteId,
            status,
            note,
            createdBy: adminUserId
          }
        });

        results.push({
          siteId,
          siteName: site.name,
          status,
          success: true
        });

      } catch (error) {
        console.error(`Error updating permission for site ${siteId}:`, error);
        results.push({
          siteId,
          siteName: site?.name || 'Unknown',
          status,
          success: false,
          error: 'Failed to update'
        });
      }
    }

    // Log bulk admin action
    const enabledCount = results.filter(r => r.status === 'ENABLED' && r.success).length;
    const disabledCount = results.filter(r => r.status === 'DISABLED' && r.success).length;

    await prisma.adminLog.create({
      data: {
        adminId: adminUserId,
        targetUserId: userId,
        action: 'BULK_SITE_PERMISSION_UPDATE',
        details: `Bulk updated site permissions for user ${user.email}: ${enabledCount} enabled, ${disabledCount} disabled${note ? `. Note: ${note}` : ''}`,
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown'
      }
    });

    return NextResponse.json({
      message: 'Bulk site permissions updated',
      results,
      summary: {
        total: results.length,
        successful: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        enabled: enabledCount,
        disabled: disabledCount
      }
    });

  } catch (error) {
    console.error('Error bulk updating site permissions:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
