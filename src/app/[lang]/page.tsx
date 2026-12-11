import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import HomeClient from '@/components/HomeClient'
import JsonLd from '@/components/JsonLd'
import { getCover, getHighlightedProjects, imageAlt, localizedTitle } from '@/lib/projects'
import { homeSchema } from '@/lib/structured-data'
import { siteConfig } from '@/lib/site'
import { socialMetadata } from '@/lib/metadata'
import { isLocale } from '@/i18n/config'
import { getServerDictionary } from '@/lib/site-texts'
import { getSkillGroups, getSkillNames } from '@/lib/skills'

export const revalidate = 3600

type Props = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const dict = await getServerDictionary(lang)
  return {
    title: { absolute: dict.meta.homeTitle },
    description: dict.meta.homeDescription,
    ...socialMetadata({
      locale: lang,
      title: dict.meta.homeTitle,
      description: dict.meta.homeDescription,
      path: '/',
      type: 'profile',
      extraOpenGraph: { firstName: siteConfig.givenName, lastName: siteConfig.familyName },
    }),
  }
}

export default async function Home({ params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()

  const [highlights, skillGroups, skills, dict] = await Promise.all([
    getHighlightedProjects(),
    getSkillGroups(lang),
    getSkillNames(),
    getServerDictionary(lang),
  ])
  const highlightImages = highlights.flatMap((p) => {
    const src = getCover(p)
    const title = localizedTitle(p, lang)
    return src ? [{ src, slug: p.slug, title, alt: imageAlt(p, src, title) }] : []
  })

  return (
    <>
      <JsonLd data={homeSchema(lang, { dict, skills, skillGroups }, highlights)} />
      <HomeClient highlightImages={highlightImages} skillGroups={skillGroups} />
    </>
  )
}
