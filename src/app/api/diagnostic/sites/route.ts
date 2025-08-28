import { NextRequest, NextResponse } from 'next/server';
import { parseStockUrl, getStockInfo } from '@/services/stockApi';

const API_BASE_URL = 'https://nehtw.com/api';
const API_KEY = 'bXuvzLOYkSLVLWfI2Mm9v8iwTAscJc';

// Test URLs for each supported site
const TEST_URLS = {
  freepik: 'https://www.freepik.com/premium-vector/islamic-culture-illustrations_412045198.htm',
  shutterstock: 'https://www.shutterstock.com/image-photo/beautiful-landscape-123456789',
  adobestock: 'https://stock.adobe.com/images/beautiful-landscape/123456789',
  istockphoto: 'https://www.istockphoto.com/photo/beautiful-landscape-gm123456789',
  depositphotos: 'https://depositphotos.com/123456789/stock-photo-beautiful-landscape.html',
  dreamstime: 'https://www.dreamstime.com/beautiful-landscape-image123456789',
  vectorstock: 'https://www.vectorstock.com/royalty-free-vector/beautiful-landscape-vector-123456789',
  vecteezy: 'https://www.vecteezy.com/vector-art/364882-muslim-reading-al-quran-vector',
  envato: 'https://elements.envato.com/some-title-ABCDEF'
};

interface DiagnosticResult {
  site: string;
  status: 'working' | 'error' | 'parsing_failed';
  urlParsing: {
    success: boolean;
    extractedSite: string | null;
    extractedId: string | null;
  };
  apiTest: {
    success: boolean;
    error?: string;
    response?: any;
  };
  supportedByProvider: boolean;
  userFacingCost: number;
}

export async function GET(request: NextRequest) {
  try {
    console.log('🔬 Starting diagnostic test for all supported sites...');
    
    // Get supported sites from provider
    const sitesResponse = await fetch(`${API_BASE_URL}/stocksites`, {
      headers: {
        'X-Api-Key': API_KEY,
        'Content-Type': 'application/json',
      },
    });
    
    const supportedSites = sitesResponse.ok ? await sitesResponse.json() : {};
    console.log('🏠 Provider supported sites:', Object.keys(supportedSites).length);
    
    const results: DiagnosticResult[] = [];
    
    // Test each site
    for (const [siteName, testUrl] of Object.entries(TEST_URLS)) {
      console.log(`🧪 Testing ${siteName}...`);
      
      const result: DiagnosticResult = {
        site: siteName,
        status: 'error',
        urlParsing: {
          success: false,
          extractedSite: null,
          extractedId: null
        },
        apiTest: {
          success: false
        },
        supportedByProvider: siteName in supportedSites,
        userFacingCost: 0
      };
      
      try {
        // Test URL parsing
        const parsed = parseStockUrl(testUrl);
        result.urlParsing = {
          success: !!(parsed.site && parsed.id),
          extractedSite: parsed.site,
          extractedId: parsed.id
        };
        
        if (result.urlParsing.success && parsed.site && parsed.id) {
          // Test API call
          try {
            const stockInfo = await getStockInfo(parsed.site, parsed.id, testUrl);
            result.apiTest = {
              success: stockInfo.success === true,
              response: stockInfo,
              error: stockInfo.success ? undefined : stockInfo.message
            };
            
            if (result.apiTest.success) {
              result.status = 'working';
            }
          } catch (apiError) {
            result.apiTest = {
              success: false,
              error: apiError instanceof Error ? apiError.message : 'API call failed'
            };
          }
        } else {
          result.status = 'parsing_failed';
        }
        
      } catch (error) {
        result.apiTest = {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        };
      }
      
      results.push(result);
    }
    
    // Summary
    const workingSites = results.filter(r => r.status === 'working').length;
    const totalSites = results.length;
    
    console.log(`✅ Diagnostic complete: ${workingSites}/${totalSites} sites working`);
    
    return NextResponse.json({
      success: true,
      summary: {
        total: totalSites,
        working: workingSites,
        failed: totalSites - workingSites,
        providerSites: Object.keys(supportedSites).length
      },
      results,
      providerSites: supportedSites
    });
    
  } catch (error) {
    console.error('❌ Diagnostic error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Diagnostic failed'
    }, { status: 500 });
  }
}
