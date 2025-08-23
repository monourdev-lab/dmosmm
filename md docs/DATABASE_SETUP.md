# Database Setup Guide - PostgreSQL Migration

## 🚀 Quick Start

This project has been migrated from SQLite to PostgreSQL for better production scalability and deployment compatibility.

## 📋 Prerequisites

You need one of the following PostgreSQL options:

### Option 1: Cloud Database (Recommended)
- **Supabase** (Free tier: 500MB, 2GB bandwidth)
- **Neon** (Free tier: 3GB)
- **Railway PostgreSQL** (Free tier: 1GB)
- **PlanetScale** (MySQL alternative)

### Option 2: Local PostgreSQL
- PostgreSQL installed locally
- Docker PostgreSQL container

## 🌐 Cloud Database Setup (Recommended)

### Using Supabase (Free & Easy)

1. **Create Supabase Account**
   - Go to [supabase.com](https://supabase.com)
   - Sign up with GitHub

2. **Create New Project**
   - Click "New Project"
   - Name: `dmosmm` or similar
   - Generate a strong password
   - Choose region closest to your users

3. **Get Connection String**
   - Go to Settings → Database
   - Copy the connection string under "Connection pooling"
   - Format: `postgresql://postgres:[password]@[host]:5432/postgres`

4. **Update Environment Variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local and add your Supabase connection string
   DATABASE_URL="postgresql://postgres:[password]@[host]:5432/postgres"
   ```

### Using Neon

1. Go to [neon.tech](https://neon.tech)
2. Sign up and create database
3. Copy connection string
4. Add to `.env.local`

## 💻 Local PostgreSQL Setup

### Using Docker (Easiest)

```bash
# Create and start PostgreSQL container
docker run --name dmosmm-postgres \
  -e POSTGRES_DB=dmosmm \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  -d postgres:15

# Your DATABASE_URL will be:
DATABASE_URL="postgresql://postgres:password@localhost:5432/dmosmm"
```

### Using Homebrew (macOS)

```bash
# Install PostgreSQL
brew install postgresql@15

# Start PostgreSQL service
brew services start postgresql@15

# Create database
createdb dmosmm

# Your DATABASE_URL will be:
DATABASE_URL="postgresql://postgres@localhost:5432/dmosmm"
```

### Using Official PostgreSQL Installer

1. Download from [postgresql.org](https://postgresql.org/download)
2. Install and remember your password
3. Create database named `dmosmm`
4. Use: `DATABASE_URL="postgresql://postgres:yourpassword@localhost:5432/dmosmm"`

## 🔧 Project Setup

1. **Clone and Install**
   ```bash
   git clone <your-repo>
   cd dmosmm
   npm install
   ```

2. **Environment Variables**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your database connection
   ```

3. **Database Migration**
   ```bash
   # Generate Prisma client
   npm run db:generate
   
   # Push database schema (for development)
   npm run db:push
   
   # OR create migration (for production)
   npm run db:migrate
   ```

4. **Start Development**
   ```bash
   npm run dev
   ```

## 📝 Available Database Commands

| Command | Description |
|---------|-------------|
| `npm run db:generate` | Generate Prisma client |
| `npm run db:push` | Push schema to database (dev) |
| `npm run db:migrate` | Create and apply migration |
| `npm run db:studio` | Open Prisma Studio (database GUI) |
| `npm run db:reset` | Reset database and apply migrations |

## 🚀 Deployment Setup

### Vercel + Supabase

1. **Push to GitHub**
   ```bash
   git add .
   git commit -m "PostgreSQL migration"
   git push origin main
   ```

2. **Deploy to Vercel**
   - Connect GitHub repo to Vercel
   - Add environment variable: `DATABASE_URL`
   - Deploy automatically runs migrations

3. **Add Environment Variables**
   - In Vercel dashboard, go to Settings → Environment Variables
   - Add all variables from `.env.example`
   - **Important**: Add `DATABASE_URL` with your Supabase connection string

### Railway (Alternative)

1. Connect GitHub repo
2. Add PostgreSQL plugin
3. Add environment variables
4. Deploy

## 🔍 Troubleshooting

### Common Issues

**Connection Error: `password authentication failed`**
- Check your DATABASE_URL password
- Ensure special characters are URL-encoded

**Migration Error: `relation already exists`**
- Run `npm run db:reset` to reset database
- Or use `npm run db:push` instead of migrate

**Prisma Client Error**
- Run `npm run db:generate` after schema changes
- Restart your development server

### Check Connection

```bash
# Test database connection
npx prisma db pull
```

### Reset Everything

```bash
# Complete reset (be careful!)
npm run db:reset
npm run db:generate
npm run db:push
```

## 📊 Database Management

### Prisma Studio (Database GUI)
```bash
npm run db:studio
```
Opens web interface at http://localhost:5555

### Direct SQL Access
```bash
# If using Supabase
# Go to your Supabase dashboard → SQL Editor

# If using local PostgreSQL
psql postgresql://postgres:password@localhost:5432/dmosmm
```

## 🛡️ Security Notes

- Never commit `.env.local` to git
- Use different databases for development/production
- Enable SSL for production databases
- Regularly backup your production database

## 📈 Performance Tips

- Use connection pooling in production
- Add database indexes for frequently queried fields
- Monitor slow queries
- Use read replicas for high traffic

---

## 🎯 Quick Migration Checklist

- [x] ✅ Updated Prisma schema to PostgreSQL
- [x] ✅ Updated environment variables
- [x] ✅ Added database scripts to package.json  
- [x] ✅ Removed SQLite files
- [ ] 🔄 Set up PostgreSQL database
- [ ] 🔄 Run initial migration
- [ ] 🔄 Test application locally
- [ ] 🔄 Deploy to production

**Need help?** Check the troubleshooting section or create an issue.
