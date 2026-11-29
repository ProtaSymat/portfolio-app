import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import GalleryGrid from '@/components/GalleryGrid'
import JsonLd from '@/components/JsonLd'
import { getCover, getProjectBySlug, getProjectList } from '@/lib/projects'
import { htmlToText, sanitizeDescription, truncate } from '@/lib/html'
import { projectSchema } from '@/lib/structured-data'
import { categoryLabels, siteConfig } from '@/lib/site'
import { socialMetadata } from '@/lib/metadata'

export const revalidate = 3600

type Props = { params: Promise<{ slug: string }> }

// Pre-render every project at build time; new ones are generated on first visit
export async function generateStaticParams() {
  try {
    const projects = await getProjectList()
    return projects.map((p) => ({ slug: p.slug }))
  } catch (error) {
    console.warn('generateStaticParams: database unavailable, projects will render on demand', error)
    return []
  }
}

function buildDescription(project: NonNullable<Awaited<ReturnType<typeof getProjectBySlug>>>) {
  const text = project.description ? htmlToText(project.description) : ''
  if (text) return truncate(text, 158)
  const stack = project.techStack.slice(0, 4).join(', ')
  return truncate(
    `${project.title}: ${categoryLabels[project.category].toLowerCase()} web project by ${siteConfig.name}${
      stack ? ` built with ${stack}` : ''
    }${project.year ? ` (${project.year})` : ''}.`,
    158
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const project = await getProjectBySlug(slug)
  if (!project) return { title: 'Project not found', robots: { index: false } }

  const description = buildDescription(project)
  // Keep "<title> | Mathys Girault" around 60 characters (Google truncates longer titles)
  let title = project.title
  for (const tech of project.techStack.slice(0, 3)) {
    const candidate = title === project.title ? `${title} — ${tech}` : `${title}, ${tech}`
    if (candidate.length > 45) break
    title = candidate
  }
  const url = `/projects/${project.slug}`

  return {
    title,
    description,
    keywords: [...project.techStack, project.title, siteConfig.name, 'web project', siteConfig.location.city],
    ...socialMetadata({
      title: `${project.title} | ${siteConfig.name}`,
      description,
      path: url,
      type: 'article',
      image: `${url}/opengraph-image`,
      extraOpenGraph: {
        publishedTime: project.createdAt.toISOString(),
        modifiedTime: project.updatedAt.toISOString(),
        authors: [siteConfig.url],
        tags: project.techStack,
      },
    }),
  }
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params
  const project = await getProjectBySlug(slug)
  if (!project) notFound()

  // "Next" follows the same order as the /projects page, and loops back to the first one
  const list = await getProjectList()
  const index = list.findIndex((p) => p.id === project.id)
  const next = list.length > 1 ? list[(index + 1) % list.length] : null
  const nextProject = next && next.id !== project.id ? next : null

  const categoryLabel = categoryLabels[project.category]
  const descriptionHtml = project.description ? sanitizeDescription(project.description) : ''
  const plainDescription = project.description ? htmlToText(project.description) : ''
  const cover = getCover(project)
  const gallery = [...new Set([cover, ...project.images].filter(Boolean))] as string[]

  return (
    <>
      <JsonLd data={projectSchema(project, plainDescription)} />
      <Header />
      <main className="min-h-screen py-16 md:py-20 px-4 md:px-6">
        <article className="border border-primary p-6 md:p-10 lg:p-16">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs uppercase tracking-widest text-slate-500">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-primary hover:underline">Home</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href="/projects" className="hover:text-primary hover:underline">Projects</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-primary font-semibold truncate max-w-[50vw]">{project.title}</li>
            </ol>
          </nav>

          <div className="flex items-center justify-between mb-6 md:hidden">
            <Link href="/projects" className="text-primary text-sm font-semibold uppercase tracking-widest py-2">
              ← Back
            </Link>
            {nextProject && (
              <Link href={`/projects/${nextProject.slug}`} className="text-slate-500 text-sm font-semibold uppercase tracking-widest py-2">
                Next →
              </Link>
            )}
          </div>

          <header className="flex items-start justify-between mb-8 md:mb-10">
            <div className="flex-1 min-w-0">
              {project.highlight && (
                <span className="text-xs uppercase tracking-widest text-white bg-primary px-3 py-1 mb-4 inline-block">
                  ★ Featured
                </span>
              )}
              <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black font-akira text-primary mb-3 leading-tight break-words">
                {project.title}
              </h1>
              <p className="flex items-center gap-3">
                <span className="text-xs md:text-sm uppercase tracking-widest text-slate-500 font-semibold">
                  {categoryLabel} project
                </span>
                {project.year && (
                  <time dateTime={String(project.year)} className="text-xs md:text-sm text-slate-500">
                    · {project.year}
                  </time>
                )}
              </p>
            </div>

            <div className="hidden md:flex flex-col items-end gap-4 min-w-fit ml-8">
              <Link href="/projects" className="flex items-center gap-2 text-primary hover:underline text-sm font-semibold uppercase tracking-widest">
                ← Back
              </Link>
              {nextProject && (
                <Link
                  href={`/projects/${nextProject.slug}`}
                  className="flex items-center gap-2 text-slate-500 hover:text-primary hover:underline text-sm font-semibold uppercase tracking-widest transition-colors text-right"
                >
                  Next: {nextProject.title} →
                </Link>
              )}
            </div>
          </header>

          {project.techStack.length > 0 && (
            <section aria-labelledby="tech-title" className="mb-8 md:mb-10">
              <h2 id="tech-title" className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-3">
                Technologies
              </h2>
              <ul className="flex flex-wrap gap-2">
                {project.techStack.map((tech) => (
                  <li key={tech} className="px-3 md:px-4 py-1.5 md:py-2 border border-primary text-primary text-xs md:text-sm font-semibold uppercase tracking-wide">
                    {tech}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {(project.githubUrl || project.liveUrl) && (
            <div className="flex flex-wrap gap-3 mb-8 md:mb-10">
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Source code of ${project.title} on GitHub (opens in a new tab)`}
                  className="px-4 md:px-6 py-2.5 md:py-3 border border-primary text-primary hover:bg-primary hover:text-white transition-all font-semibold uppercase tracking-widest text-xs md:text-sm"
                >
                  GitHub
                </a>
              )}
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Live demo of ${project.title} (opens in a new tab)`}
                  className="px-4 md:px-6 py-2.5 md:py-3 bg-primary text-white hover:opacity-80 transition-all font-semibold uppercase tracking-widest text-xs md:text-sm"
                >
                  Live Demo →
                </a>
              )}
            </div>
          )}

          {descriptionHtml && (
            <section aria-labelledby="description-title">
              <div className="border-t border-primary my-8 md:my-10" />
              <div className="mb-8 md:mb-10">
                <h2 id="description-title" className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-3 md:mb-4">
                  About the project
                </h2>
                <div
                  className="project-description text-sm md:text-lg text-slate-700 leading-relaxed max-w-4xl"
                  dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                />
              </div>
            </section>
          )}

          {gallery.length > 0 && (
            <section aria-labelledby="gallery-title">
              <h2 id="gallery-title" className="sr-only">
                Screenshots of {project.title}
              </h2>
              <GalleryGrid images={gallery} title={project.title} />
            </section>
          )}

          {nextProject && (
            <div className="mt-10 pt-6 border-t border-primary md:hidden">
              <Link
                href={`/projects/${nextProject.slug}`}
                className="flex items-center justify-between gap-4 text-slate-500 hover:text-primary transition-colors"
              >
                <span className="text-xs uppercase tracking-widest font-semibold">Next project</span>
                <span className="text-sm font-semibold uppercase tracking-widest text-right">{nextProject.title} →</span>
              </Link>
            </div>
          )}
        </article>
      </main>
      <Footer />
    </>
  )
}
