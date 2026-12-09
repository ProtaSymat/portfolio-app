'use client'
import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import type { PublicSkillGroup } from '@/lib/skills'
import { useMediaQuery } from '@/lib/use-media-query'
import { useI18n } from '@/i18n/client'

export type SkillHoverDetail = { skill: string | null; learning: boolean; x: number; y: number }
function emitSkillHover(detail: SkillHoverDetail) {
  window.dispatchEvent(new CustomEvent<SkillHoverDetail>('skill-hover', { detail }))
}

const SkillsHead = dynamic(() => import('./SkillsHead'), { ssr: false })

export default function Skills({ groups }: { groups: PublicSkillGroup[] }) {
  const { dict } = useI18n()
  const sectionRef = useRef<HTMLElement>(null)
  const isMd = useMediaQuery('(min-width: 768px)')
  const [isNear, setIsNear] = useState(false)

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: '400px 0px' }
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" className="lg:block hidden">
        <path fill="#212120" d="M0,64L60,96C120,128,240,192,360,197.3C480,203,600,149,720,144C840,139,960,181,1080,213.3C1200,245,1320,267,1380,277.3L1440,288L1440,320L1380,320C1320,320,1200,320,1080,320C960,320,840,320,720,320C600,320,480,320,360,320C240,320,120,320,60,320L0,320Z" />
      </svg>

      <section
        ref={sectionRef}
        aria-labelledby="skills-title"
        className="relative w-full bg-primary lg:-mt-2 px-6 py-20 lg:py-10"
      >
        <h2 id="skills-title" className="sr-only">
          {dict.skills.title}
        </h2>
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center md:gap-12">
          <div className="hidden md:flex w-full md:w-1/2 justify-center items-center h-[600px]">
            {isMd && isNear && <SkillsHead />}
          </div>

          <div className="w-full md:w-1/2 flex flex-col gap-10">
            {groups.map((group) => (
              <div key={group.name}>
                <h3 className="text-secondary font-akira text-xl mb-4 italic">{group.name}</h3>
                <ul className="flex flex-wrap gap-2">
                  {group.skills.map((skill) => (
                    <li
                      key={skill.key}
                      title={skill.learning ? dict.skills.learning : undefined}
                      data-cursor="skill"
                      data-cursor-label={skill.name}
                      onMouseEnter={(e) => {
                        const r = e.currentTarget.getBoundingClientRect()
                        emitSkillHover({ skill: skill.key, learning: skill.learning, x: r.left + r.width / 2, y: r.top + r.height / 2 })
                      }}
                      onMouseLeave={() => emitSkillHover({ skill: null, learning: false, x: 0, y: 0 })}
                      className="px-3 py-1 border border-secondary text-secondary text-xs font-semibold uppercase tracking-widest hover:bg-secondary hover:text-primary transition-colors duration-200 cursor-default"
                    >
                      {skill.name}
                      {skill.learning && (
                        <>
                          <span aria-hidden="true">*</span>
                          <span className="sr-only"> ({dict.skills.learning})</span>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {groups.some((g) => g.skills.some((s) => s.learning)) && (
              <p className="text-secondary/60 text-xs font-neue">* {dict.skills.learning}</p>
            )}
          </div>
        </div>
      </section>

      <svg aria-hidden="true" className="w-full hidden lg:block lg:-mt-25" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320">
        <path fill="#212120" d="M0,192L48,192C96,192,192,192,288,197.3C384,203,480,213,576,202.7C672,192,768,160,864,138.7C960,117,1056,107,1152,101.3C1248,96,1344,96,1392,96L1440,96L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z" />
      </svg>
    </>
  )
}
