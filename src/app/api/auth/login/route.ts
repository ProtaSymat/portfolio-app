import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { ADMIN_COOKIE, SESSION_MAX_AGE, signAdminToken } from '@/lib/auth'
import { getClientIp, isRateLimited, registerFailure, resetFailures } from '@/lib/rate-limit'

const MAX_ATTEMPTS = 5
const WINDOW_MS = 15 * 60 * 1000

// Compared against when the email does not exist, so both cases take the same time
let dummyHash: string | null = null
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync('timing-safe-dummy-password', 10))

const invalidCredentials = () =>
  NextResponse.json({ error: 'Email ou mot de passe incorrect' }, { status: 401 })

export async function POST(request: NextRequest) {
  const key = `login:${getClientIp(request.headers)}`

  if (isRateLimited(key, MAX_ATTEMPTS)) {
    return NextResponse.json(
      { error: 'Trop de tentatives, réessaie dans 15 minutes' },
      { status: 429, headers: { 'Retry-After': String(WINDOW_MS / 1000) } }
    )
  }

  try {
    const body = await request.json().catch(() => null)
    const email = typeof body?.email === 'string' ? body.email.trim() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!email || !password || password.length > 200) {
      registerFailure(key, WINDOW_MS)
      return invalidCredentials()
    }

    const admin = await prisma.admin.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
    })
    const isValid = await bcrypt.compare(password, admin?.password ?? getDummyHash())

    if (!admin || !isValid) {
      registerFailure(key, WINDOW_MS)
      return invalidCredentials()
    }

    resetFailures(key)
    const token = signAdminToken({ adminId: admin.id, email: admin.email })

    const response = NextResponse.json({ success: true })
    response.cookies.set(ADMIN_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_MAX_AGE,
    })
    return response
  } catch (error) {
    console.error('Erreur login:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
