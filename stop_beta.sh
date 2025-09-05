#!/bin/bash

# Stop DMOSMM Beta Site

echo "🛑 Stopping DMOSMM Beta Site..."

# Kill processes
pkill -f "next" 2>/dev/null || true
pkill -f "ngrok" 2>/dev/null || true

echo "✅ All processes stopped"
echo "ℹ️ Your static URL will be offline until you restart"
