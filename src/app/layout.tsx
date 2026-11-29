import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import localFont from 'next/font/local'
import './globals.css'
import { siteConfig } from '@/lib/site'

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--ff-inter' })

const akira = localFont({
  src: '../fonts/akira-expanded.otf',
  weight: '900',
  display: 'swap',
  variable: '--ff-akira',
})
const neue = localFont({
  src: '../fonts/neue-light.otf',
  weight: '400',
  display: 'swap',
  variable: '--ff-neue',
})
const neueSemibold = localFont({
  src: '../fonts/neue-semibold.otf',
  weight: '600',
  display: 'swap',
  variable: '--ff-neue-semibold',
})

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: [...siteConfig.keywords],
  authors: [{ name: siteConfig.name, url: siteConfig.url }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  category: 'technology',
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    type: 'website',
    locale: siteConfig.locale,
    siteName: siteConfig.name,
    title: siteConfig.title,
    description: siteConfig.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.title,
    description: siteConfig.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
}

export const viewport: Viewport = {
  themeColor: siteConfig.themeColor,
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang={siteConfig.language}
      className={`${inter.variable} ${akira.variable} ${neue.variable} ${neueSemibold.variable}`}
    >
      <body className="font-sans antialiased">{children}</body>
    </html>
  )
}
