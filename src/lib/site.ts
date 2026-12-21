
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
  jobTitle: 'Développeur & Géomatique',
  title: 'Mathys Girault — Développeur & Géomatique',
  description:
    'Portfolio de Mathys Girault, développeur full-stack orienté géomatique et cartographie web, basé à Montpellier. Projets React, Next.js, TypeScript, Symfony, Laravel et WordPress : des sites modernes, rapides et fonctionnels.',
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
  email: 'giraultmathys@gmail.com',
  github: 'https://github.com/ProtaSymat',
  linkedin: 'https://www.linkedin.com/in/mathysgirault/',
  // Chemin d'un PDF placé dans public/ (ex. '/cv-mathys-girault.pdf'). Vide = bouton CV masqué.
  cvPath: '' as string,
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

export type FallbackSkill = {
  name: string
  nameFr?: string
  learning?: boolean
  featured?: boolean
  proof?: string
  proofFr?: string
}

// Liste affichée si la base est indisponible. Sert aussi de référence pour remplir l'admin.
// Critère : une compétence n'y figure que si un projet du site ou l'expérience la prouve.
export const fallbackSkillGroups: { name: string; nameFr: string; skills: FallbackSkill[] }[] = [
  {
    name: 'Web',
    nameFr: 'Web',
    skills: [
      {
        name: 'TypeScript',
        proof: 'My default language on recent projects: this portfolio, Entreprises Map, Atlas of Careers.',
        proofFr: 'Mon langage par défaut sur mes projets récents : ce portfolio, Entreprises Map, Atlas of Careers.',
      },
      {
        name: 'React / Next.js',
        featured: true,
        proof: 'This portfolio (Next.js), Entreprises Map and Shifightme, a real-time multiplayer fighting game.',
        proofFr: 'Ce portfolio (Next.js), Entreprises Map et Shifightme, un jeu de combat multijoueur en temps réel.',
      },
      {
        name: 'Angular',
        proof: 'Tablet point-of-sale app for a stationery e-shop, connected to the WooCommerce API.',
        proofFr: 'Caisse sur tablette pour un e-shop de papeterie, connectée à l’API WooCommerce.',
      },
      {
        name: 'Node.js',
        proof: 'Express back ends for Tutogame and Shifightme, with real-time sync over Socket.IO.',
        proofFr: 'Back-ends Express pour Tutogame et Shifightme, avec synchro temps réel via Socket.IO.',
      },
      {
        name: 'PHP',
        proof: '4 years of professional experience, including custom WordPress plugins.',
        proofFr: '4 ans d’expérience professionnelle, dont des plugins WordPress sur mesure.',
      },
      {
        name: 'CakePHP',
        featured: true,
        proof: 'My main framework over 4 years of professional experience, including a WordPress maintenance dashboard.',
        proofFr: 'Mon framework principal pendant 4 ans d’expérience professionnelle, dont un tableau de bord de maintenance WordPress.',
      },
      { name: 'Symfony' },
      { name: 'Laravel' },
      {
        name: 'WordPress',
        proof: 'Custom product catalog plugin (Excel import, REST API) and a maintenance dashboard, built at work.',
        proofFr: 'Plugin de catalogue produits sur mesure (import Excel, API REST) et tableau de bord de maintenance, en pro.',
      },
      {
        name: 'Three.js / WebGL',
        proof: 'The 3D bust on this page, and Atlas of Careers: 2,900 jobs drawn as a WebGL graph.',
        proofFr: 'Le buste 3D de cette page, et Atlas of Careers : 2 900 métiers dessinés en graphe WebGL.',
      },
    ],
  },
  {
    name: 'Data',
    nameFr: 'Données',
    skills: [
      {
        name: 'SQL / PostgreSQL',
        featured: true,
        proof: 'Relational databases at work; this portfolio runs on PostgreSQL with Prisma.',
        proofFr: 'Bases relationnelles en pro ; ce portfolio tourne sur PostgreSQL avec Prisma.',
      },
      {
        name: 'Python',
        featured: true,
        proof: 'Scripting, automation and robotics.',
        proofFr: 'Scripts, automatisation et robotique.',
      },
      {
        name: 'Automated testing',
        nameFr: 'Tests automatisés',
        proof: 'Vitest on Entreprises Map and Shifightme, Playwright on Atlas of Careers.',
        proofFr: 'Vitest sur Entreprises Map et Shifightme, Playwright sur Atlas of Careers.',
      },
    ],
  },
  {
    name: 'Tools',
    nameFr: 'Outils',
    skills: [
      {
        name: 'Git',
        proof: 'Daily on every project, and in a team during 4 years of professional experience.',
        proofFr: 'Au quotidien sur tous mes projets, et en équipe pendant 4 ans d’expérience professionnelle.',
      },
      { name: 'Docker' },
      { name: 'Postman' },
      { name: 'Jenkins' },
      { name: 'Jira' },
    ],
  },
  {
    name: 'GIS',
    nameFr: 'Géo',
    skills: [
      {
        name: 'Web mapping',
        nameFr: 'Cartographie web',
        featured: true,
        proof: 'Entreprises Map: Leaflet then MapLibre GL, with OpenFreeMap and IGN base maps.',
        proofFr: 'Entreprises Map : Leaflet puis MapLibre GL, avec fonds OpenFreeMap et IGN.',
      },
      {
        name: 'Open geodata',
        nameFr: 'Données géo ouvertes',
        proof: 'IGN (WMTS, WFS, isochrones), OpenStreetMap via Overpass and SIRENE, combined in Entreprises Map.',
        proofFr: 'IGN (WMTS, WFS, isochrones), OpenStreetMap via Overpass et SIRENE, croisés dans Entreprises Map.',
      },
      {
        name: 'Map projections',
        nameFr: 'Projections',
        proof: 'Converting between Lambert-93 and WGS84 to combine IGN data with web maps.',
        proofFr: 'Conversion Lambert-93 ↔ WGS84 pour croiser les données IGN et la carte web.',
      },
      {
        name: 'QGIS',
        proof: 'Projects in progress, coming soon to the portfolio.',
        proofFr: 'Projets en cours, bientôt sur le portfolio.',
      },
      { name: 'PostGIS', learning: true },
      { name: 'ArcGIS', learning: true },
    ],
  },
  {
    name: 'Others',
    nameFr: 'Autres',
    skills: [{ name: 'Lua' }, { name: 'C#', learning: true }, { name: 'COBOL', learning: true }],
  },
]
