import type { Metadata } from 'next'
import { requireAdminPage } from '@/lib/auth'
import { getAdminRedirects, getSitePages } from '@/lib/redirects'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import RedirectsManager from '@/components/admin/RedirectsManager'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Redirections' }

export default async function AdminRedirectsPage() {
  await requireAdminPage()
  const [redirects, pages] = await Promise.all([getAdminRedirects(), getSitePages()])

  return (
    <>
      <AdminPageHeader
        title="Redirections"
        description="Renvoie une ancienne adresse vers une page du site ou un lien externe. Les changements sont actifs sur le site en 30 secondes environ."
      />
      <RedirectsManager initial={redirects} pages={pages} />
    </>
  )
}
