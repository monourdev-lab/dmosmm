# 📧 Email System Setup Guide

This guide will help you configure the email notification system for DMOSMM platform.

## 🎯 Email Features

The email system provides:
- **Order Confirmation** emails to customers (Arabic & English)
- **Welcome** emails for new users
- **Admin Notifications** for new orders
- **Mock Mode** for development (no real emails sent)
- **Production Ready** with multiple providers support

---

## 🔧 Configuration Options

### Option 1: Gmail (Recommended for Development)

1. **Create Gmail App Password:**
   - Go to your Gmail Account Settings
   - Enable 2-Factor Authentication if not already enabled
   - Go to "Security" > "App passwords"
   - Generate an app password for "Mail"

2. **Add to `.env.local`:**
   ```bash
   # Gmail Configuration
   EMAIL_SERVICE=gmail
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=your-app-password-here
   EMAIL_FROM_NAME=دكان مصمم
   EMAIL_FROM_ADDRESS=your-email@gmail.com
   
   # Admin notification emails (comma-separated)
   ADMIN_EMAILS=admin@dmosmm.com,manager@dmosmm.com
   ```

### Option 2: SMTP Server (Production Recommended)

```bash
# SMTP Configuration
EMAIL_SERVICE=smtp
SMTP_HOST=your-smtp-server.com
SMTP_PORT=587
SMTP_SECURE=false
EMAIL_USER=your-username
EMAIL_PASSWORD=your-password
EMAIL_FROM_NAME=دكان مصمم
EMAIL_FROM_ADDRESS=noreply@yourdomain.com

# Admin emails
ADMIN_EMAILS=admin@yourdomain.com
```

### Option 3: Outlook/Hotmail

```bash
# Outlook Configuration
EMAIL_SERVICE=outlook
EMAIL_USER=your-email@outlook.com
EMAIL_PASSWORD=your-password
EMAIL_FROM_NAME=دكان مصمم
EMAIL_FROM_ADDRESS=your-email@outlook.com

ADMIN_EMAILS=admin@yourdomain.com
```

---

## 🧪 Testing Email System

### 1. Check Configuration Status

Visit: `/api/emails/test` (GET request)

Response will show:
```json
{
  "success": true/false,
  "configured": true/false,
  "mockMode": true/false,
  "message": "Status message"
}
```

### 2. Send Test Email

Visit: `/api/emails/test` (POST request) - requires login

This will:
- Test the email connection
- Send a test email to your account
- Show configuration status

### 3. Test Order Emails

Complete a mock purchase in the marketplace:
1. Go to marketplace
2. Select a product 
3. Complete mock payment (choose "دفع ناجح")
4. Check console logs for email status
5. Check your email inbox

---

## 📨 Email Templates

The system includes professional email templates:

### Order Confirmation Email
- **Arabic & English versions**
- Order details with status
- Product information
- Payment ID tracking
- Support contact information
- Professional styling with RTL support

### Welcome Email
- **Arabic & English versions**
- Platform features overview
- Getting started tips
- Direct links to dashboard and marketplace

### Admin Notification
- **Quick order summary**
- Customer information
- Direct link to admin panel
- Minimal, information-focused design

---

## 🛡️ Security Best Practices

### For Gmail:
- ✅ Use App Passwords instead of main password
- ✅ Enable 2-Factor Authentication
- ✅ Use dedicated email for system notifications

### For SMTP:
- ✅ Use TLS encryption (port 587)
- ✅ Use dedicated SMTP credentials
- ✅ Restrict SMTP access to your server IP

### General:
- ✅ Keep email credentials in environment variables
- ✅ Use different emails for development and production
- ✅ Monitor email delivery logs
- ✅ Set up SPF/DKIM records for production domains

---

## 🚀 Production Deployment

### 1. Domain Email Setup

For professional appearance, set up:
```bash
EMAIL_FROM_ADDRESS=noreply@yourdomain.com
ADMIN_EMAILS=support@yourdomain.com,admin@yourdomain.com
```

### 2. Email Service Providers

**Recommended Services:**
- **SendGrid** (99% delivery rate)
- **Mailgun** (Developer-friendly)
- **Amazon SES** (Cost-effective)
- **Postmark** (Transactional focus)

### 3. DNS Records

Set up for your domain:
```
SPF Record:
v=spf1 include:sendgrid.net ~all

DKIM Record:
(Provided by your email service)

DMARC Record:
v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com
```

---

## 🐛 Troubleshooting

### Issue: "Email not configured - using mock mode"
**Solution:** Add EMAIL_USER and EMAIL_PASSWORD to environment variables

### Issue: "Authentication failed"
**Solutions:**
- For Gmail: Use App Password, not regular password
- For Outlook: Enable "less secure app access"
- For SMTP: Verify username/password combination

### Issue: Emails not being received
**Solutions:**
- Check spam/junk folders
- Verify sender email is not blacklisted
- Check email service delivery logs
- Test with different recipient emails

### Issue: Arabic text not displaying correctly
**Solution:** Email client should support UTF-8. All templates include proper charset declarations.

---

## 📊 Monitoring & Analytics

### Email Logs
Check server logs for:
```bash
# Success logs
✅ Email sent successfully: [messageId]

# Mock mode logs  
📧 EMAIL MOCK - Would send email: [details]

# Error logs
❌ Error sending email: [error details]
```

### Performance Monitoring
- Track email delivery rates
- Monitor spam reports
- Analyze open rates (if provider supports)
- Set up alerts for delivery failures

---

## 💡 Development Tips

### Mock Mode Benefits:
- ✅ Safe testing without sending real emails
- ✅ Fast development cycle
- ✅ No email quota consumption
- ✅ Full email content logged to console

### Quick Development Setup:
1. Don't add EMAIL_USER/EMAIL_PASSWORD
2. System automatically uses mock mode
3. Email content appears in server console
4. Test payment flows safely

### Production Checklist:
- [ ] Email credentials configured
- [ ] Test emails working
- [ ] Admin emails receiving notifications
- [ ] Domain DNS records set up
- [ ] Spam folder testing completed
- [ ] Arabic text rendering correctly

---

## 📞 Support

If you need help:
- Check server console logs first
- Test with `/api/emails/test` endpoint
- Verify environment variables are loaded
- Contact your email service provider for delivery issues

**Email system is now ready! 🎉**
