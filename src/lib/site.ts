// Single source of truth for everything SEO-related (metadata, JSON-LD, sitemap…).

function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/+$/, '')
  // Provided automatically by Vercel (production domain, without protocol)
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  if (vercel) return `https://${vercel}`
  return 'http://localhost:3000'
}

export const siteConfig = {
  url: resolveSiteUrl(),
  name: 'Mathys Girault',
  shortName: 'Mathys G.',
  givenName: 'Mathys',
  familyName: 'Girault',
  jobTitle: 'Junior Web Developer',
  title: 'Mathys Girault — Junior Web Developer in Montpellier',
  description:
    'Portfolio of Mathys Girault, junior full-stack web developer based in Montpellier, France. React, Next.js, TypeScript, Symfony, Laravel & WordPress projects: modern, fast and functional websites.',
  locale: 'en_US',
  language: 'en',
  location: {
    city: 'Montpellier',
    region: 'Occitanie',
    country: 'France',
    countryCode: 'FR',
  },
  themeColor: '#212120',
  backgroundColor: '#F2F2E6',
  sameAs: ['https://github.com/ProtaSymat'],
  keywords: [
    'Mathys Girault',
    'web developer',
    'junior developer',
    'full-stack developer',
    'front-end developer',
    'freelance web developer',
    'Montpellier',
    'France',
    'développeur web Montpellier',
    'React',
    'Next.js',
    'TypeScript',
    'Symfony',
    'Laravel',
    'WordPress',
    'portfolio',
  ],
} as const

export const PERSON_ID = `${siteConfig.url}/#person`
export const WEBSITE_ID = `${siteConfig.url}/#website`

export function absoluteUrl(path = '/') {
  return `${siteConfig.url}${path.startsWith('/') ? path : `/${path}`}`
}

export const categoryLabels = {
  personal: 'Personal',
  professional: 'Professional',
  academic: 'Academic',
} as const

export type ProjectCategoryKey = keyof typeof categoryLabels

export const learningSkills = new Set(['COBOL', 'C#'])

export const skills: Record<string, string[]> = {
  'Front-end': [
    'HTML5', 'CSS3', 'SASS', 'Bootstrap', 'Tailwind CSS',
    'JavaScript', 'TypeScript', 'React', 'Angular', 'Next.js',
    'Gulp', 'Vite', 'Parcel', 'Framer Motion', 'Three.js',
  ],
  'Back-end': [
    'PHP', 'SQL', 'MySQL', 'PostgreSQL', 'NoSQL',
    'Symfony', 'CakePHP', 'Laravel', 'Node.js', 'NestJS',
    'Prisma', 'Postman', 'Docker', 'Jenkins', 'Git',
    'WordPress', 'Shopify', 'Wix', 'REST API',
    'COBOL', 'C#',
  ],
  Others: [
    'Lua', 'Microservices', 'CI/CD', 'Agile', 'Scrum',
    'Figma', 'UX/UI', 'InDesign', 'Photoshop', 'Illustrator',
  ],
}

export const allSkills = Object.values(skills).flat()
