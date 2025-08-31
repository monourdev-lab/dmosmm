#!/bin/bash

# Start public development server with fixed URL
# Usage: ./start-public.sh

echo "🚀 Starting DMOSMM with public access..."
echo "📝 Your public URL will be: https://dmosmm-app.loca.lt"
echo ""

# Kill any existing processes
echo "🧹 Cleaning up existing processes..."
pkill -f "next dev" 2>/dev/null
pkill -f "localtunnel" 2>/dev/null
sleep 2

# Start Next.js development server
echo "▶️  Starting Next.js development server..."
npm run dev &
SERVER_PID=$!

# Wait for the server to start
echo "⏳ Waiting for server to start..."
sleep 10

# Start localtunnel with fixed subdomain
echo "🌐 Creating public tunnel..."
lt --port 3000 --subdomain dmosmm-app &
TUNNEL_PID=$!

echo ""
echo "✅ Setup complete!"
echo "📍 Local URL:  http://localhost:3000"
echo "🌍 Public URL: https://dmosmm-app.loca.lt"
echo ""
echo "📋 Share this URL with your friend: https://dmosmm-app.loca.lt"
echo ""
echo "⚠️  Note: When your friend first visits, they might see a localtunnel"
echo "   warning page - just click 'Continue to dmosmm-app.loca.lt'"
echo ""
echo "To stop both servers, press Ctrl+C"

# Wait for user to stop
trap "echo ''; echo '🛑 Stopping servers...'; kill $SERVER_PID $TUNNEL_PID 2>/dev/null; exit" INT

# Keep the script running
wait
