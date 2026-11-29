'use client'
import { useEffect, useRef, type RefObject } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { useMediaQuery } from '@/lib/use-media-query'

type Config = { taille: number; vitesse: number; amplitudeX: number; amplitudeY: number; inclinaison: number }

interface FloatingImageProps extends Config {
  src: string
  slug: string
  title: string
  textRef: RefObject<HTMLHeadingElement | null>
  activeRef: RefObject<boolean>
  index: number
}

function FloatingImage({
  src, slug, title, taille, vitesse, amplitudeX, amplitudeY, inclinaison, textRef, activeRef, index,
}: FloatingImageProps) {
  const linkRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const el = linkRef.current
    if (!el) return
    const theta = inclinaison * (Math.PI / 180)
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let frame = 0
    let elapsed = index * 0.37 * vitesse // phase offset so images never stack
    let last: number | null = null
    let wasBehind: boolean | null = null

    const place = (t: number) => {
      const angle = t * Math.PI * 2
      const scale = 1 / (1 + Math.sin(angle) ** 2)
      const xBrut = amplitudeX * Math.cos(angle) * scale
      const yBrut = amplitudeY * Math.sin(angle) * Math.cos(angle) * scale
      const x = xBrut * Math.cos(theta) - yBrut * Math.sin(theta)
      const y = xBrut * Math.sin(theta) + yBrut * Math.cos(theta)

      const textHalfWidth = textRef.current ? textRef.current.offsetWidth / 2 : 200
      const isBehind = Math.floor(t) % 2 === 0 && Math.hypot(x, y) < textHalfWidth

      el.style.transform = `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), 0)`
      if (isBehind !== wasBehind) {
        // Only touch z-index / shadow when it changes (avoids a repaint every frame)
        el.style.zIndex = isBehind ? '4' : '15'
        el.style.boxShadow = isBehind ? 'none' : '0 8px 32px rgba(0,0,0,0.3)'
        wasBehind = isBehind
      }
    }

    if (reduceMotion) {
      place(elapsed / vitesse + 0.1)
      return
    }

    const tick = (timestamp: number) => {
      if (last !== null && activeRef.current) elapsed += timestamp - last
      last = timestamp
      if (activeRef.current) place(elapsed / vitesse)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [amplitudeX, amplitudeY, vitesse, inclinaison, taille, index, textRef, activeRef])

  return (
    <Link
      ref={linkRef}
      href={`/projects/${slug}`}
      aria-label={`See project: ${title}`}
      className="absolute top-1/2 left-1/2 overflow-hidden will-change-transform focus-visible:outline-4"
      style={{ width: taille, height: taille, transform: 'translate(-50%, -50%)' }}
    >
      <Image src={src} alt={title} fill sizes={`${taille}px`} className="object-cover" />
    </Link>
  )
}

const configsDesktop: Config[] = [
  { taille: 220, vitesse: 32000, amplitudeX: 500, amplitudeY: 450, inclinaison: 0 },
  { taille: 180, vitesse: 21000, amplitudeX: 420, amplitudeY: 380, inclinaison: 30 },
  { taille: 160, vitesse: 44000, amplitudeX: 460, amplitudeY: 410, inclinaison: -42 },
]

// Kept inside a ~375px wide screen (half width ≈ 187px minus half the image)
const configsMobile: Config[] = [
  { taille: 100, vitesse: 32000, amplitudeX: 125, amplitudeY: 170, inclinaison: 0 },
  { taille: 85, vitesse: 21000, amplitudeX: 120, amplitudeY: 150, inclinaison: 30 },
  { taille: 75, vitesse: 44000, amplitudeX: 130, amplitudeY: 160, inclinaison: -42 },
]

interface Props {
  images: { src: string; slug: string; title: string }[]
}

export default function ProjectsSection({ images }: Props) {
  const textRef = useRef<HTMLHeadingElement>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const activeRef = useRef(false)
  const isLg = useMediaQuery('(min-width: 1024px)', true)
  const configs = isLg ? configsDesktop : configsMobile

  // Pause the animation loops while the section is off-screen
  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const observer = new IntersectionObserver(([entry]) => {
      activeRef.current = entry.isIntersecting
    })
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return (
    <section
      ref={sectionRef}
      id="projects-section"
      aria-labelledby="projects-title"
      className="lg:min-h-screen py-30 lg:py-0 flex items-center justify-center relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative inline-block"
        >
          <h2
            id="projects-title"
            ref={textRef}
            className="font-akira text-primary font-black text-center select-none relative z-[5]"
            style={{ fontSize: 'clamp(48px, 8vw, 96px)', margin: 0, letterSpacing: '-2px', lineHeight: 1.1 }}
          >
            <Link href="/projects">
              My
              <br />
              Projects
            </Link>
          </h2>

          {images.slice(0, 3).map((img, i) => (
            <FloatingImage
              key={img.slug}
              {...img}
              {...configs[i]}
              index={i}
              textRef={textRef}
              activeRef={activeRef}
            />
          ))}
        </motion.div>
      </div>
    </section>
  )
}
