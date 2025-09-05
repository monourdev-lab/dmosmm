#!/bin/bash

# Check DMOSMM Beta Site Status

echo "🔍 Checking DMOSMM Beta Site Status..."
echo ""

# Check Next.js app
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ Next.js App: Running (localhost:3000)"
else
    echo "❌ Next.js App: Down"
fi

# Check static URL
if curl -s https://killdeer-positive-blatantly.ngrok-free.app > /dev/null; then
    echo "✅ Static URL: Online (https://killdeer-positive-blatantly.ngrok-free.app)"
else
    echo "❌ Static URL: Offline"
fi

echo ""
echo "📱 Beta URL: https://killdeer-positive-blatantly.ngrok-free.app"
echo "🔧 Restart with: ./start_beta.sh"
