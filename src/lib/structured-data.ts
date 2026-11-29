import 'server-only'
import type { Project } from '@prisma/client'
import { PERSON_ID, WEBSITE_ID, absoluteUrl, allSkills, categoryLabels, siteConfig } from '@/lib/site'
import { getCover, type ProjectListItem } from '@/lib/projects'

export function personSchema() {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: siteConfig.name,
    givenName: siteConfig.givenName,
    familyName: siteConfig.familyName,
    jobTitle: siteConfig.jobTitle,
    description: siteConfig.description,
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
    knowsAbout: allSkills,
    hasOccupation: {
      '@type': 'Occupation',
      name: 'Web Developer',
      occupationLocation: { '@type': 'City', name: siteConfig.location.city },
      skills: allSkills.join(', '),
    },
    sameAs: siteConfig.sameAs,
  }
}

export function websiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: siteConfig.url,
    name: siteConfig.name,
    alternateName: [`${siteConfig.name} Portfolio`, siteConfig.shortName],
    description: siteConfig.description,
    inLanguage: siteConfig.language,
    author: { '@id': PERSON_ID },
    publisher: { '@id': PERSON_ID },
  }
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${absoluteUrl(items[items.length - 1].path)}#breadcrumb`,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

/** Home page: ProfilePage whose main entity is the person (Google "Profile page" rich result). */
export function homeSchema(highlights: { slug: string; title: string }[]) {
  const url = absoluteUrl('/')
  return {
    '@context': 'https://schema.org',
    '@graph': [
      websiteSchema(),
      personSchema(),
      {
        '@type': 'ProfilePage',
        '@id': `${url}#webpage`,
        url,
        name: siteConfig.title,
        description: siteConfig.description,
        inLanguage: siteConfig.language,
        isPartOf: { '@id': WEBSITE_ID },
        about: { '@id': PERSON_ID },
        mainEntity: { '@id': PERSON_ID },
        primaryImageOfPage: absoluteUrl('/opengraph-image'),
        hasPart: highlights.map((p) => ({
          '@type': 'CreativeWork',
          name: p.title,
          url: absoluteUrl(`/projects/${p.slug}`),
        })),
      },
    ],
  }
}

export function projectsPageSchema(projects: ProjectListItem[]) {
  const url = absoluteUrl('/projects')
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: `Projects — ${siteConfig.name}`,
        description: `Web development projects by ${siteConfig.name}: personal, professional and academic work.`,
        inLanguage: siteConfig.language,
        isPartOf: { '@id': WEBSITE_ID },
        author: { '@id': PERSON_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: projects.length,
          itemListElement: projects.map((p, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            url: absoluteUrl(`/projects/${p.slug}`),
            name: p.title,
          })),
        },
      },
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Projects', path: '/projects' },
      ]),
      { ...personSchema(), description: undefined },
    ],
  }
}

export function projectSchema(project: Project, plainDescription: string) {
  const url = absoluteUrl(`/projects/${project.slug}`)
  const cover = getCover(project)
  const images = [...new Set([cover, ...project.images].filter(Boolean))] as string[]

  const work: Record<string, unknown> = {
    '@type': project.githubUrl ? 'SoftwareSourceCode' : 'CreativeWork',
    '@id': `${url}#project`,
    name: project.title,
    headline: project.title,
    description: plainDescription || `${project.title} — a project by ${siteConfig.name}.`,
    url,
    image: images.length > 0 ? images : absoluteUrl(`/projects/${project.slug}/opengraph-image`),
    thumbnailUrl: cover ?? undefined,
    author: { '@id': PERSON_ID },
    creator: { '@id': PERSON_ID },
    dateCreated: project.year ? String(project.year) : project.createdAt.toISOString(),
    datePublished: project.createdAt.toISOString(),
    dateModified: project.updatedAt.toISOString(),
    inLanguage: siteConfig.language,
    genre: `${categoryLabels[project.category]} project`,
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
        name: `${project.title} — ${siteConfig.name}`,
        inLanguage: siteConfig.language,
        isPartOf: { '@id': WEBSITE_ID },
        breadcrumb: { '@id': `${url}#breadcrumb` },
        mainEntity: { '@id': `${url}#project` },
        primaryImageOfPage: images[0] ?? absoluteUrl(`/projects/${project.slug}/opengraph-image`),
        datePublished: project.createdAt.toISOString(),
        dateModified: project.updatedAt.toISOString(),
      },
      work,
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Projects', path: '/projects' },
        { name: project.title, path: `/projects/${project.slug}` },
      ]),
      { ...personSchema(), description: undefined },
    ],
  }
}
