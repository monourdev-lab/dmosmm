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

    const apiUrl = `${API_BASE_URL}/stocksites`;
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'X-Api-Key': API_KEY,
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      console.error(`Supported sites API error: ${response.status}`);
      return NextResponse.json(
        { error: `API request failed: ${response.status} ${response.statusText}` },
        { status: response.status }
      );
    }
    
    const data = await response.json();
    
    return NextResponse.json(data);
  } catch (error) {
    console.error('❌ Error fetching supported sites:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
