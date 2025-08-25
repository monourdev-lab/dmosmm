import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { recommendationEngine } from '@/lib/recommendations';
import { securityHeaders, sanitizePlainText, checkRateLimit } from '@/lib/security';
import { logRateLimitExceeded } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Rate limiting: 60 requests per minute per IP
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 60
    });
    
    if (!rateLimitResult.allowed) {
      // Log rate limiting event
      const ipAddress = request.headers.get('x-forwarded-for') || 
                       request.headers.get('x-real-ip') || 
                       'unknown';
      const userAgent = request.headers.get('user-agent');
      
      await logRateLimitExceeded(
        ipAddress,
        '/api/marketplace/recommendations',
        userAgent || undefined
      );
      
      const response = NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    
    // Sanitize and validate inputs
    const rawType = searchParams.get('type') || 'personalized';
    const allowedTypes = ['personalized', 'similar', 'trending', 'session', 'price-drops'];
    const type = allowedTypes.includes(rawType) ? rawType : 'personalized';
    
    const limit = Math.min(Math.max(1, parseInt(searchParams.get('limit') || '8')), 20);
    
    const productId = searchParams.get('productId') 
      ? sanitizePlainText(searchParams.get('productId')!) 
      : null;
      
    const sessionId = searchParams.get('sessionId')
      ? sanitizePlainText(searchParams.get('sessionId')!)
      : null;
      
    const viewedProductsRaw = searchParams.get('viewedProducts');
    const viewedProducts = viewedProductsRaw
      ? viewedProductsRaw
          .split(',')
          .map(id => sanitizePlainText(id))
          .filter(id => id.length > 0)
          .slice(0, 50) // Limit array size
      : [];
    
    let recommendationResult;

    switch (type) {
      case 'personalized':
        if (!session?.user?.id) {
          // For anonymous users, show trending products
          recommendationResult = await recommendationEngine.getTrendingRecommendations(limit);
        } else {
          recommendationResult = await recommendationEngine.getPersonalizedRecommendations(
            session.user.id,
            limit
          );
        }
        break;

      case 'similar':
        if (!productId) {
          return NextResponse.json(
            { error: 'Product ID is required for similar recommendations' },
            { status: 400 }
          );
        }
        recommendationResult = await recommendationEngine.getSimilarProductRecommendations(
          productId,
          limit
        );
        break;

      case 'session':
        recommendationResult = await recommendationEngine.getSessionBasedRecommendations(
          sessionId || 'anonymous',
          viewedProducts,
          limit
        );
        break;

      case 'trending':
        recommendationResult = await recommendationEngine.getTrendingRecommendations(limit);
        break;

      case 'price-drops':
        if (!session?.user?.id) {
          return NextResponse.json(
            { error: 'Authentication required for price drop recommendations' },
            { status: 401 }
          );
        }
        recommendationResult = await recommendationEngine.getPriceDropRecommendations(
          session.user.id
        );
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid recommendation type' },
          { status: 400 }
        );
    }

    // Add metadata for tracking and analytics
    const response = NextResponse.json({
      recommendations: recommendationResult.products,
      metadata: {
        reason: recommendationResult.reason,
        confidence: recommendationResult.confidence,
        type,
        count: recommendationResult.products.length,
        generatedAt: new Date().toISOString(),
        userId: session?.user?.id || 'anonymous',
        sessionId: sessionId || 'unknown'
      }
    });

    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  } catch (error) {
    console.error('Error generating recommendations:', error);
    
    const response = NextResponse.json(
      { 
        error: 'Failed to generate recommendations',
        recommendations: [],
        metadata: {
          reason: 'Error occurred',
          confidence: 0,
          type: 'fallback',
          count: 0,
          generatedAt: new Date().toISOString()
        }
      },
      { status: 500 }
    );

    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting for behavior tracking: 120 requests per minute per IP
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000,
      maxRequests: 120
    });
    
    if (!rateLimitResult.allowed) {
      // Log rate limiting event
      const ipAddress = request.headers.get('x-forwarded-for') || 
                       request.headers.get('x-real-ip') || 
                       'unknown';
      const userAgent = request.headers.get('user-agent');
      
      await logRateLimitExceeded(
        ipAddress,
        '/api/marketplace/recommendations',
        userAgent || undefined
      );
      
      const response = NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
      
      // Add security headers
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }

    const session = await getServerSession(authOptions);
    const body = await request.json();
    
    // Sanitize inputs
    const action = sanitizePlainText(body.action || '');
    const productId = sanitizePlainText(body.productId || '');
    const sessionId = sanitizePlainText(body.sessionId || '');
    
    // Validate action type
    const allowedActions = ['view', 'wishlist', 'purchase', 'cart_add'];
    if (!allowedActions.includes(action)) {
      const response = NextResponse.json(
        { error: 'Invalid action type' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    // Validate required fields
    if (!productId) {
      const response = NextResponse.json(
        { error: 'Product ID is required' },
        { status: 400 }
      );
      
      Object.entries(securityHeaders).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    }
    
    // Track user behavior for future recommendations (secure logging)
    // In production, this should go to a proper logging service
    // For now, we'll just track it without exposing sensitive data
    const behaviorData = {
      userId: session?.user?.id ? 'authenticated' : 'anonymous',
      hasProductId: !!productId,
      action,
      hasSessionId: !!sessionId,
      timestamp: new Date().toISOString()
    };
    
    // TODO: Store in behavior tracking table instead of logging
    // await prisma.userBehavior.create({ data: behaviorData });
    
    // For now, just acknowledge the tracking
    // In a real implementation, you'd store this in a behavior tracking table
    const response = NextResponse.json({ 
      success: true,
      message: 'Behavior tracked successfully'
    });

    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  } catch (error) {
    console.error('Error tracking user behavior:', error);
    
    const response = NextResponse.json(
      { error: 'Failed to track behavior' },
      { status: 500 }
    );

    // Add security headers
    Object.entries(securityHeaders).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    return response;
  }
}
