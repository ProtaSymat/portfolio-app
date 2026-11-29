export const locales = ['en', 'fr'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'en'

export const ogLocales: Record<Locale, string> = { en: 'en_US', fr: 'fr_FR' }

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value)
}

export function localePath(locale: Locale, path = '/') {
  const clean = path.startsWith('/') ? path : `/${path}`
  if (locale === defaultLocale) return clean
  return clean === '/' ? `/${locale}` : `/${locale}${clean}`
}

export function stripLocale(pathname: string) {
  for (const locale of locales) {
    if (locale === defaultLocale) continue
    if (pathname === `/${locale}`) return '/'
    if (pathname.startsWith(`/${locale}/`)) return pathname.slice(locale.length + 1)
  }
  return pathname
}

export function localeFromPathname(pathname: string): Locale {
  for (const locale of locales) {
    if (locale !== defaultLocale && (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))) return locale
  }
  return defaultLocale
}

export function languageAlternates(path: string) {
  return {
    ...Object.fromEntries(locales.map((l) => [l, localePath(l, path)])),
    'x-default': localePath(defaultLocale, path),
  }
}
