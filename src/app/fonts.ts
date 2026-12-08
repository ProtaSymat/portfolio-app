import { Inter } from 'next/font/google'
import localFont from 'next/font/local'

// Pas de préchargement : Inter (49 Ko) n'apparaît pas au-dessus de la ligne de flottaison et concurrençait le titre (LCP).
const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--ff-inter', preload: false })

// WOFF2 sous-ensemblés (Latin + Latin-1) générés depuis les .otf, conservés pour les images OG (satori ne lit pas le WOFF2).
const akira = localFont({
  src: '../fonts/akira-expanded.woff2',
  weight: '900',
  display: 'swap',
  variable: '--ff-akira',
  // La police ne contient que des capitales : la police de secours calculée par Next serait ~5x trop petite
  // (énorme décalage de mise en page au chargement). On utilise directement une police système large.
  adjustFontFallback: false,
  fallback: ['Arial Black', 'Arial', 'sans-serif'],
})
const neue = localFont({
  src: '../fonts/neue-light.woff2',
  weight: '400',
  display: 'swap',
  variable: '--ff-neue',
})
const neueSemibold = localFont({
  src: '../fonts/neue-semibold.woff2',
  weight: '600',
  display: 'swap',
  variable: '--ff-neue-semibold',
})

export const fontVariables = `${inter.variable} ${akira.variable} ${neue.variable} ${neueSemibold.variable}`
