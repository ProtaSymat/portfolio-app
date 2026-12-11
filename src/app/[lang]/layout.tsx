import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import '../globals.css'
import { fontVariables } from '../fonts'
import { I18nProvider } from '@/i18n/client'
import { isLocale, locales } from '@/i18n/config'
import { getServerDictionary, getTextOverrides } from '@/lib/site-texts'
import { baseMetadata } from '@/lib/metadata'
import RouteTransition from '@/components/RouteTransition'
import CustomCursor from '@/components/CustomCursor'
import CustomScrollbar from '@/components/CustomScrollbar'

export { viewport } from '@/lib/metadata'

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Omit<Props, 'children'>): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  const dict = await getServerDictionary(lang)
  return baseMetadata(lang, dict.meta.homeTitle, dict.meta.homeDescription)
}

export default async function LocaleLayout({ children, params }: Props) {
  const { lang } = await params
  if (!isLocale(lang)) notFound()
  const overrides = await getTextOverrides(lang)

  return (
    <html lang={lang} className={`${fontVariables} custom-scrollbar`} data-scroll-behavior="smooth">
      <body className="font-sans antialiased">
        <I18nProvider locale={lang} overrides={overrides}>
          {children}
          <RouteTransition />
          <CustomCursor />
          <CustomScrollbar />
        </I18nProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  )
}
