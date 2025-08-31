#!/bin/bash

# ngrok setup with static domain
# Your ngrok is now authenticated!

echo "🚀 Starting DMOSMM with ngrok (Authenticated)"
echo "============================================"
echo ""

# Wait for Next.js to be ready
echo "⏳ Waiting for Next.js server..."
sleep 5

# Try to use a static domain (free accounts get 1 static domain)
echo "🌐 Starting ngrok tunnel..."
echo "💡 You can reserve a static domain at: https://dashboard.ngrok.com/domains"
echo ""

# Start ngrok with better options for authenticated users
ngrok http 3000 \
  --log=stdout \
  --log-level=info \
  --region=us &

NGROK_PID=$!
sleep 3

echo ""
echo "📱 Getting your ngrok URL..."
sleep 2

# Get the ngrok URL
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin)
    tunnels = data.get('tunnels', [])
    if tunnels:
        for tunnel in tunnels:
            if tunnel.get('proto') == 'https':
                print(tunnel['public_url'])
                break
    else:
        print('No tunnels found')
except:
    print('Error getting tunnel info')
" 2>/dev/null)

if [ ! -z "$NGROK_URL" ] && [ "$NGROK_URL" != "No tunnels found" ] && [ "$NGROK_URL" != "Error getting tunnel info" ]; then
    echo "✅ Success! Your website is now public:"
    echo ""
    echo "🌍 Public URL:  $NGROK_URL"
    echo "📍 Local URL:   http://localhost:3000"
    echo "🔧 ngrok Dashboard: http://localhost:4040"
    echo ""
    echo "📋 Share this URL with your friend: $NGROK_URL"
    echo ""
    echo "💡 To get a FIXED domain that never changes:"
    echo "   1. Go to: https://dashboard.ngrok.com/domains"
    echo "   2. Reserve a free static domain"
    echo "   3. Use: ngrok http 3000 --domain=your-domain.ngrok-free.app"
else
    echo "⚠️  Could not automatically get the URL. Please check:"
    echo "   📱 ngrok Dashboard: http://localhost:4040"
    echo "   🔍 Or run: curl -s localhost:4040/api/tunnels"
fi

echo ""
echo "To stop, press Ctrl+C"

# Handle cleanup
trap "echo ''; echo '🛑 Stopping ngrok...'; kill $NGROK_PID 2>/dev/null; exit" INT

# Keep script running
wait
