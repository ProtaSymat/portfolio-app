import { ImageResponse } from 'next/og'
import { OG_COLORS, OG_SIZE, loadOgAssets } from '@/lib/og'
import { siteConfig } from '@/lib/site'
import { defaultLocale, isLocale, locales } from '@/i18n/config'
import { getServerDictionary } from '@/lib/site-texts'

export const alt = `${siteConfig.name} — ${siteConfig.jobTitle} à ${siteConfig.location.city}`
export const size = OG_SIZE
export const contentType = 'image/png'

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const dict = await getServerDictionary(isLocale(lang) ? lang : defaultLocale)
  const { fonts, logoSrc } = await loadOgAssets()

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          backgroundColor: OG_COLORS.dark,
          padding: '80px',
          position: 'relative',
        }}
      >
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 24, backgroundColor: OG_COLORS.accent }} />
        <img src={logoSrc} width={260} height={260} alt="" style={{ marginRight: 70 }} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontFamily: 'Akira', fontSize: 84, color: OG_COLORS.light, lineHeight: 1.05, display: 'flex', flexDirection: 'column' }}>
            <span>MATHYS</span>
            <span>GIRAULT</span>
          </div>
          <div style={{ fontFamily: 'Neue', fontWeight: 600, fontSize: 44, color: OG_COLORS.light, marginTop: 30 }}>
            {dict.meta.jobTitle}
          </div>
          <div style={{ fontFamily: 'Neue', fontSize: 30, color: OG_COLORS.muted, marginTop: 12 }}>
            {`${siteConfig.location.city}, ${siteConfig.location.country}`}
          </div>
          <div style={{ fontFamily: 'Neue', fontSize: 30, color: OG_COLORS.muted, marginTop: 6 }}>
            React · Next.js · Symfony
          </div>
        </div>
      </div>
    ),
    { ...size, fonts }
  )
}
