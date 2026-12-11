import { ImageResponse } from 'next/og'
import { OG_COLORS, OG_SIZE, loadOgAssets } from '@/lib/og'
import { getProjectBySlug, localizedTitle } from '@/lib/projects'
import { siteConfig } from '@/lib/site'
import { defaultLocale, isLocale } from '@/i18n/config'
import { getServerDictionary } from '@/lib/site-texts'

export const alt = `Project by ${siteConfig.name}`
export const size = OG_SIZE
export const contentType = 'image/png'
export const revalidate = 3600

export default async function Image({ params }: { params: Promise<{ lang: string; slug: string }> }) {
  const { lang, slug } = await params
  const locale = isLocale(lang) ? lang : defaultLocale
  const dict = await getServerDictionary(locale)
  const [project, { fonts, logoSrc }] = await Promise.all([getProjectBySlug(slug), loadOgAssets()])

  const title = project ? localizedTitle(project, locale) : siteConfig.name
  const subtitle = project
    ? [dict.project.categoryProject(dict.categories[project.category]), project.year].filter(Boolean).join(' · ')
    : ''
  const tech = project?.techStack.slice(0, 5) ?? []
  const titleSize = title.length > 28 ? 60 : title.length > 16 ? 76 : 96

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: OG_COLORS.light,
          padding: '70px 80px',
          border: `16px solid ${OG_COLORS.dark}`,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontFamily: 'Neue', fontWeight: 600, fontSize: 28, color: OG_COLORS.accent, letterSpacing: 4 }}>
            {subtitle.toUpperCase()}
          </div>
          <div style={{ fontFamily: 'Akira', fontSize: titleSize, color: OG_COLORS.dark, lineHeight: 1.1, marginTop: 20 }}>
            {title.toUpperCase()}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 36 }}>
            {tech.map((t) => (
              <div
                key={t}
                style={{
                  fontFamily: 'Neue',
                  fontWeight: 600,
                  fontSize: 26,
                  color: OG_COLORS.dark,
                  border: `3px solid ${OG_COLORS.dark}`,
                  padding: '8px 20px',
                  marginRight: 14,
                  marginBottom: 14,
                }}
              >
                {t.toUpperCase()}
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ display: 'flex', backgroundColor: OG_COLORS.dark, padding: 12, marginRight: 24 }}>
            <img src={logoSrc} width={56} height={56} alt="" />
          </div>
          <div style={{ fontFamily: 'Neue', fontWeight: 600, fontSize: 32, color: OG_COLORS.dark }}>
            {`${siteConfig.name} — ${dict.meta.jobTitle}`}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts }
  )
}
