// Intro transition: 4 triangles opening from the centre on desktop, a smooth fade on mobile.
// Pure CSS (see .intro-overlay in globals.css): it plays on first paint, never blocks clicks
// and is disabled when the user prefers reduced motion.

const triangles = ['top', 'bottom', 'left', 'right'] as const

export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden="true">
        <div className="intro-overlay intro-overlay--fade md:hidden" />
        <div className="intro-overlay intro-overlay--base hidden md:block" />
        {triangles.map((id) => (
          <div key={id} className={`intro-overlay intro-overlay--${id} hidden md:block`} />
        ))}
      </div>
      {children}
    </>
  )
}
