import { NextRequest, NextResponse } from 'next/server'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { prismaErrorResponse, revalidatePublicPages } from '@/lib/project-input'
import { getSiteTextRows, parseSiteTextChanges, saveSiteTexts } from '@/lib/site-texts-admin'

export async function PUT(request: NextRequest) {
  if (!verifyAdmin(request)) return unauthorized()

  const parsed = parseSiteTextChanges(await request.json().catch(() => null))
  if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })

  try {
    await saveSiteTexts(parsed.data)
    revalidatePublicPages()
    return NextResponse.json({ success: true, rows: await getSiteTextRows() })
  } catch (error) {
    return prismaErrorResponse(error, 'PUT /api/site-texts')
  }
}
