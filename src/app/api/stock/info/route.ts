import { NextRequest, NextResponse } from 'next/server';

const API_BASE_URL = process.env.MAIN_API_URL || 'https://nehtw.com/api';
const API_KEY = process.env.MAIN_API_KEY;

export async function GET(request: NextRequest) {
  try {
    if (!API_KEY) {
      console.error('MAIN_API_KEY environment variable is required');
      return NextResponse.json(
        { error: 'API configuration error' },
        { status: 500 }
      );
    }

    const { searchParams } = new URL(request.url);
    const site = searchParams.get('site');
    const id = searchParams.get('id');
    const url = searchParams.get('url');

    if (!site || !id) {
      return NextResponse.json(
        { error: 'Missing required parameters: site and id' },
        { status: 400 }
      );
    }

    let apiUrl = `${API_BASE_URL}/stockinfo/${site}/${id}`;
    if (url) {
      apiUrl += `?url=${encodeURIComponent(url)}`;
    }
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'X-Api-Key': API_KEY,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.error(`Stock info API error: ${response.status}`);
      return NextResponse.json(
        { error: `API request failed: ${response.status} ${response.statusText}` },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('❌ Error fetching stock info:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
