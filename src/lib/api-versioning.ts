import { NextRequest, NextResponse } from 'next/server';

/**
 * API Versioning utilities for marketplace APIs
 */

export const API_VERSIONS = {
  V1: 'v1',
  V2: 'v2', // Future version
} as const;

export type ApiVersion = typeof API_VERSIONS[keyof typeof API_VERSIONS];

export const CURRENT_VERSION = API_VERSIONS.V1;
export const SUPPORTED_VERSIONS = [API_VERSIONS.V1];

/**
 * Extract API version from request
 */
export function getApiVersionFromRequest(request: NextRequest): ApiVersion {
  // Check header first (preferred method)
  const headerVersion = request.headers.get('api-version') || 
                       request.headers.get('x-api-version');
  
  if (headerVersion && isSupportedVersion(headerVersion)) {
    return headerVersion as ApiVersion;
  }
  
  // Check URL path (/api/v1/marketplace/...)
  const pathname = request.nextUrl.pathname;
  const versionMatch = pathname.match(/\/api\/(v\d+)\//);
  
  if (versionMatch && isSupportedVersion(versionMatch[1])) {
    return versionMatch[1] as ApiVersion;
  }
  
  // Default to current version
  return CURRENT_VERSION;
}

/**
 * Check if version is supported
 */
export function isSupportedVersion(version: string): version is ApiVersion {
  return SUPPORTED_VERSIONS.includes(version as any);
}

/**
 * Add versioning headers to response
 */
export function addVersioningHeaders(response: NextResponse, version: ApiVersion): NextResponse {
  response.headers.set('api-version', version);
  response.headers.set('api-versions-supported', SUPPORTED_VERSIONS.join(', '));
  response.headers.set('api-version-current', CURRENT_VERSION);
  
  return response;
}

/**
 * Create versioned response with proper headers
 */
export function createVersionedResponse(
  data: any, 
  version: ApiVersion = CURRENT_VERSION,
  status: number = 200
): NextResponse {
  const response = NextResponse.json(data, { status });
  return addVersioningHeaders(response, version);
}

/**
 * Handle version deprecation warnings
 */
export function handleVersionDeprecation(version: ApiVersion): Record<string, string> {
  const warnings: Record<string, string> = {};
  
  // Future: Add deprecation warnings for older versions
  // if (version === API_VERSIONS.V1) {
  //   warnings['deprecation-warning'] = 'API v1 will be deprecated on 2024-12-31. Please migrate to v2.';
  // }
  
  return warnings;
}

/**
 * Version-specific feature flags
 */
export function getVersionFeatures(version: ApiVersion): Record<string, boolean> {
  switch (version) {
    case API_VERSIONS.V1:
      return {
        recommendationsEngine: true,
        advancedFiltering: true,
        bulkOperations: false, // Not available in v1
        webhooks: false, // Not available in v1
      };
    case API_VERSIONS.V2:
      // Future v2 features
      return {
        recommendationsEngine: true,
        advancedFiltering: true,
        bulkOperations: true,
        webhooks: true,
        graphqlSupport: true,
      };
    default:
      return {};
  }
}

/**
 * Middleware to handle API versioning
 */
export function apiVersioningMiddleware(request: NextRequest): {
  version: ApiVersion;
  isSupported: boolean;
  features: Record<string, boolean>;
  warnings: Record<string, string>;
} {
  const version = getApiVersionFromRequest(request);
  const isSupported = isSupportedVersion(version);
  const features = getVersionFeatures(version);
  const warnings = handleVersionDeprecation(version);
  
  return {
    version,
    isSupported,
    features,
    warnings,
  };
}
