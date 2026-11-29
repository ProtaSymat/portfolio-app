import type { MetadataRoute } from 'next'
import { getCover, getProjectList } from '@/lib/projects'
import { absoluteUrl } from '@/lib/site'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await getProjectList().catch(() => [])
  const lastProjectUpdate = projects.reduce<Date | undefined>(
    (latest, p) => (!latest || p.updatedAt > latest ? p.updatedAt : latest),
    undefined
  )

  return [
    {
      url: absoluteUrl('/'),
      lastModified: lastProjectUpdate,
      changeFrequency: 'monthly',
      priority: 1,
      images: [absoluteUrl('/opengraph-image')],
    },
    {
      url: absoluteUrl('/projects'),
      lastModified: lastProjectUpdate,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...projects.map((project) => {
      const cover = getCover(project)
      const images = [...new Set([cover, ...project.images].filter(Boolean))] as string[]
      return {
        url: absoluteUrl(`/projects/${project.slug}`),
        lastModified: project.updatedAt,
        changeFrequency: 'monthly' as const,
        priority: project.highlight ? 0.8 : 0.7,
        images: images.length > 0 ? images : [absoluteUrl(`/projects/${project.slug}/opengraph-image`)],
      }
    }),
  ]
}
