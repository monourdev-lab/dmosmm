import { NextRequest, NextResponse } from 'next/server';
import { PlatformManager } from '@/lib/services/platformManager';

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not available in production' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q') || 'nature';
  const limit = parseInt(searchParams.get('limit') || '6', 10);

  const pm = new PlatformManager();

  const out: any = { query: q, limit };

  try {
    const freepik = await pm.searchPlatform('freepik', { query: q, limit });
    out.freepik = {
      count: freepik.results.length,
      sample: freepik.results.slice(0, 3).map(r => ({ id: r.id, title: r.title, thumbnail: r.thumbnail, url: r.originalUrl }))
    };
  } catch (e: any) {
    out.freepikError = e?.message || String(e);
  }

  try {
    const adobe = await pm.searchPlatform('adobe-stock', { query: q, limit });
    out.adobeStock = {
      count: adobe.results.length,
      sample: adobe.results.slice(0, 3).map(r => ({ id: r.id, title: r.title, thumbnail: r.thumbnail, url: r.originalUrl }))
    };
  } catch (e: any) {
    out.adobeError = e?.message || String(e);
  }

  return NextResponse.json(out);
}