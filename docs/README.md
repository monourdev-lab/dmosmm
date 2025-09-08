# DokanMosmm - Stock Image Search & Download Platform

![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4)
![License](https://img.shields.io/badge/License-MIT-green)

A comprehensive Next.js 14 application for stock image search, download, and marketplace functionality. Built with modern web technologies and featuring a complete admin dashboard, payment processing, and multi-provider search integration.

## 🚀 Live Demo

**Website**: https://dmosmm.loca.lt (Currently running via LocalTunnel)

## ✨ Key Features

### 🔍 Multi-Provider Search
- **Premium APIs**: Shutterstock, Adobe Stock, Depositphotos
- **Mock Providers**: Freepik, Getty Images, iStock, Vecteezy, 123RF, Dreamstime
- Advanced filtering and search capabilities
- Real-time search results with image previews

### 💳 Complete Payment System
- **Stripe Integration**: Credit card processing
- **PayPal Integration**: PayPal payments
- **Crypto Payments**: Bitcoin, Ethereum, USDT
- **Bank Transfer**: Wire transfer instructions
- **Mock Payments**: Development testing

### 👥 User Management
- NextAuth.js authentication
- Role-based access control (User, Admin, Super Admin)
- Credit-based download system
- User activity tracking
- Profile management

### 🛒 Marketplace System
- Digital product listings
- Category management
- Order processing
- Inventory management
- Sales analytics

### 🎛️ Admin Dashboard
- User management and analytics
- Credit system administration
- Payment monitoring
- System statistics
- Security monitoring
- Content moderation

### 🏢 Enterprise Features
- API key management
- Rate limiting
- Security audit trails
- Data export capabilities
- Multi-language support preparation

## 🛠️ Tech Stack

### Frontend
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Custom components
- **State Management**: React Context

### Backend
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: NextAuth.js
- **File Upload**: Built-in handling
- **Email**: Nodemailer

### Payment Processing
- **Stripe**: Credit card processing
- **PayPal**: Alternative payment method
- **Mock System**: Development testing

### Infrastructure
- **Deployment**: Self-hosted ready
- **Process Management**: PM2
- **Tunneling**: LocalTunnel for development
- **Database**: PostgreSQL (self-hosted)

## 📦 Installation & Setup

### Prerequisites
- Node.js 18+
- PostgreSQL database
- npm or yarn package manager

### Quick Start

1. **Clone the repository**
   ```bash
   git clone https://github.com/MuhCoder/dokan.git
   cd dokan
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp .env.example .env.local
   ```
   
   Configure your environment variables:
   ```env
   DATABASE_URL="postgresql://user:password@localhost:5432/dmosmm"
   NEXTAUTH_SECRET="your-super-secret-key"
   NEXTAUTH_URL="http://localhost:3000"
   
   # Optional: API Keys for premium features
   SHUTTERSTOCK_CLIENT_ID="your-key"
   SHUTTERSTOCK_CLIENT_SECRET="your-secret"
   STRIPE_SECRET_KEY="sk_test_..."
   STRIPE_WEBHOOK_SECRET="whsec_..."
   ```

4. **Database setup**
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Admin Dashboard: http://localhost:3000/admin

### Production Deployment

#### Using the provided startup script:
```bash
# Make the script executable
chmod +x start-server.sh

# Start the production server with tunnel
./start-server.sh
```

#### Manual production setup:
```bash
npm run build
npm start
```

## 📡 API Documentation

### Authentication Endpoints
```
POST /api/auth/signup     - User registration
POST /api/auth/login      - User authentication
GET  /api/auth/me         - Current user profile
```

### Search & Download
```
GET  /api/v1/search       - Search stock images
POST /api/download        - Download images
GET  /api/user/downloads  - User download history
```

### Payment Processing
```
POST /api/payments/create-payment-intent - Create Stripe payment
POST /api/payments/paypal/create-order   - Create PayPal order
POST /api/payments/crypto/create         - Create crypto payment
```

### Admin Management
```
GET  /api/admin/users        - User management
GET  /api/admin/dashboard    - System statistics
POST /api/admin/credits/adjust - Credit management
```

## 🗂️ Project Structure

```
dmosmm/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── (dashboard)/     # Dashboard pages
│   │   ├── admin/          # Admin pages
│   │   ├── api/            # API routes
│   │   └── auth/           # Authentication pages
│   ├── components/         # Reusable components
│   ├── lib/               # Utility functions
│   ├── types/             # TypeScript definitions
│   └── styles/            # CSS styles
├── prisma/                # Database schema & migrations
├── public/                # Static assets
├── scripts/               # Database scripts
└── docs/                  # Documentation
```

## 🔧 Configuration

### Environment Variables
See `.env.example` for all available configuration options:

- **Database**: PostgreSQL connection
- **Authentication**: NextAuth.js configuration
- **API Keys**: Stock photo providers
- **Payment**: Stripe, PayPal credentials
- **Email**: SMTP configuration
- **Storage**: File upload settings

### Database Schema
The application uses Prisma with PostgreSQL featuring:
- User management with roles
- Credit system with transactions
- Marketplace with products and orders
- Download tracking
- Admin audit logs
- Payment processing records

## 🚀 Deployment Options

### Self-Hosted (Recommended)
1. Use PM2 process manager
2. Configure reverse proxy (Nginx)
3. Set up SSL certificates
4. Configure database backups
5. Full control over infrastructure

### Docker Deployment
1. Create Docker containers for app and database
2. Use docker-compose for orchestration
3. Easy scaling and management
4. Portable across environments

### VPS Deployment
1. Rent VPS from provider of choice
2. Install dependencies manually
3. Configure firewall and security
4. Set up monitoring and backups

## 🔐 Security Features

- **Authentication**: NextAuth.js with multiple providers
- **Authorization**: Role-based access control
- **Rate Limiting**: API endpoint protection
- **Input Validation**: Zod schema validation
- **SQL Injection**: Prisma ORM protection
- **XSS Protection**: Built-in Next.js security
- **CSRF Protection**: NextAuth.js integration

## 🧪 Testing

```bash
# Run type checking
npm run type-check

# Run linting
npm run lint

# Test API endpoints
node scripts/test-api.js
```

## 📊 Monitoring & Analytics

- User activity tracking
- Download statistics
- Payment transaction logs
- Admin audit trails
- Performance monitoring
- Error tracking

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines
- Use TypeScript for type safety
- Follow ESLint configuration
- Use Prettier for code formatting
- Write clear commit messages
- Update documentation

## 📜 License

This project is licensed under the MIT License. See [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Issues**: [GitHub Issues](https://github.com/MuhCoder/dokan/issues)
- **Email**: support@dmosmm.com
- **Documentation**: Check the `/docs` folder
- **API Guide**: See `DEVELOPMENT_PLAN.md`

## 🙏 Acknowledgments

- Next.js team for the amazing framework
- Prisma for the excellent ORM
- PostgreSQL community for the robust database
- All stock photo providers for their APIs
- Open source community for the amazing tools

---

**Built with ❤️ using Next.js 14, TypeScript, and modern web technologies.**
