import type { Metadata } from 'next'
import { siteConfig } from '@/lib/site'

type SocialInput = {
  title: string
  description: string
  path: string
  /** Defaults to the site-wide generated Open Graph image */
  image?: string
  type?: 'website' | 'article' | 'profile'
  extraOpenGraph?: Record<string, unknown>
}

/**
 * Next.js replaces (does not merge) `openGraph` / `twitter` when a page defines them,
 * so every page builds the full objects from here.
 */
export function socialMetadata({
  title,
  description,
  path,
  image = '/opengraph-image',
  type = 'website',
  extraOpenGraph = {},
}: SocialInput): Pick<Metadata, 'alternates' | 'openGraph' | 'twitter'> {
  const images = [{ url: image, width: 1200, height: 630, alt: title }]
  return {
    alternates: { canonical: path },
    openGraph: {
      type,
      url: path,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      title,
      description,
      images,
      ...extraOpenGraph,
    } as Metadata['openGraph'],
    twitter: { card: 'summary_large_image', title, description, images },
  }
}
