import type { Metadata } from 'next'
import { requireAdminPage } from '@/lib/auth'
import ProjectForm from '@/components/ProjectForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Nouveau projet' }

export default async function NewProjectPage() {
  await requireAdminPage()
  return <ProjectForm />
}
