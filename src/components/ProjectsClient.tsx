'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { categoryLabels, type ProjectCategoryKey } from '@/lib/site'

type ProjectCard = {
  id: number
  title: string
  slug: string
  cover: string | null
  category: ProjectCategoryKey
  year: number | null
}

const categories = [
  { value: 'all', label: 'All' },
  ...Object.entries(categoryLabels).map(([value, label]) => ({ value, label })),
]

const filterBtnClass = (active: boolean) =>
  `px-4 py-2 text-sm font-semibold uppercase tracking-widest transition-all duration-200 border ${
    active
      ? 'bg-primary text-white border-primary'
      : 'bg-transparent text-primary border-primary hover:bg-primary hover:text-white'
  }`

export default function ProjectsClient({ projects }: { projects: ProjectCard[] }) {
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
        <h1 className="text-3xl md:text-5xl font-bold text-center mb-4 text-primary font-akira">MY PROJECTS</h1>
        <p className="text-center text-slate-600 mb-12 max-w-2xl mx-auto">
          Personal, professional and academic web development projects.
        </p>

        <div className="flex flex-col gap-4 mb-12">
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2 justify-center">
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
            <div role="group" aria-label="Filter by year" className="flex flex-wrap gap-2 justify-center">
              <button
                type="button"
                aria-pressed={activeYear === 'all'}
                onClick={() => setActiveYear('all')}
                className={filterBtnClass(activeYear === 'all')}
              >
                All years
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
          {filtered.length} project{filtered.length > 1 ? 's' : ''} shown
        </p>

        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-2xl text-slate-500">No projects found</p>
          </div>
        ) : (
          <ul className="grid md:grid-cols-2 lg:grid-cols-3 gap-10">
            {filtered.map((project, index) => (
              <li key={project.id}>
                <Link href={`/projects/${project.slug}`} className="block group">
                  <div className="relative overflow-hidden h-64 border border-primary bg-secondary">
                    {project.cover ? (
                      <Image
                        src={project.cover}
                        alt={`${project.title} — ${categoryLabels[project.category]} project preview`}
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
                  </div>

                  <div className="max-h-0 group-hover:max-h-20 group-focus-visible:max-h-20 [@media(hover:none)]:max-h-20 overflow-hidden transition-all duration-300 ease-in-out">
                    <div className="bg-accent py-3 px-5">
                      <span className="text-white font-black uppercase tracking-widest text-sm">Discover</span>
                    </div>
                  </div>

                  <div className="bg-primary p-5 min-h-24 flex flex-col justify-center">
                    <h2 className="text-xl font-bold text-white mb-1">{project.title}</h2>
                    <div className="flex items-center gap-2">
                      <span className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
                        {categoryLabels[project.category]}
                      </span>
                      {project.year && <span className="text-xs text-slate-500">· {project.year}</span>}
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
