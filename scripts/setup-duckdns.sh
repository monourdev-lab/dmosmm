#!/bin/bash

# DuckDNS Dynamic DNS Setup Script
# This script helps you set up a free domain that points to your local IP

echo "🦆 Setting up DuckDNS for DokanMosmm..."

echo ""
echo "📋 STEPS TO FOLLOW:"
echo "1. Go to https://www.duckdns.org/"
echo "2. Sign in with Google, GitHub, or create account"
echo "3. Create a subdomain (e.g., dokanmosmm-beta)"
echo "4. Get your token from the dashboard"
echo "5. Come back and run this script with your details"
echo ""

read -p "Enter your DuckDNS subdomain (without .duckdns.org): " SUBDOMAIN
read -p "Enter your DuckDNS token: " TOKEN

if [ -z "$SUBDOMAIN" ] || [ -z "$TOKEN" ]; then
    echo "❌ Both subdomain and token are required!"
    exit 1
fi

echo ""
echo "🔧 Setting up DuckDNS update script..."

# Create the update script
cat > ~/duckdns-update.sh << EOF
#!/bin/bash
curl -s "https://www.duckdns.org/update?domains=$SUBDOMAIN&token=$TOKEN&ip=" > /dev/null
echo "Updated $SUBDOMAIN.duckdns.org with current IP: \$(curl -s ifconfig.me)"
EOF

chmod +x ~/duckdns-update.sh

echo "✅ Created update script at ~/duckdns-update.sh"

# Test the update
echo "🧪 Testing DuckDNS update..."
~/duckdns-update.sh

echo ""
echo "⏰ Setting up automatic updates (every 5 minutes)..."

# Add to crontab if not already there
(crontab -l 2>/dev/null; echo "*/5 * * * * ~/duckdns-update.sh >/dev/null 2>&1") | crontab -

echo "✅ Added cron job to update IP every 5 minutes"

echo ""
echo "🎉 Setup Complete!"
echo ""
echo "Your domain: https://$SUBDOMAIN.duckdns.org"
echo "Current IP: $(curl -s ifconfig.me)"
echo ""
echo "📱 To access your app:"
echo "1. Start your app: npm run dev"
echo "2. Set up port forwarding on your router (port 3000 -> your Mac's local IP)"
echo "3. Access via: https://$SUBDOMAIN.duckdns.org:3000"
echo ""
echo "💡 For HTTPS without port numbers, you'll need nginx reverse proxy"
echo "   Run: ./scripts/setup-nginx-ssl.sh"
