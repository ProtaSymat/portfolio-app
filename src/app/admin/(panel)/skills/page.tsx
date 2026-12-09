import type { Metadata } from 'next'
import { requireAdminPage } from '@/lib/auth'
import { getAdminSkillCategories } from '@/lib/skills-admin'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import SkillsEditor from '@/components/admin/SkillsEditor'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Compétences' }

export default async function AdminSkillsPage() {
  await requireAdminPage()
  const categories = await getAdminSkillCategories()

  return (
    <>
      <AdminPageHeader
        title="Compétences"
        description="Section « Compétences » de la page d’accueil. L’ordre ici est celui du site ; rien n’est publié avant d’avoir cliqué sur Enregistrer."
      />
      <SkillsEditor initial={categories} />
    </>
  )
}
