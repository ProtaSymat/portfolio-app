import { Inter } from 'next/font/google'
import localFont from 'next/font/local'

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

export const fontVariables = `${inter.variable} ${akira.variable} ${neue.variable} ${neueSemibold.variable}`
