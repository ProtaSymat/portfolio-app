'use client'

import { useCallback, useRef, useState } from 'react'
import { LazyMotion, MotionConfig, domAnimation, m } from 'framer-motion'

import Header from '@/components/Header'
import Footer from '@/components/Footer'
import ParisClock from '@/components/ParisClock'
import LogoSpinner, { UNLOCK_EVENT } from '@/components/LogoSpinner'
import MiniContactForm from '@/components/MiniContactForm'
import ProjectsSection from '@/components/ProjectsSection'
import PageTransition from '@/components/PageTransition'
import Skills from '@/components/Skills'
import CartoLines from '@/components/CartoLines'
import { useI18n } from '@/i18n/client'
import type { PublicSkillGroup } from '@/lib/skills'

type HighlightImage = { src: string; slug: string; title: string; alt: string }

export default function HomeClient({
  highlightImages,
  skillGroups,
}: {
  highlightImages: HighlightImage[]
  skillGroups: PublicSkillGroup[]
}) {
  const { dict } = useI18n()
  const [isUnlocked, setIsUnlocked] = useState(false)
  const contentRef = useRef<HTMLDivElement>(null)
  const scrollAfterUnlock = useRef(false)

  const scrollToContent = useCallback(() => {
    contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const handleUnlock = useCallback(() => {
    setIsUnlocked(true)
    if (scrollAfterUnlock.current) {
      scrollAfterUnlock.current = false
      requestAnimationFrame(scrollToContent)
    }
  }, [scrollToContent])

  const handleScrollButton = () => {
    // Le verrou du logo annule l'événement s'il est encore actif : il tourne, se débloque, puis on descend.
    scrollAfterUnlock.current = true
    const gateHandled = !window.dispatchEvent(new Event(UNLOCK_EVENT, { cancelable: true }))
    if (!gateHandled) {
      scrollAfterUnlock.current = false
      scrollToContent()
    }
  }

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <PageTransition>
          <Header isUnlocked={isUnlocked} />
          <main className="relative intro-reveal">
            <section
              aria-label={dict.home.intro}
              className="h-svh flex flex-col justify-center items-center relative overflow-hidden"
            >
              <div className="hidden md:block">
                <ParisClock />
              </div>
              <div className="z-10">
                <LogoSpinner onUnlock={handleUnlock} />
              </div>
              <button
                type="button"
                onClick={handleScrollButton}
                aria-label={dict.home.scrollDown}
                title={dict.home.scrollDown}
                className="group absolute bottom-6 left-1/2 -translate-x-1/2 p-4 cursor-pointer"
              >
                <span className="md:w-8 md:h-8 w-6 h-6 rounded-full border-2 border-primary flex items-center justify-center transition-transform duration-200 group-hover:scale-110 group-active:scale-95">
                  <span className="md:w-3 md:h-3 w-2 h-2 rounded-full bg-primary animate-scroll-dot" />
                </span>
              </button>
            </section>

            <div ref={contentRef} className="relative isolate bg-secondary">
              <CartoLines />
              <section aria-labelledby="about-title" className="lg:min-h-screen relative overflow-hidden">
                <div className="relative z-10 md:pt-14 pt-0">
                  <m.div
                    initial={{ opacity: 0, y: 50 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    viewport={{ once: true, amount: 0.3 }}
                    className="lg:mb-15"
                  >
                    <svg aria-hidden="true" className="w-full hidden lg:block" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320">
                      <path
                        fill="#212120"
                        d="M0,160L48,165.3C96,171,192,181,288,165.3C384,149,480,107,576,85.3C672,64,768,64,864,85.3C960,107,1056,149,1152,149.3C1248,149,1344,107,1392,85.3L1440,64L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z"
                      />
                    </svg>

                    <div className="bg-primary text-white px-8 md:px-16 py-20 relative overflow-hidden lg:-mt-35">
                      <div className="relative z-10">
                        <m.h2
                          id="about-title"
                          initial={{ opacity: 0, x: -50 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.8, delay: 0.2 }}
                          className="text-4xl md:text-6xl lg:text-7xl mb-8 font-neue-semibold"
                        >
                          {dict.home.hello}
                          <br />
                          <span className="font-neue">{dict.home.role}</span>
                        </m.h2>

                        <m.p
                          initial={{ opacity: 0, x: -50 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.8, delay: 0.4 }}
                          className="text-xl md:text-2xl mb-6 font-neue"
                        >
                          {dict.home.based}
                        </m.p>

                        <m.p
                          initial={{ opacity: 0, x: -50 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          viewport={{ once: true }}
                          transition={{ duration: 0.8, delay: 0.6 }}
                          className="text-lg max-w-4xl font-neue"
                        >
                          {dict.home.pitch}
                        </m.p>
                      </div>
                    </div>
                    <svg aria-hidden="true" className="w-full hidden lg:block lg:-mt-25" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320">
                      <path
                        fill="#212120"
                        d="M0,192L48,192C96,192,192,192,288,197.3C384,203,480,213,576,202.7C672,192,768,160,864,138.7C960,117,1056,107,1152,101.3C1248,96,1344,96,1392,96L1440,96L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z"
                      />
                    </svg>
                  </m.div>
                </div>
              </section>

              <ProjectsSection images={highlightImages} />
              <Skills groups={skillGroups} />
              <section className="lg:py-20 min-[1440px]:pb-36 py-15 scroll-mt-16" id="contact" aria-label={dict.contact.section}>
                <MiniContactForm />
              </section>
            </div>
          </main>
          <Footer />
        </PageTransition>
      </MotionConfig>
    </LazyMotion>
  )
}
