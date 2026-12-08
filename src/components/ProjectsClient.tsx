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

const filterBtnClass = (active: boolean) =>
  `px-4 py-2 text-sm font-semibold uppercase tracking-widest transition-all duration-200 border ${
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
    <main className="min-h-screen py-30 px-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl md:text-5xl font-bold text-center mb-4 text-primary font-akira">{t.title}</h1>
        <p className="text-center text-slate-600 mb-12 max-w-2xl mx-auto">
          {t.subtitle}
        </p>

        <div className="flex flex-col gap-4 mb-12">
          <div role="group" aria-label={t.filterCategory} className="flex flex-wrap gap-2 justify-center">
            {categories.map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={activeCategory === c.value}
                onClick={() => setActiveCategory(c.value)}
                className={filterBtnClass(activeCategory === c.value)}
              >
                {c.label}
              </button>
            ))}
          </div>

          {years.length > 0 && (
            <div role="group" aria-label={t.filterYear} className="flex flex-wrap gap-2 justify-center">
              <button
                type="button"
                aria-pressed={activeYear === 'all'}
                onClick={() => setActiveYear('all')}
                className={filterBtnClass(activeYear === 'all')}
              >
                {t.allYears}
              </button>
              {years.map((year) => (
                <button
                  key={year}
                  type="button"
                  aria-pressed={activeYear === String(year)}
                  onClick={() => setActiveYear(String(year))}
                  className={filterBtnClass(activeYear === String(year))}
                >
                  {year}
                </button>
              ))}
            </div>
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
                  className="group flex h-full flex-col"
                  data-cursor="view"
                >
                  <div className="relative h-64 shrink-0 overflow-hidden border border-primary bg-secondary">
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

                    {/* Superposé à l'image : aucun impact sur la hauteur de la carte au survol */}
                    <div className="absolute inset-x-0 bottom-0 translate-y-full bg-accent py-3 px-5 transition-transform duration-300 ease-in-out group-hover:translate-y-0 group-focus-visible:translate-y-0 [@media(hover:none)]:translate-y-0">
                      <span className="text-white font-black uppercase tracking-widest text-sm">{t.discover}</span>
                    </div>
                  </div>

                  <div className="flex h-32 shrink-0 flex-col justify-center bg-primary p-5">
                    <h2 className="mb-1 line-clamp-2 text-xl font-bold leading-tight text-white" title={project.title}>
                      {project.title}
                    </h2>
                    <div className="flex min-w-0 items-center gap-2 whitespace-nowrap">
                      <span className="truncate text-xs uppercase tracking-widest text-slate-400 font-semibold">
                        {dict.categories[project.category]}
                      </span>
                      {project.year && <span className="shrink-0 text-xs text-slate-500">· {project.year}</span>}
                    </div>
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
