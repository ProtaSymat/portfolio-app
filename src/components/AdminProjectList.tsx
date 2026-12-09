'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import DeleteButton from './DeleteButton'

export type AdminProjectItem = {
  id: number
  title: string
  slug: string
  cover: string | null
  excerpt: string
  techStack: string[]
  highlight: boolean
  published: boolean
  translated: boolean
  imageCount: number
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error'
type Filter = 'all' | 'published' | 'draft' | 'highlight' | 'untranslated'

const filters: { value: Filter; label: string; test: (p: AdminProjectItem) => boolean }[] = [
  { value: 'all', label: 'Tous', test: () => true },
  { value: 'published', label: 'Publiés', test: (p) => p.published },
  { value: 'draft', label: 'Brouillons', test: (p) => !p.published },
  { value: 'highlight', label: 'À la une', test: (p) => p.highlight },
  { value: 'untranslated', label: 'Non traduits', test: (p) => !p.translated },
]

const toggleClass = (on: boolean, color: string) =>
  `px-2 py-1 text-xs font-semibold border transition-colors ${on ? color : 'border-white/20 text-white/50 hover:text-white hover:border-white/50'}`

export default function AdminProjectList({ projects: initial }: { projects: AdminProjectItem[] }) {
  const router = useRouter()
  const [projects, setProjects] = useState(initial)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [save, setSave] = useState<SaveState>('idle')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')

  const normalizedQuery = query.trim().toLowerCase()
  const activeFilter = filters.find((f) => f.value === filter)!
  const visible = projects.filter(
    (p) =>
      activeFilter.test(p) &&
      (!normalizedQuery ||
        p.title.toLowerCase().includes(normalizedQuery) ||
        p.slug.includes(normalizedQuery) ||
        p.techStack.some((t) => t.toLowerCase().includes(normalizedQuery)))
  )
  const canReorder = filter === 'all' && !normalizedQuery

  const flash = () => {
    setSave('saved')
    window.setTimeout(() => setSave((s) => (s === 'saved' ? 'idle' : s)), 2000)
  }

  const persistOrder = async (next: AdminProjectItem[], previous: AdminProjectItem[]) => {
    setSave('saving')
    try {
      const res = await fetch('/api/projects/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: next.map((p) => p.id) }),
      })
      if (res.status === 401) return router.push('/admin/login')
      if (!res.ok) throw new Error()
      flash()
    } catch {
      setProjects(previous)
      setSave('error')
    }
  }

  const move = (from: number, to: number) => {
    if (!canReorder || to < 0 || to >= projects.length || from === to) return
    const previous = projects
    const next = [...projects]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setProjects(next)
    persistOrder(next, previous)
  }

  const toggle = async (id: number, field: 'published' | 'highlight') => {
    const previous = projects
    const value = !projects.find((p) => p.id === id)![field]
    setProjects((list) => list.map((p) => (p.id === id ? { ...p, [field]: value } : p)))
    setSave('saving')
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value }),
      })
      if (res.status === 401) return router.push('/admin/login')
      if (!res.ok) throw new Error()
      flash()
    } catch {
      setProjects(previous)
      setSave('error')
    }
  }

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 mb-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher (titre, slug, techno)…"
          aria-label="Rechercher un projet"
          className="w-full lg:w-80 p-3 bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/60"
        />
        <div role="group" aria-label="Filtrer" className="flex flex-wrap gap-2">
          {filters.map((f) => {
            const count = projects.filter(f.test).length
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={`px-3 py-2 text-sm border transition-colors ${
                  filter === f.value ? 'bg-white text-primary border-white' : 'border-white/30 text-white/80 hover:border-white'
                }`}
              >
                {f.label} <span className="opacity-60">{count}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-sm min-h-5">
        <p className="text-gray-400">
          {canReorder ? (
            <>Glisse les lignes (ou utilise ↑ ↓) : <b className="text-white">cet ordre est celui du site</b>.</>
          ) : (
            <>Retire la recherche et les filtres pour changer l&apos;ordre.</>
          )}
        </p>
        <p aria-live="polite">
          {save === 'saving' && <span className="text-gray-400">Enregistrement…</span>}
          {save === 'saved' && <span className="text-green-400">✓ Enregistré</span>}
          {save === 'error' && <span className="text-red-400">Erreur : modification non enregistrée</span>}
        </p>
      </div>

      {visible.length === 0 ? (
        <p className="text-center text-gray-400 py-16 border border-dashed border-white/20">Aucun projet ne correspond.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {visible.map((project) => {
            const index = projects.indexOf(project)
            return (
              <li
                key={project.id}
                draggable={canReorder}
                onDragStart={(e) => {
                  setDragIndex(index)
                  e.dataTransfer.effectAllowed = 'move'
                }}
                onDragOver={(e) => {
                  if (dragIndex === null) return
                  e.preventDefault()
                  setOverIndex(index)
                }}
                onDragLeave={() => setOverIndex((o) => (o === index ? null : o))}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragIndex !== null) move(dragIndex, index)
                  setDragIndex(null)
                  setOverIndex(null)
                }}
                onDragEnd={() => {
                  setDragIndex(null)
                  setOverIndex(null)
                }}
                className={`flex flex-col md:flex-row md:items-center gap-4 p-4 border bg-white/[0.03] transition-all ${
                  overIndex === index && dragIndex !== index ? 'border-blue-400' : 'border-white/20 hover:border-white/50'
                } ${dragIndex === index ? 'opacity-40' : ''} ${project.published ? '' : 'border-dashed'} ${canReorder ? 'cursor-grab active:cursor-grabbing' : ''}`}
              >
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  {canReorder && (
                    <div className="flex md:flex-col gap-1 shrink-0">
                      <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0}
                        aria-label={`Monter ${project.title}`} className="w-7 h-7 bg-white/10 hover:bg-white/20 text-white disabled:opacity-30">↑</button>
                      <button type="button" onClick={() => move(index, index + 1)} disabled={index === projects.length - 1}
                        aria-label={`Descendre ${project.title}`} className="w-7 h-7 bg-white/10 hover:bg-white/20 text-white disabled:opacity-30">↓</button>
                    </div>
                  )}
                  <span className="hidden sm:block w-8 text-center text-xs font-mono text-white/40 shrink-0">#{index + 1}</span>
                  <div className="relative w-24 h-16 shrink-0 bg-white/10 overflow-hidden">
                    {project.cover && (
                      <Image src={project.cover} alt="" fill sizes="96px" className="object-cover" draggable={false} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-white truncate">{project.title}</h2>
                    <p className="text-xs text-gray-500 truncate">
                      /projects/{project.slug} · {project.imageCount} image{project.imageCount > 1 ? 's' : ''}
                      {!project.translated && <span className="text-amber-300/80"> · pas de version FR</span>}
                    </p>
                    {project.excerpt && <p className="text-sm text-gray-400 truncate mt-1">{project.excerpt}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggle(project.id, 'published')}
                    aria-pressed={project.published}
                    title={project.published ? 'Visible sur le site — cliquer pour repasser en brouillon' : 'Brouillon — cliquer pour publier'}
                    className={toggleClass(project.published, 'border-green-400 bg-green-500/20 text-green-200')}
                  >
                    {project.published ? '● Publié' : '○ Brouillon'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggle(project.id, 'highlight')}
                    aria-pressed={project.highlight}
                    title="Afficher dans le carrousel de la page d'accueil"
                    className={toggleClass(project.highlight, 'border-yellow-400 bg-yellow-400/20 text-yellow-200')}
                  >
                    ★ Accueil
                  </button>
                  <Link href={`/admin/project/${project.id}/edit`}
                    className="px-4 py-2 bg-white text-primary font-semibold hover:bg-gray-200 transition-colors">
                    Modifier
                  </Link>
                  {project.published && (
                    <a href={`/projects/${project.slug}`} target="_blank" rel="noopener noreferrer"
                      className="px-3 py-2 border border-white/30 hover:border-white text-white transition-colors" title="Voir sur le site" aria-label={`Voir ${project.title} sur le site`}>
                      ↗
                    </a>
                  )}
                  <DeleteButton projectId={project.id} title={project.title} />
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </>
  )
}
