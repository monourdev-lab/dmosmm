// Stock API Service for NEH API
import { logger, logApiCall, logError } from '@/lib/logger';

const API_BASE_URL = process.env.MAIN_API_URL || 'https://nehtw.com/api';
const API_KEY = process.env.MAIN_API_KEY;

// Only throw error on server side or when API_KEY is actually needed
const validateApiKey = () => {
  if (!API_KEY) {
    throw new Error('MAIN_API_KEY environment variable is required');
  }
  return API_KEY;
};

// Headers for all API requests
const getHeaders = () => {
  const apiKey = validateApiKey(); // Validate API key when headers are requested
  return {
    // Use provider's expected header name consistently
    'X-API-KEY': apiKey,
    'Content-Type': 'application/json',
  };
};

// Extract site and ID from URL
export const parseStockUrl = (url: string): { site: string | null; id: string | null } => {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();
    const fullUrl = url.toLowerCase();
    
    logger.debug('Parsing URL', { hostname });
    
    // Shutterstock patterns
    if (hostname.includes('shutterstock.com')) {
      // Common patterns: 
      // https://www.shutterstock.com/image-photo/beautiful-landscape-123456789
      // https://www.shutterstock.com/image-vector/abstract-design-987654321
      const match = url.match(/shutterstock\.com\/[^/]+\/[^-]+-([0-9]+)/) || 
                   url.match(/shutterstock\.com\/.*?([0-9]{8,})/) ||
                   url.match(/([0-9]{8,})/);
      const id = match ? match[1] : null;
      logger.debug('Shutterstock ID extracted', { id });
      return { site: 'shutterstock', id };
    }
    
    // Adobe Stock patterns - comprehensive matching including country codes
    if (hostname.includes('adobestock.com') || hostname.includes('stock.adobe.com')) {
      // Common patterns:
      // https://stock.adobe.com/images/beautiful-landscape/123456789
      // https://stock.adobe.com/uk/images/.../499605625
      // https://stock.adobe.com/fr/images/.../123456
      // https://stock.adobe.com/photo/mountain-landscape/123456789
      // Also support: https://stock.adobe.com/stock-photo/id/1083339567
      const match =
        // Standard image/video paths with ID segment
        url.match(/stock\.adobe\.com\/(?:[a-z]{2}\/)?(?:photo|image|video|images|illustrations|vectors)\/[^\/]*?\/?([0-9]+)(?:[\/?#]|$)/) ||
        // New stock-* paths that include /id/<ID>
        url.match(/stock\.adobe\.com\/(?:[a-z]{2}\/)?stock-[^\/]+\/(?:id|ID)\/([0-9]+)(?:[\/?#]|$)/) ||
        // Generic: any path segment that ends with digits (no trailing slash required)
        url.match(/stock\.adobe\.com\/.*?\/([0-9]{6,})(?:[\/?#]|$)/) ||
        // Fallbacks
        url.match(/stock\.adobe\.com\/([0-9]{6,})(?:[\/?#]|$)/) ||
        url.match(/adobestock\.com\/.*?([0-9]{6,})(?:[\/?#]|$)/) ||
        url.match(/([0-9]{6,})(?:$|[\/?#])/);
      const id = match ? match[1] : null;
      logger.debug('Adobe Stock ID extracted', { id, pattern: 'enhanced+stock-id' });
      return { site: 'adobestock', id };
    }
    
    // Freepik patterns
    if (hostname.includes('freepik.com')) {
      // Common patterns:
      // https://www.freepik.com/free-photo/beautiful-landscape_123456.htm
      // https://www.freepik.com/premium-vector/abstract-design_987654.htm
      // https://www.freepik.com/premium-ai-image/ai-generated-content_123456789
      const match = url.match(/freepik\.com\/(?:free-photo|free-vector|free-psd|premium-photo|premium-vector|premium-psd|premium-ai-image)\/.*?_([0-9]+)/) ||
                   url.match(/freepik\.com\/.*?_([0-9]+)\.htm/) ||
                   url.match(/freepik\.com\/.*?_([0-9]+)/) ||
                   url.match(/freepik\.com\/.*?-([0-9]+)/) ||
                   url.match(/_([0-9]+)/);
      const id = match ? match[1] : null;
      logger.debug('Freepik ID extracted', { id, url });
      return { site: 'freepik', id };
    }
    
    // iStock patterns
    if (hostname.includes('istockphoto.com')) {
      // Common patterns:
      // https://www.istockphoto.com/photo/beautiful-landscape-gm123456789
      // https://www.istockphoto.com/vector/abstract-design-gm987654321
      const match = url.match(/istockphoto\.com\/.*?gm([0-9]+)/) ||
                   url.match(/istockphoto\.com\/.*?-([0-9]{8,})/) ||
                   url.match(/gm([0-9]+)/);
      const id = match ? match[1] : null;
      logger.debug('iStock ID extracted', { id });
      return { site: 'istockphoto', id };
    }
    
    // Depositphotos patterns
    if (hostname.includes('depositphotos.com')) {
      // Common patterns:
      // https://depositphotos.com/123456789/stock-photo-beautiful-landscape.html
      // https://depositphotos.com/vector-images/abstract-design-987654321.html
      const match = url.match(/depositphotos\.com\/([0-9]+)/) ||
                   url.match(/([0-9]{6,})/);
      const id = match ? match[1] : null;
      logger.debug('Depositphotos ID extracted', { id });
      return { site: 'depositphotos', id };
    }
    
    // Dreamstime patterns
    if (hostname.includes('dreamstime.com')) {
      // Common patterns:
      // https://www.dreamstime.com/beautiful-landscape-image123456789
      // https://www.dreamstime.com/stock-photo-abstract-design-image987654321
      const match = url.match(/dreamstime\.com\/.*?image([0-9]+)/) ||
                   url.match(/dreamstime\.com\/.*?-([0-9]{6,})/) ||
                   url.match(/image([0-9]+)/);
      const id = match ? match[1] : null;
      console.log('Dreamstime ID:', id);
      return { site: 'dreamstime', id };
    }
    
    // 123RF patterns
    if (hostname.includes('123rf.com')) {
      // Common patterns:
      // https://www.123rf.com/photo_123456789_beautiful-landscape.html
      // https://www.123rf.com/clipart-vector/abstract-design_987654321.html
      const match = url.match(/123rf\.com\/.*?_([0-9]+)_/) ||
                   url.match(/123rf\.com\/.*?([0-9]{6,})/) ||
                   url.match(/_([0-9]+)_/);
      const id = match ? match[1] : null;
      console.log('123RF ID:', id);
      return { site: '123rf', id };
    }
    
    // VectorStock patterns
    if (hostname.includes('vectorstock.com')) {
      // Common patterns:
      // https://www.vectorstock.com/royalty-free-vector/beautiful-landscape-vector-123456789
      // https://www.vectorstock.com/royalty-free-photos/abstract-design-photo-987654321
      const match = url.match(/vectorstock\.com\/.*?-([0-9]+)$/) ||
                   url.match(/vectorstock\.com\/.*?vector-([0-9]+)/) ||
                   url.match(/vectorstock\.com\/.*?photo-([0-9]+)/) ||
                   url.match(/-([0-9]{6,})$/);
      const id = match ? match[1] : null;
      console.log('VectorStock ID:', id);
      return { site: 'vectorstock', id };
    }
    
    // Getty Images patterns
    if (hostname.includes('gettyimages.com')) {
      const match = url.match(/gettyimages\.com\/.*?-([0-9]+)$/) ||
                   url.match(/gettyimages\.com\/.*?\/([0-9]+)/) ||
                   url.match(/-([0-9]{6,})$/);
      const id = match ? match[1] : null;
      console.log('Getty Images ID:', id);
      return { site: 'gettyimages', id };
    }
    
    // Pond5 patterns
    if (hostname.includes('pond5.com')) {
      const match = url.match(/pond5\.com\/.*?\/([0-9]+)/) ||
                   url.match(/([0-9]{6,})/);
      const id = match ? match[1] : null;
      console.log('Pond5 ID:', id);
      return { site: 'pond5', id };
    }
    
    // Storyblocks patterns  
    if (hostname.includes('storyblocks.com') || hostname.includes('videoblocks.com') || hostname.includes('audioblocks.com')) {
      const match = url.match(/blocks\.com\/.*?\/([0-9]+)/) ||
                   url.match(/([0-9]{6,})/);
      const id = match ? match[1] : null;
      console.log('Storyblocks ID:', id);
      return { site: 'storyblocks', id };
    }
    
    // Pngtree patterns
    if (hostname.includes('pngtree.com')) {
      const match = url.match(/pngtree\.com\/.*?_([0-9]+)\.html/) ||
                   url.match(/pngtree\.com\/.*?\/([0-9]+)/) ||
                   url.match(/_([0-9]+)\.html/);
      const id = match ? match[1] : null;
      console.log('Pngtree ID:', id);
      return { site: 'pngtree', id };
    }
    
    // Vecteezy patterns
    if (hostname.includes('vecteezy.com')) {
      // Common patterns:
      // https://www.vecteezy.com/vector-art/364882-muslim-reading-al-quran-vector
      // https://www.vecteezy.com/photo/123456-some-photo-title
      // https://www.vecteezy.com/video/789012-video-title
      const match = url.match(/vecteezy\.com\/(?:vector-art|photo|video)\/([0-9]+)-/) ||
                   url.match(/vecteezy\.com\/.*?\/([0-9]+)-/) ||
                   url.match(/\/([0-9]{4,})-/);
      const id = match ? match[1] : null;
      console.log('Vecteezy ID:', id);
      return { site: 'vecteezy', id };
    }
    
    // Envato Elements patterns
    if (hostname.includes('elements.envato.com')) {
      // Common patterns:
      // https://elements.envato.com/some-title-ABCDEF
      // https://elements.envato.com/item/123456
      // https://elements.envato.com/category/some-title-ABCDEF
      const match = url.match(/elements\.envato\.com\/.*?-([A-Z0-9]{6,})(?:\/|$)/) ||
                   url.match(/elements\.envato\.com\/item\/([0-9]+)/) ||
                   url.match(/-([A-Z0-9]{6,})(?:\/|$)/);
      const id = match ? match[1] : null;
      console.log('Envato Elements ID:', id);
      return { site: 'envato', id };
    }
    
    console.log('No matching site found for:', hostname);
    return { site: null, id: null };
  } catch (error) {
    console.error('Error parsing URL:', error);
    return { site: null, id: null };
  }
};

// Step 1: Get stock information (optional)
export const getStockInfo = async (site: string, id: string, url?: string) => {
  try {
    let apiUrl = `${API_BASE_URL}/stockinfo/${site}/${id}`;
    if (url) {
      apiUrl += `?url=${encodeURIComponent(url)}`;
    }
    
    // Only log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Making API call to stock info endpoint');
    }
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error getting stock info');
    return {
      error: true,
      message: 'Network error occurred'
    };
  }
};

// Step 2: Order stock download
export const orderStock = async (site: string, id: string, url?: string) => {
  try {
    let apiUrl = `${API_BASE_URL}/stockorder/${site}/${id}`;
    if (url) {
      apiUrl += `?url=${encodeURIComponent(url)}`;
    }
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error ordering stock:', error);
    throw error;
  }
};

// Step 3: Check order status
export const checkOrderStatus = async (taskId: string, responseType: 'any' | 'gdrive' = 'any') => {
  try {
    const apiUrl = `${API_BASE_URL}/order/${taskId}/status?responsetype=${responseType}`;
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error checking order status:', error);
    throw error;
  }
};

// Step 4: Generate download link
export const generateDownloadLink = async (taskId: string, responseType: 'any' | 'gdrive' | 'mydrivelink' | 'asia' = 'any') => {
  try {
    const apiUrl = `${API_BASE_URL}/v2/order/${taskId}/download?responsetype=${responseType}`;
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error generating download link:', error);
    throw error;
  }
};

// Cancel order
export const cancelOrder = async (taskId: string) => {
  try {
    const apiUrl = `${API_BASE_URL}/order/${taskId}/cancel`;
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error canceling order:', error);
    throw error;
  }
};

// Get supported stock sites
export const getSupportedSites = async () => {
  try {
    const apiUrl = `${API_BASE_URL}/stocksites`;
    console.log('🌐 getSupportedSites: Making request to', apiUrl);
    console.log('🔑 Headers:', getHeaders());
    
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: getHeaders(),
    });
    
    console.log('📡 Response status:', response.status);
    console.log('📡 Response OK:', response.ok);
    console.log('📡 Response headers:', Object.fromEntries(response.headers.entries()));
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('✅ getSupportedSites: Received data', data);
    console.log('📊 Data keys count:', Object.keys(data).length);
    return data;
  } catch (error) {
    console.error('❌ Error getting supported sites:', error);
    if (error instanceof Error) {
      console.error('❌ Error type:', error.constructor.name);
      console.error('❌ Error message:', error.message);
    } else {
      console.error('❌ Unknown error type:', typeof error);
    }
    throw error;
  }
};

// Helper function to create fetch with timeout
const fetchWithTimeout = async (url: string, options: RequestInit, timeout = 10000) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error(`Request timeout after ${timeout}ms`);
    }
    throw error;
  }
};

// Helper function for retry logic with exponential backoff
const retryWithBackoff = async <T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  initialDelay = 1000
): Promise<T> => {
  let lastError;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      if (attempt === maxRetries) {
        break;
      }
      
      // Check if it's a retryable error
      const errorMessage = error instanceof Error ? error.message : String(error);
      const isRetryable = 
        errorMessage.includes('ECONNRESET') ||
        errorMessage.includes('ECONNREFUSED') ||
        errorMessage.includes('ETIMEDOUT') ||
        errorMessage.includes('timeout') ||
        errorMessage.includes('ConnectTimeoutError') ||
        errorMessage.includes('fetch failed');
      
      if (!isRetryable) {
        break;
      }
      
      const delay = initialDelay * Math.pow(2, attempt);
      console.log(`🔄 Retrying balance fetch in ${delay}ms (attempt ${attempt + 2}/${maxRetries + 1})`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError;
};

// Get user balance with improved error handling and retry logic
export const getUserBalance = async () => {
  return retryWithBackoff(async () => {
    const apiUrl = `${API_BASE_URL}/me`;
    console.log('🔍 Fetching balance from:', apiUrl);
    
    const response = await fetchWithTimeout(apiUrl, {
      method: 'GET',
      headers: getHeaders(),
    }, 8000); // 8 second timeout per attempt
    
    console.log('📡 Balance API response status:', response.status);
    console.log('📡 Balance API response ok:', response.ok);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log('💰 Balance API response:', data);
    return data;
  }, 2, 2000); // Max 2 retries, starting with 2 second delay
};

// Get user files
export const getUserFiles = async (page?: number, limit?: number, source?: string, status?: string) => {
  try {
    let apiUrl = '/api/user/downloads';
    const queryParams: string[] = [];

    if (page) queryParams.push(`page=${page}`);
    if (limit) queryParams.push(`limit=${limit}`);
    if (source) queryParams.push(`source=${encodeURIComponent(source)}`);
    if (status) queryParams.push(`status=${encodeURIComponent(status)}`);

    if (queryParams.length > 0) {
      apiUrl += `?${queryParams.join('&')}`;
    }

    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error getting user files:', error);
    throw error;
  }
};

export interface StockInfo {
  success: boolean;
  data?: {
    image: string;
    title: string;
    id: string;
    source: string;
    cost: number;
    ext?: string;
    name?: string;
    author?: string;
    sizeInBytes?: string;
  };
  error?: boolean;
  message?: string;
}

export interface OrderResponse {
  success: boolean;
  task_id?: string;
  error?: boolean;
  message?: string;
}

export interface OrderStatus {
  success: boolean;
  status?: 'processing' | 'ready' | 'error';
  error?: boolean;
  message?: string;
}

export interface DownloadResponse {
  success: boolean;
  status?: 'downloading' | 'ready';
  downloadLink?: string;
  fileName?: string;
  linkType?: string;
  message?: string;
}

// Download a file using the local API (handles credit deduction and logging)
export const downloadFile = async (
  url: string,
  provider: string,
  imageId?: string,
  selectedPlan?: 'credit' | 'monthly',
  subscriptionId?: string,
  captchaToken?: string
) => {
  try {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (captchaToken) {
      headers['X-Captcha-Token'] = captchaToken;
    }

    const response = await fetch('/api/download', {
      method: 'POST',
      headers,
      body: JSON.stringify({ 
        url, 
        source: provider, 
        imageId, 
        selectedPlan,
        ...(subscriptionId && { subscriptionId })
      }),
    });

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error downloading file:', error);
    return {
      success: false,
      error: 'Network error',
      message: 'خطأ في الشبكة'
    };
  }
};

// Redownload a previously downloaded file
export const redownloadFile = async (source: string, imageId: string, originalUrl?: string | null) => {
  try {
    // Only log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('🔄 Redownloading file:', { source, imageId, hasOriginalUrl: !!originalUrl });
    }
    
    // Step 1: Order the stock again, with original URL if available
    const orderResponse = await orderStock(source, imageId, originalUrl || undefined);
    
    if (process.env.NODE_ENV === 'development') {
      console.log('📋 Redownload order response:', orderResponse);
    }
    
    if (!orderResponse.success || !orderResponse.task_id) {
      throw new Error(orderResponse.message || 'Failed to create redownload order');
    }
    
    // Step 2: Poll for completion (similar to the download process)
    const maxAttempts = 30; // 5 minutes max
    let attempts = 0;
    
    const pollStatus = async (): Promise<DownloadResponse> => {
      const statusResponse = await checkOrderStatus(orderResponse.task_id!);
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔍 Redownload status check ${attempts + 1}:`, statusResponse);
      }
      
      if (statusResponse.success) {
        if (statusResponse.status === 'ready') {
          // Generate fresh download link
          const downloadResponse = await generateDownloadLink(orderResponse.task_id!);
          if (process.env.NODE_ENV === 'development') {
            console.log('⬇️ Fresh download link generated:', downloadResponse);
          }
          
          if (downloadResponse.success && downloadResponse.downloadLink) {
            return {
              success: true,
              status: 'ready',
              downloadLink: downloadResponse.downloadLink,
              fileName: downloadResponse.fileName,
              linkType: downloadResponse.linkType
            };
          } else {
            throw new Error(downloadResponse.message || 'Failed to generate download link');
          }
        } else if (statusResponse.status === 'processing') {
          attempts++;
          if (attempts < maxAttempts) {
            // Wait 3 seconds and try again
            await new Promise(resolve => setTimeout(resolve, 3000));
            return pollStatus();
          } else {
            throw new Error('Download timeout - please try again later');
          }
        } else if (statusResponse.status === 'error') {
          throw new Error(statusResponse.message || 'Download failed');
        }
      }
      
      throw new Error(statusResponse.message || 'Failed to check download status');
    };
    
    return await pollStatus();
    
  } catch (error) {
    console.error('❌ Redownload error:', error);
    return {
      success: false,
      status: 'error',
      message: error instanceof Error ? error.message : 'Redownload failed'
    };
  }
};
