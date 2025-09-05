#!/bin/bash

# Railway Deployment Script for DokanMosmm
# This will give you a stable URL worldwide

echo "🚂 Deploying DokanMosmm to Railway..."
echo ""

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "📦 Installing Railway CLI..."
    if command -v npm &> /dev/null; then
        npm install -g @railway/cli
    else
        echo "❌ npm not found. Please install Node.js first"
        exit 1
    fi
fi

echo "🔐 Please login to Railway..."
echo "   This will open your browser for authentication"
railway login

if [ $? -ne 0 ]; then
    echo "❌ Railway login failed"
    exit 1
fi

echo ""
echo "📁 Initializing Railway project..."
railway init

echo ""
echo "🗄️ Adding PostgreSQL database..."
railway add postgresql

echo ""
echo "📋 Setting up environment variables..."

# Create production environment file
cat > .env.production << 'EOF'
# Database (Railway will auto-inject DATABASE_URL)
DATABASE_URL=""

# NextAuth Configuration
NEXTAUTH_SECRET="your-super-secret-jwt-key-min-32-chars-long"
NEXTAUTH_URL="https://your-app.railway.app"

# OAuth Providers (add your real credentials)
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Email Configuration
EMAIL_FROM="noreply@yourapp.com"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Stripe (add your real keys)
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# File Upload
UPLOAD_DIR="/tmp/uploads"
MAX_FILE_SIZE="10485760"

# API Keys (add your real keys)
UNSPLASH_ACCESS_KEY="your-unsplash-key"
PEXELS_API_KEY="your-pexels-key"
SHUTTERSTOCK_API_KEY="your-shutterstock-key"
FREEPIK_API_KEY="your-freepik-key"

# Security
RATE_LIMIT_WINDOW="900000"
RATE_LIMIT_MAX="100"

# App Settings
NODE_ENV="production"
PORT="3000"
EOF

echo "✅ Created .env.production with template values"
echo ""
echo "⚠️  IMPORTANT: You need to update the environment variables with real values!"
echo ""

# Create Railway configuration
cat > railway.json << 'EOF'
{
  "build": {
    "builder": "nixpacks"
  },
  "deploy": {
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
EOF

# Create Dockerfile for better build control
cat > Dockerfile << 'EOF'
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY prisma ./prisma/

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build the application
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
EOF

echo "📄 Created deployment configuration files"
echo ""

echo "🚀 Deploying to Railway..."
railway up

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 Deployment initiated!"
    echo ""
    echo "📱 Next steps:"
    echo "1. Go to railway.app/project/your-project"
    echo "2. Update environment variables with real values"
    echo "3. Your app will be available at: https://your-app.railway.app"
    echo ""
    echo "🔧 To update environment variables:"
    echo "   railway variables set NEXTAUTH_SECRET=your-secret"
    echo "   railway variables set GOOGLE_CLIENT_ID=your-id"
    echo "   # ... and so on for all variables"
    echo ""
    echo "🔄 To redeploy after changes:"
    echo "   railway up"
else
    echo "❌ Deployment failed. Please check the logs."
fi
