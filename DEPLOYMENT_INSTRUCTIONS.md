# 🚀 Local Beta Deployment Instructions

## Current Setup Status
✅ **Your site is LIVE:** https://d5931f8ce0b0.ngrok-free.app

## For Static URL (Permanent)

### Option 1: ngrok Static Domain (Recommended)
1. **Sign up for ngrok account** (free): https://ngrok.com/signup
2. **Get your authtoken**: https://dashboard.ngrok.com/get-started/your-authtoken
3. **Configure authtoken:**
   ```bash
   ngrok config add-authtoken YOUR_AUTHTOKEN_HERE
   ```
4. **Reserve a static domain** (free tier gets 1): https://dashboard.ngrok.com/domains
5. **Use static domain:**
   ```bash
   ngrok http 3000 --domain=your-static-domain.ngrok-free.app
   ```

### Option 2: localhost.run (Free, No Registration)
```bash
ssh -R 80:localhost:3000 localhost.run
```
- Gives you: `https://YOUR_SUBDOMAIN.localhost.run`

### Option 3: serveo.net (Free Alternative)  
```bash
ssh -R YOUR_SUBDOMAIN.serveo.net:80:localhost:3000 serveo.net
```

## 🔄 Auto-Start Scripts

### Create startup script:
```bash
# File: start_beta.sh
#!/bin/bash
cd /Users/mac/desktop/dmosmm

# Kill any existing processes
pkill -f "next" 2>/dev/null || true
pkill -f "ngrok" 2>/dev/null || true

# Start the app
npm run dev > app.log 2>&1 &
sleep 5

# Start ngrok (replace with your static domain if you have one)
ngrok http 3000 --log=stdout > ngrok.log 2>&1 &
sleep 3

# Show the URL
echo "🚀 Your beta site is running!"
curl -s http://localhost:4040/api/tunnels | python3 -c "import sys,json; data=json.load(sys.stdin); print('🌐 Public URL:', data['tunnels'][0]['public_url']) if data.get('tunnels') else print('⚠️ Starting...')"
```

### Make it executable:
```bash
chmod +x start_beta.sh
./start_beta.sh
```

## 📱 Share with Beta Users

**Current URL:** https://d5931f8ce0b0.ngrok-free.app

### Features Available:
- ✅ User registration/login
- ✅ Stock photo browsing
- ✅ Download functionality  
- ✅ Admin panel
- ✅ Marketplace
- ✅ User dashboard
- ✅ All API endpoints working

### Test Account Creation:
Users can register at: https://d5931f8ce0b0.ngrok-free.app/auth/signup

## 🛠 Management Commands

### Check Status:
```bash
# App status
curl -s http://localhost:3000 | grep -q "html" && echo "✅ App Running" || echo "❌ App Down"

# ngrok status  
curl -s http://localhost:4040/api/tunnels | python3 -c "import sys,json; data=json.load(sys.stdin); print('🌐 URL:', data['tunnels'][0]['public_url']) if data.get('tunnels') else print('❌ ngrok Down')"
```

### Stop Everything:
```bash
pkill -f "next" 2>/dev/null || true
pkill -f "ngrok" 2>/dev/null || true
```

### View Logs:
```bash
tail -f app.log      # App logs
tail -f ngrok.log    # ngrok logs  
```

## 🔒 Security Notes

- ✅ All API routes are protected with authentication
- ✅ Rate limiting enabled
- ✅ CORS configured properly
- ✅ Input validation on all endpoints
- ⚠️ For VPS deployment, add SSL certificate
- ⚠️ Configure firewall rules for VPS

## Next Steps for VPS Migration

When ready for VPS:
1. Get VPS (DigitalOcean/Linode/Vultr)
2. Install Node.js, PM2, Nginx
3. Clone repo and setup environment
4. Configure domain and SSL
5. Run with PM2 for production
