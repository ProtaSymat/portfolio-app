'use client'

import { useEffect, useRef } from 'react'

const MIN_THUMB = 48

export default function CustomScrollbar() {
  const rootRef = useRef<HTMLDivElement>(null)
  const thumbRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bar = rootRef.current
    const thumb = thumbRef.current
    if (!bar || !thumb) return
    const html = document.documentElement
    let frame = 0
    let thumbH = 0
    let maxScroll = 0
    let drag: { y: number; scroll: number } | null = null

    const isLocked = () => html.style.overflow === 'hidden' || document.body.style.overflow === 'hidden'

    const update = () => {
      frame = 0
      const vh = window.innerHeight
      const docH = html.scrollHeight
      maxScroll = Math.max(docH - vh, 0)
      const visible = maxScroll > 1 && !isLocked()
      bar.toggleAttribute('data-visible', visible)
      if (!visible) return
      thumbH = Math.max((vh / docH) * vh, MIN_THUMB)
      const top = (window.scrollY / maxScroll) * (vh - thumbH)
      thumb.style.height = `${thumbH}px`
      thumb.style.transform = `translate3d(0, ${top}px, 0)`
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    const toScroll = (pixels: number) => (pixels / Math.max(window.innerHeight - thumbH, 1)) * maxScroll

    const onThumbDown = (e: PointerEvent) => {
      if (e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      thumb.setPointerCapture(e.pointerId)
      drag = { y: e.clientY, scroll: window.scrollY }
      bar.setAttribute('data-dragging', '')
      html.classList.add('is-scrollbar-dragging')
    }

    const onThumbMove = (e: PointerEvent) => {
      if (!drag) return
      window.scrollTo({ top: drag.scroll + toScroll(e.clientY - drag.y), behavior: 'instant' })
    }

    const onThumbUp = (e: PointerEvent) => {
      if (!drag) return
      drag = null
      if (thumb.hasPointerCapture(e.pointerId)) thumb.releasePointerCapture(e.pointerId)
      bar.removeAttribute('data-dragging')
      html.classList.remove('is-scrollbar-dragging')
    }

    const onTrackDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.target === thumb) return
      e.preventDefault()
      window.scrollTo({ top: toScroll(e.clientY - thumbH / 2), behavior: 'smooth' })
    }

    const resizeObserver = new ResizeObserver(schedule)
    resizeObserver.observe(document.body)
    const lockObserver = new MutationObserver(schedule)
    lockObserver.observe(html, { attributes: true, attributeFilter: ['style'] })
    lockObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] })

    thumb.addEventListener('pointerdown', onThumbDown)
    thumb.addEventListener('pointermove', onThumbMove)
    thumb.addEventListener('pointerup', onThumbUp)
    thumb.addEventListener('pointercancel', onThumbUp)
    bar.addEventListener('pointerdown', onTrackDown)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    update()

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      lockObserver.disconnect()
      thumb.removeEventListener('pointerdown', onThumbDown)
      thumb.removeEventListener('pointermove', onThumbMove)
      thumb.removeEventListener('pointerup', onThumbUp)
      thumb.removeEventListener('pointercancel', onThumbUp)
      bar.removeEventListener('pointerdown', onTrackDown)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      html.classList.remove('is-scrollbar-dragging')
    }
  }, [])

  return (
    <div ref={rootRef} className="sb" aria-hidden="true">
      <div className="sb-track" />
      <div ref={thumbRef} className="sb-thumb" />
    </div>
  )
}
