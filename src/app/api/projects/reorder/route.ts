import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { prismaErrorResponse, revalidatePublicPages } from '@/lib/project-input'

export async function POST(request: NextRequest) {
  if (!verifyAdmin(request)) return unauthorized()

  const body = await request.json().catch(() => null)
  const ids: unknown = body?.ids
  if (
    !Array.isArray(ids) ||
    ids.length === 0 ||
    ids.length > 500 ||
    !ids.every((id) => Number.isInteger(id) && id > 0) ||
    new Set(ids).size !== ids.length
  ) {
    return NextResponse.json({ success: false, error: 'Liste d’identifiants invalide' }, { status: 400 })
  }

  try {
    await prisma.$transaction(
      (ids as number[]).map((id, index) => prisma.project.update({ where: { id }, data: { position: index } }))
    )
    revalidatePublicPages()
    return NextResponse.json({ success: true })
  } catch (error) {
    return prismaErrorResponse(error, 'POST /api/projects/reorder')
  }
}
