import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// GET - Get active announcements for display
export async function GET(request: NextRequest) {
  try {
    const now = new Date();

    // Get active announcements that should be displayed
    const activeAnnouncements = await prisma.announcement.findMany({
      where: {
        isActive: true,
        OR: [
          { publishAt: null },
          { publishAt: { lte: now } }
        ],
        AND: [
          {
            OR: [
              { expiresAt: null },
              { expiresAt: { gt: now } }
            ]
          }
        ]
      },
      orderBy: [
        { priority: 'desc' },
        { createdAt: 'desc' }
      ],
      take: 5, // Limit to 5 most important announcements
      select: {
        id: true,
        title: true,
        content: true,
        type: true,
        priority: true,
        createdAt: true,
        targetRole: true
      }
    });

    // Filter out announcements based on user role if needed
    // For now, we'll show all announcements regardless of target role
    // In a real app, you'd check the user's session and filter accordingly

    return NextResponse.json({
      success: true,
      data: activeAnnouncements
    });
  } catch (error) {
    console.error('Error fetching active announcements:', error);
    return NextResponse.json({ 
      success: false,
      error: 'Failed to fetch announcements' 
    }, { status: 500 });
  }
}
