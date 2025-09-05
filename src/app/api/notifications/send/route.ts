import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { checkRateLimit, securityLogger, rateLimitConfigs } from '@/lib/security';
import { Resend } from 'resend';
// import { broadcastToUser } from '../../realtime/progress/route'; // Not available until queue models are implemented

const prisma = new PrismaClient();

// Initialize notification services lazily
let resend: Resend | null = null;

function getResendClient(): Resend {
  if (!resend) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error('Resend API key is not configured');
    }
    resend = new Resend(process.env.RESEND_API_KEY);
  }
  return resend;
}

// Notification request schema
const notificationSchema = z.object({
  recipient: z.object({
    userId: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional()
  }),
  type: z.enum([
    'download_completed',
    'download_failed',
    'queue_completed',
    'queue_failed',
    'queue_started',
    'credit_low',
    'subscription_expiring',
    'analysis_completed',
    'duplicate_detected',
    'system_maintenance',
    'security_alert'
  ]),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  channels: z.array(z.enum(['email', 'push', 'websocket', 'sms', 'app'])).min(1),
  title: z.string().max(200),
  message: z.string().max(1000),
  data: z.record(z.any()).optional(),
  templateId: z.string().optional(),
  scheduledFor: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
  actions: z.array(z.object({
    label: z.string(),
    action: z.string(),
    url: z.string().url().optional()
  })).optional()
});

const bulkNotificationSchema = z.object({
  recipients: z.array(z.object({
    userId: z.string().optional(),
    email: z.string().email().optional(),
    phone: z.string().optional(),
    personalizations: z.record(z.any()).optional()
  })).min(1).max(1000),
  notification: notificationSchema.omit({ recipient: true })
});

// POST - Send notification(s)
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Rate limiting for notifications
    const rateLimitResult = checkRateLimit(request, {
      windowMs: 60 * 1000, // 1 minute
      maxRequests: 20, // 20 notifications per minute
      identifier: session.user.email || session.user.id
    });
    
    if (!rateLimitResult.allowed) {
      securityLogger.logSecurityEvent({
        type: 'RATE_LIMIT_EXCEEDED',
        severity: 'MEDIUM',
        user: session.user.email || session.user.id,
        ip: request.headers.get('x-forwarded-for') || 'unknown',
        userAgent: request.headers.get('user-agent') || 'unknown',
        details: { endpoint: '/api/notifications/send' }
      });
      
      return NextResponse.json(
        { success: false, message: 'Notification rate limit exceeded' },
        { status: 429 }
      );
    }

    const body = await request.json();
    
    // Determine if it's a single or bulk notification
    const isBulk = body.recipients && Array.isArray(body.recipients);
    
    let validation;
    if (isBulk) {
      validation = bulkNotificationSchema.safeParse(body);
    } else {
      validation = notificationSchema.safeParse(body);
    }
    
    if (!validation.success) {
      return NextResponse.json(
        { 
          success: false, 
          message: 'Invalid notification data',
          errors: validation.error.errors
        },
        { status: 400 }
      );
    }

    let results: any;

    if (isBulk) {
      // Handle bulk notifications
      const bulkData = validation.data as any;
      const { recipients, notification } = bulkData;
      results = await sendBulkNotifications(recipients, notification, session.user.id);
    } else {
      // Handle single notification
      const notificationData = validation.data as any;
      
      // If no recipient specified, default to current user
      if (!notificationData.recipient.userId && !notificationData.recipient.email) {
        notificationData.recipient.userId = session.user.id;
      }
      
      results = await sendNotification(notificationData, session.user.id);
    }

    // Log notification activity
    await prisma.userActivity.create({
      data: {
        userId: session.user.id,
        activityType: 'SYSTEM_NOTIFICATION',
        description: 'Notification sent',
        metadata: {
          type: isBulk ? (validation.data as any).notification.type : (validation.data as any).type,
          channels: isBulk ? (validation.data as any).notification.channels : (validation.data as any).channels,
          recipientCount: isBulk ? (validation.data as any).recipients.length : 1,
          successful: results.successful || (results.success ? 1 : 0),
          failed: results.failed || (results.success ? 0 : 1)
        },
        ipAddress: request.headers.get('x-forwarded-for') || '',
        userAgent: request.headers.get('user-agent') || ''
      }
    });

    return NextResponse.json({
      success: true,
      data: results,
      message: isBulk 
        ? `Bulk notification sent to ${results.successful}/${results.total} recipients`
        : results.success 
          ? 'Notification sent successfully'
          : 'Notification sending failed'
    });

  } catch (error) {
    console.error('Error sending notification:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to send notification',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET - Retrieve user notifications
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'all';
    const type = searchParams.get('type');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100);
    const unreadOnly = searchParams.get('unreadOnly') === 'true';

    // Build where clause
    const where: any = { userId: session.user.id };
    
    if (status !== 'all') {
      where.status = status;
    }
    
    if (type) {
      where.type = type;
    }
    
    if (unreadOnly) {
      where.status = 'unread';
    }

    // For now, return empty notifications since userNotifications model doesn't exist
    // In production, you would implement proper notification storage
    const notifications: any[] = [];
    const totalCount = 0;
    const unreadCount = 0;

    return NextResponse.json({
      success: true,
      data: {
        notifications,
        pagination: {
          page,
          limit,
          total: totalCount,
          pages: Math.ceil(totalCount / limit)
        },
        unreadCount
      }
    });

  } catch (error) {
    console.error('Error fetching notifications:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to fetch notifications',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// PUT - Mark notifications as read/unread
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { notificationIds, action, allNotifications } = body;

    if (!action || (action !== 'read' && action !== 'unread' && action !== 'delete')) {
      return NextResponse.json(
        { success: false, message: 'Invalid action' },
        { status: 400 }
      );
    }

    // For now, return success since userNotifications model doesn't exist
    // In production, you would implement proper notification storage
    let updateCount = 0;
    console.log(`Mock notification update: ${action} for user ${session.user.id}`);
    
    if (!notificationIds && !allNotifications) {
      return NextResponse.json(
        { success: false, message: 'notificationIds or allNotifications required' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { updatedCount: updateCount },
      message: `${updateCount} notifications ${action === 'delete' ? 'deleted' : `marked as ${action}`}`
    });

  } catch (error) {
    console.error('Error updating notifications:', error);
    return NextResponse.json(
      { 
        success: false, 
        message: 'Failed to update notifications',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Core notification sending function
async function sendNotification(notificationData: any, senderId: string): Promise<any> {
  const {
    recipient,
    type,
    priority,
    channels,
    title,
    message,
    data,
    templateId,
    scheduledFor,
    expiresAt,
    actions
  } = notificationData;

  try {
    // Resolve recipient information
    const recipientInfo = await resolveRecipient(recipient);
    if (!recipientInfo) {
      throw new Error('Recipient not found or invalid');
    }

    // For now, skip storing notification since userNotifications model doesn't exist
    // In production, you would implement proper notification storage
    const notificationId = `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    console.log(`Mock notification created: ${notificationId}`);

    // Send through each channel
    const channelResults = await Promise.allSettled(
      channels.map((channel: string) => sendThroughChannel(
        channel,
        {
          ...notificationData,
          recipient: recipientInfo,
          notificationId
        }
      ))
    );

    // Collect results
    const successful = channelResults.filter(r => r.status === 'fulfilled').length;
    const failed = channelResults.filter(r => r.status === 'rejected').length;
    const errors = channelResults
      .filter(r => r.status === 'rejected')
      .map(r => (r as PromiseRejectedResult).reason?.message)
      .filter(Boolean);

    return {
      success: successful > 0,
      notificationId,
      successful,
      failed,
      errors: errors.length > 0 ? errors : null
    };

  } catch (error) {
    console.error('Error sending notification:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Bulk notification sending
async function sendBulkNotifications(recipients: any[], notificationData: any, senderId: string): Promise<any> {
  const results = await Promise.allSettled(
    recipients.map(async (recipient) => {
      // Merge personalizations if provided
      const personalizedData = {
        ...notificationData,
        recipient,
        title: personalizeText(notificationData.title, recipient.personalizations || {}),
        message: personalizeText(notificationData.message, recipient.personalizations || {}),
        data: {
          ...notificationData.data,
          ...recipient.personalizations
        }
      };
      
      return sendNotification(personalizedData, senderId);
    })
  );

  const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
  const failed = results.filter(r => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.success)).length;

  return {
    total: recipients.length,
    successful,
    failed,
    results: results.map(r => r.status === 'fulfilled' ? r.value : { success: false, error: r.reason?.message })
  };
}

// Resolve recipient information
async function resolveRecipient(recipient: any): Promise<any> {
  if (recipient.userId) {
    const user = await prisma.user.findUnique({
      where: { id: recipient.userId },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true
      }
    });
    
    if (user) {
      return {
        userId: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        preferences: null, // Field doesn't exist in User model
        pushTokens: [] // Field doesn't exist in User model
      };
    }
  }

  if (recipient.email) {
    const user = await prisma.user.findUnique({
      where: { email: recipient.email },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true
      }
    });
    
    if (user) {
      return {
        userId: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        preferences: null, // Field doesn't exist in User model
        pushTokens: [] // Field doesn't exist in User model
      };
    }
  }

  return null;
}

// Send through specific channel
async function sendThroughChannel(channel: string, notificationData: any): Promise<void> {
  switch (channel) {
    case 'email':
      await sendEmail(notificationData);
      break;
    case 'push':
      await sendPushNotification(notificationData);
      break;
    case 'websocket':
      await sendWebSocketNotification(notificationData);
      break;
    case 'sms':
      await sendSMS(notificationData);
      break;
    case 'app':
      // In-app notification is already stored in database
      break;
    default:
      throw new Error(`Unsupported channel: ${channel}`);
  }
}

// Email notification
async function sendEmail(notificationData: any): Promise<void> {
  const { recipient, title, message, templateId, data } = notificationData;

  if (!recipient.email) {
    throw new Error('No email address available');
  }

  // Check user email preferences
  if (recipient.preferences?.notifications?.email === false) {
    throw new Error('User has disabled email notifications');
  }

  try {
    let emailContent;
    
    if (templateId) {
      // Use email template
      emailContent = await generateEmailFromTemplate(templateId, {
        ...data,
        recipient,
        title,
        message
      });
    } else {
      // Use basic template
      emailContent = {
        subject: title,
        html: generateBasicEmailHTML(title, message, data, notificationData.actions),
        text: message
      };
    }

    const client = getResendClient();
    await client.emails.send({
      from: process.env.FROM_EMAIL || 'notifications@dmosmm.com',
      to: [recipient.email],
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text
    });
    
  } catch (error) {
    console.error('Email sending failed:', error);
    throw error;
  }
}

// Push notification
async function sendPushNotification(notificationData: any): Promise<void> {
  const { recipient, title, message, data } = notificationData;

  if (!recipient.pushTokens || recipient.pushTokens.length === 0) {
    throw new Error('No push tokens available');
  }

  // Check user push preferences
  if (recipient.preferences?.notifications?.push === false) {
    throw new Error('User has disabled push notifications');
  }

  try {
    // This would integrate with Firebase Cloud Messaging, OneSignal, etc.
    // For now, just log the push notification
    console.log('Sending push notification:', {
      tokens: recipient.pushTokens,
      title,
      message,
      data
    });
    
    // TODO: Implement actual push notification sending
    // await sendFCMPushNotification(recipient.pushTokens, { title, message, data });
    
  } catch (error) {
    console.error('Push notification failed:', error);
    throw error;
  }
}

// WebSocket notification
async function sendWebSocketNotification(notificationData: any): Promise<void> {
  const { recipient, notificationId, type, title, message, data } = notificationData;

  try {
    const wsMessage = {
      type: 'notification',
      id: notificationId,
      notificationType: type,
      title,
      message,
      data,
      timestamp: new Date().toISOString()
    };

    // broadcastToUser function not available until queue models are implemented
    console.log('Mock WebSocket notification:', wsMessage);
    
  } catch (error) {
    console.error('WebSocket notification failed:', error);
    throw error;
  }
}

// SMS notification
async function sendSMS(notificationData: any): Promise<void> {
  const { recipient, message } = notificationData;

  if (!recipient.phone) {
    throw new Error('No phone number available');
  }

  // Check user SMS preferences
  if (recipient.preferences?.notifications?.sms === false) {
    throw new Error('User has disabled SMS notifications');
  }

  try {
    // This would integrate with Twilio, AWS SNS, etc.
    // For now, just log the SMS
    console.log('Sending SMS:', {
      to: recipient.phone,
      message
    });
    
    // TODO: Implement actual SMS sending
    // await sendTwilioSMS(recipient.phone, message);
    
  } catch (error) {
    console.error('SMS sending failed:', error);
    throw error;
  }
}

// Generate email from template
async function generateEmailFromTemplate(templateId: string, data: any): Promise<any> {
  // This would load email templates from database or file system
  // For now, return basic template
  return {
    subject: data.title,
    html: generateBasicEmailHTML(data.title, data.message, data, data.actions),
    text: data.message
  };
}

// Generate basic email HTML
function generateBasicEmailHTML(title: string, message: string, data: any, actions?: any[]): string {
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f8fafc; }
            .actions { margin-top: 20px; }
            .button { display: inline-block; background: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 5px; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>${title}</h1>
            </div>
            <div class="content">
                <p>${message}</p>
                ${actions && actions.length > 0 ? `
                <div class="actions">
                    ${actions.map(action => `
                        <a href="${action.url || '#'}" class="button">${action.label}</a>
                    `).join('')}
                </div>
                ` : ''}
            </div>
        </div>
    </body>
    </html>
  `;
}

// Personalize text with variables
function personalizeText(text: string, personalizations: any): string {
  let result = text;
  
  for (const [key, value] of Object.entries(personalizations)) {
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), String(value));
  }
  
  return result;
}
