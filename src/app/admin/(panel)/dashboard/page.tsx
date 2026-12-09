import type { Metadata } from 'next'
import Link from 'next/link'
import { requireAdminPage } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { htmlToText, truncate } from '@/lib/html'
import AdminProjectList from '@/components/AdminProjectList'
import AdminPageHeader, { primaryButtonClass } from '@/components/admin/AdminPageHeader'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Projets' }

export default async function AdminDashboard() {
  await requireAdminPage()

  const projects = await prisma.project.findMany({
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
  })
  const drafts = projects.filter((p) => !p.published).length

  return (
    <>
      <AdminPageHeader
        title="Projets"
        description={
          <>
            {projects.length} projet{projects.length > 1 ? 's' : ''}
            {drafts > 0 && ` · ${drafts} brouillon${drafts > 1 ? 's' : ''}`}
          </>
        }
      >
        <Link href="/admin/project/new" className={primaryButtonClass}>
          + Nouveau projet
        </Link>
      </AdminPageHeader>

      {projects.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-white/30">
          <p className="text-2xl text-gray-400 mb-8">Aucun projet pour l&apos;instant</p>
          <Link href="/admin/project/new" className={primaryButtonClass}>
            Ajouter mon premier projet
          </Link>
        </div>
      ) : (
        <AdminProjectList
          key={projects.map((p) => `${p.id}:${p.updatedAt.getTime()}`).join('|')}
          projects={projects.map((p) => ({
            id: p.id,
            title: p.title,
            slug: p.slug,
            cover: p.thumbnail || p.images[0] || null,
            excerpt: p.description ? truncate(htmlToText(p.description), 140) : '',
            techStack: p.techStack,
            highlight: p.highlight,
            published: p.published,
            translated: Boolean(p.titleFr || p.descriptionFr),
            imageCount: p.images.length,
          }))}
        />
      )}
    </>
  )
}
