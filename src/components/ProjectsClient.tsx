'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import type { ProjectCategoryKey } from '@/lib/site'
import { useI18n } from '@/i18n/client'

type ProjectCard = {
  id: number
  title: string
  slug: string
  cover: string | null
  coverAlt: string
  category: ProjectCategoryKey
  year: number | null
}

const filterBtnClass = (active: boolean, fun: boolean) =>
  fun
    ? `shrink-0 px-3 py-1.5 text-xs font-semibold uppercase tracking-widest transition-all duration-200 border border-dashed border-accent -rotate-2 hover:rotate-2 motion-reduce:rotate-0 ${
        active ? 'bg-accent text-white' : 'bg-transparent text-accent hover:bg-accent hover:text-white'
      }`
    : `shrink-0 px-3 py-1.5 text-xs font-semibold uppercase tracking-widest transition-all duration-200 border ${
        active
          ? 'bg-primary text-white border-primary'
          : 'bg-transparent text-primary border-primary hover:bg-primary hover:text-white'
      }`

export default function ProjectsClient({ projects }: { projects: ProjectCard[] }) {
  const { dict, href } = useI18n()
  const t = dict.projects
  const categories = [
    { value: 'all', label: t.all },
    ...Object.entries(dict.categories).map(([value, label]) => ({ value, label })),
  ]
  const [activeCategory, setActiveCategory] = useState('all')
  const [activeYear, setActiveYear] = useState('all')

  const years = [...new Set(projects.map((p) => p.year).filter((y): y is number => y !== null))].sort(
    (a, b) => b - a
  )

  const filtered = projects.filter((p) => {
    const categoryMatch = activeCategory === 'all' || p.category === activeCategory
    const yearMatch = activeYear === 'all' || p.year === Number(activeYear)
    return categoryMatch && yearMatch
  })

  return (
    <main className="min-h-screen pt-20 pb-30 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col gap-3 pb-3 md:flex-row md:items-end md:justify-between md:gap-8">
          <h1 className="text-3xl md:text-5xl font-bold leading-none text-primary font-akira">{t.title}</h1>
          <p className="max-w-[300px] text-sm leading-snug text-slate-600">{t.subtitle}</p>
        </div>

        <div aria-hidden="true" className="h-0.5 bg-primary" />

        <div className="mt-3 mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            role="group"
            aria-label={t.filterCategory}
            className="-mx-6 flex gap-2 overflow-x-auto scrollbar-none px-6 md:mx-0 md:overflow-visible md:px-0"
          >
            {categories.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={activeCategory === c.value}
                onClick={() => setActiveCategory(c.value)}
                className={filterBtnClass(activeCategory === c.value, c.value === 'fun')}
              >
                {c.label}
              </button>
            ))}
          </div>

          {years.length > 0 && (
            <label className="relative inline-flex shrink-0 items-center gap-1.5 self-start whitespace-nowrap font-neue text-sm text-primary md:self-auto has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent">
              <span aria-hidden="true" className="underline decoration-1 underline-offset-4">
                {t.year} {activeYear === 'all' ? t.yearAll : activeYear}
              </span>
              <span aria-hidden="true">▾</span>
              <select
                aria-label={t.filterYear}
                value={activeYear}
                onChange={(e) => setActiveYear(e.target.value)}
                className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
              >
                <option value="all">{t.allYears}</option>
                {years.map((year) => (
                  <option key={year} value={String(year)}>
                    {year}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <p className="sr-only" aria-live="polite">
          {t.shown(filtered.length)}
        </p>

        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-2xl text-slate-500">{t.none}</p>
          </div>
        ) : (
          <ul className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
            {filtered.map((project, index) => (
              <li key={project.id} className="h-full">
                <Link
                  href={href(`/projects/${project.slug}`)}
                  className="group flex h-full flex-col border border-primary p-1"
                  data-cursor="view"
                >
                  <div className="relative aspect-[7/5] shrink-0 overflow-hidden bg-secondary">
                    {project.cover ? (
                      <Image
                        src={project.cover}
                        alt={project.coverAlt}
                        fill
                        sizes="(min-width: 1024px) 352px, (min-width: 768px) 50vw, 100vw"
                        loading={index < 3 ? 'eager' : 'lazy'}
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center p-8">
                        <Image src="/logo.svg" alt="" width={128} height={128} className="w-32 h-32" />
                      </div>
                    )}

                    <div className="absolute inset-x-0 bottom-0 translate-y-full bg-accent py-3 px-6 transition-transform duration-300 ease-in-out group-hover:translate-y-0 group-focus-visible:translate-y-0 [@media(hover:none)]:translate-y-0">
                      <span className="text-white font-black uppercase tracking-widest text-sm">{t.discover}</span>
                    </div>
                  </div>

                  <div className="relative flex flex-1 flex-col gap-3 bg-primary px-6 pt-12 pb-6">
                    {project.category === 'fun' && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-3 left-6 -rotate-3 border border-dashed border-white bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white transition-transform duration-300 group-hover:rotate-3 motion-reduce:transition-none"
                      >
                        {dict.categories.fun}
                      </span>
                    )}
                    {project.year && (
                      <span className="absolute top-0 right-0 bg-secondary px-4 py-1.5 text-sm text-primary">
                        {project.year}
                      </span>
                    )}
                    <h2 className="line-clamp-2 min-h-[2lh] text-2xl font-bold leading-tight text-white" title={project.title}>
                      {project.title}
                    </h2>
                    <span
                      className={`mt-auto truncate text-sm uppercase tracking-widest font-semibold ${
                        project.category === 'fun' ? 'text-red-300' : 'text-slate-400'
                      }`}
                    >
                      {dict.categories[project.category]}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}
