'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useI18n } from '@/i18n/client'
import { localePath, stripLocale, type Locale } from '@/i18n/config'
import LocaleFlag from '@/components/LocaleFlag'

export default function Header({ isUnlocked = true }: { isUnlocked?: boolean }) {
  const pathname = usePathname()
  const { locale, dict, href } = useI18n()
  const basePath = stripLocale(pathname)
  const isHomePage = basePath === '/'
  const shouldShow = !isHomePage || isUnlocked
  const otherLocale: Locale = locale === 'fr' ? 'en' : 'fr'

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 bg-primary py-2 transition-transform duration-400 ease-in-out focus-within:translate-y-0 ${
        shouldShow ? 'translate-y-0' : '-translate-y-full'
      }`}
    >
      <div className="mx-2 sm:mx-5 px-4 flex items-center justify-between">
        <Link href={href('/')} className="flex items-center" aria-label={dict.nav.homeAria}>
          <Image src="/logo-white.svg" alt="" width={32} height={32} className="w-8 h-8 object-contain" />
        </Link>
        <nav aria-label={dict.nav.main} className="flex gap-6 sm:gap-10 items-center">
          <Link
            href={href('/projects')}
            aria-current={basePath.startsWith('/projects') ? 'page' : undefined}
            className="text-white font-neue-semibold text-base py-2"
          >
            {dict.nav.work}
          </Link>
          <Link href={`${href('/')}#contact`} className="text-white font-neue-semibold text-base py-2">
            {dict.nav.contact}
          </Link>
          <Link
            href={localePath(otherLocale, basePath)}
            hrefLang={otherLocale}
            lang={otherLocale}
            aria-label={dict.nav.switchTo}
            title={dict.nav.switchTo}
            className="block p-1 opacity-80 hover:opacity-100 transition-opacity"
          >
            <LocaleFlag locale={otherLocale} className="block w-6 h-4 ring-1 ring-white/40" />
          </Link>
        </nav>
      </div>
    </header>
  )
}
