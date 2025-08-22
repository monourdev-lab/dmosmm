# دكان مصمم (DokanMosmm) - Arabic Design Marketplace

A modern Arabic RTL website for downloading design files from multiple stock photo websites with competitive pricing. Built with Next.js 14, TypeScript, and Tailwind CSS.

## 🚀 Features

- **Modern Arabic RTL Design**: Full Arabic language support with right-to-left layout
- **URL File Preview**: Enter any supported stock photo URL to preview file details
- **Multiple Provider Support**: Supports 25+ websites including Shutterstock, Freepik, Getty Images, etc.
- **Authentication**: NextAuth.js with Google OAuth and magic link email authentication
- **Responsive Design**: Optimized for desktop, tablet, and mobile devices
- **Fast Performance**: Built with Next.js 14 and optimized for speed
- **Type-Safe**: Full TypeScript support for better development experience

## 🛠 Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript
- **Styling**: Tailwind CSS with custom Arabic RTL configuration
- **Authentication**: NextAuth.js
- **State Management**: React Hooks
- **Icons**: Lucide React
- **Utilities**: clsx, tailwind-merge

## 📋 Prerequisites

Before running this project, make sure you have:

- Node.js 18+ installed
- npm or yarn package manager
- PostgreSQL database (for production)
- Google OAuth credentials (for authentication)

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/dmosmm.git
   cd dmosmm
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` with your configuration:
   ```env
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=your-secret-key
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   # Add other required environment variables
   ```

4. **Run the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. **Open the application**
   Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
src/
├── app/                    # Next.js 14 App Router
│   ├── api/               # API routes
│   ├── auth/              # Authentication pages
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Homepage
├── components/            # React components
│   ├── features/          # Feature-specific components
│   ├── layout/            # Layout components
│   └── ui/                # Reusable UI components
├── lib/                   # Utility libraries
│   ├── fileParser.ts      # URL parsing logic
│   └── utils.ts           # Common utilities
├── styles/                # Additional styles
├── types/                 # TypeScript type definitions
└── utils/                 # Utility functions
```

## 🌟 Key Features Explained

### URL File Preview
The application can parse URLs from 25+ stock photo websites and extract file information including:
- File title and description
- Thumbnail preview
- File type (image, vector, video, audio)
- File size and dimensions
- Provider information
- Availability status

### Supported Providers
- Shutterstock
- Getty Images
- Freepik
- Adobe Stock
- iStock
- Pexels
- Unsplash
- Pixabay
- Depositphotos
- Dreamstime
- And 15+ more...

### Authentication System
- Google OAuth integration
- Magic link email authentication
- Secure JWT token handling
- User session management

## 🔐 Authentication Setup

### Google OAuth Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (development)
   - `https://dmosmm.com/api/auth/callback/google` (production)

### Email Setup (Optional)
For magic link authentication, configure your email settings in `.env.local`:
```env
EMAIL_SERVER_HOST=smtp.example.com
EMAIL_SERVER_PORT=587
EMAIL_SERVER_USER=your-email
EMAIL_SERVER_PASSWORD=your-password
EMAIL_FROM=noreply@dmosmm.com
```

## 🚀 Deployment

### Vercel (Recommended)
1. Push your code to GitHub
2. Import project in Vercel
3. Configure environment variables
4. Deploy

### Other Platforms
The app can be deployed on any platform that supports Next.js:
- Netlify
- Railway
- DigitalOcean App Platform
- AWS Amplify

## 📝 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXTAUTH_URL` | App URL | Yes |
| `NEXTAUTH_SECRET` | JWT secret key | Yes |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID | For Google auth |
| `GOOGLE_CLIENT_SECRET` | Google OAuth secret | For Google auth |
| `EMAIL_SERVER_*` | Email configuration | For email auth |
| `DATABASE_URL` | Database connection | For production |

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support, email support@dmosmm.com or join our Telegram channel.

## 🎯 Roadmap

- [ ] Database integration with PostgreSQL
- [ ] Payment system integration (Stripe)
- [ ] User dashboard and credits system
- [ ] Advanced file search and filtering
- [ ] Mobile app development
- [ ] API for third-party integrations

---

Made with ❤️ for the Arabic design community
