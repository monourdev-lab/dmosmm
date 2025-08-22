import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = 'https://nehtw.com/api';
const API_KEY = 'bXuvzLOYkSLVLWfI2Mm9v8iwTAscJc';

export async function GET(request: NextRequest) {
  try {
    console.log('🔄 API Route: Fetching supported sites...');
    
    const response = await fetch(`${API_BASE_URL}/stocksites`, {
      method: 'GET',
      headers: {
        'X-Api-Key': API_KEY,
        'Content-Type': 'application/json',
      },
    });

    console.log('📡 API Route: Response status:', response.status);
    console.log('📡 API Route: Response ok:', response.ok);

    if (!response.ok) {
      console.error('❌ API Route: HTTP error:', response.status, response.statusText);
      return NextResponse.json(
        { error: `HTTP ${response.status}: ${response.statusText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('✅ API Route: Received data with', Object.keys(data).length, 'entries');

    // Filter out non-site data like notificationChannel
    const { notificationChannel, ...sites } = data;
    console.log('🏠 API Route: Filtered to', Object.keys(sites).length, 'sites');

    return NextResponse.json(sites);
  } catch (error) {
    console.error('❌ API Route: Error fetching supported sites:', error);
    return NextResponse.json(
      { error: 'Failed to fetch supported sites', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
