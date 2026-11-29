import type { Metadata } from 'next'
import '../globals.css'
import { fontVariables } from '../fonts'
import { siteConfig } from '@/lib/site'

export { viewport } from '@/lib/metadata'

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: 'Admin', template: `%s | Admin ${siteConfig.name}` },
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={fontVariables}>
      <body className="font-sans antialiased bg-primary">{children}</body>
    </html>
  )
}
