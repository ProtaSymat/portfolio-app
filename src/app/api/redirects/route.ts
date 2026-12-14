import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { getAdminRedirects, invalidateRedirectCache, parseRedirectInput, redirectErrorResponse } from '@/lib/redirects'

export async function GET(request: NextRequest) {
  if (!verifyAdmin(request)) return unauthorized()
  try {
    return NextResponse.json({ success: true, redirects: await getAdminRedirects() })
  } catch (error) {
    return redirectErrorResponse(error, 'GET /api/redirects')
  }
}

export async function POST(request: NextRequest) {
  if (!verifyAdmin(request)) return unauthorized()

  const parsed = parseRedirectInput(await request.json().catch(() => null))
  if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })

  try {
    await prisma.redirect.create({ data: parsed.data, select: { id: true } })
    invalidateRedirectCache()
    return NextResponse.json({ success: true, redirects: await getAdminRedirects() })
  } catch (error) {
    return redirectErrorResponse(error, 'POST /api/redirects')
  }
}
