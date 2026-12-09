import 'server-only'
import { prisma } from '@/lib/prisma'
import { locales, type Locale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'
import { editableTextKeys, getTextAt, isEditableTextKey } from '@/i18n/overrides'

export type SiteTextRow = {
  key: string
  defaults: Record<Locale, string>
  overrides: Partial<Record<Locale, string>>
}

export async function getSiteTextRows(): Promise<SiteTextRow[]> {
  const stored = await prisma.siteText.findMany({ select: { key: true, locale: true, value: true } })
  const overrides = new Map<string, Partial<Record<Locale, string>>>()
  for (const row of stored) {
    if (!isEditableTextKey(row.key) || !(locales as readonly string[]).includes(row.locale)) continue
    overrides.set(row.key, { ...overrides.get(row.key), [row.locale]: row.value })
  }
  return editableTextKeys.map((key) => ({
    key,
    defaults: Object.fromEntries(locales.map((l) => [l, getTextAt(getDictionary(l), key)])) as Record<Locale, string>,
    overrides: overrides.get(key) ?? {},
  }))
}

export type SiteTextChange = { key: string; locale: Locale; value: string }

const MAX_CHANGES = 500
const MAX_LENGTH = 2000

export function parseSiteTextChanges(body: unknown): { ok: true; data: SiteTextChange[] } | { ok: false; error: string } {
  const raw = (body as { changes?: unknown } | null)?.changes
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_CHANGES) {
    return { ok: false, error: 'Liste de modifications invalide' }
  }
  const data: SiteTextChange[] = []
  for (const c of raw as Record<string, unknown>[]) {
    const key = typeof c?.key === 'string' ? c.key : ''
    const locale = c?.locale as Locale
    if (!isEditableTextKey(key)) return { ok: false, error: `Texte inconnu : ${key.slice(0, 60)}` }
    if (!locales.includes(locale)) return { ok: false, error: 'Langue invalide' }
    if (typeof c.value !== 'string' || c.value.length > MAX_LENGTH) {
      return { ok: false, error: `« ${key} » : ${MAX_LENGTH} caractères maximum` }
    }
    data.push({ key, locale, value: c.value })
  }
  return { ok: true, data }
}

export async function saveSiteTexts(changes: SiteTextChange[]) {
  await prisma.$transaction(
    changes.map(({ key, locale, value }) => {
      const trimmed = value.trim()
      if (!trimmed || trimmed === getTextAt(getDictionary(locale), key)) {
        return prisma.siteText.deleteMany({ where: { key, locale } })
      }
      return prisma.siteText.upsert({
        where: { key_locale: { key, locale } },
        create: { key, locale, value: trimmed },
        update: { value: trimmed },
      })
    })
  )
}
