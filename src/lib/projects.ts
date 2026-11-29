import 'server-only'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'
import type { Locale } from '@/i18n/config'

const publicOrder = [{ position: 'asc' as const }, { createdAt: 'desc' as const }, { id: 'desc' as const }]

export const getProjectBySlug = cache(async (slug: string) => {
  const project = await prisma.project.findUnique({ where: { slug } })
  return project?.published ? project : null
})

export const getProjectList = cache(async () => {
  return prisma.project.findMany({
    where: { published: true },
    orderBy: publicOrder,
    select: {
      id: true,
      title: true,
      titleFr: true,
      slug: true,
      techStack: true,
      images: true,
      imageAlts: true,
      thumbnail: true,
      category: true,
      year: true,
      highlight: true,
      createdAt: true,
      updatedAt: true,
    },
  })
})

export type ProjectListItem = Awaited<ReturnType<typeof getProjectList>>[number]

export const getHighlightedProjects = cache(async () => {
  return prisma.project.findMany({
    where: { highlight: true, published: true },
    orderBy: publicOrder,
    select: { images: true, imageAlts: true, thumbnail: true, slug: true, title: true, titleFr: true },
  })
})

export function getCover(project: { thumbnail: string | null; images: string[] }) {
  return project.thumbnail || project.images[0] || null
}

export function localizedTitle(project: { title: string; titleFr?: string | null }, locale: Locale) {
  return (locale === 'fr' && project.titleFr) || project.title
}

export function localizedDescription(
  project: { description: string | null; descriptionFr?: string | null },
  locale: Locale
) {
  if (locale === 'fr' && project.descriptionFr) return { html: project.descriptionFr, translated: true }
  return { html: project.description, translated: locale === 'en' }
}

export function imageAlt(
  project: { images: string[]; imageAlts: string[] },
  url: string,
  fallback: string
) {
  const index = project.images.indexOf(url)
  return (index >= 0 && project.imageAlts[index]?.trim()) || fallback
}
