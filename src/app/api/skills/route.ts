import { NextRequest, NextResponse } from 'next/server'
import { unauthorized, verifyAdmin } from '@/lib/auth'
import { prismaErrorResponse, revalidatePublicPages } from '@/lib/project-input'
import {
  StaleSkillsError,
  getAdminSkillCategories,
  parseSkillCategories,
  saveSkillCategories,
} from '@/lib/skills-admin'

export async function PUT(request: NextRequest) {
  if (!verifyAdmin(request)) return unauthorized()

  const parsed = parseSkillCategories(await request.json().catch(() => null))
  if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 })

  try {
    await saveSkillCategories(parsed.data)
    revalidatePublicPages()
    return NextResponse.json({ success: true, categories: await getAdminSkillCategories() })
  } catch (error) {
    if (error instanceof StaleSkillsError) {
      return NextResponse.json(
        { success: false, error: 'Les compétences ont été modifiées ailleurs : recharge la page.' },
        { status: 409 }
      )
    }
    return prismaErrorResponse(error, 'PUT /api/skills')
  }
}
