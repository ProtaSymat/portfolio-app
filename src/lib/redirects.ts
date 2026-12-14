import 'server-only'
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { Prisma } from '@/generated/prisma/client'
import {
  MAX_NOTE_LENGTH,
  destinationError,
  matchRule,
  normalizeDestination,
  normalizeSource,
  sourceError,
  type RedirectRule,
} from '@/lib/redirect-rules'

const CACHE_TTL_MS = 30_000

let cache: { rules: RedirectRule[]; loadedAt: number } | null = null
let pending: Promise<RedirectRule[]> | null = null

const ruleSelect = { id: true, source: true, destination: true, permanent: true, enabled: true } as const

async function loadRules() {
  if (cache && Date.now() - cache.loadedAt < CACHE_TTL_MS) return cache.rules
  pending ??= prisma.redirect
    .findMany({ where: { enabled: true }, select: ruleSelect })
    .then((rules) => {
      cache = { rules, loadedAt: Date.now() }
      return rules
    })
    .catch((error) => {
      console.error('Redirects unavailable', error)
      cache = { rules: cache?.rules ?? [], loadedAt: Date.now() }
      return cache.rules
    })
    .finally(() => {
      pending = null
    })
  return pending
}

export function invalidateRedirectCache() {
  cache = null
}

export async function findRedirect(pathname: string) {
  const rules = await loadRules()
  if (rules.length === 0) return null
  return matchRule(rules, pathname)
}

export async function recordRedirectHit(id: number) {
  try {
    await prisma.redirect.update({
      where: { id },
      data: { hits: { increment: 1 }, lastHitAt: new Date() },
      select: { id: true },
    })
  } catch (error) {
    console.error('Redirect hit not recorded', error)
  }
}

export type AdminRedirect = RedirectRule & {
  auto: boolean
  note: string
  hits: number
  lastHitAt: string | null
  createdAt: string
}

export async function getAdminRedirects(): Promise<AdminRedirect[]> {
  const rows = await prisma.redirect.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] })
  return rows.map((r) => ({
    id: r.id,
    source: r.source,
    destination: r.destination,
    permanent: r.permanent,
    enabled: r.enabled,
    auto: r.auto,
    note: r.note ?? '',
    hits: r.hits,
    lastHitAt: r.lastHitAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
  }))
}

export type SitePage = { path: string; label: string; group: string; hidden?: boolean }

export async function getSitePages(): Promise<SitePage[]> {
  const projects = await prisma.project.findMany({
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    select: { slug: true, title: true, titleFr: true, published: true },
  })
  const pages: SitePage[] = [
    { path: '/', label: 'Accueil', group: 'Pages' },
    { path: '/projects', label: 'Projets', group: 'Pages' },
    { path: '/#contact', label: 'Contact (accueil)', group: 'Pages' },
  ]
  for (const p of projects) {
    pages.push({
      path: `/projects/${p.slug}`,
      label: p.titleFr || p.title,
      group: 'Projets',
      hidden: !p.published,
    })
  }
  return [
    ...pages,
    ...pages.map((p) => ({ ...p, path: p.path === '/' ? '/en' : `/en${p.path}`, group: `${p.group} (EN)` })),
  ]
}

export type RedirectInput = {
  source: string
  destination: string
  permanent: boolean
  enabled: boolean
  note: string | null
}

type Parsed = { ok: true; data: RedirectInput } | { ok: false; error: string }

export function parseRedirectInput(body: unknown): Parsed {
  const raw = (body ?? {}) as Record<string, unknown>
  if (typeof raw.source !== 'string' || typeof raw.destination !== 'string') {
    return { ok: false, error: 'Corps de requête invalide' }
  }
  const source = normalizeSource(raw.source)
  const sourceProblem = sourceError(source)
  if (sourceProblem) return { ok: false, error: sourceProblem }
  const destination = normalizeDestination(raw.destination)
  const destinationProblem = destinationError(destination, source)
  if (destinationProblem) return { ok: false, error: destinationProblem }
  const note = typeof raw.note === 'string' ? raw.note.trim() : ''
  if (note.length > MAX_NOTE_LENGTH) return { ok: false, error: `Note trop longue (${MAX_NOTE_LENGTH} caractères max)` }
  return {
    ok: true,
    data: {
      source,
      destination,
      permanent: raw.permanent !== false,
      enabled: raw.enabled !== false,
      note: note || null,
    },
  }
}

export async function redirectProjectSlug(oldSlug: string, newSlug: string) {
  if (oldSlug === newSlug) return
  const pairs = [
    [`/projects/${oldSlug}`, `/projects/${newSlug}`],
    [`/en/projects/${oldSlug}`, `/en/projects/${newSlug}`],
  ]
  await prisma.$transaction([
    prisma.redirect.deleteMany({ where: { source: { in: pairs.map(([, to]) => to) } } }),
    ...pairs.map(([source, destination]) =>
      prisma.redirect.upsert({
        where: { source },
        create: { source, destination, auto: true, note: `Slug du projet modifié (${oldSlug} → ${newSlug})` },
        update: { destination, enabled: true, permanent: true },
        select: { id: true },
      })
    ),
    ...pairs.map(([source, destination]) =>
      prisma.redirect.updateMany({ where: { destination: source }, data: { destination } })
    ),
  ])
  invalidateRedirectCache()
}

export function redirectErrorResponse(error: unknown, context: string) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return NextResponse.json({ success: false, error: 'Une redirection existe déjà pour cette source' }, { status: 409 })
    }
    if (error.code === 'P2025') {
      return NextResponse.json({ success: false, error: 'Redirection introuvable' }, { status: 404 })
    }
  }
  console.error(`${context}:`, error)
  return NextResponse.json({ success: false, error: 'Erreur serveur' }, { status: 500 })
}
