'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Image from 'next/image'
import { useI18n } from '@/i18n/client'

const MAX_PROGRESS = 2000
const UNLOCK_ROTATION = 720
const TOUCH_MULTIPLIER = 4
const KEY_STEPS: Record<string, number> = {
  ArrowDown: 250,
  PageDown: 600,
  ' ': 600,
  End: MAX_PROGRESS,
  ArrowUp: -250,
  PageUp: -600,
  Home: -MAX_PROGRESS,
}

export const UNLOCK_EVENT = 'logo-gate:unlock'

const noopSubscribe = () => () => {}

function shouldSkipGate() {
  return (
    window.location.hash !== '' ||
    window.location.search !== '' ||
    window.scrollY > 0 ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export default function LogoSpinner({ onUnlock }: { onUnlock?: () => void }) {
  const { dict } = useI18n()
  const skipGate = useSyncExternalStore(noopSubscribe, shouldSkipGate, () => false)
  const [gateDone, setGateDone] = useState(false)
  const unlocked = skipGate || gateDone
  const logoRef = useRef<HTMLDivElement>(null)

  // Une fois le verrou sauté (scroll restauré, ancre…), il reste ouvert même si shouldSkipGate change ensuite.
  if (skipGate && !gateDone) setGateDone(true)

  useEffect(() => {
    if (unlocked) onUnlock?.()
  }, [unlocked, onUnlock])

  useEffect(() => {
    if (unlocked) return
    const root = document.documentElement
    let progress = 0
    let done = false
    let touchY: number | null = null
    let timeout: number | undefined

    const apply = (delta: number) => {
      if (done) return
      progress = Math.min(Math.max(progress + delta, 0), MAX_PROGRESS)
      if (logoRef.current) {
        logoRef.current.style.transform = `rotate(${(progress / MAX_PROGRESS) * UNLOCK_ROTATION}deg)`
      }
      if (progress >= MAX_PROGRESS) {
        done = true
        timeout = window.setTimeout(() => setGateDone(true), 300)
      }
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      apply(e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY)
    }
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? null
    }
    const onTouchMove = (e: TouchEvent) => {
      if (touchY === null || e.touches.length > 1) return
      e.preventDefault()
      const y = e.touches[0].clientY
      apply((touchY - y) * TOUCH_MULTIPLIER)
      touchY = y
    }
    let autoFrame = 0
    const onUnlockRequest = (e: Event) => {
      e.preventDefault()
      if (autoFrame) return
      const step = () => {
        apply(90)
        autoFrame = done ? 0 : requestAnimationFrame(step)
      }
      autoFrame = requestAnimationFrame(step)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, button, [contenteditable="true"]')) return
      const step = KEY_STEPS[e.key]
      if (step === undefined) return
      e.preventDefault()
      apply(step)
    }

    root.style.overflow = 'hidden'
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener(UNLOCK_EVENT, onUnlockRequest)

    return () => {
      window.removeEventListener(UNLOCK_EVENT, onUnlockRequest)
      cancelAnimationFrame(autoFrame)
      root.style.overflow = ''
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(timeout)
    }
  }, [unlocked])

  useEffect(() => {
    const logo = logoRef.current
    if (!unlocked || !logo) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      logo.style.transform = ''
      return
    }
    let frame = 0
    const update = () => {
      frame = 0
      logo.style.transform = `rotate(${UNLOCK_ROTATION + window.scrollY * 0.5}deg)`
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [unlocked])

  return (
    <div className="flex md:flex-row flex-col justify-center items-center md:gap-20">
      <div
        ref={logoRef}
        className="w-50 h-50 flex items-center justify-center will-change-transform"
        style={{ transition: 'transform 0.1s ease-out' }}
      >
        <Image
          src="/logo.svg"
          alt={dict.home.logoAlt}
          width={200}
          height={200}
          loading="eager"
          fetchPriority="high"
          className="md:max-w-50 md:max-h-50 max-w-35 max-h-35 object-contain"
        />
      </div>

      <h1 className="md:text-7xl text-5xl font-black font-neue">
        Mathys
        <br />
        Girault
      </h1>
    </div>
  )
}
