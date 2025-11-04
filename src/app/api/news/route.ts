import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AnnouncementType } from '@prisma/client';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const type = searchParams.get('type') as AnnouncementType | null;

    const skip = (page - 1) * limit;

    const where = {
      isActive: true,
      publishAt: {
        lte: new Date(),
      },
      OR: [
        { expiresAt: null },
        { expiresAt: { gt: new Date() } }
      ],
      ...(type && { type })
    };

    const [newsItems, total] = await Promise.all([
      prisma.news.findMany({
        where,
        orderBy: [
          { priority: 'desc' },
          { publishAt: 'desc' }
        ],
        skip,
        take: limit,
        include: {
          creator: {
            select: {
              name: true,
              email: true
            }
          }
        }
      }),
      prisma.news.count({ where })
    ]);

    const formattedNews = newsItems.map(newsItem => ({
      id: newsItem.id,
      title: newsItem.title,
      content: newsItem.content,
      type: newsItem.type,
      typeLabel: mapAnnouncementTypeToLabel(newsItem.type),
      typeIcon: getTypeIcon(newsItem.type),
      typeColor: getTypeColor(newsItem.type),
      priority: newsItem.priority,
      publishAt: newsItem.publishAt,
      expiresAt: newsItem.expiresAt,
      createdAt: newsItem.createdAt,
      updatedAt: newsItem.updatedAt,
      viewCount: newsItem.viewCount,
      clickCount: newsItem.clickCount,
      creator: newsItem.creator
    }));

    return NextResponse.json({ 
      success: true, 
      news: formattedNews,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    })

  } catch (error) {
    console.error('Error fetching news:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch news' },
      { status: 500 }
    )
  }
}

function getTypeIcon(type: AnnouncementType): string {
  switch (type) {
    case 'ANNOUNCEMENT':
      return '📢'
    case 'UPDATE':
      return '🔄'
    case 'MAINTENANCE':
      return '🔧'
    case 'NEW_FEATURE':
      return '✨'
    case 'WARNING':
      return '⚠️'
    default:
      return '📰'
  }
}

function getTypeColor(type: AnnouncementType): string {
  switch (type) {
    case 'ANNOUNCEMENT':
      return 'blue'
    case 'UPDATE':
      return 'green'
    case 'MAINTENANCE':
      return 'orange'
    case 'NEW_FEATURE':
      return 'purple'
    case 'WARNING':
      return 'red'
    default:
      return 'gray'
  }
}

function mapAnnouncementTypeToLabel(type: AnnouncementType): string {
  const typeMap: Record<AnnouncementType, string> = {
    ANNOUNCEMENT: 'إعلان',
    UPDATE: 'تحديث',
    MAINTENANCE: 'صيانة',
    NEW_FEATURE: 'ميزة جديدة',
    WARNING: 'تحذير'
  }
  return typeMap[type] || type
}
