'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { useI18n } from '@/i18n/client'

type Mode = 'default' | 'link' | 'view' | 'skill' | 'text' | 'select' | 'hidden'

const DOT_SIZE = 6
const INTERACTIVE = 'a, button, [role="button"], label, summary, select'
const TEXT = 'input, textarea, [contenteditable="true"]'

// Vrai si la souris survole réellement des lettres sélectionnables (pas le vide d'un bloc de texte).
function isOverSelectableText(x: number, y: number, el: Element) {
  if (getComputedStyle(el).userSelect === 'none') return false
  let node: Node | null = null
  let offset = 0
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
    caretRangeFromPoint?: (x: number, y: number) => Range | null
  }
  if (doc.caretPositionFromPoint) {
    const pos = doc.caretPositionFromPoint(x, y)
    node = pos?.offsetNode ?? null
    offset = pos?.offset ?? 0
  } else if (doc.caretRangeFromPoint) {
    const range = doc.caretRangeFromPoint(x, y)
    node = range?.startContainer ?? null
    offset = range?.startOffset ?? 0
  }
  if (!node || node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) return false
  const length = node.textContent.length
  const range = document.createRange()
  const start = Math.max(0, Math.min(offset, length - 1))
  range.setStart(node, start)
  range.setEnd(node, Math.min(start + 1, length))
  // Le caret tombe entre deux lettres : on teste la lettre d'après et celle d'avant.
  const hit = (r: DOMRect) => x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2
  if (hit(range.getBoundingClientRect())) return true
  if (start > 0) {
    range.setStart(node, start - 1)
    range.setEnd(node, start)
    return hit(range.getBoundingClientRect())
  }
  return false
}

export default function CustomCursor() {
  const { locale } = useI18n()
  const pathname = usePathname()
  const reevaluate = useRef<(() => void) | null>(null)
  const dotRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (!fine.matches || reduce.matches) return

    const dot = dotRef.current!
    const frame = frameRef.current!
    const label = labelRef.current!
    const root = document.documentElement
    root.classList.add('has-custom-cursor')
    root.dataset.cursorMode = 'default'

    const pos = { x: -100, y: -100 }
    const frameState = { x: -100, y: -100, w: 32, h: 32 }
    let target: { x: number; y: number; w: number; h: number } | null = null
    let mode: Mode = 'default'
    let raf = 0

    const setMode = (next: Mode) => {
      if (next === mode) return
      mode = next
      root.dataset.cursorMode = next
    }

    const FOLLOW = 13
    const SNAP = 20
    const RESIZE = 17
    const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt)
    let lastTick = 0

    const tick = (now: number) => {
      const dt = Math.min((now - lastTick) / 1000, 0.05)
      lastTick = now
      const goal = target ?? { x: pos.x, y: pos.y, w: mode === 'view' ? 88 : 32, h: mode === 'view' ? 88 : 32 }
      const k = ease(target ? SNAP : FOLLOW, dt)
      const kSize = ease(RESIZE, dt)
      frameState.x += (goal.x - frameState.x) * k
      frameState.y += (goal.y - frameState.y) * k
      frameState.w += (goal.w - frameState.w) * kSize
      frameState.h += (goal.h - frameState.h) * kSize

      const settled =
        Math.abs(goal.x - frameState.x) < 0.05 &&
        Math.abs(goal.y - frameState.y) < 0.05 &&
        Math.abs(goal.w - frameState.w) < 0.05 &&
        Math.abs(goal.h - frameState.h) < 0.05
      if (settled) Object.assign(frameState, goal)

      dot.style.translate = `${pos.x - DOT_SIZE / 2}px ${pos.y - DOT_SIZE / 2}px`
      frame.style.translate = `${frameState.x - frameState.w / 2}px ${frameState.y - frameState.h / 2}px`
      frame.style.width = `${frameState.w}px`
      frame.style.height = `${frameState.h}px`

      raf = settled ? 0 : requestAnimationFrame(tick)
    }
    const kick = () => {
      if (raf) return
      lastTick = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      pos.x = e.clientX
      pos.y = e.clientY
      root.classList.add('cursor-visible')

      const el = e.target as Element | null
      const skill = el?.closest?.('[data-cursor="skill"]') as HTMLElement | null
      const view = el?.closest?.('[data-cursor="view"]')
      if (skill) {
        const r = skill.getBoundingClientRect()
        target = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width + 10, h: r.height + 10 }
        setMode('skill')
      } else {
        target = null
        if (view) {
          label.textContent = locale === 'fr' ? 'VOIR →' : 'VIEW →'
          setMode('view')
        } else if (el?.closest?.(TEXT)) setMode('text')
        else if (el?.closest?.(INTERACTIVE)) setMode('link')
        else if (el && isOverSelectableText(e.clientX, e.clientY, el)) setMode('select')
        else setMode('default')
      }
      kick()
    }
    const onLeave = () => root.classList.remove('cursor-visible', 'cursor-down')
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') onLeave()
    }
    const onDown = () => root.classList.add('cursor-down')
    const onUp = () => root.classList.remove('cursor-down')
    const refresh = () => {
      const el = document.elementFromPoint(pos.x, pos.y)
      if (el) onMove({ clientX: pos.x, clientY: pos.y, target: el, pointerType: 'mouse' } as unknown as PointerEvent)
    }
    reevaluate.current = refresh
    const onScroll = () => {
      if (mode === 'skill' || mode === 'view') refresh()
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('scroll', onScroll, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    window.addEventListener('blur', onLeave)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('mouseleave', onLeave)
      window.removeEventListener('blur', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
      reevaluate.current = null
      root.classList.remove('has-custom-cursor', 'cursor-visible', 'cursor-down')
      delete root.dataset.cursorMode
    }
  }, [locale])

  useEffect(() => {
    const t = window.setTimeout(() => reevaluate.current?.(), 80)
    return () => window.clearTimeout(t)
  }, [pathname])

  return (
    <div aria-hidden="true" className="cc">
      <div ref={frameRef} className="cc-frame">
        <span ref={labelRef} className="cc-label" />
      </div>
      <div ref={dotRef} className="cc-dot" />
    </div>
  )
}
