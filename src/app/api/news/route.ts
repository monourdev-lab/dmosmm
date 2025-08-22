import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic';
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '4')

    // Return placeholder news since News model doesn't exist in schema
    const news = [
      {
        id: 'welcome',
        titleAr: 'مرحباً بك في دكان مصمم',
        title: 'Welcome to DokanMosmm',
        descriptionAr: 'نحن سعداء بانضمامك إلينا. ابدأ رحلتك في تحميل أفضل الملفات التصميمية.',
        description: 'We are happy to have you join us. Start your journey downloading the best design files.',
        type: 'ترحيب',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },
      {
        id: 'feature-update',
        titleAr: 'تحديث جديد: دعم التحميل المجمع',
        title: 'New Feature: Bulk Download Support',
        descriptionAr: 'يمكنك الآن تحميل عدة ملفات في وقت واحد لتوفير الوقت والجهد.',
        description: 'You can now download multiple files at once to save time and effort.',
        type: 'جديد',
        createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
        updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'system-maintenance',
        titleAr: 'صيانة مجدولة للنظام',
        title: 'Scheduled System Maintenance',
        descriptionAr: 'سيتم إجراء صيانة مجدولة للنظام يوم الجمعة القادم لتحسين الأداء.',
        description: 'Scheduled system maintenance will be performed next Friday to improve performance.',
        type: 'إشعار',
        createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 1 week ago
        updatedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'new-providers',
        titleAr: 'إضافة مزودين جدد',
        title: 'New Providers Added',
        descriptionAr: 'تمت إضافة مزودين جدد للمنصة لتوفير المزيد من الخيارات.',
        description: 'New providers have been added to the platform to provide more options.',
        type: 'إضافة',
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days ago
        updatedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
      }
    ]

    return NextResponse.json({ 
      success: true, 
      news: news.map(item => ({
        id: item.id,
        title: item.titleAr || item.title,
        description: item.descriptionAr || item.description,
        type: item.type || 'إعلان',
        createdAt: item.createdAt, // Keep consistent field name
        date: item.createdAt, // Also provide date for backward compatibility
        // Map type to icon and color
        icon: getTypeIcon(item.type),
        color: getTypeColor(item.type)
      }))
    })

  } catch (error) {
    console.error('Error fetching news:', error)
    return NextResponse.json(
      { error: 'Failed to fetch news' }, 
      { status: 500 }
    )
  }
}

function getTypeIcon(type: string): string {
  const iconMap: { [key: string]: string } = {
    'جديد': 'Zap',
    'تحديث': 'Gift', 
    'إضافة': 'TrendingUp',
    'إشعار': 'Bell',
    'ترحيب': 'Star',
    'news': 'Zap',
    'update': 'Gift',
    'feature': 'TrendingUp',
    'notification': 'Bell',
    'welcome': 'Star'
  }
  return iconMap[type?.toLowerCase()] || 'Bell'
}

function getTypeColor(type: string): string {
  const colorMap: { [key: string]: string } = {
    'جديد': 'bg-green-100 text-green-800',
    'تحديث': 'bg-blue-100 text-blue-800',
    'إضافة': 'bg-purple-100 text-purple-800', 
    'إشعار': 'bg-yellow-100 text-yellow-800',
    'ترحيب': 'bg-pink-100 text-pink-800',
    'news': 'bg-green-100 text-green-800',
    'update': 'bg-blue-100 text-blue-800',
    'feature': 'bg-purple-100 text-purple-800',
    'notification': 'bg-yellow-100 text-yellow-800',
    'welcome': 'bg-pink-100 text-pink-800'
  }
  return colorMap[type?.toLowerCase()] || 'bg-gray-100 text-gray-800'
}
