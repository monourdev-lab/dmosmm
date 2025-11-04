#!/bin/bash

# Cloudflare Tunnel using your domain (requires DNS managed by Cloudflare)
# Usage: ./scripts/start-cloudflare-domain.sh <domain> [port]
# Example: ./scripts/start-cloudflare-domain.sh dokan.work.gd 3001

DOMAIN=$1
PORT=${2:-3001}

if [ -z "$DOMAIN" ]; then
  echo "❌ Missing domain. Usage: ./scripts/start-cloudflare-domain.sh <domain> [port]"
  exit 1
fi

echo "🚀 Setting up Cloudflare Tunnel for ${DOMAIN} (port ${PORT})"

if ! command -v cloudflared >/dev/null 2>&1; then
  echo "❌ cloudflared not found. Install: brew install cloudflared"
  exit 1
fi

echo "📝 Steps required once (interactive):"
echo "  1) cloudflared tunnel login   # Auth and select your zone (${DOMAIN})"
echo "  2) cloudflared tunnel create dmosmm-local"
echo "  3) cloudflared tunnel route dns dmosmm-local ${DOMAIN}"
echo "  4) Create config at ~/.cloudflared/config.yml like:" 
cat <<'EOF'
tunnel: dmosmm-local
credentials-file: ~/.cloudflared/<YOUR-TUNNEL-ID>.json
ingress:
  - hostname: YOUR_DOMAIN
    service: http://localhost:3001
  - service: http_status:404
EOF

echo "⚙️  I will try to start the dev server and run the tunnel if it exists."

# Start dev server if not running
if ! lsof -i :${PORT} -sTCP:LISTEN -n -P >/dev/null 2>&1; then
  echo "▶️  Starting Next.js dev server on port ${PORT}..."
  npm run dev -- -p ${PORT} -H 0.0.0.0 &
  SERVER_PID=$!
  echo "⏳ Waiting for server to start..."
  sleep 6
fi

# Try to run named tunnel
echo "🔗 Running Cloudflare tunnel 'dmosmm-local'..."
cloudflared tunnel run dmosmm-local || {
  echo "⚠️  Could not run named tunnel. Complete the steps above, then rerun this script."
  exit 1
}