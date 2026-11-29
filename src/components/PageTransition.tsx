
const triangles = ['top', 'bottom', 'left', 'right'] as const

export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden="true">
        {triangles.map((id) => (
          <div key={id} className={`intro-overlay intro-overlay--${id}`} />
        ))}
      </div>
      {children}
    </>
  )
}
