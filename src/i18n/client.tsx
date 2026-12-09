'use client'

import { createContext, useContext, useMemo } from 'react'
import { defaultLocale, localePath, type Locale } from './config'
import { getDictionary, type Dictionary } from './dictionaries'
import { applyOverrides, type TextOverrides } from './overrides'

const I18nContext = createContext<{ locale: Locale; dict: Dictionary }>({
  locale: defaultLocale,
  dict: getDictionary(defaultLocale),
})

export function I18nProvider({
  locale,
  overrides,
  children,
}: {
  locale: Locale
  overrides?: TextOverrides
  children: React.ReactNode
}) {
  const value = useMemo(() => ({ locale, dict: applyOverrides(getDictionary(locale), overrides) }), [locale, overrides])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const { locale, dict } = useContext(I18nContext)
  return {
    locale,
    dict,
    href: (path: string) => localePath(locale, path),
  }
}
