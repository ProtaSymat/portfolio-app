import 'server-only'
import { Prisma } from '@prisma/client'
import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { categoryLabels, type ProjectCategoryKey } from '@/lib/site'

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export type ProjectInput = {
  title: string
  slug: string
  description: string | null
  techStack: string[]
  images: string[]
  thumbnail: string | null
  githubUrl: string | null
  liveUrl: string | null
  category: ProjectCategoryKey
  year: number | null
  highlight: boolean
}

type Result = { ok: true; data: ProjectInput } | { ok: false; error: string }

function isHttpUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

// Must match images.remotePatterns in next.config.ts (next/image refuses other hosts)
const ALLOWED_IMAGE_HOSTS = ['res.cloudinary.com']

function isAllowedImageUrl(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.includes(url.hostname)
  } catch {
    return false
  }
}

function toList(value: unknown, separator: RegExp): string[] {
  if (Array.isArray(value)) return value.map((v) => String(v).trim()).filter(Boolean)
  if (typeof value === 'string') return value.split(separator).map((v) => v.trim()).filter(Boolean)
  return []
}

function optionalUrl(value: unknown, field: string): { value: string | null } | { error: string } {
  if (value === undefined || value === null || value === '') return { value: null }
  if (typeof value !== 'string' || !isHttpUrl(value.trim())) {
    return { error: `${field} doit être une URL http(s) valide` }
  }
  return { value: value.trim() }
}

export function parseProjectInput(body: unknown): Result {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Corps de requête invalide' }
  const b = body as Record<string, unknown>

  const title = typeof b.title === 'string' ? b.title.trim() : ''
  if (!title || title.length > 120) return { ok: false, error: 'Le titre est requis (120 caractères max)' }

  const slug = typeof b.slug === 'string' ? b.slug.trim() : ''
  if (!SLUG_PATTERN.test(slug) || slug.length > 100) {
    return { ok: false, error: 'Slug invalide : minuscules, chiffres et tirets uniquement (ex. mon-projet)' }
  }

  const description = typeof b.description === 'string' && b.description.trim() ? b.description.trim() : null
  if (description && description.length > 10_000) return { ok: false, error: 'Description trop longue (10 000 max)' }

  const techStack = toList(b.techStack, /,/)
  if (techStack.length > 30 || techStack.some((t) => t.length > 40)) {
    return { ok: false, error: 'Tech stack : 30 éléments max, 40 caractères chacun' }
  }

  // One URL per line (Cloudinary URLs contain commas, e.g. w_800,c_fill)
  const images = toList(b.images, /\r?\n/)
  if (images.length > 20) return { ok: false, error: '20 images max' }
  const badImage = images.find((u) => !isAllowedImageUrl(u))
  if (badImage) {
    return { ok: false, error: `Image refusée (seules les URL https://res.cloudinary.com sont acceptées) : ${badImage.slice(0, 80)}` }
  }

  const thumbnail = optionalUrl(b.thumbnail, 'Thumbnail')
  if ('error' in thumbnail) return { ok: false, error: thumbnail.error }
  if (thumbnail.value && !isAllowedImageUrl(thumbnail.value)) {
    return { ok: false, error: 'Miniature refusée (seules les URL https://res.cloudinary.com sont acceptées)' }
  }
  const githubUrl = optionalUrl(b.githubUrl, 'GitHub')
  if ('error' in githubUrl) return { ok: false, error: githubUrl.error }
  const liveUrl = optionalUrl(b.liveUrl, 'Live demo')
  if ('error' in liveUrl) return { ok: false, error: liveUrl.error }

  const category = (b.category ?? 'personal') as string
  if (!(category in categoryLabels)) return { ok: false, error: 'Catégorie invalide' }

  let year: number | null = null
  if (b.year !== undefined && b.year !== null && b.year !== '') {
    year = Number(b.year)
    const max = new Date().getFullYear() + 1
    if (!Number.isInteger(year) || year < 1990 || year > max) {
      return { ok: false, error: `Année invalide (1990–${max})` }
    }
  }

  return {
    ok: true,
    data: {
      title,
      slug,
      description,
      techStack,
      images,
      thumbnail: thumbnail.value,
      githubUrl: githubUrl.value,
      liveUrl: liveUrl.value,
      category: category as ProjectCategoryKey,
      year,
      highlight: b.highlight === true,
    },
  }
}

export function parseId(raw: string) {
  return /^\d{1,9}$/.test(raw) ? Number(raw) : null
}

/** Maps Prisma errors to safe HTTP responses (never leaks internal messages). */
export function prismaErrorResponse(error: unknown, context: string) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      return NextResponse.json({ success: false, error: 'Ce slug est déjà utilisé' }, { status: 409 })
    }
    if (error.code === 'P2025') {
      return NextResponse.json({ success: false, error: 'Projet introuvable' }, { status: 404 })
    }
  }
  console.error(`${context}:`, error)
  return NextResponse.json({ success: false, error: 'Erreur serveur' }, { status: 500 })
}

/** Refreshes every cached public page (home, /projects, project pages, sitemap). */
export function revalidatePublicPages() {
  revalidatePath('/', 'layout')
}
