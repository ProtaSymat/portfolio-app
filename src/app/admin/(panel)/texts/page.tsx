import type { Metadata } from 'next'
import { requireAdminPage } from '@/lib/auth'
import { getSiteTextRows } from '@/lib/site-texts-admin'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import SiteTextsEditor from '@/components/admin/SiteTextsEditor'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Textes du site' }

export default async function AdminTextsPage() {
  await requireAdminPage()
  const rows = await getSiteTextRows()

  return (
    <>
      <AdminPageHeader
        title="Textes du site"
        description="Modifie et traduis les textes du site. Un champ vidé reprend le texte d’origine. Les textes qui contiennent une variable (ex. « Voir le projet : {titre} ») restent gérés dans le code."
      />
      <SiteTextsEditor initial={rows} />
    </>
  )
}
