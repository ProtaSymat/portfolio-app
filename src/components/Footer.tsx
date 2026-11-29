'use client'
import Link from 'next/link'
import { siteConfig } from '@/lib/site'
import { useI18n } from '@/i18n/client'

export default function Footer() {
  const { dict, href } = useI18n()
  return (
    <footer className="py-4 px-4">
      <nav aria-label={dict.footer.label} className="flex justify-center gap-6 mb-2 text-sm text-primary font-neue-semibold">
        <Link href={href('/')} className="hover:underline">{dict.nav.home}</Link>
        <Link href={href('/projects')} className="hover:underline">{dict.nav.work}</Link>
        <Link href={`${href('/')}#contact`} className="hover:underline">{dict.nav.contact}</Link>
        {siteConfig.sameAs.map((url) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer me" className="hover:underline">
            {new URL(url).hostname.replace('www.', '').replace('.com', '')}
          </a>
        ))}
      </nav>
      <p className="text-center text-sm text-primary/70">
        © {new Date().getFullYear()} {siteConfig.name} — {dict.footer.rights}
      </p>
    </footer>
  )
}
