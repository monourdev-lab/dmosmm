import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

export const authOptions: NextAuthOptions = {
  // Note: PrismaAdapter doesn't work with CredentialsProvider
  // We use JWT strategy for credentials and database for OAuth providers
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        console.log('🔐 Auth attempt for:', credentials?.email);
        
        if (!credentials?.email || !credentials?.password) {
          console.log('❌ Missing credentials');
          throw new Error('البريد الإلكتروني وكلمة المرور مطلوبان');
        }

        try {
          // Find user in database
          console.log('🔍 Looking up user in database:', credentials.email);
          const user = await prisma.user.findUnique({
            where: { email: credentials.email },
            select: {
              id: true,
              name: true,
              email: true,
              phone: true,
              password: true,
              status: true,
              role: true,
            }
          });
          
          if (!user) {
            console.log('❌ User not found:', credentials.email);
            throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة');
          }

          console.log('👤 User found:', { email: user.email, status: user.status, role: user.role });

          // Check if account is active
          if (user.status !== 'ACTIVE') {
            console.log('❌ Account not active:', user.status);
            throw new Error('الحساب غير نشط. تواصل مع الإدارة.');
          }

          // Check password
          console.log('🔑 Checking password...');
          const isPasswordValid = await bcrypt.compare(credentials.password, user.password);
          console.log('🔑 Password valid:', isPasswordValid);
          
          if (!isPasswordValid) {
            console.log('❌ Invalid password for:', credentials.email);
            throw new Error('البريد الإلكتروني أو كلمة المرور غير صحيحة');
          }

          console.log('✅ Authentication successful for:', credentials.email);
          // Return user without password - NextAuth expects specific format
          return {
            id: user.id,
            name: user.name || '',
            email: user.email,
            phone: user.phone || null,
            role: user.role,
            status: user.status,
          };
        } catch (error) {
          console.log('❌ Auth error:', error instanceof Error ? error.message : 'Unknown error');
          throw error;
        }
      },
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  ],
  pages: {
    signIn: '/login',
    error: '/auth/error',
    verifyRequest: '/auth/verify-request',
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      // If this is a new sign in
      if (user) {
        token.userId = user.id
        token.id = user.id
        token.name = user.name
        token.email = user.email
        token.phone = user.phone
        token.role = user.role
        token.status = user.status
        
        // Set creation time for admin token expiration
        if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
          token.adminCreatedAt = Date.now()
          token.maxAge = 8 * 60 * 60 // 8 hours for admins
        }
      }
      
      // For admin users, check if token should expire
      if (token.role === 'ADMIN' || token.role === 'SUPER_ADMIN') {
        const adminCreatedAt = token.adminCreatedAt || token.iat * 1000
        const maxAge = 8 * 60 * 60 * 1000 // 8 hours in milliseconds
        const tokenAge = Date.now() - adminCreatedAt
        
        if (tokenAge > maxAge) {
          // Instead of returning null, mark token as expired
          token.expired = true
        }
      }
      
      return token
    },
    async session({ session, token }) {
      // If token is expired, don't return session data
      if (token.expired) {
        return null;
      }
      
      if (session.user && token) {
        session.user.id = token.id as string
        session.user.name = token.name
        session.user.email = token.email
        session.user.phone = token.phone
        session.user.role = token.role
        session.user.status = token.status
      }
      return session
    },
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours for regular users
    updateAge: 2 * 60 * 60, // Update session every 2 hours
  },
  jwt: {
    maxAge: 24 * 60 * 60, // 24 hours for regular users
  },
  cookies: {
    sessionToken: {
      name: 'dmosmm.session-token',
      options: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 24 * 60 * 60 // 24 hours
      }
    },
    callbackUrl: {
      name: 'dmosmm.callback-url',
      options: {
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/'
      }
    },
    csrfToken: {
      name: 'dmosmm.csrf-token',
      options: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/'
      }
    }
  },
  debug: process.env.NODE_ENV === 'development',
};

// Admin token verification function
export async function verifyAdminToken(request: NextRequest): Promise<{
  success: boolean;
  user?: any;
  error?: string;
}> {
  try {
    const authHeader = request.headers.get('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return { success: false, error: 'No authorization token provided' };
    }
    
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    if (!token) {
      return { success: false, error: 'Invalid token format' };
    }
    
    // For JWT tokens, verify using JWT secret
    const jwtSecret = process.env.NEXTAUTH_SECRET || process.env.JWT_SECRET;
    if (!jwtSecret) {
      console.error('No JWT secret found in environment');
      return { success: false, error: 'Server configuration error' };
    }
    
    let decoded;
    try {
      decoded = jwt.verify(token, jwtSecret) as any;
    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return { success: false, error: 'Invalid or expired token' };
    }
    
    // Check if user exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId || decoded.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      }
    });
    
    if (!user) {
      return { success: false, error: 'User not found' };
    }
    
    if (user.status !== 'ACTIVE') {
      return { success: false, error: 'User account is not active' };
    }
    
    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return { success: false, error: 'Access denied: Admin privileges required' };
    }
    
    return { success: true, user };
    
  } catch (error) {
    console.error('Admin token verification error:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Token verification failed' 
    };
  }
}
