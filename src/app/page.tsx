import type { Metadata } from 'next'
import HomeClient from '@/components/HomeClient'
import JsonLd from '@/components/JsonLd'
import { getCover, getHighlightedProjects } from '@/lib/projects'
import { homeSchema } from '@/lib/structured-data'
import { siteConfig } from '@/lib/site'
import { socialMetadata } from '@/lib/metadata'

// Static page, refreshed every hour and instantly after any admin change (revalidatePath)
export const revalidate = 3600

export const metadata: Metadata = {
  title: { absolute: siteConfig.title },
  description: siteConfig.description,
  ...socialMetadata({
    title: siteConfig.title,
    description: siteConfig.description,
    path: '/',
    type: 'profile',
    extraOpenGraph: { firstName: siteConfig.givenName, lastName: siteConfig.familyName },
  }),
}

export default async function Home() {
  const highlights = await getHighlightedProjects()

  const highlightImages = highlights.flatMap((p) => {
    const src = getCover(p)
    return src ? [{ src, slug: p.slug, title: p.title }] : []
  })

  return (
    <>
      <JsonLd data={homeSchema(highlights)} />
      <HomeClient highlightImages={highlightImages} />
    </>
  )
}
