import { NextApiRequest, NextApiResponse } from 'next';
import { emailService } from '@/lib/email/emailService';
import { validateAuth } from '@/lib/auth/middleware';
import { prisma } from '@/lib/prisma';

/**
 * Send Welcome Email API
 * POST /api/email/welcome
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      error: 'Method not allowed' 
    });
  }

  try {
    const { userId, userEmail, userName, freeCredits } = req.body;

    // Validate required fields
    if (!userEmail || !userName) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userEmail, userName'
      });
    }

    // Check if this is being called from internal API or authenticated admin
    let isAuthorized = false;
    
    // Check for internal API key (for registration flow)
    const internalApiKey = req.headers['x-internal-api-key'];
    if (internalApiKey === process.env.INTERNAL_API_KEY) {
      isAuthorized = true;
    } else {
      // Check for admin authentication
      const authResult = await validateAuth(req, res, { requireAdmin: true });
      if (authResult.success) {
        isAuthorized = true;
      }
    }

    if (!isAuthorized) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required'
      });
    }

    // Send welcome email
    const success = await emailService.sendWelcomeEmail(
      userEmail,
      userName,
      freeCredits || 50
    );

    if (success) {
      // Log the email send in user activity (if userId provided)
      if (userId) {
        try {
          await prisma.userActivity.create({
            data: {
              userId,
              activityType: 'API_ACCESS',
              description: 'Welcome email sent',
              metadata: {
                email: userEmail,
                template: 'welcome',
                timestamp: new Date().toISOString()
              },
              ipAddress: req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || 'unknown',
              userAgent: req.headers['user-agent'] || 'unknown'
            }
          });
        } catch (logError) {
          console.error('Failed to log welcome email activity:', logError);
          // Don't fail the request if logging fails
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Welcome email sent successfully',
        recipient: userEmail
      });
    } else {
      return res.status(500).json({
        success: false,
        error: 'Failed to send welcome email'
      });
    }

  } catch (error) {
    console.error('Welcome email API error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
