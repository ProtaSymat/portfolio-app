import { NextResponse, type NextRequest } from 'next/server'

const DEFAULT_LOCALE = 'en'
const PREFIXED_LOCALES = ['fr']

export function proxy(request: NextRequest) {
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
