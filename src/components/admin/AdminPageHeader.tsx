export default function AdminPageHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-between sm:items-end mb-8">
      <div>
        <h1 className="text-3xl sm:text-4xl font-bold text-white">{title}</h1>
        {description && <p className="text-gray-400 mt-2 max-w-2xl">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  )
}

export const primaryButtonClass =
  'px-5 py-3 bg-white hover:bg-gray-200 text-primary font-bold transition-colors text-center disabled:opacity-50 disabled:cursor-not-allowed'
export const secondaryButtonClass =
  'px-5 py-3 border border-white/40 hover:border-white text-white transition-colors text-center disabled:opacity-50 disabled:cursor-not-allowed'
