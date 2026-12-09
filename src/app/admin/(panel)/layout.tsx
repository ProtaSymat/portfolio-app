import { requireAdminPage } from '@/lib/auth'
import AdminHeader from '@/components/admin/AdminHeader'

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage()
  return (
    <>
      <AdminHeader />
      <main className="min-h-screen bg-primary px-4 sm:px-6 pt-32 sm:pt-28 pb-32">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </>
  )
}
