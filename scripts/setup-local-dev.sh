#!/bin/bash

# DokanMosmm Local Development Setup Script
# This script sets up a complete local development environment for beta testing

echo "🚀 Setting up DokanMosmm Local Development Environment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_step() {
    echo -e "${BLUE}[STEP]${NC} $1"
}

# Check if required tools are installed
print_step "Checking required tools..."

# Check Node.js
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js 18+ from https://nodejs.org/"
    exit 1
fi

# Check PostgreSQL
if ! command -v psql &> /dev/null; then
    print_warning "PostgreSQL is not installed. Installing via Homebrew..."
    if command -v brew &> /dev/null; then
        brew install postgresql@15
        brew services start postgresql@15
    else
        print_error "Homebrew not found. Please install PostgreSQL manually or install Homebrew first."
        exit 1
    fi
else
    print_status "PostgreSQL is already installed"
fi

# Check if PostgreSQL is running
if ! pg_isready &> /dev/null; then
    print_warning "PostgreSQL is not running. Starting PostgreSQL..."
    brew services start postgresql@15 || sudo systemctl start postgresql
fi

print_step "Setting up local database..."

# Create database if it doesn't exist
DB_NAME="dmosmm_dev"
DB_USER="postgres"
DB_PASSWORD="password123"

# Create user and database
createdb -U $USER $DB_NAME 2>/dev/null || print_status "Database $DB_NAME already exists"

print_step "Creating local environment file..."

# Create .env.local file
cat > .env.local << EOF
# Database
DATABASE_URL="postgresql://$USER@localhost:5432/$DB_NAME"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="local-dev-secret-change-in-production"

# JWT
JWT_SECRET="local-jwt-secret-change-in-production"

# App Settings
NODE_ENV="development"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"

# Admin Settings
ADMIN_EMAILS="admin@localhost.com"
INTERNAL_API_KEY="local-internal-api-key"

# SMTP (Optional - for email testing)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT="587"
SMTP_SECURE="false"
SMTP_USER=""
SMTP_PASS=""
SMTP_FROM="noreply@localhost.com"

# Payment (Test keys)
STRIPE_PUBLIC_KEY=""
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""

# External APIs (Optional)
OPENAI_API_KEY=""
FREEPIK_API_KEY=""
SHUTTERSTOCK_API_KEY=""
EOF

print_status "Created .env.local file"

print_step "Installing dependencies..."
npm install

print_step "Setting up database schema..."
npx prisma generate
npx prisma db push

print_step "Seeding database with test data..."
npm run db:seed 2>/dev/null || print_warning "Seeding failed - you may need to create the seed file"

print_step "Building the application..."
npm run build

echo ""
echo "🎉 Local development environment setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Start the development server: npm run dev"
echo "2. Open your browser to: http://localhost:3000"
echo "3. For database management: npm run db:studio"
echo ""
echo "🔧 Optional configuration:"
echo "- Add your SMTP credentials to .env.local for email testing"
echo "- Add your Stripe test keys for payment testing"
echo "- Add API keys for external services"
echo ""
echo "🛠️  Development commands:"
echo "- npm run dev          # Start development server"
echo "- npm run db:studio    # Open Prisma Studio"
echo "- npm run db:reset     # Reset database"
echo "- npm run type-check   # Check TypeScript"
echo ""
echo "✅ Your DokanMosmm beta environment is ready!"
