import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAdminPage } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { parseId } from '@/lib/project-input'
import ProjectForm from '@/components/ProjectForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Modifier un projet' }

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPage()

  const id = parseId((await params).id)
  if (id === null) notFound()

  const project = await prisma.project.findUnique({ where: { id } })
  if (!project) notFound()

  return <ProjectForm project={project} />
}
