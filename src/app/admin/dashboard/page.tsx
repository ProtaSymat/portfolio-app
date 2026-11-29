import Link from 'next/link'
import { requireAdminPage } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { htmlToText, truncate } from '@/lib/html'
import AdminHeader from '@/components/AdminHeader'
import DeleteButton from '@/components/DeleteButton'

export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  await requireAdminPage()

  const projects = await prisma.project.findMany({
    orderBy: [{ highlight: 'desc' }, { createdAt: 'desc' }],
  })

  return (
    <>
      <AdminHeader />
      <main className="min-h-screen py-24 px-4 sm:px-6 bg-primary">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row gap-4 justify-between sm:items-center mb-12">
            <h1 className="text-3xl sm:text-5xl font-bold text-white">Dashboard Admin</h1>
            <Link
              href="/admin"
              className="px-6 py-3 bg-white hover:bg-gray-100 text-primary font-bold rounded-xl transition-colors text-center"
            >
              + Nouveau projet
            </Link>
          </div>

          {projects.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-2xl text-gray-400 mb-8">Aucun projet pour l&apos;instant</p>
              <Link
                href="/admin"
                className="px-8 py-4 bg-white hover:bg-gray-100 text-primary font-bold rounded-xl inline-block"
              >
                Ajouter mon premier projet
              </Link>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {projects.map((project) => (
                <div
                  key={project.id}
                  className="bg-primary rounded-2xl p-6 lg:p-8 border border-white hover:border-gray-300 hover:shadow-2xl transition-all duration-300 flex flex-col"
                >
                  {project.highlight && (
                    <span className="self-start px-3 py-1 bg-yellow-400 text-primary rounded-full text-sm font-semibold mb-4">
                      ⭐ Highlight
                    </span>
                  )}
                  <h2 className="text-2xl font-bold text-white mb-1">{project.title}</h2>
                  <p className="text-xs text-gray-500 mb-4">/projects/{project.slug}</p>
                  {project.description && (
                    <p className="text-gray-400 mb-6">{truncate(htmlToText(project.description), 180)}</p>
                  )}

                  {project.techStack.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-6">
                      {project.techStack.map((tech) => (
                        <span key={tech} className="px-3 py-1 bg-gray-800 text-white rounded-full text-sm">
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-3 mt-auto">
                    <Link
                      href={`/admin/project/${project.id}/edit`}
                      className="flex-1 text-center py-3 px-4 border border-white hover:bg-white hover:text-primary text-white rounded-xl transition-colors"
                    >
                      Modifier
                    </Link>
                    <DeleteButton projectId={project.id} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  )
}
