#!/bin/bash

# Simple script to start DokanMosmm locally for beta testing

echo "🚀 Starting DokanMosmm Local Beta Environment..."

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if PostgreSQL is running
if ! pg_isready &> /dev/null; then
    echo -e "${YELLOW}Starting PostgreSQL...${NC}"
    brew services start postgresql@15 2>/dev/null || sudo systemctl start postgresql 2>/dev/null || echo "Please start PostgreSQL manually"
fi

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo -e "${YELLOW}Creating .env.local file...${NC}"
    cat > .env.local << EOF
DATABASE_URL="postgresql://$USER@localhost:5432/dmosmm_dev"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="local-dev-secret-$(openssl rand -base64 32)"
JWT_SECRET="local-jwt-secret-$(openssl rand -base64 32)"
NODE_ENV="development"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ADMIN_EMAILS="admin@localhost.com"
INTERNAL_API_KEY="local-internal-api-key"
EOF
    echo -e "${GREEN}Created .env.local file${NC}"
fi

# Check if database exists
DB_NAME="dmosmm_dev"
if ! psql -U $USER -lqt | cut -d \| -f 1 | grep -qw $DB_NAME; then
    echo -e "${YELLOW}Creating database $DB_NAME...${NC}"
    createdb -U $USER $DB_NAME
fi

# Run database migrations
echo -e "${BLUE}Setting up database...${NC}"
npx prisma generate
npx prisma db push

# Seed database if needed
echo -e "${BLUE}Checking database data...${NC}"
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.user.count().then(count => {
  if (count === 0) {
    console.log('Seeding database...');
    require('./prisma/seed-local.js');
  } else {
    console.log('Database already has data');
  }
  prisma.\$disconnect();
});
" 2>/dev/null || echo "Seeding skipped"

echo -e "${GREEN}Starting development server...${NC}"
echo -e "${BLUE}Opening http://localhost:3000${NC}"

# Start the development server
npm run dev
