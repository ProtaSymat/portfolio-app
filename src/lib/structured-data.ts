import 'server-only'
import type { Project } from '@/generated/prisma/client'
import { PERSON_ID, WEBSITE_ID, absoluteUrl, siteConfig } from '@/lib/site'
import { getCover, imageAlt, localizedTitle, type ProjectListItem } from '@/lib/projects'
import { localePath, locales, type Locale } from '@/i18n/config'
import type { Dictionary } from '@/i18n/dictionaries'
import type { PublicSkillGroup } from '@/lib/skills'

export type SchemaContext = { dict: Dictionary; skills: string[]; skillGroups?: PublicSkillGroup[] }

const pageUrl = (locale: Locale, path: string) => absoluteUrl(localePath(locale, path))

const joinList = (locale: Locale, items: string[]) =>
  new Intl.ListFormat(locale, { style: 'long', type: 'conjunction' }).format(items)

const realTechs = (techs: string[]) => techs.map((t) => t.trim()).filter((t) => /[\p{L}\p{N}]/u.test(t))

function skillsSummary(locale: Locale, groups: PublicSkillGroup[] = []) {
  const known = groups
    .map((g) => ({ name: g.name, skills: g.skills.filter((s) => !s.learning).map((s) => s.name) }))
    .filter((g) => g.skills.length > 0)
    .map((g) => `${g.name} (${joinList(locale, g.skills)})`)
  const learning = groups.flatMap((g) => g.skills.filter((s) => s.learning).map((s) => s.name))
  return {
    known: known.join(locale === 'fr' ? ' ; ' : '; '),
    areas: joinList(locale, groups.filter((g) => g.skills.length > 0).map((g) => g.name)),
    learning: joinList(locale, learning),
  }
}

function personDescription(locale: Locale, { dict, skillGroups }: SchemaContext) {
  if (!skillGroups?.length) return dict.meta.homeDescription
  const { known, learning } = skillsSummary(locale, skillGroups)
  return dict.meta.schemaPerson(known, learning)
}

function projectsCollectionDescription(locale: Locale, dict: Dictionary, projects: ProjectListItem[]) {
  const counts = new Map<ProjectListItem['category'], number>()
  const techs = new Map<string, { name: string; count: number }>()
  for (const p of projects) {
    counts.set(p.category, (counts.get(p.category) ?? 0) + 1)
    for (const tech of new Set(realTechs(p.techStack))) {
      const key = tech.toLowerCase()
      const entry = techs.get(key) ?? { name: tech, count: 0 }
      entry.count += 1
      techs.set(key, entry)
    }
  }
  const categories = joinList(
    locale,
    (Object.keys(dict.categories) as ProjectListItem['category'][])
      .filter((key) => counts.get(key))
      .map((key) => dict.meta.schemaCategoryCount(counts.get(key)!, dict.categories[key]))
  )
  const years = projects.map((p) => p.year).filter((y): y is number => y !== null)
  const topTechs = [...techs.values()]
    .filter((t) => t.count > 1)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 10)
    .map((t) => t.name)
  return dict.meta.schemaProjects(
    projects.length,
    categories,
    years.length ? Math.min(...years) : null,
    years.length ? Math.max(...years) : null,
    joinList(locale, topTechs)
  )
}

export function personSchema(locale: Locale, ctx: SchemaContext) {
  const { dict, skills } = ctx
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: siteConfig.name,
    givenName: siteConfig.givenName,
    familyName: siteConfig.familyName,
    jobTitle: dict.meta.jobTitle,
    description: personDescription(locale, ctx),
    disambiguatingDescription: `${dict.meta.jobTitle} — ${siteConfig.location.city}, ${siteConfig.location.country}`,
    url: siteConfig.url,
    image: absoluteUrl('/opengraph-image'),
    address: {
      '@type': 'PostalAddress',
      addressLocality: siteConfig.location.city,
      addressRegion: siteConfig.location.region,
      addressCountry: siteConfig.location.countryCode,
    },
    homeLocation: { '@type': 'Place', name: `${siteConfig.location.city}, ${siteConfig.location.country}` },
    knowsLanguage: ['fr', 'en'],
    knowsAbout: skills,
    hasOccupation: {
      '@type': 'Occupation',
      name: locale === 'fr' ? 'Développeur web' : 'Web Developer',
      occupationLocation: { '@type': 'City', name: siteConfig.location.city },
      skills: skills.join(', '),
    },
    sameAs: siteConfig.sameAs,
  }
}

export function websiteSchema(locale: Locale, { dict }: SchemaContext) {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: siteConfig.url,
    name: siteConfig.name,
    alternateName: [`${siteConfig.name} Portfolio`, siteConfig.shortName],
    description: dict.meta.homeDescription,
    inLanguage: [...locales],
    author: { '@id': PERSON_ID },
    publisher: { '@id': PERSON_ID },
  }
}

export function breadcrumbSchema(locale: Locale, items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl(locale, items[items.length - 1].path)}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: pageUrl(locale, item.path),
    })),
  }
}

export function homeSchema(
  locale: Locale,
  ctx: SchemaContext,
  highlights: { slug: string; title: string; titleFr: string | null }[]
) {
  const { dict } = ctx
  const url = pageUrl(locale, '/')
  const featured = joinList(locale, highlights.map((p) => localizedTitle(p, locale)))
  return {
    '@context': 'https://schema.org',
    '@graph': [
      websiteSchema(locale, ctx),
      personSchema(locale, ctx),
      {
        '@type': 'ProfilePage',
        '@id': `${url}#webpage`,
        url,
        name: dict.meta.homeTitle,
        description: dict.meta.schemaHome(featured, skillsSummary(locale, ctx.skillGroups).areas),
        abstract: dict.meta.homeDescription,
        inLanguage: locale,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': PERSON_ID },
        mainEntity: { '@id': PERSON_ID },
        primaryImageOfPage: absoluteUrl(localePath(locale, '/opengraph-image')),
        hasPart: highlights.map((p) => ({
          '@type': 'CreativeWork',
          name: localizedTitle(p, locale),
          url: pageUrl(locale, `/projects/${p.slug}`),
        })),
      },
    ],
  }
}

export function projectsPageSchema(locale: Locale, ctx: SchemaContext, projects: ProjectListItem[]) {
  const { dict } = ctx
  const url = pageUrl(locale, '/projects')
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: `${dict.meta.projectsTitle} — ${siteConfig.name}`,
        description: projectsCollectionDescription(locale, dict, projects),
        abstract: dict.meta.projectsCollection,
        inLanguage: locale,
        isPartOf: { '@id': WEBSITE_ID },
        author: { '@id': PERSON_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: projects.length,
          itemListElement: projects.map((p, index) => {
            const name = localizedTitle(p, locale)
            return {
              '@type': 'ListItem',
              position: index + 1,
              url: pageUrl(locale, `/projects/${p.slug}`),
              name,
              description: dict.meta.projectFallback(
                name,
                dict.categories[p.category],
                joinList(locale, realTechs(p.techStack)),
                p.year ? String(p.year) : ''
              ),
            }
          }),
        },
      },
      breadcrumbSchema(locale, [
        { name: dict.meta.homeBreadcrumb, path: '/' },
        { name: dict.meta.projectsBreadcrumb, path: '/projects' },
      ]),
      { ...personSchema(locale, ctx), description: undefined },
    ],
  }
}

export function projectSchema(
  locale: Locale,
  ctx: SchemaContext,
  project: Project,
  plainDescription: string,
  descriptionLang: Locale
) {
  const { dict } = ctx
  const title = localizedTitle(project, locale)
  const url = pageUrl(locale, `/projects/${project.slug}`)
  const ogImage = absoluteUrl(localePath(locale, `/projects/${project.slug}/opengraph-image`))
  const cover = getCover(project)
  const urls = [...new Set([cover, ...project.images].filter(Boolean))] as string[]
  const images = urls.map((src, i) => ({
    '@type': 'ImageObject',
    contentUrl: src,
    url: src,
    caption: imageAlt(project, src, dict.project.screenshot(title, i + 1)),
  }))

  const work: Record<string, unknown> = {
    '@type': project.githubUrl ? 'SoftwareSourceCode' : 'CreativeWork',
    '@id': `${url}#project`,
    name: title,
    headline: title,
    description: plainDescription || `${title} — ${siteConfig.name}.`,
    url,
    image: images.length > 0 ? images : ogImage,
    thumbnailUrl: cover ?? undefined,
    author: { '@id': PERSON_ID },
    creator: { '@id': PERSON_ID },
    dateCreated: project.year ? String(project.year) : project.createdAt.toISOString(),
    datePublished: project.createdAt.toISOString(),
    dateModified: project.updatedAt.toISOString(),
    inLanguage: descriptionLang,
    genre: dict.project.categoryProject(dict.categories[project.category]),
    keywords: project.techStack.join(', '),
    about: project.techStack.map((tech) => ({ '@type': 'Thing', name: tech })),
    isPartOf: { '@id': WEBSITE_ID },
    mainEntityOfPage: { '@id': `${url}#webpage` },
  }
  if (project.githubUrl) {
    work.codeRepository = project.githubUrl
    work.programmingLanguage = project.techStack
  }
  if (project.liveUrl) work.sameAs = project.liveUrl

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        url,
        name: `${title} — ${siteConfig.name}`,
        inLanguage: locale,
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: { '@id': `${url}#project` },
        primaryImageOfPage: urls[0] ?? ogImage,
        datePublished: project.createdAt.toISOString(),
        dateModified: project.updatedAt.toISOString(),
      },
      work,
      breadcrumbSchema(locale, [
        { name: dict.meta.homeBreadcrumb, path: '/' },
        { name: dict.meta.projectsBreadcrumb, path: '/projects' },
        { name: title, path: `/projects/${project.slug}` },
      ]),
      { ...personSchema(locale, ctx), description: undefined },
    ],
  }
}
