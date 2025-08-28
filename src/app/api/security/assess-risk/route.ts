import { NextRequest, NextResponse } from 'next/server';
import { assessThreatLevel } from '@/lib/security/captcha';
import { getIPReputation } from '@/lib/security/ip-reputation';
import { validateUrlSecurity } from '@/lib/security/url-security';
import { withErrorHandling } from '@/lib/security/error-handling';
import { logEvent, SecurityEventType, SecuritySeverity } from '@/lib/security/monitoring';

export const POST = withErrorHandling(async (request: NextRequest) => {
  try {
    const body = await request.json();
    const { urls, userAgent, timestamp } = body;

    if (!Array.isArray(urls) || urls.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Invalid URLs provided'
      }, { status: 400 });
    }

    // Get client IP and basic threat assessment
    const threatAssessment = assessThreatLevel(request, undefined, '/api/security/assess-risk');
    
    // Get IP reputation
    const ipReputation = await getIPReputation(
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown',
      request
    );

    // Assess URLs for security threats
    let totalSecurityScore = 0;
    let urlThreats: any[] = [];
    let highRiskUrls = 0;

    for (const url of urls.slice(0, 20)) { // Limit to 20 URLs for performance
      try {
        if (typeof url === 'string' && url.trim()) {
          const urlValidation = await validateUrlSecurity(url.trim(), request);
          totalSecurityScore += urlValidation.securityScore;
          
          if (urlValidation.threats.length > 0) {
            urlThreats.push({
              url: url.substring(0, 50), // Truncate for security
              threats: urlValidation.threats
            });
          }
          
          if (urlValidation.securityScore < 60) {
            highRiskUrls++;
          }
        }
      } catch (error) {
        console.warn('URL validation error:', error);
        totalSecurityScore += 30; // Penalize invalid URLs
        highRiskUrls++;
      }
    }

    // Calculate overall security score
    const averageUrlScore = urls.length > 0 ? totalSecurityScore / Math.min(urls.length, 20) : 50;
    const ipScore = (100 - ipReputation.riskScore) * 0.7; // IP contributes 70%
    const urlScore = averageUrlScore * 0.3; // URLs contribute 30%
    const finalSecurityScore = Math.round(Math.max(0, Math.min(100, ipScore + urlScore)));

    // Determine risk level and CAPTCHA requirement
    let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL' = 'LOW';
    let requiresCaptcha = false;
    const reasons: string[] = [];

    // IP-based risk factors
    if (ipReputation.isBlocked) {
      riskLevel = 'CRITICAL';
      requiresCaptcha = true;
      reasons.push('IP address is blocked');
    } else if (ipReputation.riskLevel === 'CRITICAL') {
      riskLevel = 'CRITICAL';
      requiresCaptcha = true;
      reasons.push('Critical IP reputation threats detected');
    } else if (ipReputation.riskLevel === 'HIGH') {
      riskLevel = 'HIGH';
      requiresCaptcha = true;
      reasons.push('High IP reputation risk');
    } else if (ipReputation.riskLevel === 'MEDIUM') {
      riskLevel = Math.max(riskLevel === 'LOW' ? 0 : riskLevel === 'MEDIUM' ? 1 : 2, 1) === 1 ? 'MEDIUM' : 'HIGH';
      reasons.push('Medium IP reputation risk');
    }

    // Threat assessment factors
    if (threatAssessment.blockRequest) {
      riskLevel = 'CRITICAL';
      requiresCaptcha = true;
      reasons.push('Automated threat detection triggered blocking');
    } else if (threatAssessment.riskLevel === 'CRITICAL') {
      riskLevel = 'CRITICAL';
      requiresCaptcha = true;
      reasons.push('Critical behavioral threats detected');
    } else if (threatAssessment.riskLevel === 'HIGH') {
      riskLevel = riskLevel === 'CRITICAL' ? 'CRITICAL' : 'HIGH';
      requiresCaptcha = true;
      reasons.push('High behavioral risk detected');
    } else if (threatAssessment.requiresCaptcha) {
      requiresCaptcha = true;
      reasons.push('Suspicious behavioral patterns');
    }

    // URL-based risk factors
    if (highRiskUrls > 0) {
      const riskRatio = highRiskUrls / urls.length;
      if (riskRatio > 0.5) {
        riskLevel = riskLevel === 'CRITICAL' ? 'CRITICAL' : 'HIGH';
        requiresCaptcha = true;
        reasons.push(`${highRiskUrls} high-risk URLs detected`);
      } else if (riskRatio > 0.2) {
        riskLevel = riskLevel === 'CRITICAL' ? 'CRITICAL' : riskLevel === 'HIGH' ? 'HIGH' : 'MEDIUM';
        reasons.push(`${highRiskUrls} potentially suspicious URLs`);
      }
    }

    // URL threats
    if (urlThreats.length > 0) {
      const criticalThreats = urlThreats.filter(ut => 
        ut.threats.some((t: any) => t.severity === 'CRITICAL')
      );
      
      if (criticalThreats.length > 0) {
        riskLevel = 'CRITICAL';
        requiresCaptcha = true;
        reasons.push('Critical URL security threats detected');
      }
    }

    // Security score adjustments
    if (finalSecurityScore < 40) {
      riskLevel = 'CRITICAL';
      requiresCaptcha = true;
      reasons.push('Overall security score too low');
    } else if (finalSecurityScore < 60) {
      riskLevel = riskLevel === 'CRITICAL' ? 'CRITICAL' : 'HIGH';
      requiresCaptcha = true;
      reasons.push('Below average security score');
    } else if (finalSecurityScore < 80) {
      riskLevel = riskLevel === 'CRITICAL' ? 'CRITICAL' : riskLevel === 'HIGH' ? 'HIGH' : 'MEDIUM';
    }

    // Final CAPTCHA decision
    if (riskLevel === 'HIGH' || riskLevel === 'CRITICAL') {
      requiresCaptcha = true;
    }

    // Add default reason if none provided
    if (reasons.length === 0) {
      reasons.push('Routine security validation');
    }

    const assessment = {
      requiresCaptcha,
      riskLevel,
      reasons: reasons.slice(0, 5), // Limit reasons for UI
      securityScore: finalSecurityScore,
      ipReputation: {
        riskScore: ipReputation.riskScore,
        riskLevel: ipReputation.riskLevel,
        isBlocked: ipReputation.isBlocked,
        threatCount: ipReputation.threats.length
      },
      urlAnalysis: {
        totalUrls: urls.length,
        highRiskUrls,
        averageScore: Math.round(averageUrlScore),
        threatCount: urlThreats.length
      }
    };

    // Log security assessment with correct event type
    await logEvent(
      SecurityEventType.SENSITIVE_DATA_ACCESS, // Now valid after schema update
      riskLevel === 'CRITICAL' ? SecuritySeverity.CRITICAL :
      riskLevel === 'HIGH' ? SecuritySeverity.HIGH :
      riskLevel === 'MEDIUM' ? SecuritySeverity.MEDIUM :
      SecuritySeverity.LOW,
      {
        action: 'security_risk_assessed',
        urlCount: urls.length,
        securityScore: finalSecurityScore,
        riskLevel,
        requiresCaptcha,
        reasons: reasons.slice(0, 3),
        ipRiskScore: ipReputation.riskScore,
        urlThreats: urlThreats.length
      },
      request
    );

    return NextResponse.json({
      success: true,
      ...assessment
    });

  } catch (error) {
    console.error('Security assessment error:', error);
    
    // Return medium risk as fallback
    return NextResponse.json({
      success: true,
      requiresCaptcha: true,
      riskLevel: 'MEDIUM',
      reasons: ['Security assessment service temporarily unavailable'],
      securityScore: 50
    });
  }
});

// Only allow POST requests
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
