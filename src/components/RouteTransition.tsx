'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'

type State = 'idle' | 'cover' | 'reveal'

const COVER_MS = 560
const REVEAL_MS = 1300
const FALLBACK_MS = 12000
const PENDING_KEY = 'rt-pending'
const triangles = ['top', 'bottom', 'left', 'right'] as const

export default function RouteTransition() {
  const router = useRouter()
  const pathname = usePathname()
  const [state, setState] = useState<State>('idle')
  const rootRef = useRef<HTMLDivElement>(null)
  const stateRef = useRef(state)
  const lastPathname = useRef(pathname)
  const timers = useRef<number[]>([])

  useEffect(() => {
    stateRef.current = state
  }, [state])

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms))
  }

  const reveal = () => {
    window.sessionStorage.removeItem(PENDING_KEY)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        setState('reveal')
        later(() => setState('idle'), REVEAL_MS)
      })
    )
  }

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      if (reduceMotion.matches || stateRef.current !== 'idle') return
      const anchor = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return

      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      if (/^\/(admin|api)(\/|$)/.test(url.pathname)) return
      if (url.pathname === window.location.pathname && url.search === window.location.search) return

      e.preventDefault()
      const target = url.pathname + url.search + url.hash
      router.prefetch(target)
      document.documentElement.dataset.navigated = 'true'
      window.sessionStorage.setItem(PENDING_KEY, '1')
      setState('cover')
      later(() => router.push(target), COVER_MS)
      later(() => {
        if (stateRef.current === 'cover') reveal()
      }, COVER_MS + FALLBACK_MS)
    }

    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router])

  useEffect(() => {
    if (pathname === lastPathname.current && stateRef.current !== 'cover') return
    lastPathname.current = pathname
    if (stateRef.current === 'cover') reveal()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!window.sessionStorage.getItem(PENDING_KEY)) return
    rootRef.current?.setAttribute('data-state', 'cover-instant')
    stateRef.current = 'cover'
    reveal()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((t) => window.clearTimeout(t))
  }, [])

  return (
    <div ref={rootRef} aria-hidden="true" className="rt" data-state={state}>
      {triangles.map((id) => (
        <div key={id} className={`rt-tri rt-tri--${id}`} />
      ))}
    </div>
  )
}
