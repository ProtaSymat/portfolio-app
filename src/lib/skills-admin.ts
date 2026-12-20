import 'server-only'
import { prisma } from '@/lib/prisma'
import type { SkillStatus } from '@/generated/prisma/client'

export const SKILL_STATUSES = ['mastered', 'learning', 'hidden'] as const satisfies readonly SkillStatus[]

export type AdminSkill = {
  id?: number
  name: string
  nameFr: string
  status: SkillStatus
  featured: boolean
  proof: string
  proofFr: string
}
export type AdminSkillCategory = { id?: number; name: string; nameFr: string; skills: AdminSkill[] }

const MAX_CATEGORIES = 20
const MAX_SKILLS = 300
const MAX_NAME = 40
export const MAX_PROOF = 160

export async function getAdminSkillCategories(): Promise<AdminSkillCategory[]> {
  const categories = await prisma.skillCategory.findMany({
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    include: { skills: { orderBy: [{ position: 'asc' }, { id: 'asc' }] } },
  })
  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    nameFr: c.nameFr ?? '',
    skills: c.skills.map((s) => ({
      id: s.id,
      name: s.name,
      nameFr: s.nameFr ?? '',
      status: s.status,
      featured: s.featured,
      proof: s.proof ?? '',
      proofFr: s.proofFr ?? '',
    })),
  }))
}

type Parsed = { ok: true; data: AdminSkillCategory[] } | { ok: false; error: string }

const optionalId = (v: unknown) => (Number.isInteger(v) && (v as number) > 0 ? (v as number) : undefined)
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

export function parseSkillCategories(body: unknown): Parsed {
  const raw = (body as { categories?: unknown } | null)?.categories
  if (!Array.isArray(raw)) return { ok: false, error: 'Corps de requête invalide' }
  if (raw.length > MAX_CATEGORIES) return { ok: false, error: `${MAX_CATEGORIES} catégories maximum` }

  const data: AdminSkillCategory[] = []
  const seen = new Set<string>()
  let total = 0

  for (const c of raw as Record<string, unknown>[]) {
    const name = text(c?.name)
    if (!name || name.length > MAX_NAME) return { ok: false, error: `Chaque catégorie doit avoir un nom (${MAX_NAME} caractères max)` }
    const nameFr = text(c?.nameFr)
    if (nameFr.length > MAX_NAME) return { ok: false, error: `Nom FR de « ${name} » trop long` }
    if (!Array.isArray(c?.skills)) return { ok: false, error: `Compétences de « ${name} » invalides` }

    const skills: AdminSkill[] = []
    for (const s of c.skills as Record<string, unknown>[]) {
      const skillName = text(s?.name)
      if (!skillName || skillName.length > MAX_NAME) {
        return { ok: false, error: `Chaque compétence doit avoir un nom (${MAX_NAME} caractères max) — catégorie « ${name} »` }
      }
      const key = skillName.toLowerCase()
      if (seen.has(key)) return { ok: false, error: `« ${skillName} » apparaît deux fois` }
      seen.add(key)
      const skillNameFr = text(s?.nameFr)
      if (skillNameFr.length > MAX_NAME) return { ok: false, error: `Nom FR de « ${skillName} » trop long` }
      const status = s?.status as SkillStatus
      if (!SKILL_STATUSES.includes(status)) return { ok: false, error: `Statut invalide pour « ${skillName} »` }
      const proof = text(s?.proof)
      const proofFr = text(s?.proofFr)
      if (proof.length > MAX_PROOF || proofFr.length > MAX_PROOF) {
        return { ok: false, error: `Justificatif de « ${skillName} » trop long (${MAX_PROOF} caractères max)` }
      }
      skills.push({ id: optionalId(s?.id), name: skillName, nameFr: skillNameFr, status, featured: s?.featured === true, proof, proofFr })
    }
    total += skills.length
    data.push({ id: optionalId(c?.id), name, nameFr, skills })
  }
  if (total > MAX_SKILLS) return { ok: false, error: `${MAX_SKILLS} compétences maximum` }
  return { ok: true, data }
}

export class StaleSkillsError extends Error {}

export async function saveSkillCategories(categories: AdminSkillCategory[]) {
  await prisma.$transaction(
    async (tx) => {
      const [existingCategories, existingSkills] = await Promise.all([
        tx.skillCategory.findMany({ select: { id: true, name: true, nameFr: true, position: true } }),
        tx.skill.findMany({
          select: { id: true, name: true, nameFr: true, status: true, featured: true, proof: true, proofFr: true, position: true, categoryId: true },
        }),
      ])
      const before = new Map<string, string>([
        ...existingCategories.map((c) => [`c${c.id}`, JSON.stringify([c.name, c.nameFr, c.position])] as [string, string]),
        ...existingSkills.map((s) => [`s${s.id}`, JSON.stringify([s.name, s.nameFr, s.status, s.featured, s.proof, s.proofFr, s.position, s.categoryId])] as [string, string]),
      ])
      const categoryIds = new Set(existingCategories.map((c) => c.id))
      const skillIds = new Set(existingSkills.map((s) => s.id))
      const keptCategories = new Set(categories.flatMap((c) => (c.id ? [c.id] : [])))
      const keptSkills = new Set(categories.flatMap((c) => c.skills.flatMap((s) => (s.id ? [s.id] : []))))

      if ([...keptCategories].some((id) => !categoryIds.has(id)) || [...keptSkills].some((id) => !skillIds.has(id))) {
        throw new StaleSkillsError()
      }

      await tx.skill.deleteMany({ where: { id: { notIn: [...keptSkills] } } })

      const savedCategoryIds: number[] = []
      for (const [position, category] of categories.entries()) {
        const fields = { name: category.name, nameFr: category.nameFr || null, position }
        let categoryId = category.id
        if (!categoryId) categoryId = (await tx.skillCategory.create({ data: fields, select: { id: true } })).id
        else if (before.get(`c${categoryId}`) !== JSON.stringify([fields.name, fields.nameFr, position])) {
          await tx.skillCategory.update({ where: { id: categoryId }, data: fields, select: { id: true } })
        }
        savedCategoryIds.push(categoryId)

        for (const [skillPosition, skill] of category.skills.entries()) {
          const skillFields = {
            name: skill.name,
            nameFr: skill.nameFr || null,
            status: skill.status,
            featured: skill.featured,
            proof: skill.proof || null,
            proofFr: skill.proofFr || null,
            position: skillPosition,
            categoryId,
          }
          if (!skill.id) await tx.skill.create({ data: skillFields, select: { id: true } })
          else if (
            before.get(`s${skill.id}`) !==
            JSON.stringify([
              skillFields.name,
              skillFields.nameFr,
              skillFields.status,
              skillFields.featured,
              skillFields.proof,
              skillFields.proofFr,
              skillPosition,
              categoryId,
            ])
          ) {
            await tx.skill.update({ where: { id: skill.id }, data: skillFields, select: { id: true } })
          }
        }
      }

      await tx.skillCategory.deleteMany({ where: { id: { notIn: savedCategoryIds } } })
    },
    { timeout: 20_000 }
  )
}
