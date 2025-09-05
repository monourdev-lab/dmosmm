#!/bin/bash

# DMOSMM Beta Deployment Script
# Your Static URL: https://killdeer-positive-blatantly.ngrok-free.app

echo "🚀 Starting DMOSMM Beta Site..."
cd /Users/mac/desktop/dmosmm

# Kill any existing processes
echo "🔄 Stopping existing processes..."
pkill -f "next" 2>/dev/null || true
pkill -f "ngrok" 2>/dev/null || true
sleep 2

# Start the Next.js app
echo "▶️ Starting Next.js app..."
npm run dev > app.log 2>&1 &
sleep 8

# Check if app is running
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ App is running on localhost:3000"
else
    echo "❌ Failed to start app"
    exit 1
fi

# Start ngrok with static domain
echo "🌐 Starting ngrok tunnel..."
ngrok http --url=killdeer-positive-blatantly.ngrok-free.app 3000 --log=stdout > ngrok.log 2>&1 &
sleep 5

# Verify ngrok is working
if curl -s https://killdeer-positive-blatantly.ngrok-free.app > /dev/null; then
    echo "✅ Static URL is live!"
    echo ""
    echo "🎉 YOUR BETA SITE IS READY!"
    echo "📱 Share this URL: https://killdeer-positive-blatantly.ngrok-free.app"
    echo ""
    echo "🔧 Management commands:"
    echo "   - View logs: tail -f app.log"
    echo "   - Stop all: ./stop_beta.sh"
    echo "   - Check status: ./check_beta.sh"
else
    echo "❌ ngrok tunnel failed"
    echo "ℹ️ Check ngrok.log for details"
fi
