import 'server-only'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import { fallbackSkillGroups } from '@/lib/site'
import type { Locale } from '@/i18n/config'

export type PublicSkill = { key: string; name: string; learning: boolean }
export type PublicSkillGroup = { name: string; skills: PublicSkill[] }

type RawGroup = { name: string; nameFr: string | null; skills: { name: string; nameFr: string | null; learning: boolean }[] }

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
          select: { name: true, nameFr: true, status: true },
        },
      },
    })
    return categories.map((c) => ({
      name: c.name,
      nameFr: c.nameFr,
      skills: c.skills.map((s) => ({ name: s.name, nameFr: s.nameFr, learning: s.status === 'learning' })),
    }))
  } catch (error) {
    console.error('getSkillGroups: database unavailable, using fallback skills', error)
    return fallbackSkillGroups.map((g) => ({
      name: g.name,
      nameFr: g.nameFr,
      skills: g.skills.map((s) => ({ name: s.name, nameFr: null, learning: Boolean(s.learning) })),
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
      skills: g.skills.map((s) => ({ key: s.name, name: (fr && s.nameFr) || s.name, learning: s.learning })),
    }))
}

export async function getSkillNames(): Promise<string[]> {
  const groups = await getRawSkillGroups()
  return groups.flatMap((g) => g.skills.map((s) => s.name))
}
