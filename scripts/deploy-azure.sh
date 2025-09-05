#!/bin/bash

# DokanMosmm Azure VM Deployment Script
# This script sets up DokanMosmm on Ubuntu Azure VM

echo "🔷 DokanMosmm Azure Deployment Script"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   print_error "This script should not be run as root"
   exit 1
fi

print_step "Updating system packages..."
sudo apt update && sudo apt upgrade -y

print_step "Installing Node.js 20..."
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

print_step "Installing PostgreSQL 15..."
sudo apt install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql

print_step "Installing additional dependencies..."
sudo apt install -y git curl nginx certbot python3-certbot-nginx htop unzip

print_step "Creating PostgreSQL database..."
sudo -u postgres createdb dmosmm_production
sudo -u postgres psql -c "CREATE USER dmosmm WITH PASSWORD 'secure_password_2025';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE dmosmm_production TO dmosmm;"

print_step "Setting up application directory..."
sudo mkdir -p /var/www/dmosmm
sudo chown $USER:$USER /var/www/dmosmm
cd /var/www/dmosmm

print_step "Cloning repository..."
# You'll need to upload your code or clone from git
# git clone YOUR_REPO_URL .
echo "⚠️  Upload your DokanMosmm files to /var/www/dmosmm"

print_step "Creating production environment file..."
cat > .env.production << 'EOF'
# Database
DATABASE_URL="postgresql://dmosmm:secure_password_2025@localhost:5432/dmosmm_production"

# Application
NODE_ENV="production"
NEXT_PUBLIC_SITE_URL="https://your-domain.com"
PORT=3000

# Authentication
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="production-secret-change-this"
JWT_SECRET="production-jwt-secret-change-this"

# Security
INTERNAL_API_KEY="production-internal-key-change-this"
ADMIN_EMAILS="admin@your-domain.com"

# Email (Add your SMTP details)
SMTP_HOST=""
SMTP_PORT=""
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM=""

# APIs (Add your API keys)
STRIPE_SECRET_KEY=""
OPENAI_API_KEY=""
MAIN_API_KEY=""

# Other services
TELEGRAM_BOT_TOKEN=""
DROPBOX_ACCESS_TOKEN=""
EOF

print_step "Installing dependencies..."
npm install --production

print_step "Building application..."
npm run build

print_step "Setting up PM2 process manager..."
sudo npm install -g pm2
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: 'dmosmm',
    script: 'npm',
    args: 'start',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    instances: 'max',
    exec_mode: 'cluster',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    log_file: '/var/log/dmosmm/combined.log',
    out_file: '/var/log/dmosmm/out.log',
    error_file: '/var/log/dmosmm/error.log',
    time: true
  }]
};
EOF

print_step "Creating log directory..."
sudo mkdir -p /var/log/dmosmm
sudo chown $USER:$USER /var/log/dmosmm

print_step "Setting up Nginx reverse proxy..."
sudo tee /etc/nginx/sites-available/dmosmm << 'EOF'
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;

    # Security headers
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # Rate limiting
    limit_req_zone $binary_remote_addr zone=api:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=general:10m rate=1r/s;

    location / {
        limit_req zone=general burst=20 nodelay;
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    location /api/ {
        limit_req zone=api burst=50 nodelay;
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Static files caching
    location /_next/static {
        proxy_pass http://localhost:3000;
        proxy_cache_valid 200 30d;
        add_header Cache-Control "public, immutable";
    }
}
EOF

print_step "Enabling Nginx site..."
sudo ln -sf /etc/nginx/sites-available/dmosmm /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl restart nginx

print_step "Setting up database schema..."
npx prisma generate
npx prisma db push

print_step "Starting application..."
pm2 start ecosystem.config.js
pm2 save
pm2 startup

print_step "Setting up SSL certificate..."
print_warning "Replace 'your-domain.com' with your actual domain"
print_warning "Run: sudo certbot --nginx -d your-domain.com -d www.your-domain.com"

print_step "Setting up firewall..."
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 'Nginx Full'

print_step "Creating backup script..."
cat > backup.sh << 'EOF'
#!/bin/bash
# DokanMosmm Backup Script
BACKUP_DIR="/var/backups/dmosmm"
DATE=$(date +%Y%m%d_%H%M%S)

mkdir -p $BACKUP_DIR

# Database backup
sudo -u postgres pg_dump dmosmm_production > $BACKUP_DIR/db_$DATE.sql

# Files backup
tar -czf $BACKUP_DIR/files_$DATE.tar.gz /var/www/dmosmm --exclude=node_modules --exclude=.next

# Keep only last 7 days of backups
find $BACKUP_DIR -name "*.sql" -mtime +7 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +7 -delete

echo "Backup completed: $DATE"
EOF

chmod +x backup.sh

print_step "Setting up monitoring..."
cat > monitor.sh << 'EOF'
#!/bin/bash
# Simple monitoring script
echo "=== DokanMosmm System Status ==="
echo "Date: $(date)"
echo ""
echo "=== PM2 Status ==="
pm2 status
echo ""
echo "=== Database Status ==="
sudo systemctl status postgresql --no-pager -l
echo ""
echo "=== Nginx Status ==="
sudo systemctl status nginx --no-pager -l
echo ""
echo "=== Disk Usage ==="
df -h
echo ""
echo "=== Memory Usage ==="
free -h
echo ""
echo "=== Application Health ==="
curl -s http://localhost:3000/api/health | jq '.'
EOF

chmod +x monitor.sh

echo ""
print_status "🎉 Azure deployment setup complete!"
echo ""
print_step "Next steps:"
echo "1. Upload your DokanMosmm code to /var/www/dmosmm"
echo "2. Update .env.production with your actual values"
echo "3. Replace 'your-domain.com' in nginx config with your domain"
echo "4. Run: sudo certbot --nginx -d your-domain.com"
echo "5. Test: curl http://your-domain.com/api/health"
echo ""
print_step "Management commands:"
echo "• pm2 status          # Check app status"
echo "• pm2 logs dmosmm     # View logs"
echo "• pm2 restart dmosmm  # Restart app"
echo "• ./backup.sh         # Create backup"
echo "• ./monitor.sh        # System monitoring"
echo ""
print_status "Your DokanMosmm is ready for production! 🚀"
