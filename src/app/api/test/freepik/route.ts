import { NextRequest, NextResponse } from 'next/server';
import { parseStockUrl } from '@/services/stockApi';
import { parseStockUrlAdvanced } from '@/lib/urlUtils';

export async function GET(request: NextRequest) {
  const testUrl = 'https://www.freepik.com/premium-vector/islamic-culture-illustrations_412045198.htm#fromView=search&page=1&position=0&uuid=1fc08962-23ca-41c5-bf5d-98caa43f11db&query=Muslim';
  
  try {
    console.log('🧪 Testing Freepik URL parsing...');
    
    // Test stockApi parsing
    const stockResult = parseStockUrl(testUrl);
    console.log('📊 StockAPI result:', stockResult);
    
    // Test urlUtils parsing
    const utilsResult = parseStockUrlAdvanced(testUrl);
    console.log('🔧 UrlUtils result:', utilsResult);
    
    // Test API call
    let apiResult = null;
    if (stockResult.site && stockResult.id) {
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
    
    return NextResponse.json({
      success: true,
      testUrl,
      results: {
        stockApi: stockResult,
        urlUtils: utilsResult,
        apiCall: apiResult
      },
      analysis: {
        stockApiWorking: !!(stockResult.site && stockResult.id),
        urlUtilsWorking: !!(utilsResult.site && utilsResult.id),
        apiWorking: !!(apiResult && apiResult.success),
        overallStatus: (stockResult.site && stockResult.id && apiResult?.success) ? 'WORKING' : 'FAILED'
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
