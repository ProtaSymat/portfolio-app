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
import { parseProjectContent, splitTitle, withoutAccents } from '@/lib/project-content'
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

function CapsText({ text }: { text: string }) {
  const plain = withoutAccents(text)
  if (plain === text) return <>{text}</>
  return (
    <>
      <span aria-hidden="true">{plain}</span>
      <span className="sr-only">{text}</span>
    </>
  )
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

  const { name, tagline } = splitTitle(title)
  const content = descriptionHtml ? parseProjectContent(descriptionHtml) : null
  const nextName = nextProject ? splitTitle(nextProject.title).name : null
  const titleSize =
    name.length > 22
      ? 'text-[26px] sm:text-5xl lg:text-6xl'
      : 'text-[30px] sm:text-6xl lg:text-8xl'

  return (
    <>
      <JsonLd data={projectSchema(lang, { dict, skills }, project, plainDescription, descriptionLang)} />
      <Header />
      <main className="min-h-screen">
        <article>
          <header className="relative overflow-hidden bg-primary pt-14 text-secondary">
            <svg
              viewBox="0 0 1440 560"
              preserveAspectRatio="xMidYMid slice"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              <g fill="none" stroke="currentColor" strokeOpacity="0.13" strokeWidth="1.2">
                <path d="M860 300c0-140 150-230 320-210s290 120 270 240-190 210-340 190-250-90-250-220z" />
                <path d="M920 300c0-105 115-170 245-155s220 90 205 180-145 155-260 142-190-67-190-167z" />
                <path d="M985 302c0-70 80-115 170-104s150 60 140 122-100 105-178 96-132-45-132-114z" />
                <path d="M1050 305c0-38 45-62 95-56s82 32 77 66-55 57-98 52-74-25-74-62z" />
                <path d="M-40 520c120-90 260-110 400-60s230 40 320-20" />
                <path d="M-40 470c130-90 280-120 420-70s220 30 310-30" />
                <path d="M-40 420c140-90 300-130 440-80s210 20 300-40" />
              </g>
              <g stroke="currentColor" strokeOpacity="0.35" strokeWidth="1">
                <line x1="1000" y1="250" x2="1120" y2="210" />
                <line x1="1120" y1="210" x2="1240" y2="290" />
                <line x1="1240" y1="290" x2="1150" y2="380" />
                <line x1="1150" y1="380" x2="1000" y2="250" />
                <line x1="1240" y1="290" x2="1350" y2="230" />
              </g>
              <g fill="currentColor" fillOpacity="0.8">
                <circle cx="1000" cy="250" r="5" />
                <circle cx="1120" cy="210" r="7" />
                <circle cx="1240" cy="290" r="5" />
                <circle cx="1150" cy="380" r="6" />
                <circle cx="1350" cy="230" r="4" />
              </g>
              <circle cx="1120" cy="210" r="18" fill="none" stroke="#C23A3A" strokeWidth="2" />
            </svg>

            <div className="relative mx-auto flex max-w-[1280px] flex-col px-5 pt-10 pb-14 md:min-h-[544px] md:px-10 md:pt-12 md:pb-16">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-xs uppercase tracking-widest text-[#a9ab9c]">
                <nav aria-label="Breadcrumb">
                  <ol className="flex flex-wrap items-center gap-2">
                    <li>
                      <Link href={href('/projects')} className="hover:text-secondary hover:underline">
                        {dict.meta.projectsBreadcrumb}
                      </Link>
                    </li>
                    <li aria-hidden="true">/</li>
                    <li>{categoryLabel}</li>
                    {project.year && (
                      <>
                        <li aria-hidden="true">/</li>
                        <li>
                          <time dateTime={String(project.year)}>{project.year}</time>
                        </li>
                      </>
                    )}
                  </ol>
                </nav>
                <div className="flex gap-7 font-semibold">
                  <Link href={href('/projects')} className="py-2 text-secondary hover:underline">
                    {dict.project.back}
                  </Link>
                  {nextProject && (
                    <Link
                      href={href(`/projects/${nextProject.slug}`)}
                      aria-label={dict.project.nextTo(nextProject.title)}
                      className="py-2 hover:text-secondary hover:underline"
                    >
                      {dict.project.next} →
                    </Link>
                  )}
                </div>
              </div>

              <h1
                className={`mt-14 max-w-[900px] font-akira uppercase leading-[0.92] break-words md:mt-[88px] ${titleSize}`}
              >
                <CapsText text={name} />
              </h1>
              {tagline && (
                <p className="mt-5 max-w-[640px] font-neue text-lg leading-snug text-[#e4e5d6] md:text-[26px]">
                  {tagline}
                </p>
              )}

              {(project.githubUrl || project.liveUrl) && (
                <div className="mt-10 flex flex-wrap gap-3">
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={dict.project.github(title)}
                      className="border border-secondary px-[22px] py-3.5 text-[13px] font-semibold uppercase tracking-widest text-secondary transition-colors hover:bg-secondary hover:text-primary"
                    >
                      GitHub ↗
                    </a>
                  )}
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={dict.project.liveAria(title)}
                      className="border border-secondary bg-secondary px-[22px] py-3.5 text-[13px] font-semibold uppercase tracking-widest text-primary transition-opacity hover:opacity-80"
                    >
                      {dict.project.live}
                    </a>
                  )}
                </div>
              )}
            </div>
          </header>

          <div className="mx-auto max-w-[1280px] px-5 py-12 md:px-10 md:py-16">
            {content && content.figures.length > 0 && (
              <ul
                aria-label={dict.project.keyFigures}
                className="mb-12 grid grid-cols-2 gap-px border border-primary bg-primary md:mb-14 md:grid-cols-4"
              >
                {content.figures.map((figure) => (
                  <li key={figure.value} className="bg-secondary px-5 py-5 md:px-6">
                    <span className="block font-akira text-2xl md:text-[34px] leading-tight">{figure.value}</span>
                    <span className="mt-1.5 block text-xs uppercase tracking-widest text-slate-500">{figure.label}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap items-start gap-12 lg:gap-16">
              <div className="min-w-0 flex-[999_1_560px]" lang={descriptionLang}>
                {!description.translated && dict.project.untranslated && (
                  <p className="mb-4 text-xs italic text-slate-500">{dict.project.untranslated}</p>
                )}
                {content && content.intro.length > 0 && (
                  <div className="project-lead" dangerouslySetInnerHTML={{ __html: content.intro.join('') }} />
                )}
                {content?.sections.map((section, sectionIndex) => {
                  let itemNumber = 0
                  return (
                    <section key={sectionIndex} aria-labelledby={`section-${sectionIndex}`} className="mt-14">
                      <h2
                        id={`section-${sectionIndex}`}
                        className="border-b border-primary pb-3.5 font-akira text-lg uppercase md:text-[22px]"
                      >
                        <CapsText text={section.title} />
                      </h2>
                      {section.blocks.map((block, blockIndex) => {
                        if (block.kind === 'item') {
                          itemNumber++
                          return (
                            <div
                              key={blockIndex}
                              className="grid grid-cols-[44px_minmax(0,1fr)] border-b border-[#cfd0c4] py-6 md:grid-cols-[64px_minmax(0,1fr)] md:py-[26px]"
                            >
                              <span aria-hidden="true" className="font-neue-semibold text-[15px] text-accent">
                                {String(itemNumber).padStart(2, '0')}
                              </span>
                              <div>
                                <h3 className="text-[17px] font-bold md:text-[19px]">{block.item.label}</h3>
                                <div
                                  className="project-description mt-2 text-[15px] leading-[1.7] text-slate-700 md:text-base"
                                  dangerouslySetInnerHTML={{ __html: block.item.html }}
                                />
                              </div>
                            </div>
                          )
                        }
                        return (
                          <div
                            key={blockIndex}
                            className={
                              block.kind === 'list'
                                ? 'project-checklist text-[15px] md:text-base'
                                : 'project-description mt-5 text-[15px] leading-[1.7] text-slate-700 md:text-base'
                            }
                            dangerouslySetInnerHTML={{ __html: block.html }}
                          />
                        )
                      })}
                    </section>
                  )
                })}
              </div>

              <aside aria-label={dict.project.details} className="min-w-0 flex-[1_1_300px] border border-primary">
                <dl>
                  <div className="grid grid-cols-2 gap-3 border-b border-primary px-[22px] py-[18px]">
                    <div>
                      <dt className="text-[11px] uppercase tracking-widest text-slate-500">{dict.project.type}</dt>
                      <dd className="mt-1.5 font-semibold">{categoryLabel}</dd>
                    </div>
                    {project.year && (
                      <div>
                        <dt className="text-[11px] uppercase tracking-widest text-slate-500">{dict.project.year}</dt>
                        <dd className="mt-1.5 font-semibold">{project.year}</dd>
                      </div>
                    )}
                  </div>
                  {project.techStack.length > 0 && (
                    <div className="px-[22px] py-[18px]">
                      <dt className="text-[11px] uppercase tracking-widest text-slate-500">{dict.project.technologies}</dt>
                      <dd className="mt-3">
                        <ul className="flex flex-wrap gap-1.5">
                          {project.techStack.map((tech) => (
                            <li key={tech} className="border border-primary px-2 py-1 text-xs font-semibold">
                              {tech}
                            </li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  )}
                </dl>
              </aside>
            </div>

            {gallery.length > 0 && (
              <section aria-labelledby="gallery-title" className="mt-16 md:mt-20">
                <h2
                  id="gallery-title"
                  className="mb-6 flex items-baseline justify-between gap-4 border-b border-primary pb-3.5 md:mb-8"
                >
                  <span className="font-akira text-lg uppercase md:text-[22px]">{dict.project.gallery}</span>
                  <span aria-hidden="true" className="font-neue-semibold text-sm text-slate-500">
                    {String(gallery.length).padStart(2, '0')}
                  </span>
                </h2>
                <GalleryGrid images={gallery} title={title} />
              </section>
            )}
          </div>

          {nextProject && nextName && (
            <Link
              href={href(`/projects/${nextProject.slug}`)}
              aria-label={dict.project.nextTo(nextProject.title)}
              className="group block border-t border-primary"
            >
              <span className="mx-auto flex max-w-[1280px] items-center justify-between gap-6 px-5 py-10 md:px-10 md:py-14">
                <span className="min-w-0">
                  <span className="block text-xs uppercase tracking-widest text-slate-500">{dict.project.nextProject}</span>
                  <span className="mt-2.5 block font-akira text-2xl uppercase leading-none break-words transition-colors group-hover:text-accent sm:text-4xl lg:text-[56px]">
                    <CapsText text={nextName} />
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="font-akira text-2xl transition-transform group-hover:translate-x-2 sm:text-4xl lg:text-[56px]"
                >
                  →
                </span>
              </span>
            </Link>
          )}
        </article>
      </main>
      <Footer />
    </>
  )
}
