import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { parseId } from '@/lib/project-input'
import { getAdminRedirects, invalidateRedirectCache, parseRedirectInput, redirectErrorResponse } from '@/lib/redirects'

type Context = { params: Promise<{ id: string }> }

const invalidId = () => NextResponse.json({ success: false, error: 'Identifiant invalide' }, { status: 400 })

export async function PUT(request: NextRequest, { params }: Context) {
  if (!verifyAdmin(request)) return unauthorized()
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  const parsed = parseRedirectInput(await request.json().catch(() => null))
  if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })

  try {
    await prisma.redirect.update({ where: { id }, data: parsed.data, select: { id: true } })
    invalidateRedirectCache()
    return NextResponse.json({ success: true, redirects: await getAdminRedirects() })
  } catch (error) {
    return redirectErrorResponse(error, 'PUT /api/redirects/[id]')
  }
}

export async function PATCH(request: NextRequest, { params }: Context) {
  if (!verifyAdmin(request)) return unauthorized()
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  const body = await request.json().catch(() => null)
  const data: { enabled?: boolean; hits?: number; lastHitAt?: null } = {}
  if (typeof body?.enabled === 'boolean') data.enabled = body.enabled
  if (body?.resetHits === true) Object.assign(data, { hits: 0, lastHitAt: null })
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ success: false, error: 'Rien à modifier' }, { status: 400 })
  }

  try {
    await prisma.redirect.update({ where: { id }, data, select: { id: true } })
    invalidateRedirectCache()
    return NextResponse.json({ success: true, redirects: await getAdminRedirects() })
  } catch (error) {
    return redirectErrorResponse(error, 'PATCH /api/redirects/[id]')
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  if (!verifyAdmin(request)) return unauthorized()
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  try {
    await prisma.redirect.delete({ where: { id }, select: { id: true } })
    invalidateRedirectCache()
    return NextResponse.json({ success: true, redirects: await getAdminRedirects() })
  } catch (error) {
    return redirectErrorResponse(error, 'DELETE /api/redirects/[id]')
  }
}
