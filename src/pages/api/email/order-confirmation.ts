import { NextApiRequest, NextApiResponse } from 'next';
import { emailService } from '@/lib/email/emailService';
import { validateAuth } from '@/lib/auth/middleware';
import { prisma } from '@/lib/prisma';

/**
 * Send Order Confirmation Email API
 * POST /api/email/order-confirmation
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false, 
      error: 'Method not allowed' 
    });
  }

  try {
    const { orderId, userEmail, orderData } = req.body;

    // Validate required fields
    if (!orderId || !userEmail || !orderData) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: orderId, userEmail, orderData'
      });
    }

    // Check if this is being called from internal API or authenticated user
    let isAuthorized = false;
    let userId: string | null = null;
    
    // Check for internal API key (for payment processing)
    const internalApiKey = req.headers['x-internal-api-key'];
    if (internalApiKey === process.env.INTERNAL_API_KEY) {
      isAuthorized = true;
    } else {
      // Check for user authentication
      const authResult = await validateAuth(req, res);
      if (authResult.success) {
        userId = authResult.user?.id || null;
        
        // Verify that the user owns this order or is admin
        if (authResult.user?.role === 'ADMIN') {
          isAuthorized = true;
        } else {
          // Check if order belongs to authenticated user
          try {
            const order = await prisma.marketplaceOrder.findFirst({
              where: {
                id: orderId,
                userId: userId || undefined
              }
            });
            
            if (order) {
              isAuthorized = true;
            }
          } catch (error) {
            console.error('Error verifying order ownership:', error);
          }
        }
      }
    }

    if (!isAuthorized) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required or order not found'
      });
    }

    // Validate order data structure
    const requiredOrderFields = ['orderId', 'productName', 'amount', 'currency', 'orderDate'];
    for (const field of requiredOrderFields) {
      if (!orderData[field]) {
        return res.status(400).json({
          success: false,
          error: `Missing required order field: ${field}`
        });
      }
    }

    // Send order confirmation email
    const success = await emailService.sendOrderConfirmation(userEmail, {
      orderId: orderData.orderId,
      productName: orderData.productName,
      amount: orderData.amount,
      currency: orderData.currency,
      orderDate: orderData.orderDate,
      downloadUrl: orderData.downloadUrl
    });

    if (success) {
      // Log the email send in user activity (if userId available)
      if (userId) {
        try {
          await prisma.userActivity.create({
            data: {
              userId,
              activityType: 'API_ACCESS',
              description: 'Order confirmation email sent',
              metadata: {
                orderId,
                email: userEmail,
                template: 'order_confirmation',
                timestamp: new Date().toISOString()
              },
              ipAddress: req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || 'unknown',
              userAgent: req.headers['user-agent'] || 'unknown'
            }
          });
        } catch (logError) {
          console.error('Failed to log order confirmation email activity:', logError);
          // Don't fail the request if logging fails
        }
      }

      // Update order notes to include email sent flag (MarketplaceOrder doesn't have metadata field)
      try {
        const existingOrder = await prisma.marketplaceOrder.findUnique({ where: { id: orderId } });
        const updatedNotes = existingOrder?.notes 
          ? `${existingOrder.notes}\n[Email sent: ${new Date().toISOString()}]`
          : `[Email sent: ${new Date().toISOString()}]`;
        
        await prisma.marketplaceOrder.update({
          where: { id: orderId },
          data: {
            notes: updatedNotes
          }
        });
      } catch (updateError) {
        console.error('Failed to update order with email status:', updateError);
        // Don't fail the request if update fails
      }

      return res.status(200).json({
        success: true,
        message: 'Order confirmation email sent successfully',
        recipient: userEmail,
        orderId
      });
    } else {
      return res.status(500).json({
        success: false,
        error: 'Failed to send order confirmation email'
      });
    }

  } catch (error) {
    console.error('Order confirmation email API error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}
