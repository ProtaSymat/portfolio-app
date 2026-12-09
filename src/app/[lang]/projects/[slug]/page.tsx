import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import GalleryGrid from '@/components/GalleryGrid'
import JsonLd from '@/components/JsonLd'
import {
  getCover,
  getProjectBySlug,
  getProjectList,
  imageAlt,
  localizedDescription,
  localizedTitle,
} from '@/lib/projects'
import { htmlToText, sanitizeDescription, truncate } from '@/lib/html'
import { projectSchema } from '@/lib/structured-data'
import { siteConfig } from '@/lib/site'
import { socialMetadata } from '@/lib/metadata'
import { isLocale, localePath, locales, type Locale } from '@/i18n/config'
import { getServerDictionary } from '@/lib/site-texts'
import { getSkillNames } from '@/lib/skills'
import type { Dictionary } from '@/i18n/dictionaries'

export const revalidate = 3600

type Props = { params: Promise<{ lang: string; slug: string }> }
type PublicProject = NonNullable<Awaited<ReturnType<typeof getProjectBySlug>>>

export async function generateStaticParams() {
  try {
    const projects = await getProjectList()
    return locales.flatMap((lang) => projects.map((p) => ({ lang, slug: p.slug })))
  } catch (error) {
    console.warn('generateStaticParams: database unavailable, projects will render on demand', error)
    return []
  }
}

function buildDescription(project: PublicProject, locale: Locale, dict: Dictionary) {
  const { html } = localizedDescription(project, locale)
  const text = html ? htmlToText(html) : ''
  if (text) return truncate(text, 158)
  return truncate(
    dict.meta.projectFallback(
      localizedTitle(project, locale),
      dict.categories[project.category],
      project.techStack.slice(0, 4).join(', '),
      project.year ? String(project.year) : ''
    ),
    158
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, slug } = await params
  if (!isLocale(lang)) return {}
  const dict = await getServerDictionary(lang)
  const project = await getProjectBySlug(slug)
  if (!project) return { title: dict.meta.projectNotFound }

  const name = localizedTitle(project, lang)
  const description = buildDescription(project, lang, dict)
  let title = name
  for (const tech of project.techStack.slice(0, 3)) {
    const candidate = title === name ? `${title} — ${tech}` : `${title}, ${tech}`
    if (candidate.length > 45) break
    title = candidate
  }
  const path = `/projects/${project.slug}`

  return {
    title,
    description,
    keywords: [...project.techStack, name, siteConfig.name, siteConfig.location.city],
    ...socialMetadata({
      locale: lang,
      title: `${name} | ${siteConfig.name}`,
      description,
      path,
      type: 'article',
      image: localePath(lang, `${path}/opengraph-image`),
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
  const { lang, slug } = await params
  if (!isLocale(lang)) notFound()
  const dict = await getServerDictionary(lang)
  const project = await getProjectBySlug(slug)
  if (!project) notFound()

  const href = (path: string) => localePath(lang, path)

  const [list, skills] = await Promise.all([getProjectList(), getSkillNames()])
  const index = list.findIndex((p) => p.id === project.id)
  const next = list.length > 1 ? list[(index + 1) % list.length] : null
  const nextProject = next && next.id !== project.id ? { slug: next.slug, title: localizedTitle(next, lang) } : null

  const title = localizedTitle(project, lang)
  const categoryLabel = dict.categories[project.category]
  const description = localizedDescription(project, lang)
  const descriptionHtml = description.html ? sanitizeDescription(description.html) : ''
  const plainDescription = description.html ? htmlToText(description.html) : ''
  const descriptionLang: Locale = description.translated ? lang : 'en'
  const cover = getCover(project)
  const gallery = ([...new Set([cover, ...project.images].filter(Boolean))] as string[]).map((src, i) => ({
    src,
    alt: imageAlt(project, src, dict.project.screenshot(title, i + 1)),
  }))

  return (
    <>
      <JsonLd data={projectSchema(lang, { dict, skills }, project, plainDescription, descriptionLang)} />
      <Header />
      <main className="min-h-screen py-16 md:py-20 px-4 md:px-6">
        <article className="border border-primary p-6 md:p-10 lg:p-16">
          <nav aria-label="Breadcrumb" className="mb-6 text-xs uppercase tracking-widest text-slate-500">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href={href('/')} className="hover:text-primary hover:underline">{dict.meta.homeBreadcrumb}</Link></li>
              <li aria-hidden="true">/</li>
              <li><Link href={href('/projects')} className="hover:text-primary hover:underline">{dict.meta.projectsBreadcrumb}</Link></li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-primary font-semibold truncate max-w-[50vw]">{title}</li>
            </ol>
          </nav>

          <div className="flex items-center justify-between mb-6 md:hidden">
            <Link href={href('/projects')} className="text-primary text-sm font-semibold uppercase tracking-widest py-2">
              {dict.project.back}
            </Link>
            {nextProject && (
              <Link href={href(`/projects/${nextProject.slug}`)} className="text-slate-500 text-sm font-semibold uppercase tracking-widest py-2">
                {dict.project.next} →
              </Link>
            )}
          </div>

          <header className="flex items-start justify-between mb-8 md:mb-10">
            <div className="flex-1 min-w-0">
              {project.highlight && (
                <span className="text-xs uppercase tracking-widest text-white bg-primary px-3 py-1 mb-4 inline-block">
                  {dict.project.featured}
                </span>
              )}
              <h1 className="text-3xl sm:text-5xl lg:text-7xl font-black font-akira text-primary mb-3 leading-tight break-words">
                {title}
              </h1>
              <p className="flex items-center gap-3">
                <span className="text-xs md:text-sm uppercase tracking-widest text-slate-500 font-semibold">
                  {dict.project.categoryProject(categoryLabel)}
                </span>
                {project.year && (
                  <time dateTime={String(project.year)} className="text-xs md:text-sm text-slate-500">
                    · {project.year}
                  </time>
                )}
              </p>
            </div>

            <div className="hidden md:flex flex-col items-end gap-4 min-w-fit ml-8">
              <Link href={href('/projects')} className="flex items-center gap-2 text-primary hover:underline text-sm font-semibold uppercase tracking-widest">
                {dict.project.back}
              </Link>
              {nextProject && (
                <Link
                  href={href(`/projects/${nextProject.slug}`)}
                  className="flex items-center gap-2 text-slate-500 hover:text-primary hover:underline text-sm font-semibold uppercase tracking-widest transition-colors text-right"
                >
                  {dict.project.nextTo(nextProject.title)} →
                </Link>
              )}
            </div>
          </header>

          {project.techStack.length > 0 && (
            <section aria-labelledby="tech-title" className="mb-8 md:mb-10">
              <h2 id="tech-title" className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-3">
                {dict.project.technologies}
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
                  aria-label={dict.project.github(title)}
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
                  aria-label={dict.project.liveAria(title)}
                  className="px-4 md:px-6 py-2.5 md:py-3 bg-primary text-white hover:opacity-80 transition-all font-semibold uppercase tracking-widest text-xs md:text-sm"
                >
                  {dict.project.live}
                </a>
              )}
            </div>
          )}

          {descriptionHtml && (
            <section aria-labelledby="description-title">
              <div className="border-t border-primary my-8 md:my-10" />
              <div className="mb-8 md:mb-10">
                <h2 id="description-title" className="text-xs uppercase tracking-widest text-slate-500 font-semibold mb-3 md:mb-4">
                  {dict.project.about}
                </h2>
                {!description.translated && dict.project.untranslated && (
                  <p className="text-xs italic text-slate-500 mb-3">{dict.project.untranslated}</p>
                )}
                <div
                  lang={descriptionLang}
                  className="project-description text-sm md:text-lg text-slate-700 leading-relaxed max-w-4xl"
                  dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                />
              </div>
            </section>
          )}

          {gallery.length > 0 && (
            <section aria-labelledby="gallery-title">
              <h2 id="gallery-title" className="sr-only">
                {dict.project.screenshots(title)}
              </h2>
              <GalleryGrid images={gallery} title={title} />
            </section>
          )}

          {nextProject && (
            <div className="mt-10 pt-6 border-t border-primary md:hidden">
              <Link
                href={href(`/projects/${nextProject.slug}`)}
                className="flex items-center justify-between gap-4 text-slate-500 hover:text-primary transition-colors"
              >
                <span className="text-xs uppercase tracking-widest font-semibold">{dict.project.nextProject}</span>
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
