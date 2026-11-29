import 'server-only'
import { Ratelimit } from '@upstash/ratelimit'
import { Redis } from '@upstash/redis'

type Rule = { limit: number; windowSec: number }

export const RULES = {
  login: { limit: 5, windowSec: 15 * 60 },
  contact: { limit: 3, windowSec: 10 * 60 },
} satisfies Record<string, Rule>

type RuleName = keyof typeof RULES

const redisUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
const redis = redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null

const limiters = new Map<RuleName, Ratelimit>()
function upstash(name: RuleName) {
  if (!redis) return null
  let limiter = limiters.get(name)
  if (!limiter) {
    const { limit, windowSec } = RULES[name]
    limiter = new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(limit, `${windowSec} s`), prefix: `rl:${name}` })
    limiters.set(name, limiter)
  }
  return limiter
}

type Entry = { count: number; resetAt: number }
const buckets = new Map<string, Entry>()

function memoryEntry(key: string) {
  const entry = buckets.get(key)
  if (entry && Date.now() > entry.resetAt) {
    buckets.delete(key)
    return undefined
  }
  return entry
}

export function getClientIp(headers: Headers) {
  return headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('x-real-ip') || 'unknown'
}

export async function isRateLimited(name: RuleName, id: string) {
  const limiter = upstash(name)
  try {
    if (limiter) return (await limiter.getRemaining(id)).remaining <= 0
  } catch (error) {
    console.error('Upstash unavailable, using in-memory rate limit', error)
  }
  return (memoryEntry(`${name}:${id}`)?.count ?? 0) >= RULES[name].limit
}

export async function consume(name: RuleName, id: string) {
  const limiter = upstash(name)
  try {
    if (limiter) return (await limiter.limit(id)).success
  } catch (error) {
    console.error('Upstash unavailable, using in-memory rate limit', error)
  }
  const key = `${name}:${id}`
  const entry = memoryEntry(key)
  if (!entry) {
    buckets.set(key, { count: 1, resetAt: Date.now() + RULES[name].windowSec * 1000 })
  } else {
    entry.count++
  }
  if (buckets.size > 10_000) {
    const now = Date.now()
    for (const [k, v] of buckets) if (now > v.resetAt) buckets.delete(k)
  }
  return (buckets.get(key)?.count ?? 0) <= RULES[name].limit
}

export async function resetLimit(name: RuleName, id: string) {
  const limiter = upstash(name)
  try {
    if (limiter) await limiter.resetUsedTokens(id)
  } catch (error) {
    console.error('Upstash unavailable', error)
  }
  buckets.delete(`${name}:${id}`)
}
