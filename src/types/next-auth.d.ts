import { DefaultSession } from "next-auth"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      name?: string | null
      email?: string | null
      phone?: string | null
      role?: string
      status?: string
    } & DefaultSession["user"]
  }

  interface User {
    id: string
    name: string
    email: string
    phone?: string | null
    role?: string
    status?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string
    userId: string
    name?: string | null
    email?: string | null
    phone?: string | null
    role?: string
    status?: string
    maxAge?: number
    adminCreatedAt?: number
    expired?: boolean
  }
}
