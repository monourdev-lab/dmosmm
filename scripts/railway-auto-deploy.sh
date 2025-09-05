#!/bin/bash

# Automated Railway deployment script
echo "🚂 Automating Railway deployment..."

# Get project info
PROJECT_INFO=$(railway status --json 2>/dev/null)
if [ $? -ne 0 ]; then
    echo "❌ Not connected to Railway project. Please run 'railway login' first."
    exit 1
fi

echo "✅ Connected to Railway project"

# Try to get Railway token for API calls
RAILWAY_TOKEN=$(railway auth --token 2>/dev/null || echo "")

if [ -n "$RAILWAY_TOKEN" ]; then
    echo "🔑 Found Railway token"
    
    # Create PostgreSQL service using API
    echo "📊 Creating PostgreSQL database service..."
    
    curl -X POST "https://backboard.railway.app/graphql" \
      -H "Authorization: Bearer $RAILWAY_TOKEN" \
      -H "Content-Type: application/json" \
      -d '{
        "query": "mutation { serviceCreate(input: { projectId: \"693a09bb-0e50-433a-81e2-7685f770c16d\", templateServiceId: \"postgresql\" }) { id } }"
      }' || echo "API call may have failed"
else
    echo "⚠️  Cannot get Railway token for API calls"
fi

# Alternative: Try deploying with smaller chunks
echo "🚀 Attempting deployment with optimized settings..."

# Set deployment timeout
export RAILWAY_TIMEOUT=300

# Try deployment with compression
railway up --detach || {
    echo "❌ Direct deployment failed. Trying alternative method..."
    
    # Create a minimal deployment package
    echo "📦 Creating minimal deployment package..."
    
    # Copy only essential files to temp directory
    TEMP_DIR="/tmp/railway-deploy-$(date +%s)"
    mkdir -p "$TEMP_DIR"
    
    # Copy essential files
    cp package.json "$TEMP_DIR/"
    cp package-lock.json "$TEMP_DIR/"
    cp next.config.js "$TEMP_DIR/"
    cp tailwind.config.js "$TEMP_DIR/"
    cp tsconfig.json "$TEMP_DIR/"
    cp railway.json "$TEMP_DIR/"
    cp Dockerfile "$TEMP_DIR/"
    
    # Copy source directories
    cp -r src "$TEMP_DIR/"
    cp -r prisma "$TEMP_DIR/"
    cp -r public "$TEMP_DIR/"
    
    # Deploy from temp directory
    cd "$TEMP_DIR"
    railway up || echo "Deployment from temp directory also failed"
    
    # Clean up
    cd - > /dev/null
    rm -rf "$TEMP_DIR"
}

echo ""
echo "🎯 Manual setup required:"
echo "1. Go to: https://railway.com/project/693a09bb-0e50-433a-81e2-7685f770c16d"
echo "2. Add PostgreSQL service manually"
echo "3. Connect GitHub repo: MuhCoder/dokanmosmm-v2"
echo "4. Your app will be available at: https://your-app.up.railway.app"
