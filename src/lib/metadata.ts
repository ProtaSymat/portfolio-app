import type { Metadata, Viewport } from 'next'
import { siteConfig } from '@/lib/site'
import { languageAlternates, localePath, ogLocales, type Locale } from '@/i18n/config'

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
}

export function baseMetadata(locale: Locale, title: string, description: string): Metadata {
  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: title, template: `%s | ${siteConfig.name}` },
    description,
    applicationName: siteConfig.name,
    keywords: [...siteConfig.keywords],
    authors: [{ name: siteConfig.name, url: siteConfig.url }],
    creator: siteConfig.name,
    publisher: siteConfig.name,
    category: 'technology',
    formatDetection: { email: false, address: false, telephone: false },
    openGraph: { type: 'website', locale: ogLocales[locale], siteName: siteConfig.name, title, description },
    twitter: { card: 'summary_large_image', title, description },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
    },
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
      : {}),
  }
}

type SocialInput = {
  locale: Locale
  title: string
  description: string
  path: string
  image?: string
  type?: 'website' | 'article' | 'profile'
  extraOpenGraph?: Record<string, unknown>
}

export function socialMetadata({
  locale,
  title,
  description,
  path,
  image,
  type = 'website',
  extraOpenGraph = {},
}: SocialInput): Pick<Metadata, 'alternates' | 'openGraph' | 'twitter'> {
  const url = localePath(locale, path)
  const images = [{ url: image ?? localePath(locale, '/opengraph-image'), width: 1200, height: 630, alt: title }]
  return {
    alternates: { canonical: url, languages: languageAlternates(path) },
    openGraph: {
      type,
      url,
      siteName: siteConfig.name,
      locale: ogLocales[locale],
      alternateLocale: Object.entries(ogLocales).filter(([l]) => l !== locale).map(([, v]) => v),
      title,
      description,
      images,
      ...extraOpenGraph,
    } as Metadata['openGraph'],
    twitter: { card: 'summary_large_image', title, description, images },
  }
}
