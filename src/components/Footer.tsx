import Link from 'next/link'
import { siteConfig } from '@/lib/site'

export default function Footer() {
  return (
    <footer className="py-4 px-4">
      <nav aria-label="Footer" className="flex justify-center gap-6 mb-2 text-sm text-primary font-neue-semibold">
        <Link href="/" className="hover:underline">home</Link>
        <Link href="/projects" className="hover:underline">work</Link>
        <Link href="/#contact" className="hover:underline">contact</Link>
        {siteConfig.sameAs.map((url) => (
          <a key={url} href={url} target="_blank" rel="noopener noreferrer me" className="hover:underline">
            {new URL(url).hostname.replace('www.', '').replace('.com', '')}
          </a>
        ))}
      </nav>
      <p className="text-center text-sm text-primary/70">
        © {new Date().getFullYear()} {siteConfig.name} — Web developer in {siteConfig.location.city}. All rights reserved.
      </p>
    </footer>
  )
}
