type Point = [number, number]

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

export default function CartoLines() {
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
    </div>
  )
}
