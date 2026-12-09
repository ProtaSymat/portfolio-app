import 'server-only'
import { Redis } from '@upstash/redis'
import { prisma } from '@/lib/prisma'
import { getCloudinaryConfig, CLOUDINARY_FOLDER } from '@/lib/cloudinary'
import { siteConfig } from '@/lib/site'

export type ServiceState = 'ok' | 'warn' | 'down' | 'off'

export type ProviderStatus = { state: ServiceState; label: string }

export type ServiceCard = {
  key: string
  name: string
  role: string
  state: ServiceState
  summary: string
  details: { label: string; value: string }[]
  env: { name: string; set: boolean; optional?: boolean }[]
  links: { label: string; href: string }[]
  provider?: ProviderStatus
  memo: string
}

const TIMEOUT = 6000
const NEON_FREE_BYTES = 512 * 1024 * 1024

function envVar(name: string, optional = false) {
  return { name, set: Boolean(process.env[name]), optional }
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} o`
  const units = ['Ko', 'Mo', 'Go', 'To']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }
  return `${value.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} ${units[unit]}`
}

function formatDate(date: Date) {
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' })
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.name === 'TimeoutError' ? `pas de réponse après ${TIMEOUT / 1000} s` : error.message
  return String(error)
}

async function timed<T>(fn: () => Promise<T>) {
  const start = performance.now()
  const result = await fn()
  return { result, ms: Math.round(performance.now() - start) }
}

async function statuspage(baseUrl: string): Promise<ProviderStatus> {
  try {
    const res = await fetch(`${baseUrl}/api/v2/status.json`, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT) })
    if (!res.ok) throw new Error(String(res.status))
    const data = (await res.json()) as { status?: { indicator?: string; description?: string } }
    const indicator = data.status?.indicator ?? 'none'
    const state: ServiceState = indicator === 'none' ? 'ok' : indicator === 'minor' || indicator === 'maintenance' ? 'warn' : 'down'
    return { state, label: data.status?.description ?? 'Statut inconnu' }
  } catch {
    return { state: 'off', label: 'Page de statut injoignable' }
  }
}

async function checkHosting(): Promise<ServiceCard> {
  const onVercel = Boolean(process.env.VERCEL)
  const sha = process.env.VERCEL_GIT_COMMIT_SHA
  const details = onVercel
    ? [
        { label: 'Environnement', value: process.env.VERCEL_ENV ?? '—' },
        { label: 'Région', value: process.env.VERCEL_REGION ?? '—' },
        { label: 'Déploiement', value: sha ? `${sha.slice(0, 7)} (${process.env.VERCEL_GIT_COMMIT_REF ?? '?'})` : '—' },
        { label: 'Dernier commit', value: process.env.VERCEL_GIT_COMMIT_MESSAGE?.split('\n')[0] ?? '—' },
      ]
    : [{ label: 'Environnement', value: 'local (next dev / next start)' }]

  return {
    key: 'hosting',
    name: 'Vercel',
    role: 'Hébergement',
    state: onVercel ? 'ok' : 'off',
    summary: onVercel ? 'Le site tourne sur Vercel.' : 'Page servie en local : les infos de déploiement n’existent que sur Vercel.',
    details,
    env: [],
    links: [
      { label: 'Dashboard', href: 'https://vercel.com/dashboard' },
      { label: 'Analytics', href: 'https://vercel.com/dashboard/analytics' },
      { label: 'Speed Insights', href: 'https://vercel.com/dashboard/speed-insights' },
      { label: 'Statut Vercel', href: 'https://www.vercel-status.com' },
    ],
    provider: await statuspage('https://www.vercel-status.com'),
    memo: 'Chaque push sur main déclenche un déploiement. Les variables d’environnement de prod se règlent dans Settings → Environment Variables du projet portfolio-app. Vercel Analytics et Speed Insights sont inclus, sans clé.',
  }
}

type RdapEntity = { roles?: string[]; vcardArray?: [string, [string, unknown, string, string][]] }
type RdapDomain = { events?: { eventAction: string; eventDate: string }[]; entities?: RdapEntity[] }

async function rdap(domain: string) {
  const res = await fetch(`https://rdap.org/domain/${domain}`, { cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT) })
  if (!res.ok) throw new Error(`RDAP ${res.status}`)
  const data = (await res.json()) as RdapDomain
  const expiration = data.events?.find((e) => e.eventAction === 'expiration')?.eventDate
  const registrar = data.entities
    ?.find((e) => e.roles?.includes('registrar'))
    ?.vcardArray?.[1]?.find((field) => field[0] === 'fn')?.[3]
  return { expiration: expiration ? new Date(expiration) : null, registrar: registrar ?? null }
}

function registrableDomain(host: string) {
  const parts = host.split('.')
  return parts.slice(-2).join('.')
}

async function checkDomain(): Promise<ServiceCard> {
  const url = siteConfig.url
  const host = new URL(url).hostname
  const base: Omit<ServiceCard, 'state' | 'summary' | 'details'> = {
    key: 'domain',
    name: host,
    role: 'Nom de domaine',
    env: [envVar('NEXT_PUBLIC_SITE_URL', true)],
    links: [{ label: 'Ouvrir le site', href: url }, { label: 'Domaines Vercel', href: 'https://vercel.com/dashboard/domains' }],
    memo: 'L’URL canonique vient de NEXT_PUBLIC_SITE_URL, sinon du domaine de prod Vercel. Après un changement de domaine : mettre à jour cette variable, puis renvoyer le sitemap dans Google Search Console.',
  }

  if (host === 'localhost') {
    return { ...base, state: 'off', summary: 'En local : aucun domaine public à vérifier.', details: [] }
  }

  const details: ServiceCard['details'] = []
  let state: ServiceState = 'ok'
  let summary = 'Le site répond.'

  try {
    const { result: res, ms } = await timed(() =>
      fetch(url, { method: 'HEAD', cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT) })
    )
    details.push({ label: 'Réponse', value: `HTTP ${res.status} en ${ms} ms` })
    if (res.status >= 500) {
      state = 'down'
      summary = 'Le site renvoie une erreur serveur.'
    }
  } catch (error) {
    state = 'down'
    summary = `Le site ne répond pas : ${errorMessage(error)}`
  }

  if (host.endsWith('.vercel.app')) {
    details.push({ label: 'Type', value: 'Sous-domaine Vercel gratuit, rien à renouveler' })
    return { ...base, state, summary, details }
  }

  const domain = registrableDomain(host)
  try {
    const { expiration, registrar } = await rdap(domain)
    if (registrar) details.push({ label: 'Registrar', value: registrar })
    if (expiration) {
      const days = Math.ceil((expiration.getTime() - Date.now()) / 86_400_000)
      details.push({ label: 'Expire le', value: `${formatDate(expiration)} (dans ${days} j)` })
      if (days <= 30 && state === 'ok') {
        state = 'warn'
        summary = `Le domaine expire dans ${days} jours : vérifie le renouvellement.`
      }
    }
  } catch {
    details.push({ label: 'Whois', value: `Infos d’expiration de ${domain} indisponibles` })
  }

  return { ...base, state, summary, details }
}

function neonHost() {
  try {
    const { hostname } = new URL(process.env.DATABASE_URL ?? '')
    const region = hostname.match(/\.([a-z]{2}-[a-z]+-\d)\.aws\.neon\.tech$/)?.[1]
    return { pooled: hostname.includes('-pooler'), region: region ? `AWS ${region}` : hostname }
  } catch {
    return null
  }
}

async function checkDatabase(): Promise<ServiceCard> {
  const host = neonHost()
  const base: Omit<ServiceCard, 'state' | 'summary' | 'details'> = {
    key: 'database',
    name: 'Neon',
    role: 'Base de données',
    env: [envVar('DATABASE_URL'), envVar('DIRECT_URL')],
    links: [{ label: 'Console Neon', href: 'https://console.neon.tech' }, { label: 'Statut Neon', href: 'https://neonstatus.com' }],
    memo: 'PostgreSQL via Prisma 7. DATABASE_URL (avec -pooler) sert au site, DIRECT_URL aux migrations (npx prisma migrate deploy). La base gratuite se met en veille quand elle ne sert pas : la première requête après une pause est plus lente.',
  }
  const details: ServiceCard['details'] = host
    ? [
        { label: 'Région', value: host.region },
        { label: 'Connexion', value: host.pooled ? 'pooler (PgBouncer)' : 'directe' },
      ]
    : []

  try {
    const { ms } = await timed(() => prisma.$queryRaw`SELECT 1`)
    const [{ size }] = await prisma.$queryRaw<{ size: bigint }[]>`SELECT pg_database_size(current_database()) AS size`
    const [projects, skills, texts] = await Promise.all([prisma.project.count(), prisma.skill.count(), prisma.siteText.count()])
    const bytes = Number(size)
    const percent = Math.round((bytes / NEON_FREE_BYTES) * 100)
    details.unshift({ label: 'Latence', value: `${ms} ms` })
    details.push(
      { label: 'Taille', value: `${formatBytes(bytes)} (${percent} % des 0,5 Go gratuits)` },
      { label: 'Contenu', value: `${projects} projets · ${skills} compétences · ${texts} textes` }
    )
    const warn = percent >= 80
    return {
      ...base,
      state: warn ? 'warn' : 'ok',
      summary: warn ? 'La base approche de la limite de l’offre gratuite.' : 'Connexion OK.',
      details,
    }
  } catch (error) {
    return { ...base, state: 'down', summary: `Connexion impossible : ${errorMessage(error)}`, details }
  }
}

type CloudinaryUsage = {
  plan: string
  credits?: { usage: number; limit: number; used_percent: number }
  storage?: { usage: number }
  bandwidth?: { usage: number }
  resources?: number
  last_updated?: string
}

async function checkImages(): Promise<ServiceCard> {
  const config = getCloudinaryConfig()
  const base: Omit<ServiceCard, 'state' | 'summary' | 'details'> = {
    key: 'images',
    name: 'Cloudinary',
    role: 'Photos & images',
    env: [envVar('CLOUDINARY_CLOUD_NAME'), envVar('CLOUDINARY_API_KEY'), envVar('CLOUDINARY_API_SECRET'), envVar('CLOUDINARY_FOLDER', true)],
    links: [
      { label: 'Console', href: 'https://console.cloudinary.com' },
      { label: 'Médiathèque', href: 'https://console.cloudinary.com/console/media_library' },
      { label: 'Statut Cloudinary', href: 'https://status.cloudinary.com' },
    ],
    provider: await statuspage('https://status.cloudinary.com'),
    memo: `Les images uploadées depuis l’admin vont dans le dossier « ${CLOUDINARY_FOLDER}/ » et sont supprimées de Cloudinary quand on les retire d’un projet. Le quota de l’offre gratuite se compte en crédits par mois (stockage + bande passante + transformations).`,
  }

  if (!config) {
    return { ...base, state: 'down', summary: 'Non configuré : l’upload d’images dans l’admin ne marchera pas.', details: [] }
  }

  try {
    const { result: res, ms } = await timed(() =>
      fetch(`https://api.cloudinary.com/v1_1/${config.cloudName}/usage`, {
        headers: { Authorization: `Basic ${Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString('base64')}` },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT),
      })
    )
    if (!res.ok) throw new Error(res.status === 401 ? 'clés API refusées' : `HTTP ${res.status}`)
    const usage = (await res.json()) as CloudinaryUsage
    const percent = Math.max(0, usage.credits?.used_percent ?? 0)
    const details: ServiceCard['details'] = [
      { label: 'Cloud', value: config.cloudName },
      { label: 'Offre', value: usage.plan },
      { label: 'Latence API', value: `${ms} ms` },
    ]
    if (usage.credits) {
      details.push({
        label: 'Crédits du mois',
        value: `${Math.max(0, usage.credits.usage).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} / ${usage.credits.limit} (${percent.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %)`,
      })
    }
    if (usage.storage) details.push({ label: 'Stockage', value: formatBytes(usage.storage.usage) })
    if (usage.bandwidth) details.push({ label: 'Bande passante', value: formatBytes(usage.bandwidth.usage) })
    if (usage.resources !== undefined) details.push({ label: 'Fichiers', value: String(usage.resources) })
    const warn = percent >= 80
    return {
      ...base,
      state: warn ? 'warn' : 'ok',
      summary: warn ? 'Le quota mensuel de crédits est presque atteint.' : 'API joignable, clés valides.',
      details,
    }
  } catch (error) {
    return { ...base, state: 'down', summary: `API injoignable : ${errorMessage(error)}`, details: [{ label: 'Cloud', value: config.cloudName }] }
  }
}

type ResendDomains = { data?: { name: string; status: string; region?: string }[] }

async function checkMail(): Promise<ServiceCard> {
  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_TO_EMAIL
  const from = process.env.RESEND_FROM || 'Portfolio <onboarding@resend.dev>'
  const base: Omit<ServiceCard, 'state' | 'summary' | 'details'> = {
    key: 'mail',
    name: 'Resend',
    role: 'E-mails du formulaire de contact',
    env: [envVar('RESEND_API_KEY'), envVar('CONTACT_TO_EMAIL'), envVar('RESEND_FROM', true), envVar('RESEND_AUTOREPLY', true)],
    links: [
      { label: 'Dashboard', href: 'https://resend.com/emails' },
      { label: 'Domaines', href: 'https://resend.com/domains' },
      { label: 'Statut Resend', href: 'https://resend-status.com' },
    ],
    provider: await statuspage('https://resend-status.com'),
    memo: 'Sans domaine vérifié, Resend envoie depuis onboarding@resend.dev et uniquement vers l’adresse du compte Resend. Pour l’accusé de réception au visiteur, il faut un domaine vérifié (RESEND_FROM) et RESEND_AUTOREPLY=true. Le formulaire est limité à 3 messages / 10 min par IP.',
  }
  const details: ServiceCard['details'] = [
    { label: 'Destinataire', value: to || '—' },
    { label: 'Expéditeur', value: from },
    { label: 'Accusé de réception', value: process.env.RESEND_AUTOREPLY === 'true' ? 'activé' : 'désactivé' },
  ]

  if (!apiKey || !to) {
    return { ...base, state: 'down', summary: 'Non configuré : le formulaire de contact renvoie une erreur.', details }
  }

  try {
    const res = await fetch('https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${apiKey}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT),
    })
    const data = (await res.json().catch(() => ({}))) as ResendDomains & { name?: string }
    if (res.status === 401 && data.name === 'restricted_api_key') {
      return { ...base, state: 'ok', summary: 'Clé valide (limitée à l’envoi, les domaines ne sont pas lisibles).', details }
    }
    if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'clé API refusée' : `HTTP ${res.status}`)
    const domains = data.data ?? []
    details.push({
      label: 'Domaines',
      value: domains.length ? domains.map((d) => `${d.name} (${d.status})`).join(', ') : 'aucun (envoi depuis resend.dev)',
    })
    const unverified = domains.some((d) => d.status !== 'verified')
    return {
      ...base,
      state: unverified ? 'warn' : 'ok',
      summary: unverified ? 'Un domaine d’envoi n’est pas vérifié.' : 'Clé valide.',
      details,
    }
  } catch (error) {
    return { ...base, state: 'down', summary: `API injoignable : ${errorMessage(error)}`, details }
  }
}

async function checkRateLimit(): Promise<ServiceCard> {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
  const base: Omit<ServiceCard, 'state' | 'summary' | 'details'> = {
    key: 'ratelimit',
    name: 'Upstash Redis',
    role: 'Anti-spam (rate limiting)',
    env: [
      { name: 'UPSTASH_REDIS_REST_URL', set: Boolean(url), optional: true },
      { name: 'UPSTASH_REDIS_REST_TOKEN', set: Boolean(token), optional: true },
    ],
    links: [{ label: 'Console Upstash', href: 'https://console.upstash.com' }, { label: 'Statut Upstash', href: 'https://status.upstash.com' }],
    provider: await statuspage('https://status.upstash.com'),
    memo: 'Limite la connexion admin (5 échecs / 15 min) et le formulaire de contact (3 / 10 min) par IP. Optionnel : sans Upstash, les compteurs restent en mémoire, propres à chaque instance serveur. Les variables KV_REST_API_* de l’intégration Vercel marchent aussi.',
  }

  if (!url || !token) {
    return { ...base, state: 'off', summary: 'Non configuré : les limites sont gardées en mémoire (moins fiable sur Vercel).', details: [] }
  }

  try {
    const { result, ms } = await timed(() => new Redis({ url, token }).ping())
    return { ...base, state: 'ok', summary: 'Redis répond.', details: [{ label: 'Ping', value: `${result} en ${ms} ms` }] }
  } catch (error) {
    return { ...base, state: 'down', summary: `Redis injoignable, retour aux compteurs en mémoire : ${errorMessage(error)}`, details: [] }
  }
}

async function checkMonitoring(): Promise<ServiceCard> {
  const dsn = process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN
  const org = process.env.SENTRY_ORG
  const project = process.env.SENTRY_PROJECT
  return {
    key: 'monitoring',
    name: 'Sentry',
    role: 'Suivi des erreurs',
    state: dsn ? 'ok' : 'off',
    summary: dsn ? 'Configuré : les erreurs client, serveur et edge sont remontées en production.' : 'Non configuré : aucune erreur n’est remontée.',
    details: [
      { label: 'Projet', value: org && project ? `${org} / ${project}` : '—' },
      { label: 'Source maps', value: process.env.SENTRY_AUTH_TOKEN ? 'envoyées au build' : 'non envoyées (traces moins lisibles)' },
    ],
    env: [envVar('NEXT_PUBLIC_SENTRY_DSN', true), envVar('SENTRY_ORG', true), envVar('SENTRY_PROJECT', true), envVar('SENTRY_AUTH_TOKEN', true)],
    links: [
      { label: 'Issues', href: org ? `https://${org}.sentry.io/issues/` : 'https://sentry.io' },
      { label: 'Statut Sentry', href: 'https://status.sentry.io' },
    ],
    provider: await statuspage('https://status.sentry.io'),
    memo: 'Les événements passent par /monitoring sur le site, pour ne pas être bloqués par les bloqueurs de pub. Sentry n’est actif qu’en production.',
  }
}

async function checkCode(): Promise<ServiceCard> {
  return {
    key: 'code',
    name: 'GitHub',
    role: 'Code source',
    state: 'ok',
    summary: 'Dépôt ProtaSymat/portfolio-app, branche main.',
    details: [{ label: 'Dépôt', value: 'github.com/ProtaSymat/portfolio-app' }],
    env: [],
    links: [
      { label: 'Dépôt', href: 'https://github.com/ProtaSymat/portfolio-app' },
      { label: 'Commits', href: 'https://github.com/ProtaSymat/portfolio-app/commits/main' },
      { label: 'Statut GitHub', href: 'https://www.githubstatus.com' },
    ],
    provider: await statuspage('https://www.githubstatus.com'),
    memo: 'Vercel est relié au dépôt : push sur main = mise en prod, push sur une autre branche = preview.',
  }
}

async function checkSearch(): Promise<ServiceCard> {
  const set = Boolean(process.env.GOOGLE_SITE_VERIFICATION)
  return {
    key: 'search',
    name: 'Google Search Console',
    role: 'Référencement',
    state: set ? 'ok' : 'off',
    summary: set ? 'La balise de vérification Google est en place.' : 'Pas de balise de vérification Google dans le site.',
    details: [{ label: 'Sitemap', value: `${siteConfig.url}/sitemap.xml` }],
    env: [envVar('GOOGLE_SITE_VERIFICATION', true)],
    links: [
      { label: 'Search Console', href: 'https://search.google.com/search-console' },
      { label: 'Test des résultats enrichis', href: 'https://search.google.com/test/rich-results' },
    ],
    memo: 'Après un changement de domaine ou de structure : renvoyer le sitemap dans la Search Console.',
  }
}

async function checkAdmin(): Promise<ServiceCard> {
  const secret = process.env.JWT_SECRET ?? ''
  const weak = secret.length > 0 && secret.length < 32
  return {
    key: 'admin',
    name: 'Admin',
    role: 'Connexion à cet espace',
    state: !secret ? 'down' : weak ? 'warn' : 'ok',
    summary: !secret ? 'JWT_SECRET manquant : impossible de se connecter.' : weak ? 'JWT_SECRET trop court (moins de 32 caractères).' : 'Session signée par JWT_SECRET.',
    details: [{ label: 'Comptes', value: 'table Admin de la base Neon' }],
    env: [envVar('JWT_SECRET')],
    links: [],
    memo: 'Créer ou réinitialiser un compte : ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run create-admin. Changer JWT_SECRET déconnecte toutes les sessions.',
  }
}

export async function getServicesStatus() {
  const services = await Promise.all([
    checkHosting(),
    checkDomain(),
    checkDatabase(),
    checkImages(),
    checkMail(),
    checkRateLimit(),
    checkMonitoring(),
    checkCode(),
    checkSearch(),
    checkAdmin(),
  ])
  return { services, checkedAt: new Date() }
}
