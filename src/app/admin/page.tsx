import { requireAdminPage } from '@/lib/auth'
import ProjectForm from '@/components/ProjectForm'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  await requireAdminPage()
  return <ProjectForm />
}
