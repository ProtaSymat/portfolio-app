import 'server-only'
import { cache } from 'react'
import { prisma } from '@/lib/prisma'

// Same order everywhere (list page, "next project" link, sitemap)
const publicOrder = [{ highlight: 'desc' as const }, { createdAt: 'desc' as const }, { id: 'desc' as const }]

export const getProjectBySlug = cache(async (slug: string) => {
  return prisma.project.findUnique({ where: { slug } })
})

export const getProjectList = cache(async () => {
  return prisma.project.findMany({
    orderBy: publicOrder,
    select: {
      id: true,
      title: true,
      slug: true,
      techStack: true,
      images: true,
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
    where: { highlight: true },
    orderBy: { createdAt: 'desc' },
    select: { images: true, thumbnail: true, slug: true, title: true },
  })
})

/** Cover image of a project: explicit thumbnail first, then the first gallery image. */
export function getCover(project: { thumbnail: string | null; images: string[] }) {
  return project.thumbnail || project.images[0] || null
}
