import { after, NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { destroyAdminImages } from '@/lib/cloudinary'
import {
  parseId,
  parseProjectInput,
  prismaErrorResponse,
  revalidatePublicPages,
  unusedImages,
} from '@/lib/project-input'
import { redirectProjectSlug } from '@/lib/redirects'

type Context = { params: Promise<{ id: string }> }

const invalidId = () => NextResponse.json({ success: false, error: 'Identifiant invalide' }, { status: 400 })
const notFound = () => NextResponse.json({ success: false, error: 'Projet introuvable' }, { status: 404 })

export async function GET(request: NextRequest, { params }: Context) {
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  try {
    const project = await prisma.project.findUnique({ where: { id } })
    if (!project || (!project.published && !verifyAdmin(request))) return notFound()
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
    const before = await prisma.project.findUnique({ where: { id }, select: { images: true, slug: true } })
    if (!before) return notFound()

    const project = await prisma.project.update({ where: { id }, data: parsed.data })
    if (before.slug !== project.slug) {
      await redirectProjectSlug(before.slug, project.slug).catch((error) =>
        console.error('Slug redirect not created', error)
      )
    }
    revalidatePublicPages()

    const removed = before.images.filter((url) => !parsed.data.images.includes(url))
    after(async () => destroyAdminImages(await unusedImages(removed, id)))

    return NextResponse.json({ success: true, project })
  } catch (error) {
    return prismaErrorResponse(error, 'PUT /api/projects/[id]')
  }
}

export async function PATCH(request: NextRequest, { params }: Context) {
  if (!verifyAdmin(request)) return unauthorized()
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  const body = await request.json().catch(() => null)
  const data: { published?: boolean; highlight?: boolean } = {}
  if (typeof body?.published === 'boolean') data.published = body.published
  if (typeof body?.highlight === 'boolean') data.highlight = body.highlight
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ success: false, error: 'Rien à modifier' }, { status: 400 })
  }

  try {
    await prisma.project.update({ where: { id }, data, select: { id: true } })
    revalidatePublicPages()
    return NextResponse.json({ success: true })
  } catch (error) {
    return prismaErrorResponse(error, 'PATCH /api/projects/[id]')
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  if (!verifyAdmin(request)) return unauthorized()
  const id = parseId((await params).id)
  if (id === null) return invalidId()

  try {
    const project = await prisma.project.delete({ where: { id }, select: { images: true } })
    revalidatePublicPages()
    after(async () => destroyAdminImages(await unusedImages(project.images, id)))
    return NextResponse.json({ success: true })
  } catch (error) {
    return prismaErrorResponse(error, 'DELETE /api/projects/[id]')
  }
}
