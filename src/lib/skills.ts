import 'server-only'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { fallbackSkillGroups } from '@/lib/site'
import type { Locale } from '@/i18n/config'

export type PublicSkill = { key: string; name: string; learning: boolean; featured: boolean; proof: string | null }
export type PublicSkillGroup = { name: string; skills: PublicSkill[] }

type RawSkill = {
  name: string
  nameFr: string | null
  learning: boolean
  featured: boolean
  proof: string | null
  proofFr: string | null
}
type RawGroup = { name: string; nameFr: string | null; skills: RawSkill[] }

const getRawSkillGroups = cache(async (): Promise<RawGroup[]> => {
  try {
    const categories = await prisma.skillCategory.findMany({
      orderBy: [{ position: 'asc' }, { id: 'asc' }],
      select: {
        name: true,
        nameFr: true,
        skills: {
          where: { status: { not: 'hidden' } },
          orderBy: [{ position: 'asc' }, { id: 'asc' }],
          select: { name: true, nameFr: true, status: true, featured: true, proof: true, proofFr: true },
        },
      },
    })
    return categories.map((c) => ({
      name: c.name,
      nameFr: c.nameFr,
      skills: c.skills.map((s) => ({
        name: s.name,
        nameFr: s.nameFr,
        learning: s.status === 'learning',
        featured: s.featured,
        proof: s.proof,
        proofFr: s.proofFr,
      })),
    }))
  } catch (error) {
    console.error('getSkillGroups: database unavailable, using fallback skills', error)
    return fallbackSkillGroups.map((g) => ({
      name: g.name,
      nameFr: g.nameFr,
      skills: g.skills.map((s) => ({
        name: s.name,
        nameFr: s.nameFr ?? null,
        learning: Boolean(s.learning),
        featured: Boolean(s.featured),
        proof: s.proof ?? null,
        proofFr: s.proofFr ?? null,
      })),
    }))
  }
})

export async function getSkillGroups(locale: Locale): Promise<PublicSkillGroup[]> {
  const groups = await getRawSkillGroups()
  const fr = locale === 'fr'
  return groups
    .filter((g) => g.skills.length > 0)
    .map((g) => ({
      name: (fr && g.nameFr) || g.name,
      skills: g.skills.map((s) => ({
        key: s.name,
        name: (fr && s.nameFr) || s.name,
        learning: s.learning,
        featured: s.featured,
        proof: (fr ? s.proofFr || s.proof : s.proof || s.proofFr) || null,
      })),
    }))
}

export async function getSkillNames(): Promise<string[]> {
  const groups = await getRawSkillGroups()
  return groups.flatMap((g) => g.skills.map((s) => s.name))
}
