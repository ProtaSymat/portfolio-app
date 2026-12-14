export type RedirectRule = {
  id: number
  source: string
  destination: string
  permanent: boolean
  enabled: boolean
}

export const MAX_PATH_LENGTH = 300
export const MAX_NOTE_LENGTH = 200
export const MAX_HOPS = 10

const RESERVED_PREFIXES = ['/api', '/admin', '/_next', '/_vercel', '/monitoring']
const PROTECTED_SOURCES = ['/', '/en', '/fr']

export const isExternal = (value: string) => /^https?:\/\//i.test(value)
export const isWildcard = (value: string) => value.endsWith('/*')

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

function cleanPath(raw: string) {
  let value = raw.trim()
  if (isExternal(value)) {
    try {
      value = new URL(value).pathname
    } catch {
      return ''
    }
  }
  value = safeDecode(value.split(/[?#]/)[0])
  if (!value.startsWith('/')) value = `/${value}`
  value = value.replace(/\/{2,}/g, '/')
  if (value.length > 1) value = value.replace(/\/+$/, '')
  return value || '/'
}

export function normalizeSource(raw: string) {
  return cleanPath(raw).toLowerCase()
}

export function splitSuffix(value: string): [string, string] {
  const index = value.search(/[?#]/)
  return index === -1 ? [value, ''] : [value.slice(0, index), value.slice(index)]
}

export function normalizeDestination(raw: string) {
  const value = raw.trim()
  if (isExternal(value)) return value
  const [path, suffix] = splitSuffix(value)
  return `${cleanPath(path)}${suffix}`
}

const hasPrefix = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`)

export function sourceError(source: string) {
  if (!source || source === '/') return 'La source doit être un chemin, par exemple /ancien-projet'
  if (source.length > MAX_PATH_LENGTH) return `Source trop longue (${MAX_PATH_LENGTH} caractères max)`
  const base = isWildcard(source) ? source.slice(0, -2) || '/' : source
  if (base.includes('*')) return 'Le joker * n’est autorisé qu’à la fin, sous la forme /dossier/*'
  if (PROTECTED_SOURCES.includes(base)) return 'La page d’accueil ne peut pas être redirigée'
  if (RESERVED_PREFIXES.some((p) => hasPrefix(base, p))) return 'Les chemins /api, /admin et internes à Next.js ne peuvent pas être redirigés'
  const last = base.split('/').pop() ?? ''
  if (last.includes('.')) return 'Les fichiers (.pdf, .png…) ne passent pas par les redirections'
  return null
}

export function destinationError(destination: string, source: string) {
  if (!destination) return 'Indique une destination'
  if (destination.length > MAX_PATH_LENGTH) return `Destination trop longue (${MAX_PATH_LENGTH} caractères max)`
  if (isExternal(destination)) {
    try {
      new URL(destination)
    } catch {
      return 'URL de destination invalide'
    }
    if (destination.includes('*')) return 'Le joker * n’est pas autorisé dans une URL externe'
    return null
  }
  if (!destination.startsWith('/')) return 'La destination doit commencer par / ou par https://'
  const [path] = splitSuffix(destination)
  const base = isWildcard(path) ? path.slice(0, -2) : path
  if (base.includes('*')) return 'Le joker * n’est autorisé qu’à la fin, sous la forme /dossier/*'
  if (isWildcard(path) && !isWildcard(source)) return 'Une destination en /* demande une source en /*'
  if (path.toLowerCase() === source) return 'La source et la destination sont identiques'
  return null
}

export type RuleMatch<R extends RedirectRule> = { rule: R; target: string }

export function matchRule<R extends RedirectRule>(rules: R[], rawPath: string): RuleMatch<R> | null {
  const original = cleanPath(rawPath)
  const path = original.toLowerCase()
  const exact = rules.find((r) => r.enabled && r.source === path)
  if (exact) return { rule: exact, target: exact.destination }

  let best: { rule: R; base: string } | null = null
  for (const rule of rules) {
    if (!rule.enabled || !isWildcard(rule.source)) continue
    const base = rule.source.slice(0, -2)
    if (!hasPrefix(path, base)) continue
    if (!best || base.length > best.base.length) best = { rule, base }
  }
  if (!best) return null

  const rest = original.slice(best.base.length)
  const [destPath, suffix] = splitSuffix(best.rule.destination)
  if (!isWildcard(destPath)) return { rule: best.rule, target: best.rule.destination }
  return { rule: best.rule, target: `${`${destPath.slice(0, -2)}${rest}` || '/'}${suffix}` }
}

export type TraceStep<R extends RedirectRule> = { from: string; to: string; rule: R }
export type Trace<R extends RedirectRule> = {
  steps: TraceStep<R>[]
  final: string
  outcome: 'none' | 'ok' | 'loop' | 'too-long'
}

export function traceRedirects<R extends RedirectRule>(rules: R[], rawPath: string): Trace<R> {
  const steps: TraceStep<R>[] = []
  const seen = new Set<string>()
  let current = cleanPath(rawPath)
  while (true) {
    const key = current.toLowerCase()
    if (seen.has(key)) return { steps, final: current, outcome: 'loop' }
    seen.add(key)
    if (isExternal(current)) break
    const match = matchRule(rules, current)
    if (!match) break
    if (steps.length >= MAX_HOPS) return { steps, final: current, outcome: 'too-long' }
    steps.push({ from: current, to: match.target, rule: match.rule })
    current = isExternal(match.target) ? match.target : cleanPath(splitSuffix(match.target)[0])
  }
  return { steps, final: current, outcome: steps.length === 0 ? 'none' : 'ok' }
}
