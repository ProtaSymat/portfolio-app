import Link from 'next/link'
import { requireAdminPage } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { htmlToText, truncate } from '@/lib/html'
import AdminHeader from '@/components/AdminHeader'
import AdminProjectList from '@/components/AdminProjectList'

export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  await requireAdminPage()

  const projects = await prisma.project.findMany({
    orderBy: [{ position: 'asc' }, { createdAt: 'desc' }, { id: 'desc' }],
  })
  const drafts = projects.filter((p) => !p.published).length

  return (
    <>
      <AdminHeader />
      <main className="min-h-screen py-24 px-4 sm:px-6 bg-primary">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row gap-4 justify-between sm:items-center mb-8">
            <div>
              <h1 className="text-3xl sm:text-5xl font-bold text-white">Dashboard Admin</h1>
              <p className="text-gray-400 mt-2">
                {projects.length} projet{projects.length > 1 ? 's' : ''}
                {drafts > 0 && ` · ${drafts} brouillon${drafts > 1 ? 's' : ''}`}
              </p>
            </div>
            <Link
              href="/admin"
              className="px-6 py-3 bg-white hover:bg-gray-100 text-primary font-bold transition-colors text-center"
            >
              + Nouveau projet
            </Link>
          </div>

          {projects.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-2xl text-gray-400 mb-8">Aucun projet pour l&apos;instant</p>
              <Link href="/admin" className="px-8 py-4 bg-white hover:bg-gray-100 text-primary font-bold inline-block">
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
                excerpt: p.description ? truncate(htmlToText(p.description), 160) : '',
                techStack: p.techStack,
                highlight: p.highlight,
                published: p.published,
                translated: Boolean(p.titleFr || p.descriptionFr),
                imageCount: p.images.length,
              }))}
            />
          )}
        </div>
      </main>
    </>
  )
}
