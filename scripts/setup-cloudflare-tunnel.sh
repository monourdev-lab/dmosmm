#!/bin/bash

# Cloudflare Tunnel Setup for DokanMosmm
# This gives you a consistent free subdomain that never changes

echo "☁️  Setting up Cloudflare Tunnel for DokanMosmm..."

# Check if cloudflared is installed
if ! command -v cloudflared &> /dev/null; then
    echo "📦 Installing cloudflared..."
    if command -v brew &> /dev/null; then
        brew install cloudflared
    else
        echo "❌ Homebrew not found. Please install cloudflared manually:"
        echo "   Visit: https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/"
        exit 1
    fi
fi

echo ""
echo "📋 SETUP STEPS:"
echo "1. You need a free Cloudflare account (cloudflare.com)"
echo "2. This script will guide you through the setup"
echo ""

read -p "Do you have a Cloudflare account? (y/n): " HAS_ACCOUNT

if [ "$HAS_ACCOUNT" != "y" ]; then
    echo ""
    echo "🌐 Please create a free account at https://cloudflare.com"
    echo "   Then run this script again"
    exit 0
fi

echo ""
echo "🔐 Logging in to Cloudflare..."
echo "   This will open your browser for authentication"
cloudflared tunnel login

if [ $? -ne 0 ]; then
    echo "❌ Login failed. Please try again."
    exit 1
fi

echo ""
echo "🔧 Creating tunnel..."
TUNNEL_NAME="dokanmosmm-$(date +%s)"
cloudflared tunnel create $TUNNEL_NAME

echo ""
echo "📝 Setting up tunnel configuration..."

# Get tunnel ID
TUNNEL_ID=$(cloudflared tunnel list | grep $TUNNEL_NAME | awk '{print $1}')

if [ -z "$TUNNEL_ID" ]; then
    echo "❌ Failed to get tunnel ID"
    exit 1
fi

# Create config directory if it doesn't exist
mkdir -p ~/.cloudflared

# Create tunnel config
cat > ~/.cloudflared/config.yml << EOF
tunnel: $TUNNEL_ID
credentials-file: ~/.cloudflared/$TUNNEL_ID.json

ingress:
  - hostname: $TUNNEL_NAME.cfargotunnel.com
    service: http://localhost:3000
  - service: http_status:404
EOF

echo ""
echo "🚀 Starting tunnel..."
echo "   Your app will be available at: https://$TUNNEL_NAME.cfargotunnel.com"
echo ""
echo "💡 To run the tunnel:"
echo "   1. Start your app: npm run dev"
echo "   2. In another terminal: cloudflared tunnel run $TUNNEL_NAME"
echo ""

# Create start script
cat > ./scripts/start-tunnel.sh << EOF
#!/bin/bash
echo "🚀 Starting DokanMosmm with Cloudflare Tunnel..."
echo ""
echo "🌐 Your app will be available at:"
echo "   https://$TUNNEL_NAME.cfargotunnel.com"
echo ""

# Start the tunnel
cloudflared tunnel run $TUNNEL_NAME
EOF

chmod +x ./scripts/start-tunnel.sh

echo "✅ Created start-tunnel.sh script"
echo ""
echo "🎉 Setup Complete!"
echo ""
echo "📱 To use your consistent domain:"
echo "1. Terminal 1: npm run dev"
echo "2. Terminal 2: ./scripts/start-tunnel.sh"
echo "3. Share: https://$TUNNEL_NAME.cfargotunnel.com"
echo ""
echo "💡 This URL will NEVER change - even after restarts!"
