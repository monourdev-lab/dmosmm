# 🏠 Local Development Guide - DokanMosmm Beta

This guide will help you set up DokanMosmm on your local machine for beta testing.

## 🚀 Quick Start (Recommended)

### Option 1: Automatic Setup
```bash
# Run the automated setup script
./scripts/setup-local-dev.sh

# Start the development server
npm run dev
```

### Option 2: Quick Start
```bash
# Quick start script (handles everything)
./scripts/start-local.sh
```

## 📋 Prerequisites

### Required Software:
1. **Node.js 18+** - [Download here](https://nodejs.org/)
2. **PostgreSQL 15+** - [Download here](https://www.postgresql.org/download/)
3. **Git** - [Download here](https://git-scm.com/)

### macOS Installation:
```bash
# Install Homebrew (if not installed)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Install required software
brew install node postgresql@15 git
brew services start postgresql@15
```

## 🛠️ Manual Setup (Step by Step)

### 1. Clone and Install
```bash
git clone <your-repo-url>
cd dmosmm
npm install
```

### 2. Database Setup
```bash
# Create database
createdb dmosmm_dev

# Generate Prisma client
npx prisma generate

# Push database schema
npx prisma db push

# Seed with test data
node prisma/seed-local.js
```

### 3. Environment Configuration
Create `.env.local`:
```env
# Database
DATABASE_URL="postgresql://your_username@localhost:5432/dmosmm_dev"

# Authentication
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"
JWT_SECRET="your-jwt-secret-here"

# App Settings
NODE_ENV="development"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
ADMIN_EMAILS="admin@localhost.com"
INTERNAL_API_KEY="local-internal-api-key"
```

### 4. Start Development Server
```bash
npm run dev
```

Visit: http://localhost:3000

## 👤 Test Accounts

After seeding, use these accounts:

**Admin Account:**
- Email: `admin@localhost.com`
- Password: `admin123`

**Test User:**
- Email: `test@localhost.com` 
- Password: `test123`

## 🔧 Development Commands

```bash
# Development server
npm run dev                 # Start development server
npm run build              # Build for production
npm run start              # Start production server

# Database operations
npm run db:studio          # Open Prisma Studio (database GUI)
npm run db:push            # Push schema changes
npm run db:reset           # Reset database
npm run db:migrate         # Create migrations
node prisma/seed-local.js  # Seed test data

# Code quality
npm run lint               # Run ESLint
npm run type-check         # Check TypeScript
npm run clean              # Clean build cache

# Extensions
npm run extension:dev      # Chrome extension development
npm run extension:build    # Build Chrome extension
```

## 📁 Project Structure

```
dmosmm/
├── src/
│   ├── components/        # React components
│   ├── pages/            # Next.js pages and API routes
│   ├── lib/              # Utilities and services
│   ├── hooks/            # Custom React hooks
│   ├── types/            # TypeScript type definitions
│   └── styles/           # CSS and styling
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed-local.js     # Local development seed
├── extension/            # Chrome browser extension
├── scripts/              # Deployment and utility scripts
├── docs/                 # Documentation
└── public/               # Static assets
```

## 🌐 Local URLs

- **Main App**: http://localhost:3000
- **API Endpoints**: http://localhost:3000/api/*
- **Database Studio**: http://localhost:5555 (when running `npm run db:studio`)
- **Chrome Extension**: Load from `/extension/dist`

## 🧪 Testing Features

### Core Features to Test:
1. **User Registration/Login**
   - Create account
   - Email verification (mock)
   - Password reset

2. **Image Search & Download**
   - Search Shutterstock/Freepik
   - Add to queue
   - Download process

3. **Credit System**
   - Check credit balance
   - Credit transactions
   - Plan upgrades

4. **Admin Panel**
   - User management
   - System monitoring
   - Security alerts

5. **Chrome Extension**
   - Install from `/extension/dist`
   - Test image downloads
   - Queue integration

### API Testing:
```bash
# Test API health
curl http://localhost:3000/api/health

# Test authentication
curl -X POST http://localhost:3000/api/auth/signin \
  -H "Content-Type: application/json" \
  -d '{"email":"test@localhost.com","password":"test123"}'

# Test email system (admin only)
curl -X POST http://localhost:3000/api/email/test \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## 🐛 Troubleshooting

### Common Issues:

**1. PostgreSQL Connection Error**
```bash
# Check if PostgreSQL is running
pg_isready

# Start PostgreSQL
brew services start postgresql@15
# or
sudo systemctl start postgresql
```

**2. Database Permission Issues**
```bash
# Give user database permissions
psql -c "ALTER USER $USER CREATEDB;"
```

**3. Port 3000 Already in Use**
```bash
# Find process using port 3000
lsof -ti:3000

# Kill the process
kill -9 $(lsof -ti:3000)
```

**4. Prisma Generate Issues**
```bash
# Clean and regenerate
rm -rf node_modules/.prisma
npx prisma generate
```

**5. Build Errors**
```bash
# Clean everything and reinstall
npm run clean
rm -rf node_modules package-lock.json
npm install
npm run build
```

## 📧 Email Testing (Optional)

To test email functionality locally:

1. **Gmail Setup**:
   - Enable 2FA on Gmail
   - Generate App Password
   - Add to `.env.local`:
   ```env
   SMTP_USER="your-email@gmail.com"
   SMTP_PASS="your-app-password"
   ```

2. **Test Emails**:
   ```bash
   # Test email configuration
   curl -X POST http://localhost:3000/api/email/test \
     -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
   ```

## 🔒 Security Notes

- Never commit `.env.local` to git
- Use strong passwords for production
- Keep API keys secure
- Regularly update dependencies

## 🆘 Getting Help

If you encounter issues:

1. Check the console logs
2. Review database schema in Prisma Studio
3. Test individual API endpoints
4. Check environment variables
5. Verify PostgreSQL is running

## 📈 Performance Monitoring

Monitor your local development:

```bash
# Database performance
npm run db:studio

# Build analysis
npm run build
npx @next/bundle-analyzer

# Memory usage
node --inspect npm run dev
```

---

**Happy Beta Testing! 🎉**

Your local DokanMosmm environment is perfect for:
- Feature development
- Bug testing  
- Performance testing
- Security testing
- User experience testing

Need help? Check the logs or create an issue!
