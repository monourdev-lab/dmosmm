#!/bin/bash

# Vercel Deployment Script for DokanMosmm
# This will give you a stable URL with worldwide CDN

echo "▲ Deploying DokanMosmm to Vercel..."
echo ""

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo "📦 Installing Vercel CLI..."
    npm install -g vercel
fi

echo "🔐 Please login to Vercel..."
vercel login

if [ $? -ne 0 ]; then
    echo "❌ Vercel login failed"
    exit 1
fi

echo ""
echo "📋 Setting up Vercel configuration..."

# Create vercel.json
cat > vercel.json << 'EOF'
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "functions": {
    "pages/api/**/*.js": {
      "maxDuration": 30
    }
  },
  "env": {
    "NODE_ENV": "production"
  }
}
EOF

echo "✅ Created vercel.json configuration"

# Create environment variables template
cat > .env.vercel << 'EOF'
# Copy these to Vercel dashboard Environment Variables

# Database (Supabase PostgreSQL)
DATABASE_URL="postgresql://username:password@db.supabase.co:5432/postgres"

# NextAuth Configuration
NEXTAUTH_SECRET="your-super-secret-jwt-key-min-32-chars-long"
NEXTAUTH_URL="https://your-app.vercel.app"

# OAuth Providers
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Email Configuration
EMAIL_FROM="noreply@yourapp.com"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Stripe
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# API Keys
UNSPLASH_ACCESS_KEY="your-unsplash-key"
PEXELS_API_KEY="your-pexels-key"
SHUTTERSTOCK_API_KEY="your-shutterstock-key"
FREEPIK_API_KEY="your-freepik-key"

# Security
RATE_LIMIT_WINDOW="900000"
RATE_LIMIT_MAX="100"
EOF

echo "✅ Created .env.vercel template"
echo ""
echo "🚀 Deploying to Vercel..."

# Deploy to Vercel
vercel --prod

if [ $? -eq 0 ]; then
    echo ""
    echo "🎉 Deployment successful!"
    echo ""
    echo "📱 Your website is now live worldwide!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Set up database at supabase.com (free PostgreSQL)"
    echo "2. Add environment variables in Vercel dashboard"
    echo "3. Your stable URL: https://your-app.vercel.app"
    echo ""
    echo "🔧 To add environment variables:"
    echo "   Go to: vercel.com/your-username/your-project/settings/environment-variables"
    echo "   Or use: vercel env add"
    echo ""
    echo "🔄 To redeploy:"
    echo "   git push (auto-deploy) or vercel --prod"
else
    echo "❌ Deployment failed. Please check the logs."
fi
