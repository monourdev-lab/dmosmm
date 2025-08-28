import { NextRequest, NextResponse } from 'next/server';
import { parseStockUrl } from '@/services/stockApi';
import { parseStockUrlAdvanced } from '@/lib/urlUtils';

export async function GET(request: NextRequest) {
  // Test multiple URL types
  const testUrls = [
    {
      type: 'premium-vector',
      url: 'https://www.freepik.com/premium-vector/islamic-culture-illustrations_412045198.htm#fromView=search&page=1&position=0&uuid=1fc08962-23ca-41c5-bf5d-98caa43f11db&query=Muslim'
    },
    {
      type: 'premium-ai-image', 
      url: 'https://www.freepik.com/premium-ai-image/ai-generated-artwork_123456789'
    },
    {
      type: 'free-photo',
      url: 'https://www.freepik.com/free-photo/beautiful-landscape_987654321'
    },
    {
      type: 'premium-psd',
      url: 'https://www.freepik.com/premium-psd/social-media-template_555666777'
    }
  ];
  
  try {
    console.log('🧪 Testing Freepik URL parsing for multiple types...');
    
    const results = [];
    
    for (const testCase of testUrls) {
      console.log(`\n--- Testing ${testCase.type} ---`);
      console.log(`URL: ${testCase.url}`);
      
      // Test stockApi parsing
      const stockResult = parseStockUrl(testCase.url);
      console.log('📊 StockAPI result:', stockResult);
      
      // Test urlUtils parsing
      const utilsResult = parseStockUrlAdvanced(testCase.url);
      console.log('🔧 UrlUtils result:', utilsResult);
      
      // Test API call for first test case only (to avoid hitting API limits)
      let apiResult = null;
      if (testCase.type === 'premium-vector' && stockResult.site && stockResult.id) {
        try {
          const response = await fetch(`${process.env.MAIN_API_URL}/stockinfo/${stockResult.site}/${stockResult.id}`, {
            headers: {
              'X-Api-Key': process.env.MAIN_API_KEY || '',
              'Content-Type': 'application/json',
            },
          });
          apiResult = await response.json();
          console.log('🌐 API result:', apiResult);
        } catch (apiError) {
          console.error('❌ API call failed:', apiError);
          apiResult = { error: 'API call failed' };
        }
      }
      
      results.push({
        type: testCase.type,
        url: testCase.url,
        stockApi: stockResult,
        urlUtils: utilsResult,
        apiCall: apiResult,
        working: !!(stockResult.site && stockResult.id && utilsResult.site && utilsResult.id)
      });
    }
    
    return NextResponse.json({
      success: true,
      results,
      summary: {
        totalTests: testUrls.length,
        passed: results.filter(r => r.working).length,
        failed: results.filter(r => !r.working).length
      }
    });
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Test failed'
    }, { status: 500 });
  }
}
