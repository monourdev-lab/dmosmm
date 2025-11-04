import NextAuth from 'next-auth'
import { authOptions } from '@/lib/auth'

// Ensure this route runs on Node.js runtime and is not statically optimized
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0

const handler = NextAuth(authOptions)

export { handler as GET, handler as POST }
