'use client'

import { useEffect, useRef, useState } from 'react'
import { useMediaQuery } from '@/lib/use-media-query'

type Point = [number, number]
type Waypoint = { x: number; y: number; label: string }
type Route = { d: string; width: number; height: number; waypoints: Waypoint[] }

const ROUTE_ANCHOR = 0.55
const ROUTE_STEP = 120
const ROUTE_WIDTH = 120
const MARKER_SIZE = 32

function smoothPath(points: Point[], closed: boolean) {
  const n = points.length
  const at = (i: number) => (closed ? points[(i + n) % n] : points[Math.min(Math.max(i, 0), n - 1)])
  const f = (v: number) => v.toFixed(1)
  let d = `M${f(points[0][0])},${f(points[0][1])}`
  const segments = closed ? n : n - 1
  for (let i = 0; i < segments; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += `C${f(c1x)},${f(c1y)} ${f(c2x)},${f(c2y)} ${f(p2[0])},${f(p2[1])}`
  }
  return closed ? `${d}Z` : d
}

function contourRings(seed: number, rings = 5) {
  return Array.from({ length: rings }, (_, k) => {
    const base = 40 + k * 36
    const points: Point[] = Array.from({ length: 36 }, (_, i) => {
      const t = (i / 36) * Math.PI * 2
      const r =
        base *
        (1 + 0.14 * Math.sin(3 * t + seed) + 0.08 * Math.sin(5 * t + seed * 1.7 + k * 0.4) + 0.04 * Math.sin(2 * t + k))
      return [250 + r * Math.cos(t), 250 + r * Math.sin(t)]
    })
    return smoothPath(points, true)
  })
}

const CLUSTERS = [
  { top: '6%', side: 'left', seed: 0.6, rotate: -12 },
  { top: '30%', side: 'right', seed: 2.1, rotate: 24 },
  { top: '58%', side: 'left', seed: 3.7, rotate: 64 },
  { top: '84%', side: 'right', seed: 5.2, rotate: -40 },
].map((c) => ({ ...c, rings: contourRings(c.seed) }))

function routeX(y: number, width: number) {
  const base = width >= 1280 ? 40 : 32
  return base + 12 * (0.6 * Math.sin(y / 420) + 0.4 * Math.sin(y / 170 + 1.3))
}

function documentTop(el: HTMLElement) {
  let top = 0
  let node: HTMLElement | null = el
  while (node) {
    top += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return top
}

function CartoRoute({ wrapperRef }: { wrapperRef: React.RefObject<HTMLDivElement | null> }) {
  const [route, setRoute] = useState<Route | null>(null)
  const revealRef = useRef<HTMLDivElement>(null)
  const revealInnerRef = useRef<HTMLDivElement>(null)
  const markerRef = useRef<HTMLDivElement>(null)
  const waypointRefs = useRef<(SVGCircleElement | null)[]>([])

  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    let frame = 0
    const build = () => {
      frame = 0
      const width = wrapper.clientWidth
      const height = wrapper.offsetHeight
      if (!width || !height) return
      const sections = Array.from(wrapper.querySelectorAll<HTMLElement>(':scope > section'))
      const waypoints = sections.map((section, i) => {
        const y = Math.min(section.offsetTop + 56, height)
        return { x: routeX(y, width), y, label: String(i + 1).padStart(2, '0') }
      })
      const start = waypoints[0]?.y ?? 0
      const points: Point[] = []
      for (let y = start; y < height; y += ROUTE_STEP) points.push([routeX(y, width), y])
      points.push([routeX(height, width), height])
      const d = smoothPath(points, false)
      setRoute((prev) =>
        prev && prev.d === d && prev.waypoints.every((w, i) => w.y === waypoints[i]?.y)
          ? prev
          : { d, width, height, waypoints }
      )
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(build)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(wrapper)
    build()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [wrapperRef])

  useEffect(() => {
    const wrapper = wrapperRef.current
    const reveal = revealRef.current
    const revealInner = revealInnerRef.current
    const marker = markerRef.current
    if (!route || !wrapper || !reveal || !revealInner || !marker) return
    const reached = route.waypoints.map(() => false)
    let top = documentTop(wrapper)
    let frame = 0
    let last = -1
    let shown: boolean | null = null

    const update = () => {
      frame = 0
      const target = Math.round(
        Math.min(Math.max(window.scrollY + window.innerHeight * ROUTE_ANCHOR - top, 0), route.height)
      )
      if (target === last) return
      last = target
      const x = routeX(target, route.width)
      reveal.style.transform = `translate3d(0, ${target - route.height}px, 0)`
      revealInner.style.transform = `translate3d(0, ${route.height - target}px, 0)`
      marker.style.transform = `translate3d(${(x - MARKER_SIZE / 2).toFixed(1)}px, ${target - MARKER_SIZE / 2}px, 0)`
      const start = route.waypoints[0]?.y ?? 0
      const visible = target > start && target < route.height - MARKER_SIZE
      if (visible !== shown) {
        shown = visible
        marker.toggleAttribute('data-visible', visible)
      }
      route.waypoints.forEach((w, i) => {
        const next = target >= w.y
        if (next === reached[i]) return
        reached[i] = next
        waypointRefs.current[i]?.toggleAttribute('data-reached', next)
      })
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const onResize = () => {
      top = documentTop(wrapper)
      last = -1
      schedule()
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', onResize)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', onResize)
    }
  }, [route, wrapperRef])

  if (!route) return null
  const viewBox = `0 0 ${ROUTE_WIDTH} ${route.height}`
  const size = { width: ROUTE_WIDTH, height: route.height }

  return (
    <div className="carto-route" style={size}>
      <svg {...size} viewBox={viewBox}>
        <path d={route.d} className="carto-route__base" />
        {route.waypoints.map((w, i) => (
          <g key={w.label} transform={`translate(${w.x.toFixed(1)} ${w.y.toFixed(1)})`}>
            <circle
              ref={(el) => {
                waypointRefs.current[i] = el
              }}
              r={4}
              className="carto-route__waypoint"
            />
            <line x1={9} x2={20} y1={0} y2={0} className="carto-route__tick" />
            <text x={25} y={3.5} className="carto-route__label">
              {w.label}
            </text>
          </g>
        ))}
      </svg>
      <div ref={revealRef} className="carto-route__reveal">
        <div ref={revealInnerRef} className="carto-route__reveal-inner">
          <svg {...size} viewBox={viewBox}>
            <path d={route.d} className="carto-route__progress" />
          </svg>
        </div>
      </div>
      <div ref={markerRef} className="carto-route__marker">
        <svg width={MARKER_SIZE} height={MARKER_SIZE} viewBox="-16 -16 32 32">
          <circle r={14} fillOpacity={0.12} />
          <circle r={7} fillOpacity={0.22} />
          <circle r={3} />
        </svg>
      </div>
    </div>
  )
}

export default function CartoLines({ wrapperRef }: { wrapperRef: React.RefObject<HTMLDivElement | null> }) {
  const isMd = useMediaQuery('(min-width: 768px)')
  return (
    <div aria-hidden="true">
      <div className="carto-backdrop">
        <div className="carto-grid" />
        {CLUSTERS.map((c) => (
          <svg
            key={c.seed}
            viewBox="0 0 500 500"
            className={`carto-contour carto-contour--${c.side}`}
            style={{ top: c.top, rotate: `${c.rotate}deg` }}
          >
            {c.rings.map((d) => (
              <path key={d} d={d} />
            ))}
          </svg>
        ))}
        <div className="carto-fade carto-fade--top" />
        <div className="carto-fade carto-fade--bottom" />
      </div>
      {isMd && <CartoRoute wrapperRef={wrapperRef} />}
    </div>
  )
}
