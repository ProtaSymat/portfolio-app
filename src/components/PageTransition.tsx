// Intro transition: 4 triangles on desktop, a simple fade on mobile.
// Pure CSS (see .intro-overlay in globals.css): it plays on first paint, never blocks clicks
// and is disabled when the user prefers reduced motion.

const triangles = [
  { id: 'top', points: '0,0 100,0 50,100' },
  { id: 'bottom', points: '50,0 0,100 100,100' },
  { id: 'left', points: '0,0 100,50 0,100' },
  { id: 'right', points: '100,0 0,50 100,100' },
]

export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden="true">
        <div className="intro-overlay intro-overlay--fade md:hidden" />
        {triangles.map((t) => (
          <div key={t.id} className={`intro-overlay intro-overlay--${t.id} hidden md:block`}>
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
              <polygon points={t.points} fill="#8B0909" stroke="black" strokeWidth="0.25" />
            </svg>
          </div>
        ))}
      </div>
      {children}
    </>
  )
}
