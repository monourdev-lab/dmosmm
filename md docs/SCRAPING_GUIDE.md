# Multi-Platform Scraping System

This document explains how to set up and use the universal scraping system for all stock photo platforms.

## 🎯 Overview

Our search engine now supports **6 major stock photo platforms** with intelligent scraping and fallback systems:

### ✅ **Supported Platforms**
- **Shutterstock** - Premium stock photos and vectors
- **Getty Images** - Professional photography
- **Adobe Stock** - Creative assets and vectors
- **Freepik** - Free and premium vectors/graphics
- **Depositphotos** - Stock photography and vectors
- **Vecteezy** - Free and premium vector art

## 🏗️ Architecture

### **Universal Scraping Service**
- **Multiple bypass strategies** - Session management, user-agent rotation, mobile headers
- **Proxy service integration** - ScrapingBee, ScraperAPI, Scrapfly, Bright Data
- **Intelligent fallbacks** - High-quality mock data when scraping fails
- **Rate limiting** - Respectful delays between requests
- **Error handling** - Graceful degradation for blocked requests

### **Platform-Specific Scrapers**
- **Custom selectors** for each platform's HTML structure
- **URL building** with proper search parameters
- **Data normalization** to unified format
- **Platform-aware error handling**

## ⚙️ Configuration

### **1. Environment Setup**

Copy the configuration from `.env.example` to your `.env.local`:

```bash
# Enable real scraping (false = mock data only)
SCRAPING_PROXY_ENABLED=false

# Choose proxy service
SCRAPING_PROXY_SERVICE=scrapingbee

# Your proxy service API key
SCRAPING_API_KEY=your_api_key_here
```

### **2. Proxy Service Options**

| Service | Monthly Cost | Success Rate | Best For |
|---------|--------------|--------------|----------|
| **ScrapingBee** | $99-499 | 95%+ | Recommended for production |
| **ScraperAPI** | $29-299 | 90%+ | Budget-friendly option |
| **Scrapfly** | $29-199 | 95%+ | High performance |
| **Bright Data** | $500+ | 99%+ | Enterprise applications |

### **3. Setup Instructions**

#### **Real Data Mode (Production & Development)**
```bash
# In your .env.local - REQUIRED FOR ANY RESULTS
SCRAPING_PROXY_ENABLED=true
SCRAPING_PROXY_SERVICE=scrapingbee
SCRAPING_API_KEY=your_scrapingbee_api_key
```

**⚠️ IMPORTANT: Proxy service is REQUIRED - no results will be returned without it!**

**Sign up for ScrapingBee:**
1. Go to [scrapingbee.com](https://www.scrapingbee.com/)
2. Sign up for an account
3. Get your API key from the dashboard
4. Add it to your environment variables

## 🚀 Usage

### **Search All Platforms**
The system automatically searches across all enabled platforms:

```typescript
import { platformManager } from '@/lib/services/platformManager';

const results = await platformManager.searchAll({
  query: 'business photography',
  page: 1,
  limit: 20,
  imageType: 'photo', // 'photo', 'vector', or undefined
  orientation: 'horizontal' // 'horizontal', 'vertical', or undefined
});

console.log(results.results); // Array of SearchResult
console.log(results.sources); // Results per platform
console.log(results.totalResults); // Total estimated results
```

### **Search Specific Platform**
```typescript
const shutterstockResults = await platformManager.searchPlatform('shutterstock', {
  query: 'calligraphy',
  page: 1,
  limit: 10
});
```

### **Available Platforms**
```typescript
const platforms = platformManager.getAvailablePlatforms();
console.log(platforms);
// Returns array with id, name, enabled status, etc.
```

## 🔧 How It Works

### **1. Request Flow**
```
User Search → Platform Manager → Universal Scrapers → Proxy Service → Target Platform
     ↓
Mock Fallback ← Error Handling ← Response Processing ← HTML Parsing ← Raw HTML
```

### **2. Bypass Strategies**
Each platform tries multiple approaches:

1. **Proxy Service** - Most reliable, handles CAPTCHA/blocking
2. **Session Management** - Establish cookies, maintain state
3. **Random Headers** - Rotate user agents and headers
4. **Mobile User Agent** - Sometimes less restricted

### **3. Fallback System**
If all strategies fail:
- Returns realistic mock data
- Maintains user experience
- Logs errors for debugging
- No disruption to search flow

### **4. Caching**
- **5-minute cache** per search query
- **Per-platform caching** to reduce load
- **Intelligent cache invalidation**

## 📊 Monitoring & Debugging

### **Check Platform Status**
```typescript
const platforms = platformManager.getAvailablePlatforms();
platforms.forEach(platform => {
  console.log(`${platform.name}: ${platform.enabled ? '✅ Enabled' : '❌ Disabled'}`);
});
```

### **Cache Statistics**
```typescript
const stats = platformManager.getCacheStats();
console.log(`Cache size: ${stats.size} entries`);
console.log(`Active platforms: ${stats.platforms.join(', ')}`);
```

### **Clear Cache**
```typescript
platformManager.clearCache();
```

## 🛡️ Rate Limiting & Ethics

### **Built-in Protections**
- **4-second delays** between requests per domain
- **Conservative rate limits** (10-15 requests/minute per platform)
- **Respectful scraping** patterns
- **Error backoff** strategies

### **Best Practices**
- Don't set delays below 2 seconds
- Monitor for 429 (rate limit) responses
- Use proxy services for production
- Implement proper error handling
- Cache results appropriately

## 🔍 Troubleshooting

### **Common Issues**

#### **403 Forbidden Errors**
```bash
# Solution: Enable proxy service
SCRAPING_PROXY_ENABLED=true
SCRAPING_API_KEY=your_valid_api_key
```

#### **No Results Found**
- Check platform selectors in `multi-platform-scrapers.ts`
- Websites may have updated their HTML structure
- Fallback to mock data is working correctly

#### **Slow Response Times**
- Proxy services add latency (15-30 seconds normal)
- Consider caching strategy
- Adjust rate limiting if needed

### **Debugging Steps**
1. Check console logs for specific error messages
2. Verify environment variables are set correctly
3. Test with mock data first (`SCRAPING_PROXY_ENABLED=false`)
4. Validate proxy service API key
5. Check platform-specific selectors

## 📈 Scaling & Performance

### **Production Recommendations**
- Use **ScrapingBee** or **Bright Data** for reliability
- Implement **Redis caching** for better performance
- Set up **monitoring alerts** for proxy service limits
- Consider **CDN** for static assets
- Monitor **API quotas** and usage

### **Cost Optimization**
- Start with **ScraperAPI** ($29/month) for testing
- Cache aggressively to reduce proxy requests
- Use mock data for development environments
- Monitor usage through proxy service dashboards

## 🔧 Customization

### **Adding New Platforms**
1. Add platform selector configuration in `multi-platform-scrapers.ts`
2. Create new scraper class extending `UniversalPlatformScraper`
3. Add to platform manager
4. Test with mock data first

### **Modifying Selectors**
Update the `PLATFORM_SELECTORS` object for HTML structure changes:

```typescript
newPlatform: {
  containerSelector: ['.result-item', '.search-result'],
  imageSelector: 'img',
  titleSelector: ['img[alt]', '.title'],
  authorSelector: ['.author', '.artist'],
  idExtractor: ($el) => { /* custom logic */ },
  thumbnailExtractor: ($el) => { /* custom logic */ }
}
```

## ✨ Features

- ✅ **6 major platforms** supported
- ✅ **Vercel-compatible** (no Puppeteer)
- ✅ **Multiple bypass strategies**
- ✅ **Professional proxy integration**
- ✅ **Intelligent fallback system**
- ✅ **Rate limiting & caching**
- ✅ **Error handling & monitoring**
- ✅ **Easy configuration**
- ✅ **Development-friendly**

## 🎯 Next Steps

1. **Test with mock data** - Ensure UI works correctly
2. **Set up proxy service** - Sign up for ScrapingBee or similar
3. **Configure environment** - Add API keys to `.env.local`
4. **Monitor performance** - Check logs and success rates
5. **Scale as needed** - Upgrade proxy service based on usage

---

**Ready to get real data from all major stock photo platforms! 🚀**
