import type { Metadata } from 'next'
import Link from 'next/link'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import { requireAdminPage } from '@/lib/auth'

export const metadata: Metadata = { title: 'Articles & SEO' }

const planned = [
  { title: 'Articles de blog', text: 'Rédiger des articles (éditeur riche, images, brouillon / publié) en anglais et en français.' },
  { title: 'Pages SEO', text: 'Créer des pages ciblées (ex. « Développeur web à Montpellier ») avec leur propre adresse.' },
  { title: 'Réglages SEO par page', text: 'Titre Google, description, image de partage et adresse personnalisables pour chaque page.' },
  { title: 'Sitemap automatique', text: 'Les nouvelles pages seront ajoutées au sitemap et aux liens de traduction automatiquement.' },
]

export default async function AdminArticlesPage() {
  await requireAdminPage()
  return (
    <>
      <AdminPageHeader
        title="Articles & SEO"
        description="Cette section n’est pas encore disponible : elle arrivera dans une prochaine version de l’admin."
      >
        <span className="px-4 py-2 border border-white/30 text-white/80 text-sm uppercase tracking-widest">Bientôt</span>
      </AdminPageHeader>

      <ul className="grid sm:grid-cols-2 gap-4">
        {planned.map((item) => (
          <li key={item.title} className="border border-dashed border-white/25 p-6">
            <h2 className="text-white font-bold mb-2">{item.title}</h2>
            <p className="text-sm text-gray-400">{item.text}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm text-gray-500 mt-8">
        En attendant, les textes SEO de l&apos;accueil et de la page Projets se modifient dans{' '}
        <Link href="/admin/texts#section-meta" className="underline hover:text-white">Textes du site → SEO</Link>.
      </p>
    </>
  )
}
