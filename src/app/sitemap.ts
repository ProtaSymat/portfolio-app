import type { MetadataRoute } from 'next'
import { getCover, getProjectList } from '@/lib/projects'
import { absoluteUrl } from '@/lib/site'
import { locales, localePath } from '@/i18n/config'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await getProjectList().catch(() => [])
  const lastProjectUpdate = projects.reduce<Date | undefined>(
    (latest, p) => (!latest || p.updatedAt > latest ? p.updatedAt : latest),
    undefined
  )

  const localized = (
    path: string,
    entry: Omit<MetadataRoute.Sitemap[number], 'url' | 'alternates'>
  ): MetadataRoute.Sitemap =>
    locales.map((locale) => ({
      ...entry,
      url: absoluteUrl(localePath(locale, path)),
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, absoluteUrl(localePath(l, path))])),
      },
    }))

  return [
    ...localized('/', {
      lastModified: lastProjectUpdate,
      changeFrequency: 'monthly',
      priority: 1,
      images: [absoluteUrl('/opengraph-image')],
    }),
    ...localized('/projects', { lastModified: lastProjectUpdate, changeFrequency: 'weekly', priority: 0.9 }),
    ...projects.flatMap((project) => {
      const cover = getCover(project)
      const images = [...new Set([cover, ...project.images].filter(Boolean))] as string[]
      return localized(`/projects/${project.slug}`, {
        lastModified: project.updatedAt,
        changeFrequency: 'monthly',
        priority: project.highlight ? 0.8 : 0.7,
        images: images.length > 0 ? images : [absoluteUrl(`/projects/${project.slug}/opengraph-image`)],
      })
    }),
  ]
}
