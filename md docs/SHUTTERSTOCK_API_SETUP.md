# Shutterstock API Setup Guide

This guide will walk you through getting real Shutterstock API credentials to access their stock photo and vector database.

## Prerequisites
- A Shutterstock account (free to create)
- Basic understanding of APIs and authentication

## Step 1: Create a Shutterstock Developer Account

1. Go to [Shutterstock Developers](https://developers.shutterstock.com/)
2. Click "Sign up" or "Get Started" if you don't have an account
3. If you already have a Shutterstock account, click "Sign In"

## Step 2: Create a New Application

1. Once logged in, go to your [Developer Dashboard](https://developers.shutterstock.com/user/me/apps)
2. Click "Create Application" or "New App"
3. Fill out the application form:
   - **Application Name**: Choose a name for your app (e.g., "DokanMosmm Search Engine")
   - **Description**: Brief description of your project
   - **Website**: Your project URL or localhost for development
   - **Category**: Choose "Search" or "Web Application"
   - **Intended Use**: Select appropriate use case

## Step 3: Get Your API Credentials

After creating your application, you'll receive:

- **Consumer Key** (Client ID)
- **Consumer Secret** (Client Secret)

⚠️ **Important**: Keep these credentials secure and never commit them to public repositories.

## Step 4: Add Credentials to Your Project

1. Copy your environment file:
   ```bash
   cp .env.example .env.local
   ```

2. Open `.env.local` and add your credentials:
   ```env
   SHUTTERSTOCK_CLIENT_ID=your_actual_consumer_key_here
   SHUTTERSTOCK_CLIENT_SECRET=your_actual_consumer_secret_here
   ```

## Step 5: Verify the Setup

1. Start your development server:
   ```bash
   npm run dev
   ```

2. Try searching for images - you should now see real Shutterstock results!

## API Limits and Pricing

### Free Tier
- **Rate Limit**: 100 requests per minute
- **Search Results**: Access to search and metadata
- **Downloads**: Not included in free tier

### Paid Plans
- **Basic**: Starting at $29/month
- **Professional**: Custom pricing
- **Enterprise**: Custom pricing

For development and testing, the free tier search access is sufficient.

## Troubleshooting

### Common Issues:

1. **401 Unauthorized Error**
   - Check that your credentials are correct
   - Ensure credentials are in `.env.local`, not `.env.example`
   - Verify the credentials are properly base64 encoded in the API call

2. **403 Forbidden Error**
   - Your application might not be approved yet
   - Check your application status in the developer dashboard

3. **Rate Limit Exceeded**
   - You've exceeded 100 requests per minute
   - Wait a minute before making more requests
   - Consider implementing request queuing for production

4. **No Results Returned**
   - Check that the API endpoint is correct
   - Verify your search query is valid
   - Check the API response for error messages

## API Documentation

For detailed API documentation, visit:
- [Shutterstock API Reference](https://developers.shutterstock.com/documentation/)
- [Authentication Guide](https://developers.shutterstock.com/documentation/#authentication)
- [Search API Endpoints](https://developers.shutterstock.com/documentation/#images-search)

## Support

If you encounter issues:
1. Check the [Shutterstock Developer FAQ](https://developers.shutterstock.com/faq)
2. Contact Shutterstock Developer Support
3. Check our project issues for common solutions

---

**Note**: This integration provides access to Shutterstock's search API, which returns metadata and thumbnails. To download full-resolution images, you'll need a paid Shutterstock subscription.
