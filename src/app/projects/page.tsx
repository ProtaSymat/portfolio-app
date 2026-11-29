import type { Metadata } from 'next'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import JsonLd from '@/components/JsonLd'
import ProjectsClient from '@/components/ProjectsClient'
import { getCover, getProjectList } from '@/lib/projects'
import { projectsPageSchema } from '@/lib/structured-data'
import { siteConfig } from '@/lib/site'
import { socialMetadata } from '@/lib/metadata'

export const revalidate = 3600

const title = 'Projects — Web Development Portfolio'
const description = `Discover the web projects of ${siteConfig.name}, junior web developer in ${siteConfig.location.city}: websites, web apps, WordPress and full-stack projects built with React, Next.js, Symfony, Laravel and more.`

export const metadata: Metadata = {
  title,
  description,
  ...socialMetadata({ title: `${title} | ${siteConfig.name}`, description, path: '/projects' }),
}

export default async function ProjectsPage() {
  const projects = await getProjectList()

  return (
    <>
      <JsonLd data={projectsPageSchema(projects)} />
      <Header />
      <ProjectsClient
        projects={projects.map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          cover: getCover(p),
          category: p.category,
          year: p.year,
        }))}
      />
      <Footer />
    </>
  )
}
