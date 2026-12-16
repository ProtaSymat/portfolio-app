
function resolveSiteUrl() {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL
  if (explicit) return explicit.replace(/\/+$/, '')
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
  jobTitle: 'Développeur web & SIG',
  title: 'Mathys Girault — Développeur web & SIG',
  description:
    'Portfolio de Mathys Girault, développeur web full-stack orienté cartographie web et SIG, basé à Montpellier. Projets React, Next.js, TypeScript, Symfony, Laravel et WordPress : des sites modernes, rapides et fonctionnels.',
  locale: 'fr_FR',
  language: 'fr',
  location: {
    city: 'Montpellier',
    region: 'Occitanie',
    country: 'France',
    countryCode: 'FR',
  },
  themeColor: '#212120',
  backgroundColor: '#F2F2E6',
  sameAs: ['https://github.com/ProtaSymat', 'https://www.linkedin.com/in/mathysgirault/'],
  keywords: [
    'Mathys Girault',
    'web developer',
    'GIS developer',
    'développeur SIG',
    'géomatique',
    'cartographie web',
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
  fun: 'Fun',
} as const

export type ProjectCategoryKey = keyof typeof categoryLabels

export const fallbackSkillGroups: { name: string; nameFr: string; skills: { name: string; learning?: boolean }[] }[] = [
  {
    name: 'Front-end',
    nameFr: 'Front-end',
    skills: [
      'HTML5', 'CSS3', 'SASS', 'Bootstrap', 'Tailwind CSS',
      'JavaScript', 'TypeScript', 'React', 'Angular', 'Next.js',
      'Gulp', 'Vite', 'Parcel', 'Framer Motion', 'Three.js',
    ].map((name) => ({ name })),
  },
  {
    name: 'Back-end',
    nameFr: 'Back-end',
    skills: [
      ...[
        'PHP', 'SQL', 'MySQL', 'PostgreSQL', 'NoSQL',
        'Symfony', 'CakePHP', 'Laravel', 'Node.js', 'NestJS',
        'Prisma', 'Postman', 'Docker', 'Jenkins', 'Git',
        'WordPress', 'Shopify', 'Wix', 'REST API',
      ].map((name) => ({ name })),
      { name: 'COBOL', learning: true },
      { name: 'C#', learning: true },
    ],
  },
  {
    name: 'Others',
    nameFr: 'Autres',
    skills: [
      'Lua', 'Microservices', 'CI/CD', 'Agile', 'Scrum',
      'Figma', 'UX/UI', 'InDesign', 'Photoshop', 'Illustrator',
    ].map((name) => ({ name })),
  },
]
