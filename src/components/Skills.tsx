'use client'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import type { PublicSkill, PublicSkillGroup } from '@/lib/skills'
import { useMediaQuery, useReducedMotion } from '@/lib/use-media-query'
import { useI18n } from '@/i18n/client'

export type SkillHoverDetail = { skill: string | null; learning: boolean; x: number; y: number }
function emitSkillHover(detail: SkillHoverDetail) {
  window.dispatchEvent(new CustomEvent<SkillHoverDetail>('skill-hover', { detail }))
}
const clearSkillHover = () => emitSkillHover({ skill: null, learning: false, x: 0, y: 0 })

const SkillsHead = dynamic(() => import('./SkillsHead'), { ssr: false })

// Écart au centre, proportionnel à la largeur d'écran : chaque étiquette est décalée différemment
// pour un rendu « habillage de carte », pas une colonne. Valeurs en px pour un écran de 1440 px.
const HEAD_GAP = { min: 190, vw: 20.5, max: 320 }
const STAGGER = [30, 105, 0, 75, 125, 15, 90, 45, 115, 5, 60].map((v) => v * 1.6)
const ROW_HEIGHT = 50
const STAGE_PAD = 36
// Buste : canevas de hauteur fixe centré dans la scène, caméra rapprochée pour le grossir.
const HEAD_BOX = 660
const HEAD_DISTANCE = 5
const MIN_STAGE = HEAD_BOX
// Ellipse approximative du buste : les traits partent de son contour. HEAD_DY = décalage du centre du buste.
const HEAD_RX = 95
const HEAD_RY = 150
const HEAD_DY = -25
// Flottement des étiquettes : amplitude en px, vitesses en rad/s (une boucle toutes les 12 à 20 s environ).
const DRIFT_X = 9
const DRIFT_Y = 7
// Durée de la sortie avant d'afficher l'onglet suivant (doit couvrir l'animation skill-out en cascade).
const LEAVE_MS = 520

function Typewriter({ text }: { text: string }) {
  const reduceMotion = useReducedMotion()
  const [count, setCount] = useState(0)
  const done = reduceMotion || count >= text.length

  useEffect(() => {
    if (reduceMotion) return
    const id = window.setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          window.clearInterval(id)
          return c
        }
        return c + 2
      })
    }, 28)
    return () => window.clearInterval(id)
  }, [text, reduceMotion])

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {done ? text : text.slice(0, count)}
        <span className={`skill-caret${done ? ' skill-caret--done' : ''}`}>▍</span>
      </span>
    </>
  )
}

function proofOf(skill: PublicSkill, learningText: string) {
  return skill.proof ?? (skill.learning ? learningText : null)
}

const labelClass = (skill: PublicSkill, active = false) =>
  `skill-label${skill.featured ? ' skill-label--featured' : ''}${skill.learning ? ' skill-label--learning' : ''}${active ? ' is-active' : ''}`

export default function Skills({ groups }: { groups: PublicSkillGroup[] }) {
  const { dict } = useI18n()
  const t = dict.skills
  const baseId = useId()
  const sectionRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const spotRefs = useRef(new Map<string, HTMLDivElement>())
  const lineRefs = useRef(new Map<string, SVGLineElement>())
  const drawRef = useRef<(now: number) => void>(() => {})
  const leaveTimer = useRef<number | undefined>(undefined)
  const isLg = useMediaQuery('(min-width: 1024px)')
  const reduceMotion = useReducedMotion()
  const [isNear, setIsNear] = useState(false)
  const [selected, setSelected] = useState(0)
  const [shown, setShown] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [hovered, setHovered] = useState<string | null>(null)
  const [pinned, setPinned] = useState<string | null>(null)

  const group = groups[Math.min(shown, groups.length - 1)]
  const skills = group?.skills ?? []
  const active = leaving ? null : (hovered ?? pinned)
  const left = skills.filter((_, i) => i % 2 === 0)
  const right = skills.filter((_, i) => i % 2 === 1)
  const rows = Math.max(left.length, right.length)
  const stageHeight = Math.max(MIN_STAGE, rows * ROW_HEIGHT + STAGE_PAD * 2)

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

  useEffect(() => () => window.clearTimeout(leaveTimer.current), [])

  // Place chaque étiquette (avec son flottement) et tire son trait depuis le contour de la tête.
  // Toutes les lectures de layout d'abord, puis toutes les écritures, pour ne pas forcer de recalcul à chaque élément.
  useEffect(() => {
    const draw = (now: number) => {
      const stage = stageRef.current
      if (!stage) return
      const cx = stage.clientWidth / 2
      const cy = stage.clientHeight / 2 + HEAD_DY
      const time = now / 1000
      const reads = [...spotRefs.current].map(([key, spot]) => {
        const i = Number(spot.dataset.i)
        const dx = reduceMotion ? 0 : Math.sin(time * (0.32 + (i % 4) * 0.06) + i * 1.9) * DRIFT_X
        const dy = reduceMotion ? 0 : Math.cos(time * (0.28 + (i % 3) * 0.07) + i * 1.3) * DRIFT_Y
        const isLeft = spot.dataset.side === 'left'
        // offsetLeft/offsetTop ignorent les transformations : la position de base reste stable pendant les animations.
        const x = (isLeft ? spot.offsetLeft + spot.offsetWidth : spot.offsetLeft) + dx
        const y = spot.offsetTop + dy
        return { key, spot, dx, dy, x, y }
      })
      for (const { key, spot, dx, dy, x, y } of reads) {
        ;(spot.firstElementChild as HTMLElement | null)?.style.setProperty('translate', `${dx.toFixed(2)}px ${dy.toFixed(2)}px`)
        const line = lineRefs.current.get(key)
        if (!line) continue
        const angle = Math.atan2(y - cy, x - cx)
        line.setAttribute('x1', (cx + Math.cos(angle) * HEAD_RX).toFixed(1))
        line.setAttribute('y1', (cy + Math.sin(angle) * HEAD_RY).toFixed(1))
        line.setAttribute('x2', x.toFixed(1))
        line.setAttribute('y2', y.toFixed(1))
      }
    }
    drawRef.current = draw

    const stage = stageRef.current
    if (!stage || !isLg) return
    let frame = 0
    let visible = false
    const loop = (now: number) => {
      draw(now)
      frame = visible && !reduceMotion ? requestAnimationFrame(loop) : 0
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !frame) frame = requestAnimationFrame(loop)
    })
    io.observe(stage)
    const ro = new ResizeObserver(() => draw(performance.now()))
    ro.observe(stage)
    document.fonts?.ready.then(() => draw(performance.now()))
    return () => {
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [isLg, reduceMotion])

  useLayoutEffect(() => {
    drawRef.current(performance.now())
  }, [shown, active, isLg])

  const lookAt = (skill: PublicSkill, el: HTMLElement) => {
    const r = el.getBoundingClientRect()
    emitSkillHover({ skill: skill.key, learning: skill.learning, x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  const enter = (skill: PublicSkill, el: HTMLElement) => {
    if (leaving) return
    setHovered(skill.key)
    lookAt(skill, el)
  }
  const leave = () => {
    setHovered(null)
    if (!pinned) clearSkillHover()
  }
  const toggle = (skill: PublicSkill, el: HTMLElement) => {
    const next = pinned === skill.key ? null : skill.key
    setPinned(next)
    if (next) lookAt(skill, el)
    else clearSkillHover()
  }

  const selectTab = (index: number) => {
    if (index === selected) return
    setSelected(index)
    setHovered(null)
    setPinned(null)
    clearSkillHover()
    window.clearTimeout(leaveTimer.current)
    if (reduceMotion) {
      setShown(index)
      return
    }
    // Les étiquettes et leurs traits se rétractent vers la tête, puis le nouvel onglet se déploie.
    setLeaving(true)
    leaveTimer.current = window.setTimeout(() => {
      setShown(index)
      setLeaving(false)
    }, LEAVE_MS)
  }

  const onTabKey = (e: React.KeyboardEvent) => {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!delta) return
    e.preventDefault()
    const next = (selected + delta + groups.length) % groups.length
    selectTab(next)
    document.getElementById(`${baseId}-tab-${next}`)?.focus()
  }

  const placed = (list: PublicSkill[], side: 'left' | 'right', offset: number) =>
    list.map((skill, row) => {
      const stagger = STAGGER[(row + offset) % STAGGER.length]
      const gap = `clamp(${HEAD_GAP.min}px, ${HEAD_GAP.vw}vw, ${HEAD_GAP.max}px) + min(${((stagger / 1440) * 100).toFixed(2)}vw, ${stagger}px)`
      const isActive = active === skill.key
      const proof = isActive ? proofOf(skill, t.learning) : null
      return (
        <div
          key={skill.key}
          ref={(el) => {
            if (el) spotRefs.current.set(skill.key, el)
            else spotRefs.current.delete(skill.key)
          }}
          data-i={skills.indexOf(skill)}
          data-side={side}
          className={`skill-spot skill-spot--${side}${isActive ? ' is-active' : ''}`}
          style={{
            '--row': row,
            top: `calc(${STAGE_PAD}px + (100% - ${STAGE_PAD * 2}px) * ${((row + 0.5) / list.length).toFixed(4)})`,
            ...(side === 'left' ? { right: `calc(50% + ${gap})` } : { left: `calc(50% + ${gap})` }),
          } as unknown as React.CSSProperties}
        >
          <div className="skill-float">
            <button
              type="button"
              aria-expanded={proofOf(skill, t.learning) ? isActive : undefined}
              onMouseEnter={(e) => enter(skill, e.currentTarget)}
              onMouseLeave={leave}
              onFocus={(e) => enter(skill, e.currentTarget)}
              onBlur={leave}
              onClick={(e) => toggle(skill, e.currentTarget)}
              className={labelClass(skill)}
            >
              {skill.name}
              {skill.learning && <span className="sr-only"> ({t.learning})</span>}
            </button>
            {proof && (
              <p className="skill-proof">
                <Typewriter key={proof} text={proof} />
              </p>
            )}
          </div>
        </div>
      )
    })

  const rowOf = (skill: PublicSkill) => Math.floor(skills.indexOf(skill) / 2)
  const activeSkill = skills.find((s) => s.key === active)
  const activeProof = activeSkill ? proofOf(activeSkill, t.learning) : null

  return (
    <>
      <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320" className="lg:block hidden">
        <path fill="#212120" d="M0,64L60,96C120,128,240,192,360,197.3C480,203,600,149,720,144C840,139,960,181,1080,213.3C1200,245,1320,267,1380,277.3L1440,288L1440,320L1380,320C1320,320,1200,320,1080,320C960,320,840,320,720,320C600,320,480,320,360,320C240,320,120,320,60,320L0,320Z" />
      </svg>

      <section
        ref={sectionRef}
        aria-labelledby="skills-title"
        className="relative w-full bg-primary text-secondary lg:-mt-2 px-6 py-20 lg:py-10 overflow-x-clip"
      >
        <h2 id="skills-title" className="sr-only">
          {t.title}
        </h2>
        <div className="max-w-6xl mx-auto">
          <div role="tablist" aria-label={t.tabs} onKeyDown={onTabKey} className="flex flex-wrap justify-center items-center gap-x-3 gap-y-2">
            {groups.map((g, i) => (
              <span key={g.name} className="contents">
                {i > 0 && <span aria-hidden="true" className="font-akira text-secondary/35 text-sm md:text-lg">/</span>}
                <button
                  id={`${baseId}-tab-${i}`}
                  type="button"
                  role="tab"
                  aria-selected={i === selected}
                  aria-controls={`${baseId}-panel`}
                  tabIndex={i === selected ? 0 : -1}
                  onClick={() => selectTab(i)}
                  className={`skills-tab font-akira text-sm md:text-lg uppercase ${i === selected ? 'is-active' : ''}`}
                >
                  {g.name}
                </button>
              </span>
            ))}
          </div>

          <div id={`${baseId}-panel`} role="tabpanel" aria-labelledby={`${baseId}-tab-${selected}`}>
            {/* Ordinateur : la tête au centre, les compétences autour avec des traits de rappel */}
            <div
              ref={stageRef}
              data-leaving={leaving || undefined}
              className="skills-stage skills-stage--wide hidden lg:block"
              style={{ height: stageHeight }}
            >
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] flex items-center justify-center"
                style={{ height: HEAD_BOX }}
              >
                {isLg && isNear && <SkillsHead heightClass="h-full" distance={HEAD_DISTANCE} />}
              </div>
              <svg aria-hidden="true" className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                {skills.map((skill) => (
                  <line
                    key={skill.key}
                    ref={(el) => {
                      if (el) lineRefs.current.set(skill.key, el)
                      else lineRefs.current.delete(skill.key)
                    }}
                    pathLength={1}
                    style={{ '--row': rowOf(skill) } as React.CSSProperties}
                    className={`skill-line${active === skill.key ? ' is-active' : ''}`}
                  />
                ))}
              </svg>
              {placed(left, 'left', 0)}
              {placed(right, 'right', 3)}
            </div>

            {/* Mobile et tablette : liste, le justificatif s'affiche dessous */}
            <div className="lg:hidden mt-10">
              <ul key={shown} data-leaving={leaving || undefined} className="skill-chips flex flex-wrap justify-center gap-2.5">
                {skills.map((skill, i) => (
                  <li key={skill.key} style={{ '--row': i } as React.CSSProperties}>
                    <button
                      type="button"
                      aria-pressed={pinned === skill.key}
                      onClick={() => setPinned((p) => (p === skill.key ? null : skill.key))}
                      className={labelClass(skill, pinned === skill.key)}
                    >
                      {skill.name}
                      {skill.learning && <span className="sr-only"> ({t.learning})</span>}
                    </button>
                  </li>
                ))}
              </ul>
              <p aria-live="polite" className="skill-proof skill-proof--mobile">
                {activeSkill && activeProof ? (
                  <>
                    <b className="font-akira text-xs block mb-1">{activeSkill.name}</b>
                    <Typewriter key={activeProof} text={activeProof} />
                  </>
                ) : (
                  <span className="text-secondary/50">{t.hintTouch}</span>
                )}
              </p>
            </div>
          </div>

        </div>
      </section>

      <svg aria-hidden="true" className="w-full hidden lg:block lg:-mt-25" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 320">
        <path fill="#212120" d="M0,192L48,192C96,192,192,192,288,197.3C384,203,480,213,576,202.7C672,192,768,160,864,138.7C960,117,1056,107,1152,101.3C1248,96,1344,96,1392,96L1440,96L1440,0L1392,0C1344,0,1248,0,1152,0C1056,0,960,0,864,0C768,0,672,0,576,0C480,0,384,0,288,0C192,0,96,0,48,0L0,0Z" />
      </svg>
    </>
  )
}
