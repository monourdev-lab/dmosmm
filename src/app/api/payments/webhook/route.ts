import { NextRequest, NextResponse } from 'next/server';
import { validateWebhookSignature, handleWebhookEvent } from '@/lib/stripe';
import { createErrorResponse, ErrorType } from '@/lib/errorHandler';

export async function POST(request: NextRequest) {
  try {
    // Get the raw body and signature
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    if (!signature) {
      console.error('No Stripe signature found in headers');
      return createErrorResponse(
        ErrorType.AUTHENTICATION_ERROR,
        400,
        'No signature found'
      );
    }

    // Validate webhook signature and construct event
    let event;
    try {
      event = validateWebhookSignature(body, signature);
    } catch (error) {
      console.error('Webhook signature validation failed:', error);
      return createErrorResponse(
        ErrorType.AUTHENTICATION_ERROR,
        400,
        'Invalid signature'
      );
    }

    // Log the webhook event
    console.log(`Received Stripe webhook: ${event.type} (${event.id})`);

    // Handle the event
    try {
      await handleWebhookEvent(event);
    } catch (error) {
      console.error('Error handling webhook event:', error);
      // Return 200 to acknowledge receipt but log the error
      return NextResponse.json({
        success: true,
        message: 'Event received but processing failed',
        eventId: event.id
      });
    }

    // Return success response
    return NextResponse.json({
      success: true,
      message: 'Event processed successfully',
      eventId: event.id,
      eventType: event.type
    });

  } catch (error) {
    console.error('Webhook processing error:', error);
    
    return createErrorResponse(
      ErrorType.INTERNAL_SERVER_ERROR,
      500,
      'Webhook processing failed'
    );
  }
}

// Disable body parsing for webhooks
export const runtime = 'nodejs';
export const preferredRegion = 'auto';
