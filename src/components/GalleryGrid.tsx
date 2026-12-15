'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useI18n } from '@/i18n/client'

type GalleryImage = { src: string; alt: string }

function Lightbox({
  images,
  initialIndex,
  title,
  onClose,
}: {
  images: GalleryImage[]
  initialIndex: number
  title: string
  onClose: () => void
}) {
  const { dict } = useI18n()
  const [current, setCurrent] = useState(initialIndex)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const touchStartX = useRef<number | null>(null)

  const prev = useCallback(() => setCurrent((i) => (i - 1 + images.length) % images.length), [images.length])
  const next = useCallback(() => setCurrent((i) => (i + 1) % images.length), [images.length])

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') prev()
      else if (e.key === 'ArrowRight') next()
      else if (e.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button')
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose, prev, next])

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const root = document.documentElement
    root.style.overflow = 'hidden'
    closeRef.current?.focus()
    return () => {
      root.style.overflow = ''
      previouslyFocused?.focus()
    }
  }, [])

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
  }
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return
    const diff = touchStartX.current - e.changedTouches[0].clientX
    if (Math.abs(diff) > 50) {
      if (diff > 0) next()
      else prev()
    }
    touchStartX.current = null
  }

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — ${dict.gallery.of(current + 1, images.length)}`}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 backdrop-blur-sm overscroll-contain"
      onClick={onClose}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <button
        ref={closeRef}
        className="absolute top-4 right-4 md:top-5 md:right-6 text-white text-2xl md:text-3xl font-black hover:text-red-400 transition-colors z-10 w-11 h-11 flex items-center justify-center"
        onClick={onClose}
        aria-label={dict.gallery.close}
      >
        ✕
      </button>

      <span className="absolute top-4 left-4 md:top-5 md:left-6 text-white/60 text-xs md:text-sm uppercase tracking-widest font-semibold">
        {current + 1} / {images.length}
      </span>

      {images.length > 1 && (
        <button
          className="hidden md:flex absolute left-4 md:left-8 w-12 h-12 items-center justify-center text-white/70 hover:text-white text-5xl font-black transition-colors z-10 select-none"
          onClick={(e) => {
            e.stopPropagation()
            prev()
          }}
          aria-label={dict.gallery.previous}
        >
          ‹
        </button>
      )}

      <div
        className="relative w-full h-[75svh] md:h-[85vh] mx-4 md:mx-20 max-w-5xl"
        onClick={(e) => e.stopPropagation()}
      >
        <Image
          key={current}
          src={images[current].src}
          alt={images[current].alt}
          fill
          sizes="(min-width: 1024px) 1024px, 100vw"
          quality={85}
          className="object-contain animate-fade-in"
        />
      </div>

      {images.length > 1 && (
        <button
          className="hidden md:flex absolute right-4 md:right-8 w-12 h-12 items-center justify-center text-white/70 hover:text-white text-5xl font-black transition-colors z-10 select-none"
          onClick={(e) => {
            e.stopPropagation()
            next()
          }}
          aria-label={dict.gallery.next}
        >
          ›
        </button>
      )}

      {images.length > 1 && (
        <p className="md:hidden absolute bottom-16 left-0 right-0 text-center text-white/40 text-xs uppercase tracking-widest">
          ← swipe →
        </p>
      )}

      {images.length > 1 && (
        <div className="absolute bottom-4 left-0 right-0 flex justify-start md:justify-center gap-2 px-4 overflow-x-auto scrollbar-none">
          {images.map((img, i) => (
            <button
              key={img.src}
              onClick={(e) => {
                e.stopPropagation()
                setCurrent(i)
              }}
              aria-label={dict.gallery.show(i + 1)}
              aria-current={i === current}
              className={`relative flex-shrink-0 w-10 h-10 md:w-12 md:h-12  overflow-hidden border-2 transition-all ${
                i === current ? 'border-white opacity-100 scale-110' : 'border-transparent opacity-40 hover:opacity-70'
              }`}
            >
              <Image src={img.src} alt="" fill sizes="48px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function GalleryGrid({ images, title }: { images: GalleryImage[]; title: string }) {
  const { dict } = useI18n()
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const close = useCallback(() => setLightboxIndex(null), [])

  return (
    <>
      <ul
        className={`grid grid-cols-1 gap-4 md:gap-6 ${
          images.length === 1 ? 'max-w-3xl' : images.length % 3 === 0 || images.length > 4 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2'
        }`}
      >
        {images.map((img, i) => (
          <li key={img.src}>
            <button
              type="button"
              onClick={() => setLightboxIndex(i)}
              className="group relative block w-full aspect-[4/3] overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label={dict.gallery.enlarge(img.alt)}
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                loading={i === 0 ? 'eager' : 'lazy'}
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-primary/0 group-hover:bg-primary/20 transition-colors duration-300 flex items-center justify-center"
              >
                <span className="text-white text-2xl md:text-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 drop-shadow-lg">
                  🔍
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      {lightboxIndex !== null && (
        <Lightbox images={images} initialIndex={lightboxIndex} title={title} onClose={close} />
      )}
    </>
  )
}
