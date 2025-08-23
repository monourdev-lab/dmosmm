# 🎯 Admin Dashboard Documentation

## 📋 Table of Contents
- [Overview](#overview)
- [Features](#features)
- [Installation & Setup](#installation--setup)
- [Authentication](#authentication)
- [System Architecture](#system-architecture)
- [API Routes](#api-routes)
- [Security Features](#security-features)
- [User Interface](#user-interface)
- [Database Schema](#database-schema)
- [Configuration](#configuration)
- [Testing](#testing)
- [Deployment](#deployment)

---

## 🚀 Overview

A **comprehensive, production-ready admin dashboard** built for DokanMosmm - a complete system management solution with advanced user management, credit control, download monitoring, activity logging, and system configuration capabilities.

### Key Highlights
- **🔐 Enterprise-level security** with JWT authentication
- **📊 Real-time analytics** and system monitoring
- **👥 Advanced user management** with role-based permissions
- **💳 Complete credit system** with transaction tracking
- **📈 Download monitoring** with detailed analytics
- **🌍 Arabic language support** with RTL layout
- **📱 Fully responsive** design for all devices

---

## ✨ Features

### 🔐 Authentication & Security
- **Secure JWT-based authentication**
- **Role-based permissions** (USER, ADMIN, SUPER_ADMIN)
- **Protected admin routes** with middleware validation
- **Session management** with auto-logout
- **IP address tracking** for all admin actions
- **Comprehensive audit logging**

### 📊 Dashboard Overview
- **Real-time system statistics**
- **Credit balance monitoring**
- **User activity metrics**
- **Download success rates**
- **Recent transactions tracking**
- **System health indicators**

### 👥 User Management
- **Advanced user search & filtering**
- **User status management** (Active/Suspended/Banned)
- **Credit assignment** with transaction logging
- **Pagination** for large datasets
- **User activity tracking**
- **Bulk operations support**

### 📥 Download Monitoring
- **Real-time download tracking**
- **Success/failure analytics**
- **User download patterns**
- **Advanced filtering** by date, user, stock symbol
- **Top users analytics**
- **Error tracking and reporting**

### 📝 Activity Logging
- **Comprehensive admin action logging**
- **Detailed activity breakdown**
- **Admin activity statistics**
- **Expandable log details**
- **IP tracking for security**
- **Action categorization**

### ⚙️ System Settings
- **Maintenance mode control**
- **User registration toggle**
- **Credit limits configuration**
- **API rate limiting settings**
- **Email notifications control**
- **Permission-based access** (SUPER_ADMIN only settings)

### 💳 Credit Management
- **Real-time credit balance display**
- **Usage percentage tracking**
- **Transaction filtering and search**
- **Credit distribution analytics**
- **Available vs allocated credits**
- **Transaction history**

---

## 🛠 Installation & Setup

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- npm or yarn package manager

### Environment Configuration
Add to your `.env.local`:

```bash
# JWT Configuration for Admin Authentication
JWT_SECRET=super-secret-jwt-key-for-admin-auth-change-in-production

# NextAuth.js Configuration
NEXTAUTH_URL=http://localhost:3001
NEXTAUTH_SECRET=development-secret-key-change-in-production

# Database Configuration
DATABASE_URL=postgresql://localhost:5432/dmosmm_dev
```

### Database Setup
1. Run Prisma migrations:
```bash
npx prisma generate
npx prisma db push
```

2. Create admin user:
```bash
node scripts/create-admin.js
```

### Start the Application
```bash
npm run dev
```

---

## 🔐 Authentication

### Test Credentials
```
Email: admin@dmosmm.com
Password: admin123456
Role: SUPER_ADMIN
```

### Access URLs
- **Admin Login**: `http://localhost:3001/admin/login`
- **Dashboard**: `http://localhost:3001/admin/dashboard`

### Authentication Flow
1. User enters credentials on login page
2. System validates credentials against database
3. JWT token generated and stored in localStorage
4. Token validated on each admin route access
5. Role-based permissions enforced

---

## 🏗 System Architecture

### Frontend Structure
```
src/app/admin/
├── layout.tsx          # Admin layout with sidebar navigation
├── page.tsx           # Admin root redirect
├── login/
│   └── page.tsx       # Admin login page
├── dashboard/
│   └── page.tsx       # Main dashboard overview
├── users/
│   └── page.tsx       # User management interface
├── downloads/
│   └── page.tsx       # Download monitoring
├── logs/
│   └── page.tsx       # Activity logs viewer
├── settings/
│   └── page.tsx       # System settings
└── credits/
    └── page.tsx       # Credit management
```

### Backend Structure
```
src/app/api/admin/
├── credits/route.ts           # Credit overview API
├── users/
│   ├── route.ts              # User listing API
│   └── [userId]/
│       ├── credits/route.ts   # Credit assignment API
│       └── status/route.ts    # Status management API
├── downloads/route.ts         # Download monitoring API
├── logs/route.ts             # Activity logs API
└── settings/route.ts         # System settings API

src/app/api/auth/
├── login/route.ts            # Authentication API
└── me/route.ts               # User session API
```

---

## 🌐 API Routes

### Authentication Routes
- `POST /api/auth/login` - Admin login
- `GET /api/auth/me` - Get current user info

### Admin Management Routes
- `GET /api/admin/credits` - Get system credit overview
- `GET /api/admin/users` - List users with filtering
- `POST /api/admin/users/[userId]/credits` - Assign credits to user
- `PUT /api/admin/users/[userId]/status` - Update user status
- `GET /api/admin/downloads` - Get download logs with filtering
- `GET /api/admin/logs` - Get admin activity logs
- `GET /api/admin/settings` - Get system settings
- `PUT /api/admin/settings` - Update system settings

### Request/Response Examples

#### Login Request
```json
POST /api/auth/login
{
  "email": "admin@dmosmm.com",
  "password": "admin123456"
}
```

#### Login Response
```json
{
  "success": true,
  "message": "تم تسجيل الدخول بنجاح",
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "user-id",
    "name": "System Administrator",
    "email": "admin@dmosmm.com",
    "role": "SUPER_ADMIN",
    "status": "ACTIVE",
    "credits": 1000
  }
}
```

#### Assign Credits Request
```json
POST /api/admin/users/[userId]/credits
{
  "amount": 100,
  "description": "إضافة اعتمادات شراء"
}
```

---

## 🔒 Security Features

### Authentication Security
- **JWT tokens** with configurable expiration
- **Password hashing** using bcryptjs with salt rounds
- **Token validation** on all protected routes
- **Role-based access control**

### Route Protection
```typescript
// Admin middleware validates:
// 1. JWT token presence and validity
// 2. User existence and active status
// 3. Admin role requirement
// 4. IP address logging
```

### Input Validation
- **Zod schemas** for all API inputs
- **SQL injection prevention** via Prisma ORM
- **XSS protection** through input sanitization
- **Rate limiting** capabilities

### Audit Trail
- **Complete admin action logging**
- **IP address tracking**
- **Timestamp recording**
- **Action details storage**

---

## 💻 User Interface

### Design System
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **Responsive design** with mobile-first approach
- **Arabic RTL support** throughout
- **Consistent color scheme** and typography

### Key Components
- **Sidebar Navigation** with active state indicators
- **Data Tables** with sorting and filtering
- **Modal Dialogs** for actions and forms
- **Loading States** and error handling
- **Toast Notifications** for feedback
- **ImageUpload Component** with drag-and-drop support

### Responsive Breakpoints
- **Mobile**: 320px - 768px
- **Tablet**: 768px - 1024px
- **Desktop**: 1024px+

---

## 📸 ImageUpload Component

### Overview
A comprehensive image upload component with drag-and-drop functionality, file validation, and preview capabilities.

### Features
- **🖱️ Drag & Drop Support**: Visual feedback and automatic file detection
- **📱 Multiple Upload Methods**: Click to select or drag and drop files
- **✅ File Validation**: Type, size, and format validation with Arabic error messages
- **🖼️ Preview & Display**: Live preview with configurable aspect ratios
- **🔧 Flexible Configuration**: Customizable settings for different use cases
- **🔄 State Management**: Loading states, error handling, and success feedback
- **🔐 Security**: Admin token authentication and server-side validation

### Component Location
```
src/components/ImageUpload.tsx
```

### Implementation Locations
- **Edit Product**: `/admin/marketplace/products/[productId]` 
- **New Product**: `/admin/marketplace/products/new`
- **Upload Directories**: `public/uploads/{product|category|general}/`
- **API Endpoint**: `/api/upload` (POST for upload, DELETE for removal)

### Usage Examples

#### Basic Usage
```jsx
<ImageUpload
  value={imageUrl}
  onChange={setImageUrl}
/>
```

#### Product Thumbnail with Square Aspect Ratio
```jsx
<ImageUpload
  value={productImage}
  onChange={setProductImage}
  type="product"
  aspectRatio="square"
  placeholder="اختر صورة المنتج"
/>
```

#### Category Banner with Rectangle Aspect Ratio
```jsx
<ImageUpload
  value={categoryBanner}
  onChange={setCategoryBanner}
  type="category"
  aspectRatio="rectangle"
  maxSize={10}
  showPreview={false}
/>
```

### Props Interface
```typescript
interface ImageUploadProps {
  value?: string;                    // Current image URL
  onChange: (url: string) => void;   // Callback when image changes
  onRemove?: () => void;            // Optional remove callback
  type?: 'product' | 'category' | 'general'; // Upload category
  className?: string;               // Additional CSS classes
  disabled?: boolean;               // Disable upload functionality
  maxSize?: number;                 // Maximum file size in MB (default: 5)
  accept?: string;                  // Accepted file types (default: 'image/*')
  placeholder?: string;             // Custom placeholder text
  showPreview?: boolean;            // Show preview thumbnail (default: true)
  aspectRatio?: 'square' | 'rectangle' | 'free'; // Preview aspect ratio
}
```

### File Validation
- **Supported Formats**: JPEG, PNG, GIF, WebP
- **Default Size Limit**: 5MB (configurable)
- **Type Validation**: Automatic file type detection
- **Arabic Error Messages**: User-friendly error feedback

### API Integration
- **Endpoint**: `/api/upload`
- **Method**: POST with FormData
- **Authentication**: Bearer token from localStorage
- **Response**: JSON with uploaded file URL

### Visual States
1. **Default State**: Upload area with instructions
2. **Drag Over State**: Highlighted border and background
3. **Loading State**: Spinner with upload progress message
4. **Preview State**: Uploaded image with remove button
5. **Error State**: Error message with retry option

### Security Features
- Admin token validation
- File type and size validation
- Server-side processing
- Secure file handling

---

## 🗄 Database Schema

### Extended Prisma Models

#### User Model Extensions
```prisma
model User {
  id            String   @id @default(cuid())
  name          String
  email         String   @unique
  password      String
  role          Role     @default(USER)
  status        UserStatus @default(ACTIVE)
  credits       Int      @default(0)
  
  // Relations
  creditTransactions CreditTransaction[]
  downloads         Download[]
  adminLogs         AdminLog[] @relation("AdminUser")
  targetLogs        AdminLog[] @relation("TargetUser")
}
```

#### New Models Added
```prisma
model CreditTransaction {
  id          String   @id @default(cuid())
  userId      String
  amount      Int
  description String
  reference   String
  adminId     String
  createdAt   DateTime @default(now())
  
  user        User     @relation(fields: [userId], references: [id])
  admin       User     @relation("AdminUser", fields: [adminId], references: [id])
}

model Download {
  id          String   @id @default(cuid())
  userId      String
  stockSymbol String
  status      DownloadStatus
  creditCost  Int
  error       String?
  createdAt   DateTime @default(now())
  
  user        User     @relation(fields: [userId], references: [id])
}

model AdminLog {
  id           String   @id @default(cuid())
  adminId      String
  targetUserId String?
  action       String
  details      String?
  ipAddress    String
  createdAt    DateTime @default(now())
  
  admin        User     @relation("AdminUser", fields: [adminId], references: [id])
  targetUser   User?    @relation("TargetUser", fields: [targetUserId], references: [id])
}

model SystemConfig {
  id        String   @id @default(cuid())
  key       String   @unique
  value     String
  updatedBy String
  updatedAt DateTime @updatedAt
}
```

---

## ⚙️ Configuration

### System Settings Available
- **maintenanceMode**: Enable/disable site access
- **registrationEnabled**: Allow new user registrations
- **maxCreditsPerUser**: Maximum credits per user
- **defaultUserCredits**: Default credits for new users
- **apiRateLimit**: API requests per hour per user
- **maxDownloadsPerDay**: Daily download limit per user
- **systemMessage**: Public system message
- **emailNotifications**: Enable admin email alerts

### Permission Levels
- **USER**: Basic system access
- **ADMIN**: User management, credit assignment, monitoring
- **SUPER_ADMIN**: Full system control including settings

---

## 🧪 Testing

### Test Admin User
The system includes a script to create a test admin user:

```bash
node scripts/create-admin.js
```

**Created user details:**
- Email: `admin@dmosmm.com`
- Password: `admin123456`
- Role: `SUPER_ADMIN`
- Credits: `1000`

### Manual Testing Checklist
- [ ] Admin login/logout functionality
- [ ] Role-based route access
- [ ] User search and filtering
- [ ] Credit assignment workflow
- [ ] User status management
- [ ] Download monitoring accuracy
- [ ] Activity log completeness
- [ ] System settings persistence
- [ ] Mobile responsiveness
- [ ] Arabic RTL layout

---

## 🚀 Deployment

### Production Environment Variables
```bash
# Security - Use strong secrets in production
JWT_SECRET=your-production-jwt-secret-256-bit-minimum
NEXTAUTH_SECRET=your-production-nextauth-secret

# Database - Use production database URL
DATABASE_URL=postgresql://user:password@host:port/database

# App Configuration
NEXTAUTH_URL=https://yourdomain.com
APP_URL=https://yourdomain.com
NODE_ENV=production
```

### Deployment Steps
1. **Build the application**:
```bash
npm run build
```

2. **Database migration**:
```bash
npx prisma generate
npx prisma db push
```

3. **Create admin user**:
```bash
node scripts/create-admin.js
```

4. **Start production server**:
```bash
npm start
```

### Security Considerations for Production
- [ ] Change all default secrets
- [ ] Enable HTTPS
- [ ] Configure CORS properly
- [ ] Set up database backups
- [ ] Enable monitoring and logging
- [ ] Configure rate limiting
- [ ] Set up error tracking

---

## 📊 Analytics & Monitoring

### Built-in Analytics
- **User growth tracking**
- **Credit usage patterns**
- **Download success rates**
- **Admin activity monitoring**
- **System performance metrics**

### Available Reports
- Daily/weekly/monthly user statistics
- Credit transaction summaries
- Download performance analytics
- Admin activity reports
- System health dashboards

---

## 🆘 Support & Troubleshooting

### Common Issues
1. **Can't access admin panel**: Check user role in database
2. **JWT token errors**: Verify JWT_SECRET in environment
3. **Database connection issues**: Check DATABASE_URL
4. **Permission denied**: Ensure user has ADMIN or SUPER_ADMIN role

### Debug Mode
Set `NODE_ENV=development` to enable detailed error messages and logging.

### Admin User Management
If you lose admin access, recreate admin user:
```bash
node scripts/create-admin.js
```

---

## 📝 Changelog

### v1.0.0 - Initial Release
- ✅ Complete admin dashboard implementation
- ✅ JWT-based authentication system
- ✅ Role-based permission system
- ✅ User management interface
- ✅ Credit management system
- ✅ Download monitoring
- ✅ Activity logging
- ✅ System settings management
- ✅ Arabic language support
- ✅ Responsive design
- ✅ Production-ready security features

### v1.1.0 - ImageUpload Component
- ✅ **ImageUpload Component**: Comprehensive image upload with drag-and-drop
- ✅ **File Validation**: Type, size, and format validation
- ✅ **Preview System**: Live preview with configurable aspect ratios
- ✅ **Multiple Upload Methods**: Click selection and drag-and-drop
- ✅ **Arabic Error Messages**: User-friendly error feedback
- ✅ **Security Integration**: Admin token authentication
- ✅ **Flexible Configuration**: Customizable for different use cases
- ✅ **Product Pages Integration**: Added to both new and edit product pages
- ✅ **Upload Directory Setup**: Created organized upload folders

---

## 🤝 Contributing

### Development Setup
1. Clone the repository
2. Install dependencies: `npm install`
3. Set up environment variables
4. Run database migrations
5. Create admin user
6. Start development server: `npm run dev`

### Code Standards
- **TypeScript** for type safety
- **ESLint** for code quality
- **Prettier** for code formatting
- **Prisma** for database operations
- **Next.js** best practices

---

## 📄 License

This admin dashboard is part of the DokanMosmm project. All rights reserved.

---

## 📞 Contact

For support or questions about the admin dashboard:
- **Email**: support@dmosmm.com
- **System**: DokanMosmm Admin Panel v1.0.0

---

*Last updated: August 18, 2025*
*Status: ✅ Production Ready*
