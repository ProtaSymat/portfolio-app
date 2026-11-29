import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { parseId, parseProjectInput, prismaErrorResponse, revalidatePublicPages } from '@/lib/project-input'

type Context = { params: Promise<{ id: string }> }

const invalidId = () => NextResponse.json({ success: false, error: 'Identifiant invalide' }, { status: 400 })

export async function GET(_request: NextRequest, { params }: Context) {
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  try {
    const project = await prisma.project.findUnique({ where: { id } })
    if (!project) return NextResponse.json({ success: false, error: 'Projet introuvable' }, { status: 404 })
    return NextResponse.json(project)
  } catch (error) {
    return prismaErrorResponse(error, 'GET /api/projects/[id]')
  }
}

export async function PUT(request: NextRequest, { params }: Context) {
  if (!verifyAdmin(request)) return unauthorized()
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  const body = await request.json().catch(() => null)
  const parsed = parseProjectInput(body)
  if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })

  try {
    const project = await prisma.project.update({ where: { id }, data: parsed.data })
    revalidatePublicPages()
    return NextResponse.json({ success: true, project })
  } catch (error) {
    return prismaErrorResponse(error, 'PUT /api/projects/[id]')
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  if (!verifyAdmin(request)) return unauthorized()
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  try {
    await prisma.project.delete({ where: { id } })
    revalidatePublicPages()
    return NextResponse.json({ success: true })
  } catch (error) {
    return prismaErrorResponse(error, 'DELETE /api/projects/[id]')
  }
}
