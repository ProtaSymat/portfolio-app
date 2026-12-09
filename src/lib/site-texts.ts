import 'server-only'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import type { Locale } from '@/i18n/config'
import { getDictionary, type Dictionary } from '@/i18n/dictionaries'
import { applyOverrides, isEditableTextKey, type TextOverrides } from '@/i18n/overrides'

export const getTextOverrides = cache(async (locale: Locale): Promise<TextOverrides> => {
  try {
    const rows = await prisma.siteText.findMany({ where: { locale }, select: { key: true, value: true } })
    return Object.fromEntries(rows.filter((r) => isEditableTextKey(r.key)).map((r) => [r.key, r.value]))
  } catch (error) {
    console.error('getTextOverrides:', error)
    return {}
  }
})

export const getServerDictionary = cache(async (locale: Locale): Promise<Dictionary> => {
  return applyOverrides(getDictionary(locale), await getTextOverrides(locale))
})
