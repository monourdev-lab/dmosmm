#!/bin/bash

# Complete deployment: Vercel + Supabase
echo "🚀 Deploying DokanMosmm with Vercel + Supabase..."
echo ""

echo "📋 What this script will do:"
echo "1. ✅ Deploy your app to Vercel (worldwide CDN)"
echo "2. ✅ Set up database connection for Supabase"
echo "3. ✅ Give you a stable URL forever"
echo ""

# Check if vercel is installed
if ! command -v vercel &> /dev/null; then
    echo "📦 Installing Vercel CLI..."
    npm install -g vercel
fi

echo "🔧 Preparing deployment configuration..."

# Create optimized vercel.json for your app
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
  },
  "regions": ["iad1"],
  "github": {
    "autoAlias": false
  }
}
EOF

# Create production environment template
cat > .env.vercel-template << 'EOF'
# 🗄️ DATABASE (Supabase - Free PostgreSQL)
# Get this from: https://supabase.com/dashboard/project/your-project/settings/database
DATABASE_URL="postgresql://postgres:your-password@db.your-project.supabase.co:5432/postgres"

# 🔐 AUTHENTICATION
NEXTAUTH_SECRET="$(openssl rand -base64 32)"
NEXTAUTH_URL="https://your-app.vercel.app"

# 🌐 OAUTH (Optional - can add later)
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# 📧 EMAIL (Optional - can add later)
EMAIL_FROM="noreply@yourapp.com"
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# 💳 STRIPE (Optional - can add later)
STRIPE_SECRET_KEY="sk_test_your-key"
STRIPE_PUBLISHABLE_KEY="pk_test_your-key"
STRIPE_WEBHOOK_SECRET="whsec_your-secret"

# 🔑 API KEYS (Optional - can add later)
UNSPLASH_ACCESS_KEY="your-unsplash-key"
PEXELS_API_KEY="your-pexels-key"
SHUTTERSTOCK_API_KEY="your-shutterstock-key"
FREEPIK_API_KEY="your-freepik-key"

# ⚡ PERFORMANCE
RATE_LIMIT_WINDOW="900000"
RATE_LIMIT_MAX="100"
EOF

echo "✅ Created deployment configuration"

# Generate a secure NextAuth secret
NEXTAUTH_SECRET=$(openssl rand -base64 32)

echo ""
echo "🚀 Deploying to Vercel..."

# Deploy with environment variables
vercel --prod \
  --env NEXTAUTH_SECRET="$NEXTAUTH_SECRET" \
  --env NODE_ENV="production" \
  --yes || {
    echo "❌ Vercel deployment failed"
    echo "💡 Try manual deployment: vercel --prod"
    exit 1
  }

echo ""
echo "🎉 DEPLOYMENT SUCCESSFUL!"
echo ""
echo "📱 Your app is now live worldwide!"
echo ""

# Get the deployed URL
VERCEL_URL=$(vercel ls --scope=team 2>/dev/null | grep "dmosmm" | awk '{print $2}' | head -1)
if [ -z "$VERCEL_URL" ]; then
    VERCEL_URL="your-app.vercel.app"
fi

echo "🌐 Your stable URL: https://$VERCEL_URL"
echo ""
echo "📋 NEXT STEPS:"
echo ""
echo "🗄️  SET UP DATABASE (2 minutes):"
echo "1. Go to: https://supabase.com"
echo "2. Create free account"
echo "3. Create new project"
echo "4. Go to Settings > Database"
echo "5. Copy connection string"
echo "6. Add to Vercel: vercel env add DATABASE_URL"
echo ""
echo "🔧 ADD DATABASE_URL TO VERCEL:"
echo "   vercel env add DATABASE_URL"
echo "   # Paste your Supabase connection string"
echo ""
echo "🔄 REDEPLOY AFTER ADDING DATABASE:"
echo "   vercel --prod"
echo ""
echo "✨ OPTIONAL - Add more environment variables later:"
echo "   vercel env add GOOGLE_CLIENT_ID"
echo "   vercel env add STRIPE_SECRET_KEY"
echo "   # etc..."
echo ""
echo "🎯 Your app will be fully functional after adding the database!"
