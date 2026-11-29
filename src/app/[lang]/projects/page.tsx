import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import JsonLd from '@/components/JsonLd'
import ProjectsClient from '@/components/ProjectsClient'
import { getCover, getProjectList, imageAlt, localizedTitle } from '@/lib/projects'
import { projectsPageSchema } from '@/lib/structured-data'
import { siteConfig } from '@/lib/site'
import { socialMetadata } from '@/lib/metadata'
import { isLocale } from '@/i18n/config'
import { getDictionary } from '@/i18n/dictionaries'

export const revalidate = 3600

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const dict = getDictionary(lang)
  const title = dict.meta.projectsTitle
  const description = dict.meta.projectsDescription
  return {
    title,
    description,
    ...socialMetadata({ locale: lang, title: `${title} | ${siteConfig.name}`, description, path: '/projects' }),
  }
}

export default async function ProjectsPage({ params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const dict = getDictionary(lang)
  const projects = await getProjectList()

  return (
    <>
      <JsonLd data={projectsPageSchema(lang, projects)} />
      <Header />
      <ProjectsClient
        projects={projects.map((p) => {
          const title = localizedTitle(p, lang)
          const cover = getCover(p)
          return {
            id: p.id,
            title,
            slug: p.slug,
            cover,
            coverAlt: cover ? imageAlt(p, cover, dict.projects.preview(title, dict.categories[p.category])) : '',
            category: p.category,
            year: p.year,
          }
        })}
      />
      <Footer />
    </>
  )
}
