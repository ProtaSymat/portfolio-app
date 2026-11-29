import 'server-only'
import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import jwt from 'jsonwebtoken'

export const ADMIN_COOKIE = 'admin_token'
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 days

type AdminPayload = { adminId: string; email: string }

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET
  if (!secret) throw new Error('JWT_SECRET is not defined')
  return secret
}

export function signAdminToken(payload: AdminPayload) {
  return jwt.sign(payload, getJwtSecret(), { algorithm: 'HS256', expiresIn: SESSION_MAX_AGE })
}

function verifyToken(token: string | undefined): AdminPayload | null {
  if (!token) return null
  try {
    const decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] })
    if (typeof decoded === 'string' || !decoded.adminId) return null
    return { adminId: String(decoded.adminId), email: String(decoded.email) }
  } catch {
    return null
  }
}

/** For Route Handlers. */
export function verifyAdmin(request: NextRequest) {
  return verifyToken(request.cookies.get(ADMIN_COOKIE)?.value)
}

/** For Route Handlers: returns a 401 response when the request is not authenticated. */
export function unauthorized() {
  return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 })
}

/** For Server Components: redirects to the login page when not authenticated. */
export async function requireAdminPage() {
  const cookieStore = await cookies()
  const admin = verifyToken(cookieStore.get(ADMIN_COOKIE)?.value)
  if (!admin) redirect('/admin/login')
  return admin
}
