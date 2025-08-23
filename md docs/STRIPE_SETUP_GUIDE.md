# 🔧 Stripe Payment Setup Guide

This guide will help you set up Stripe payments for your dmosmm marketplace when you're ready to accept real payments.

## 📋 Prerequisites

- [ ] Stripe account (create at [stripe.com](https://stripe.com))
- [ ] Business information ready
- [ ] Bank account for payouts
- [ ] SSL certificate (required for production)

## 🚀 Quick Setup Steps

### 1. Create Stripe Account

1. Go to [https://stripe.com](https://stripe.com)
2. Click "Start now" or "Sign up"
3. Fill in your business information
4. Verify your email address
5. Complete your business profile

### 2. Get API Keys

1. Login to your Stripe Dashboard
2. Go to **Developers** → **API keys**
3. You'll see two types of keys:
   - **Publishable key** (starts with `pk_test_` for test mode)
   - **Secret key** (starts with `sk_test_` for test mode)

### 3. Configure Environment Variables

Create or update your `.env.local` file in the project root:

```bash
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_your_secret_key_here
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# App URL (for redirects)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Set Up Webhooks

1. In Stripe Dashboard, go to **Developers** → **Webhooks**
2. Click **Add endpoint**
3. Set endpoint URL: `https://yourdomain.com/api/payments/webhook`
4. Select events to listen for:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `customer.created`
5. Copy the **Signing secret** to your `.env.local` as `STRIPE_WEBHOOK_SECRET`

## 🧪 Testing Your Setup

### Test Cards

Use these test card numbers in development:

| Card Number | Description |
|-------------|-------------|
| `4242424242424242` | Visa - Success |
| `4000000000000002` | Visa - Card declined |
| `4000000000009995` | Visa - Insufficient funds |
| `4000000000000069` | Visa - Expired card |

### Testing Steps

1. Start your development server: `npm run dev`
2. Navigate to a product page: `/marketplace/product/[productId]`
3. Click "شراء الآن" (Buy Now)
4. The system should now use real Stripe instead of mock payments
5. Use test card numbers to simulate different scenarios

## 🔄 Development vs Production

### Test Mode (Development)
- Use `sk_test_` and `pk_test_` keys
- No real money is charged
- Test card numbers work
- Webhooks can be tested with ngrok or similar tools

### Live Mode (Production)
- Use `sk_live_` and `pk_live_` keys  
- Real money is charged
- Only real credit cards work
- Requires SSL certificate
- Webhooks must use HTTPS endpoints

## 📧 Webhook Testing (Development)

For local development, use ngrok to expose your webhook endpoint:

```bash
# Install ngrok
npm install -g ngrok

# Expose your local server
ngrok http 3000

# Use the HTTPS URL for webhook endpoint in Stripe
# Example: https://abc123.ngrok.io/api/payments/webhook
```

## 🛡️ Security Checklist

- [ ] Never commit API keys to version control
- [ ] Use environment variables for all sensitive data
- [ ] Validate webhook signatures
- [ ] Use HTTPS in production
- [ ] Regularly rotate API keys
- [ ] Monitor failed payments and fraud

## 🚨 Current Status

**Your marketplace is currently running in MOCK MODE:**

✅ **What's Working:**
- Complete payment flow simulation
- Order status tracking
- Success/failure scenarios
- Database integration
- User interface

⏳ **What Happens When You Add Stripe Keys:**
- Mock payments automatically disabled
- Real Stripe payments enabled
- Same user experience
- Production-ready transactions

## 🔧 Configuration Check

You can check if Stripe is properly configured by:

1. Looking at the server console logs when the app starts
2. The payment form will show "Mock Payment" vs real Stripe form
3. Check the `/api/payments/mock-webhook` endpoint (only available in development)

## 📞 Support & Resources

- **Stripe Documentation:** [https://stripe.com/docs](https://stripe.com/docs)
- **Testing Guide:** [https://stripe.com/docs/testing](https://stripe.com/docs/testing)
- **Webhook Guide:** [https://stripe.com/docs/webhooks](https://stripe.com/docs/webhooks)
- **Dashboard:** [https://dashboard.stripe.com](https://dashboard.stripe.com)

## 💡 Pro Tips

1. **Start with Test Mode**: Always test thoroughly before going live
2. **Monitor Webhooks**: Set up proper logging for webhook events
3. **Handle Failures**: Plan for payment failures and retry logic
4. **Customer Support**: Have a process for refunds and payment issues
5. **Compliance**: Ensure you meet local regulations (PCI DSS, etc.)

---

## ⚡ Quick Start Commands

When you have your Stripe keys ready:

```bash
# 1. Add keys to .env.local
echo "STRIPE_SECRET_KEY=sk_test_your_key" >> .env.local
echo "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_key" >> .env.local
echo "STRIPE_WEBHOOK_SECRET=whsec_your_secret" >> .env.local

# 2. Restart your development server
npm run dev

# 3. Test a payment - the system will automatically use real Stripe!
```

The system is designed to automatically detect when Stripe is configured and switch from mock payments to real payments seamlessly! 🚀
