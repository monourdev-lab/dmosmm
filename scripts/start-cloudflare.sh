#!/bin/bash

# Cloudflare Quick Tunnel for local dev
# Exposes your local Next.js dev server on port 3001 via trycloudflare.com
# Requires: cloudflared installed (brew install cloudflared)

PORT=${1:-3001}

echo "🚀 Starting Cloudflare Quick Tunnel for port ${PORT}"

# Check cloudflared
if ! command -v cloudflared >/dev/null 2>&1; then
  echo "❌ cloudflared not found. Install with: brew install cloudflared"
  exit 1
fi

# Ensure dev server is running
if ! lsof -i :${PORT} -sTCP:LISTEN -n -P >/dev/null 2>&1; then
  echo "▶️  Starting Next.js dev server on port ${PORT}..."
  npm run dev -- -p ${PORT} -H 0.0.0.0 &
  SERVER_PID=$!
  echo "⏳ Waiting for server to start..."
  sleep 6
fi

echo "🌐 Launching Cloudflare tunnel (random URL)..."
cloudflared tunnel --url http://localhost:${PORT}

EXIT_CODE=$?
if [ $EXIT_CODE -ne 0 ]; then
  echo "❌ Cloudflare tunnel failed with exit code ${EXIT_CODE}"
  exit $EXIT_CODE
fi

echo "🛑 Tunnel stopped. Press Ctrl+C to exit."