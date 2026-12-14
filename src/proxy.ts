import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server'
import { findRedirect, recordRedirectHit } from '@/lib/redirects'
import { isExternal } from '@/lib/redirect-rules'

const DEFAULT_LOCALE = 'fr'
const PREFIXED_LOCALES = ['en']

async function customRedirect(request: NextRequest, event: NextFetchEvent) {
  try {
    const match = await findRedirect(request.nextUrl.pathname)
    if (!match) return null
    event.waitUntil(recordRedirectHit(match.rule.id))
    const url = isExternal(match.target) ? new URL(match.target) : new URL(match.target, request.nextUrl.origin)
    if (!url.search && request.nextUrl.search) url.search = request.nextUrl.search
    return NextResponse.redirect(url, match.rule.permanent ? 308 : 307)
  } catch (error) {
    console.error('Redirect lookup failed', error)
    return null
  }
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const redirect = await customRedirect(request, event)
  if (redirect) return redirect

  const { pathname, search } = request.nextUrl

  if (PREFIXED_LOCALES.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) {
    return NextResponse.next()
  }

  if (pathname === `/${DEFAULT_LOCALE}` || pathname.startsWith(`/${DEFAULT_LOCALE}/`)) {
    const url = request.nextUrl.clone()
    url.pathname = pathname.slice(DEFAULT_LOCALE.length + 1) || '/'
    return NextResponse.redirect(url, 308)
  }

  const url = request.nextUrl.clone()
  url.pathname = `/${DEFAULT_LOCALE}${pathname === '/' ? '' : pathname}`
  url.search = search
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: ['/((?!api|admin|_next|_vercel|monitoring|sitemap.xml|robots.txt|manifest.webmanifest|icon|apple-icon|.*\\..*).*)'],
}
