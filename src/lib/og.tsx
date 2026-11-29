import 'server-only'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_COLORS = { dark: '#212120', light: '#F2F2E6', accent: '#8B0909', muted: '#A8A89C' }

export async function loadOgAssets() {
  const [akira, neue, neueSemibold, logoWhite] = await Promise.all([
    readFile(join(process.cwd(), 'src/fonts/akira-expanded.otf')),
    readFile(join(process.cwd(), 'src/fonts/neue-light.otf')),
    readFile(join(process.cwd(), 'src/fonts/neue-semibold.otf')),
    readFile(join(process.cwd(), 'public/logo-white.svg'), 'base64'),
  ])

  return {
    logoSrc: `data:image/svg+xml;base64,${logoWhite}`,
    fonts: [
      { name: 'Akira', data: akira, weight: 900 as const, style: 'normal' as const },
      { name: 'Neue', data: neue, weight: 400 as const, style: 'normal' as const },
      { name: 'Neue', data: neueSemibold, weight: 600 as const, style: 'normal' as const },
    ],
  }
}
