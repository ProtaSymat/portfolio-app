import 'server-only'

// Simple in-memory limiter (per server instance). Enough to slow down brute-force
// on a personal portfolio; use Upstash/Redis if you need a global limit.
type Entry = { count: number; resetAt: number }
const buckets = new Map<string, Entry>()

export function getClientIp(headers: Headers) {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip') ||
    'unknown'
  )
}

export function isRateLimited(key: string, max: number) {
  const entry = buckets.get(key)
  if (!entry) return false
  if (Date.now() > entry.resetAt) {
    buckets.delete(key)
    return false
  }
  return entry.count >= max
}

export function registerFailure(key: string, windowMs: number) {
  const now = Date.now()
  const entry = buckets.get(key)
  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
  } else {
    entry.count++
  }
  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) if (now > v.resetAt) buckets.delete(k)
  }
}

export function resetFailures(key: string) {
  buckets.delete(key)
}
