import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getUserEnabledSites } from '@/lib/userSitePermissions';

// GET - Get sites that are enabled for the current user
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get enabled sites for the current user
    const enabledSites = await getUserEnabledSites(session.user.id);
    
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
