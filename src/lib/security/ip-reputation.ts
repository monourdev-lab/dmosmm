import { NextRequest } from 'next/server';
import { logEvent, SecurityEventType, SecuritySeverity } from './monitoring';

/**
 * Advanced IP Reputation System
 * Provides comprehensive IP threat intelligence and geo-blocking capabilities
 */

export interface IPReputationData {
  ip: string;
  riskScore: number; // 0-100 scale
  riskLevel: 'SAFE' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  threats: IPThreat[];
  geolocation?: IPGeolocation;
  asn?: ASNInfo;
  lastUpdated: Date;
  isBlocked: boolean;
  blockReason?: string;
  blockUntil?: Date;
  whitelistStatus?: 'TRUSTED' | 'VERIFIED' | 'NONE';
}

export interface IPThreat {
  type: ThreatType;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  source: string;
  description: string;
  firstSeen: Date;
  lastSeen: Date;
  confidence: number; // 0-100
}

export interface IPGeolocation {
  country: string;
  countryCode: string;
  region?: string;
  city?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  isp?: string;
  organization?: string;
  isEU?: boolean;
}

export interface ASNInfo {
  asn: number;
  asnOrg: string;
  route: string;
  type: 'ISP' | 'Hosting' | 'Business' | 'Educational' | 'Government' | 'Military' | 'Unknown';
}

export enum ThreatType {
  MALWARE = 'malware',
  BOTNET = 'botnet',
  SPAM = 'spam',
  PHISHING = 'phishing',
  BRUTE_FORCE = 'brute_force',
  SCANNER = 'scanner',
  PROXY = 'proxy',
  VPN = 'vpn',
  TOR = 'tor',
  SUSPICIOUS = 'suspicious',
  COMPROMISED = 'compromised'
}

export interface GeoBlockingRule {
  id: string;
  type: 'ALLOW' | 'BLOCK' | 'MONITOR';
  countries: string[];
  description: string;
  priority: number;
  active: boolean;
  exceptions?: string[]; // IP addresses or ranges
}

// Configuration
const IP_REPUTATION_CONFIG = {
  maxCacheAge: 24 * 60 * 60 * 1000, // 24 hours
  riskThreshold: {
    low: 20,
    medium: 40,
    high: 60,
    critical: 80
  },
  threatIntelSources: [
    'internal', // Our own threat data
    'abuseipdb',
    'virustotal',
    'threatfox',
    'emerging_threats'
  ],
  blockedCountries: [
    // Add countries to block if needed
    // Example: 'CN', 'RU', 'KP'
  ],
  trustedCountries: [
    'US', 'CA', 'GB', 'DE', 'FR', 'AU', 'NL', 'SE', 'NO', 'DK',
    'SA', 'AE', 'QA', 'KW', 'BH', 'OM', 'JO', 'LB', 'EG', 'MA'
  ],
  vpnDetectionEnabled: true,
  torDetectionEnabled: true
};

// In-memory cache (in production, use Redis)
const reputationCache = new Map<string, IPReputationData>();
const geoLocationCache = new Map<string, IPGeolocation>();

// Geo-blocking rules
const geoBlockingRules: GeoBlockingRule[] = [
  {
    id: 'default_allow',
    type: 'ALLOW',
    countries: IP_REPUTATION_CONFIG.trustedCountries,
    description: 'Allow trusted countries',
    priority: 1,
    active: true
  },
  {
    id: 'high_risk_monitor',
    type: 'MONITOR',
    countries: ['CN', 'RU', 'KP', 'IR', 'SY'],
    description: 'Monitor high-risk countries',
    priority: 2,
    active: true
  }
];

/**
 * Get comprehensive IP reputation data
 */
export async function getIPReputation(ip: string, request?: NextRequest): Promise<IPReputationData> {
  // Check cache first
  const cached = reputationCache.get(ip);
  if (cached && (Date.now() - cached.lastUpdated.getTime()) < IP_REPUTATION_CONFIG.maxCacheAge) {
    return cached;
  }

  // Validate IP format
  if (!isValidIP(ip)) {
    return createSafeReputationData(ip);
  }

  try {
    // Gather threat intelligence from multiple sources
    const [
      geolocation,
      asnInfo,
      threats,
      vpnStatus,
      torStatus
    ] = await Promise.allSettled([
      getIPGeolocation(ip),
      getASNInfo(ip),
      getThreatIntelligence(ip),
      checkVPN(ip),
      checkTor(ip)
    ]);

    // Process results
    const geo = geolocation.status === 'fulfilled' ? geolocation.value : undefined;
    const asn = asnInfo.status === 'fulfilled' ? asnInfo.value : undefined;
    const threatData = threats.status === 'fulfilled' ? threats.value : [];
    const isVPN = vpnStatus.status === 'fulfilled' ? vpnStatus.value : false;
    const isTor = torStatus.status === 'fulfilled' ? torStatus.value : false;

    // Add VPN/Tor as threats if detected
    if (isVPN) {
      threatData.push({
        type: ThreatType.VPN,
        severity: 'MEDIUM',
        source: 'vpn_detection',
        description: 'VPN or proxy service detected',
        firstSeen: new Date(),
        lastSeen: new Date(),
        confidence: 85
      });
    }

    if (isTor) {
      threatData.push({
        type: ThreatType.TOR,
        severity: 'HIGH',
        source: 'tor_detection',
        description: 'Tor exit node detected',
        firstSeen: new Date(),
        lastSeen: new Date(),
        confidence: 95
      });
    }

    // Calculate risk score
    const riskScore = calculateRiskScore(threatData, geo, asn);
    const riskLevel = getRiskLevel(riskScore);

    // Check if IP should be blocked
    const { isBlocked, blockReason, blockUntil } = await checkIPBlocking(ip, geo, threatData, riskScore);

    // Determine whitelist status
    const whitelistStatus = getWhitelistStatus(ip, geo, asn);

    const reputationData: IPReputationData = {
      ip,
      riskScore,
      riskLevel,
      threats: threatData,
      geolocation: geo,
      asn,
      lastUpdated: new Date(),
      isBlocked,
      blockReason,
      blockUntil,
      whitelistStatus
    };

    // Cache the result
    reputationCache.set(ip, reputationData);

    // Log security event if high risk
    if (riskLevel === 'HIGH' || riskLevel === 'CRITICAL') {
      await logEvent(
        SecurityEventType.SUSPICIOUS_ACTIVITY,
        riskLevel === 'CRITICAL' ? SecuritySeverity.CRITICAL : SecuritySeverity.HIGH,
        {
          type: 'high_risk_ip_detected',
          ip,
          riskScore,
          riskLevel,
          threatCount: threatData.length,
          country: geo?.countryCode,
          threats: threatData.map(t => t.type)
        },
        request
      );
    }

    return reputationData;

  } catch (error) {
    console.error('Error getting IP reputation:', error);
    
    // Log error but return safe data
    if (request) {
      await logEvent(
        SecurityEventType.VULNERABILITY_DETECTED,
        SecuritySeverity.MEDIUM,
        {
          type: 'ip_reputation_error',
          ip,
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        request
      );
    }

    return createSafeReputationData(ip);
  }
}

/**
 * Get IP geolocation data
 */
export async function getIPGeolocation(ip: string): Promise<IPGeolocation | undefined> {
  // Check cache first
  const cached = geoLocationCache.get(ip);
  if (cached) return cached;

  try {
    // In production, use a proper geolocation service
    // For now, simulate with basic data
    if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
      // Private IP
      return undefined;
    }

    // Simulate geolocation data (replace with real service)
    const mockGeo: IPGeolocation = {
      country: 'United States',
      countryCode: 'US',
      region: 'California',
      city: 'San Francisco',
      isp: 'Unknown ISP',
      organization: 'Unknown Org'
    };

    geoLocationCache.set(ip, mockGeo);
    return mockGeo;

  } catch (error) {
    console.warn('Geolocation lookup failed:', error);
    return undefined;
  }
}

/**
 * Get ASN information
 */
async function getASNInfo(ip: string): Promise<ASNInfo | undefined> {
  try {
    // In production, use a proper ASN lookup service
    // For now, return mock data
    return {
      asn: 15169,
      asnOrg: 'Google LLC',
      route: '8.8.8.0/24',
      type: 'ISP'
    };
  } catch (error) {
    console.warn('ASN lookup failed:', error);
    return undefined;
  }
}

/**
 * Get threat intelligence from multiple sources
 */
async function getThreatIntelligence(ip: string): Promise<IPThreat[]> {
  const threats: IPThreat[] = [];

  try {
    // Check internal blacklist
    const internalThreats = await checkInternalBlacklist(ip);
    threats.push(...internalThreats);

    // In production, integrate with external threat intelligence services
    // Example: AbuseIPDB, VirusTotal, etc.

    return threats;
  } catch (error) {
    console.warn('Threat intelligence lookup failed:', error);
    return threats;
  }
}

/**
 * Check internal blacklist
 */
async function checkInternalBlacklist(ip: string): Promise<IPThreat[]> {
  const threats: IPThreat[] = [];
  
  // This would query your internal threat database
  // For now, return empty array
  
  return threats;
}

/**
 * Check if IP is using VPN
 */
async function checkVPN(ip: string): Promise<boolean> {
  try {
    // In production, integrate with VPN detection service
    // For now, return false
    return false;
  } catch (error) {
    console.warn('VPN detection failed:', error);
    return false;
  }
}

/**
 * Check if IP is Tor exit node
 */
async function checkTor(ip: string): Promise<boolean> {
  try {
    // In production, check against Tor exit node list
    // For now, return false
    return false;
  } catch (error) {
    console.warn('Tor detection failed:', error);
    return false;
  }
}

/**
 * Calculate overall risk score
 */
function calculateRiskScore(
  threats: IPThreat[], 
  geo?: IPGeolocation, 
  asn?: ASNInfo
): number {
  let score = 0;

  // Base score from threats
  threats.forEach(threat => {
    const severityScore = {
      'LOW': 5,
      'MEDIUM': 15,
      'HIGH': 30,
      'CRITICAL': 50
    }[threat.severity] || 5;

    const confidenceMultiplier = threat.confidence / 100;
    score += severityScore * confidenceMultiplier;
  });

  // Geographic risk factors
  if (geo) {
    if (!IP_REPUTATION_CONFIG.trustedCountries.includes(geo.countryCode)) {
      score += 10;
    }
    if (IP_REPUTATION_CONFIG.blockedCountries.includes(geo.countryCode)) {
      score += 40;
    }
  }

  // ASN risk factors
  if (asn) {
    if (asn.type === 'Hosting') {
      score += 5; // Hosting providers are slightly riskier
    }
  }

  return Math.min(100, Math.max(0, Math.round(score)));
}

/**
 * Get risk level from score
 */
function getRiskLevel(score: number): IPReputationData['riskLevel'] {
  if (score >= IP_REPUTATION_CONFIG.riskThreshold.critical) return 'CRITICAL';
  if (score >= IP_REPUTATION_CONFIG.riskThreshold.high) return 'HIGH';
  if (score >= IP_REPUTATION_CONFIG.riskThreshold.medium) return 'MEDIUM';
  if (score >= IP_REPUTATION_CONFIG.riskThreshold.low) return 'LOW';
  return 'SAFE';
}

/**
 * Check if IP should be blocked
 */
async function checkIPBlocking(
  ip: string,
  geo?: IPGeolocation,
  threats?: IPThreat[],
  riskScore?: number
): Promise<{ isBlocked: boolean; blockReason?: string; blockUntil?: Date }> {
  // Check critical threats
  const criticalThreats = threats?.filter(t => t.severity === 'CRITICAL') || [];
  if (criticalThreats.length > 0) {
    return {
      isBlocked: true,
      blockReason: `Critical threats detected: ${criticalThreats.map(t => t.type).join(', ')}`,
      blockUntil: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    };
  }

  // Check geo-blocking rules
  if (geo) {
    for (const rule of geoBlockingRules) {
      if (!rule.active) continue;
      
      if (rule.type === 'BLOCK' && rule.countries.includes(geo.countryCode)) {
        // Check for exceptions
        if (rule.exceptions?.includes(ip)) {
          continue;
        }
        
        return {
          isBlocked: true,
          blockReason: `Geo-blocking rule: ${rule.description}`,
          blockUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
        };
      }
    }
  }

  // Check high risk score
  if ((riskScore || 0) >= IP_REPUTATION_CONFIG.riskThreshold.critical) {
    return {
      isBlocked: true,
      blockReason: `High risk score: ${riskScore}`,
      blockUntil: new Date(Date.now() + 6 * 60 * 60 * 1000) // 6 hours
    };
  }

  return { isBlocked: false };
}

/**
 * Get whitelist status
 */
function getWhitelistStatus(
  ip: string, 
  geo?: IPGeolocation, 
  asn?: ASNInfo
): IPReputationData['whitelistStatus'] {
  // Check for trusted networks
  if (asn?.asnOrg?.includes('Google') || asn?.asnOrg?.includes('Cloudflare')) {
    return 'TRUSTED';
  }

  // Check for trusted countries
  if (geo && IP_REPUTATION_CONFIG.trustedCountries.includes(geo.countryCode)) {
    return 'VERIFIED';
  }

  return 'NONE';
}

/**
 * Create safe reputation data for unknown/error cases
 */
function createSafeReputationData(ip: string): IPReputationData {
  return {
    ip,
    riskScore: 50, // Neutral score for unknown IPs
    riskLevel: 'MEDIUM',
    threats: [],
    lastUpdated: new Date(),
    isBlocked: false,
    whitelistStatus: 'NONE'
  };
}

/**
 * Validate IP address format
 */
function isValidIP(ip: string): boolean {
  const ipv4Regex = /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  const ipv6Regex = /^(?:[0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;
  
  return ipv4Regex.test(ip) || ipv6Regex.test(ip);
}

/**
 * Add IP to internal blacklist
 */
export async function addToBlacklist(
  ip: string, 
  threatType: ThreatType, 
  reason: string,
  request?: NextRequest
): Promise<void> {
  try {
    // This would add to your database
    console.log(`Adding ${ip} to blacklist: ${reason}`);
    
    // Clear cache to force refresh
    reputationCache.delete(ip);
    
    // Log the action
    if (request) {
      await logEvent(
        SecurityEventType.SECURITY_CONFIG_CHANGE,
        SecuritySeverity.MEDIUM,
        {
          action: 'ip_blacklisted',
          ip,
          threatType,
          reason
        },
        request
      );
    }
  } catch (error) {
    console.error('Failed to add IP to blacklist:', error);
  }
}

/**
 * Remove IP from blacklist
 */
export async function removeFromBlacklist(ip: string, request?: NextRequest): Promise<void> {
  try {
    // This would remove from your database
    console.log(`Removing ${ip} from blacklist`);
    
    // Clear cache to force refresh
    reputationCache.delete(ip);
    
    // Log the action
    if (request) {
      await logEvent(
        SecurityEventType.SECURITY_CONFIG_CHANGE,
        SecuritySeverity.LOW,
        {
          action: 'ip_whitelisted',
          ip
        },
        request
      );
    }
  } catch (error) {
    console.error('Failed to remove IP from blacklist:', error);
  }
}

/**
 * Check if request should be allowed based on IP reputation
 */
export async function checkRequestAllowed(
  request: NextRequest,
  minRiskLevel: IPReputationData['riskLevel'] = 'HIGH'
): Promise<{ allowed: boolean; reason?: string; reputation: IPReputationData }> {
  const ip = getClientIP(request);
  const reputation = await getIPReputation(ip, request);

  if (reputation.isBlocked) {
    return {
      allowed: false,
      reason: reputation.blockReason || 'IP address is blocked',
      reputation
    };
  }

  const riskLevels = ['SAFE', 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
  const currentRiskIndex = riskLevels.indexOf(reputation.riskLevel);
  const minRiskIndex = riskLevels.indexOf(minRiskLevel);

  if (currentRiskIndex >= minRiskIndex) {
    return {
      allowed: false,
      reason: `IP risk level too high: ${reputation.riskLevel}`,
      reputation
    };
  }

  return { allowed: true, reputation };
}

/**
 * Get client IP from request
 */
function getClientIP(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const realIP = request.headers.get('x-real-ip');
  const cfIP = request.headers.get('cf-connecting-ip');
  
  if (cfIP) return cfIP;
  if (realIP) return realIP;
  if (forwarded) {
    const ips = forwarded.split(',');
    return ips[0].trim();
  }
  
  return 'unknown';
}

/**
 * Get reputation statistics for monitoring
 */
export function getReputationStats(): {
  totalCached: number;
  riskLevelCounts: Record<string, number>;
  blockedIPs: number;
  topThreats: Array<{ type: string; count: number }>;
} {
  const stats = {
    totalCached: reputationCache.size,
    riskLevelCounts: { SAFE: 0, LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 },
    blockedIPs: 0,
    topThreats: [] as Array<{ type: string; count: number }>
  };

  const threatCounts = new Map<string, number>();

  for (const reputation of reputationCache.values()) {
    stats.riskLevelCounts[reputation.riskLevel]++;
    
    if (reputation.isBlocked) {
      stats.blockedIPs++;
    }

    reputation.threats.forEach(threat => {
      const count = threatCounts.get(threat.type) || 0;
      threatCounts.set(threat.type, count + 1);
    });
  }

  stats.topThreats = Array.from(threatCounts.entries())
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([type, count]) => ({ type, count }));

  return stats;
}

export default {
  getIPReputation,
  getIPGeolocation,
  addToBlacklist,
  removeFromBlacklist,
  checkRequestAllowed,
  getReputationStats
};
