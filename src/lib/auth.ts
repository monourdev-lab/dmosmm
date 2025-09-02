import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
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
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.name = user.name
        token.email = user.email
        token.phone = user.phone
        token.role = user.role
        token.status = user.status
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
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
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  debug: process.env.NODE_ENV === 'development',
};
