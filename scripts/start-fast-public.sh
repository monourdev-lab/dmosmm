#!/bin/bash

# Fast public server script with multiple options
# Usage: ./start-fast-public.sh

echo "🚀 DMOSMM Fast Public Server Setup"
echo "=================================="
echo ""

# Kill any existing processes
echo "🧹 Cleaning up existing processes..."
pkill -f "next dev" 2>/dev/null
pkill -f "cloudflared" 2>/dev/null
pkill -f "ngrok" 2>/dev/null
sleep 2

# Check if Next.js server is running
if ! lsof -i :3000 > /dev/null 2>&1; then
    echo "▶️  Starting Next.js development server..."
    npm run dev > /dev/null 2>&1 &
    SERVER_PID=$!
    echo "⏳ Waiting for server to start..."
    sleep 8
else
    echo "✅ Next.js server already running on port 3000"
fi

echo ""
echo "🌐 Choose your tunnel service:"
echo "1) Cloudflare Tunnel (Fast, but random URL)"
echo "2) ngrok (Medium speed, can be fixed with account)"
echo "3) Direct network access (Fastest, requires router setup)"
echo ""

read -p "Enter your choice (1-3): " choice

case $choice in
    1)
        echo "🔗 Starting Cloudflare Tunnel..."
        cloudflared tunnel --url http://localhost:3000 &
        TUNNEL_PID=$!
        echo ""
        echo "⚡ Cloudflare Tunnel is the fastest option!"
        echo "📝 Your URL will appear above (look for: https://....trycloudflare.com)"
        ;;
    2)
        echo "🔗 Starting ngrok..."
        ngrok http 3000 &
        TUNNEL_PID=$!
        sleep 3
        echo ""
        echo "📱 To get your ngrok URL, visit: http://localhost:4040"
        echo "💡 Or run: curl -s localhost:4040/api/tunnels | grep public_url"
        ;;
    3)
        echo "🏠 Setting up direct network access..."
        echo ""
        echo "📋 To allow direct access:"
        echo "1. Find your local IP: $(ifconfig | grep -E 'inet.*broadcast' | head -1 | awk '{print $2}')"
        echo "2. Start Next.js with host binding: npm run dev -- -H 0.0.0.0"
        echo "3. Your friend can access: http://$(ifconfig | grep -E 'inet.*broadcast' | head -1 | awk '{print $2}'):3000"
        echo ""
        echo "⚠️  Note: Your router firewall might block this. You may need to:"
        echo "   - Open port 3000 in your router settings"
        echo "   - Configure port forwarding"
        echo ""
        echo "🔄 Restarting server with host binding..."
        pkill -f "next dev" 2>/dev/null
        sleep 2
        npm run dev -- -H 0.0.0.0 &
        SERVER_PID=$!
        ;;
    *)
        echo "❌ Invalid choice. Defaulting to Cloudflare Tunnel..."
        cloudflared tunnel --url http://localhost:3000 &
        TUNNEL_PID=$!
        ;;
esac

echo ""
echo "✅ Setup complete!"
echo ""
echo "📍 Local URL:  http://localhost:3000"
echo "🌍 Public access is now active!"
echo ""
echo "To stop all servers, press Ctrl+C"

# Wait for user to stop
trap "echo ''; echo '🛑 Stopping all servers...'; [[ ! -z \$SERVER_PID ]] && kill \$SERVER_PID 2>/dev/null; [[ ! -z \$TUNNEL_PID ]] && kill \$TUNNEL_PID 2>/dev/null; exit" INT

# Keep the script running
wait
