'use client'

import { createContext, useContext } from 'react'
import { defaultLocale, localePath, type Locale } from './config'
import { getDictionary } from './dictionaries'

const LocaleContext = createContext<Locale>(defaultLocale)

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>
}

export function useI18n() {
  const locale = useContext(LocaleContext)
  return {
    locale,
    dict: getDictionary(locale),
    href: (path: string) => localePath(locale, path),
  }
}
