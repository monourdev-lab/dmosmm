import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const API_BASE_URL = process.env.MAIN_API_URL || 'https://nehtw.com/api';
const API_KEY = process.env.MAIN_API_KEY;

// GET - Get sites that are enabled for the current user from the PROVIDER API
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('🔒 User-Enabled-Sites: Fetching sites from database with admin ordering');
    
    // Get user's disabled sites to filter them out
    const userDisabledSites = await prisma.userSitePermission.findMany({
      where: {
        userId: session.user.id,
        status: 'DISABLED'
      },
      select: { siteId: true }
    });
    
    const disabledSiteIds = new Set(userDisabledSites.map(p => p.siteId));
    
    // Fetch sites from database with admin-defined ordering
    const sitesFromDB = await prisma.siteManagement.findMany({
      where: {
        isActive: true,
        status: 'ONLINE' // Only show online sites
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
        descriptionAr: true,
        creditsRequired: true
      }
    });
    
    // Transform database sites to expected format, filtering out disabled sites
    const enabledSites = sitesFromDB
      .filter(site => !disabledSiteIds.has(site.siteId))
      .map(site => ({
        id: site.siteId,
        name: site.name,
        domain: site.domain || '',
        category: site.category.toLowerCase(),
        status: site.status.toLowerCase(),
        premium: site.isPremium,
        description: site.description || '',
        descriptionAr: site.descriptionAr || '',
        enabled: true,
        cost: site.creditsRequired || 1
      }));
    
    console.log(`✅ User-Enabled-Sites: Loaded ${enabledSites.length} sites from database with admin ordering`);
    
    // Get filter parameters from query string
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const premium = searchParams.get('premium');
    const searchQuery = searchParams.get('search');

    // Apply additional filters if provided
    let filteredSites = enabledSites;

    if (category) {
      filteredSites = filteredSites.filter(site => site.category === category);
    }

    if (status) {
      filteredSites = filteredSites.filter(site => site.status === status);
    }

    if (premium !== null) {
      const isPremium = premium === 'true';
      filteredSites = filteredSites.filter(site => site.premium === isPremium);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filteredSites = filteredSites.filter(site => 
        site.name.toLowerCase().includes(query) ||
        site.domain.toLowerCase().includes(query) ||
        site.description.toLowerCase().includes(query) ||
        site.descriptionAr.toLowerCase().includes(query)
      );
    }

    // Group sites by category for easier frontend consumption
    const sitesByCategory = filteredSites.reduce((acc, site) => {
      if (!acc[site.category]) {
        acc[site.category] = [];
      }
      acc[site.category].push(site);
      return acc;
    }, {} as Record<string, any[]>);

    // Calculate statistics
    const stats = {
      totalEnabled: enabledSites.length,
      totalFiltered: filteredSites.length,
      byCategory: Object.keys(sitesByCategory).reduce((acc, category) => {
        acc[category] = sitesByCategory[category].length;
        return acc;
      }, {} as Record<string, number>),
      byStatus: filteredSites.reduce((acc, site) => {
        acc[site.status] = (acc[site.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      premiumSites: filteredSites.filter(site => site.premium).length,
      freeSites: filteredSites.filter(site => !site.premium).length
    };

    return NextResponse.json({
      success: true,
      sites: filteredSites,
      sitesByCategory,
      stats,
      filters: {
        category: category || null,
        status: status || null,
        premium: premium || null,
        search: searchQuery || null
      }
    });

  } catch (error) {
    console.error('Error fetching user enabled sites:', error);
    return NextResponse.json({ 
      error: 'Failed to fetch enabled sites',
      success: false 
    }, { status: 500 });
  }
}
