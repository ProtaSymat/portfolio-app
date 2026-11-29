'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { useI18n } from '@/i18n/client'

const PERIOD = 26
const CARD = { desktop: { w: 220, h: 165 }, mobile: { w: 120, h: 90 } }
const TILT = -8 * (Math.PI / 180)
const BORDER = 1.5

interface Props {
  images: { src: string; slug: string; title: string; alt: string }[]
}

export default function ProjectsSection({ images }: Props) {
  const { dict, href } = useI18n()
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([])
  const copyRefs = useRef<(HTMLSpanElement | null)[]>([])
  const items = images.slice(0, 3)

  useEffect(() => {
    const stage = stageRef.current
    const section = sectionRef.current
    if (!stage || !section) return
    const cards = cardRefs.current.filter(Boolean) as HTMLAnchorElement[]
    if (cards.length === 0) return

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let active = false
    let hovered = false
    let timeScale = 1
    let elapsed = 0
    let last = 0
    let frame = 0

    const geometry = { ax: 480, ay: 520, w: CARD.desktop.w, h: CARD.desktop.h }
    const measure = () => {
      const desktop = window.innerWidth >= 1024
      const card = desktop ? CARD.desktop : CARD.mobile
      const half = section.clientWidth / 2
      geometry.w = card.w
      geometry.h = card.h
      geometry.ax = Math.max(80, Math.min(desktop ? 520 : 260, half - card.w * 0.6 - 16))
      geometry.ay = desktop ? 560 : 300
      cards.forEach((c) => {
        c.style.width = `${card.w}px`
        c.style.height = `${card.h}px`
      })
    }

    const place = () => {
      const title = titleRef.current
      const W = title?.offsetWidth ?? 400
      const H = title?.offsetHeight ?? 200

      cards.forEach((card, i) => {
        const angle = ((elapsed / PERIOD + i / cards.length) % 1) * Math.PI * 2
        const s = 1 / (1 + Math.sin(angle) ** 2)
        const px = geometry.ax * Math.cos(angle) * s
        const py = geometry.ay * Math.sin(angle) * Math.cos(angle) * s
        const x = px * Math.cos(TILT) - py * Math.sin(TILT)
        const y = px * Math.sin(TILT) + py * Math.cos(TILT)
        const depth = Math.sin(angle)
        const front = depth > 0
        const d = (depth + 1) / 2

        const scale = 0.74 + d * 0.34
        const rotate = Math.cos(angle) * 4
        card.style.transform = `translate3d(${x - geometry.w / 2}px, ${y - geometry.h / 2}px, 0) scale(${scale}) rotate(${rotate}deg)`
        card.style.zIndex = front ? '20' : '1'
        card.style.setProperty('--shadow', String(Math.max(0, depth) * 0.6))
        card.style.setProperty('--veil', String(Math.max(0, -depth) * 0.5))

        const copy = copyRefs.current[i]
        if (copy) {
          const cx = W / 2 + x
          const cy = H / 2 + y
          copy.style.width = `${W}px`
          copy.style.height = `${H}px`
          copy.style.transformOrigin = `${cx}px ${cy}px`
          copy.style.transform = `translate(${geometry.w / 2 - BORDER - cx}px, ${geometry.h / 2 - BORDER - cy}px) rotate(${-rotate}deg) scale(${1 / scale})`
          copy.style.opacity = front ? '1' : '0'
        }
      })
    }

    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0
      last = now
      timeScale += ((hovered ? 0.12 : 1) - timeScale) * (1 - Math.exp(-6 * dt))
      elapsed += dt * timeScale
      place()
      frame = active ? requestAnimationFrame(tick) : 0
    }

    const start = () => {
      if (frame || reduceMotion) return
      last = 0
      frame = requestAnimationFrame(tick)
    }

    measure()
    place()

    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting
      if (active) start()
    })
    observer.observe(section)

    const onResize = () => {
      measure()
      place()
    }
    window.addEventListener('resize', onResize)

    const enter = () => (hovered = true)
    const leave = () => (hovered = false)
    cards.forEach((c) => {
      c.addEventListener('pointerenter', enter)
      c.addEventListener('pointerleave', leave)
      c.addEventListener('focus', enter)
      c.addEventListener('blur', leave)
    })

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener('resize', onResize)
      cards.forEach((c) => {
        c.removeEventListener('pointerenter', enter)
        c.removeEventListener('pointerleave', leave)
        c.removeEventListener('focus', enter)
        c.removeEventListener('blur', leave)
      })
    }
  }, [items.length])

  const titleStyle = { fontSize: 'clamp(48px, 8vw, 96px)', margin: 0, letterSpacing: '-2px', lineHeight: 1.1 }

  return (
    <section
      ref={sectionRef}
      id="projects-section"
      aria-labelledby="projects-title"
      className="lg:min-h-screen py-40 lg:py-0 flex items-center justify-center relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-6 text-center">
        <motion.div
          ref={stageRef}
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative inline-block"
        >
          <h2
            id="projects-title"
            ref={titleRef}
            className="font-akira text-primary font-black text-center select-none relative z-10"
            style={titleStyle}
          >
            <Link href={href('/projects')}>
              {dict.home.myProjects[0]}
              <br />
              {dict.home.myProjects[1]}
            </Link>
          </h2>

          {items.map((img, i) => (
            <Link
              key={img.slug}
              ref={(el) => {
                cardRefs.current[i] = el
              }}
              href={href(`/projects/${img.slug}`)}
              aria-label={dict.home.seeProject(img.title)}
              data-cursor="view"
              className="orbit-card"
              style={{ width: CARD.desktop.w, height: CARD.desktop.h }}
            >
              <span className="orbit-card__shadow" aria-hidden="true" />
              <span className="orbit-card__frame">
                <Image src={img.src} alt={img.alt} fill sizes="(min-width: 1024px) 240px, 130px" className="object-cover" />
                <span className="orbit-card__veil" aria-hidden="true" />
                <span
                  ref={(el) => {
                    copyRefs.current[i] = el
                  }}
                  aria-hidden="true"
                  className="orbit-card__title font-akira font-black select-none"
                  style={titleStyle}
                >
                  {dict.home.myProjects[0]}
                  <br />
                  {dict.home.myProjects[1]}
                </span>
              </span>
            </Link>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
