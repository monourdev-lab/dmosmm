import { isValidUrl } from './utils';

// Allowed domains for security
const ALLOWED_DOMAINS = [
  'shutterstock.com',
  'www.shutterstock.com',
  'gettyimages.com',
  'www.gettyimages.com', 
  'freepik.com',
  'www.freepik.com',
  'adobe.com',
  'stock.adobe.com',
  'unsplash.com',
  'www.unsplash.com',
  'pexels.com',
  'www.pexels.com',
  'pixabay.com',
  'www.pixabay.com',
  'depositphotos.com',
  'www.depositphotos.com',
  'dreamstime.com',
  'www.dreamstime.com',
  'istockphoto.com',
  'www.istockphoto.com',
  'vecteezy.com',
  'www.vecteezy.com',
  'elements.envato.com',
  'www.elements.envato.com'
];

// Blocked private/internal IP ranges
const BLOCKED_IP_PATTERNS = [
  /^127\./, // 127.0.0.0/8 - loopback
  /^10\./, // 10.0.0.0/8 - private
  /^172\.(1[6-9]|2[0-9]|3[01])\./, // 172.16.0.0/12 - private  
  /^192\.168\./, // 192.168.0.0/16 - private
  /^169\.254\./, // 169.254.0.0/16 - link-local
  /^0\./, // 0.0.0.0/8 - this network
  /^224\./, // 224.0.0.0/4 - multicast
  /^240\./, // 240.0.0.0/4 - reserved
  /^::1$/, // IPv6 loopback
  /^fe80:/, // IPv6 link-local
  /^fc00:/, // IPv6 unique local
];

const BLOCKED_PROTOCOLS = [
  'file:', 
  'ftp:', 
  'data:', 
  'javascript:', 
  'vbscript:',
  'tel:',
  'sms:',
  'mailto:'
];

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  sanitizedUrl?: string;
}

export function validateSecureUrl(inputUrl: string): ValidationResult {
  // Basic validation
  if (!inputUrl || typeof inputUrl !== 'string') {
    return { isValid: false, error: 'URL is required' };
  }

  // Length check
  if (inputUrl.length > 2048) {
    return { isValid: false, error: 'URL too long' };
  }

  // Trim and sanitize
  const url = inputUrl.trim();
  
  // Format validation
  if (!isValidUrl(url)) {
    return { isValid: false, error: 'Invalid URL format' };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch (error) {
    return { isValid: false, error: 'Cannot parse URL' };
  }

  // Protocol check
  if (!parsedUrl.protocol.startsWith('http')) {
    return { isValid: false, error: 'Only HTTP/HTTPS protocols allowed' };
  }

  // Block dangerous protocols
  for (const protocol of BLOCKED_PROTOCOLS) {
    if (parsedUrl.protocol === protocol) {
      return { isValid: false, error: 'Protocol not allowed' };
    }
  }

  // Domain whitelist check
  const hostname = parsedUrl.hostname.toLowerCase();
  if (!ALLOWED_DOMAINS.includes(hostname)) {
    return { isValid: false, error: 'Domain not supported' };
  }

  // IP address check (prevent direct IP access)
  if (isIPAddress(hostname)) {
    return { isValid: false, error: 'Direct IP access not allowed' };
  }

  // Check for private/internal IPs
  for (const pattern of BLOCKED_IP_PATTERNS) {
    if (pattern.test(hostname)) {
      return { isValid: false, error: 'Private/internal networks blocked' };
    }
  }

  // Check for suspicious patterns
  if (hostname.includes('localhost') || hostname.includes('0.0.0.0')) {
    return { isValid: false, error: 'Localhost access blocked' };
  }

  // Path validation - prevent directory traversal
  if (parsedUrl.pathname.includes('../') || parsedUrl.pathname.includes('..\\')) {
    return { isValid: false, error: 'Path traversal detected' };
  }

  // Query parameter validation
  const searchParams = parsedUrl.searchParams;
  const paramKeys = Array.from(searchParams.keys());
  for (let i = 0; i < paramKeys.length; i++) {
    const key = paramKeys[i];
    const value = searchParams.get(key) || '';
    if (key.length > 100 || value.length > 500) {
      return { isValid: false, error: 'Query parameters too long' };
    }
  }

  return { 
    isValid: true, 
    sanitizedUrl: parsedUrl.toString() 
  };
}

function isIPAddress(hostname: string): boolean {
  // IPv4 regex
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  
  // IPv6 regex (simplified)
  const ipv6Regex = /^([0-9a-f]{1,4}:){7}[0-9a-f]{1,4}$/i;
  
  return ipv4Regex.test(hostname) || ipv6Regex.test(hostname);
}

export function getSafeHeaders(): HeadersInit {
  return {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
    'Accept-Language': 'en-US,en;q=0.9,ar;q=0.8',
    'Accept-Encoding': 'gzip, deflate, br',
    'Cache-Control': 'max-age=0',
    'Sec-Ch-Ua': '"Not_A Brand";v="8", "Chromium";v="120", "Google Chrome";v="120"',
    'Sec-Ch-Ua-Mobile': '?0',
    'Sec-Ch-Ua-Platform': '"macOS"',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Sec-Fetch-User': '?1',
    'Upgrade-Insecure-Requests': '1',
  };
}

export function getSafeFetchOptions(): RequestInit {
  return {
    method: 'GET',
    headers: getSafeHeaders(),
    redirect: 'manual', // Prevent automatic redirects
    signal: AbortSignal.timeout(5000), // Shorter timeout
  };
}
