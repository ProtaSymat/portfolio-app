import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { parseProjectInput, prismaErrorResponse, revalidatePublicPages } from '@/lib/project-input'
import { getProjectList } from '@/lib/projects'

export async function GET() {
  try {
    return NextResponse.json(await getProjectList())
  } catch (error) {
    return prismaErrorResponse(error, 'GET /api/projects')
  }
}

export async function POST(request: NextRequest) {
  if (!verifyAdmin(request)) return unauthorized()

  const body = await request.json().catch(() => null)
  const parsed = parseProjectInput(body)
  if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })

  try {
    const first = await prisma.project.aggregate({ _min: { position: true } })
    const project = await prisma.project.create({
      data: { ...parsed.data, position: (first._min.position ?? 1) - 1 },
    })
    revalidatePublicPages()
    return NextResponse.json({ success: true, project }, { status: 201 })
  } catch (error) {
    return prismaErrorResponse(error, 'POST /api/projects')
  }
}
