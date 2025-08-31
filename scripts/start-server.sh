#!/bin/bash

# Kill any existing processes
echo "Stopping existing processes..."
pkill -f "npm start" || true
pkill -f "lt --port 3000" || true
sleep 2

# Start Next.js server
echo "Starting Next.js server..."
nohup npm start > server.log 2>&1 &
echo "Next.js server started with PID: $!"

# Wait for server to be ready
sleep 5

# Start LocalTunnel
echo "Starting LocalTunnel..."
nohup lt --port 3000 --subdomain dmosmm > tunnel.log 2>&1 &
echo "LocalTunnel started with PID: $!"

# Wait and check status
sleep 5

echo "Checking services..."
if curl -s http://localhost:3000 > /dev/null; then
    echo "✅ Next.js server is running on http://localhost:3000"
else
    echo "❌ Next.js server failed to start"
fi

if curl -s https://dmosmm.loca.lt > /dev/null; then
    echo "✅ Website is accessible at https://dmosmm.loca.lt"
else
    echo "⏳ LocalTunnel is starting up, please wait a moment..."
fi

echo "Done! Your website should be accessible at: https://dmosmm.loca.lt"
