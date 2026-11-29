'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import DeleteButton from './DeleteButton'

export type AdminProjectItem = {
  id: number
  title: string
  slug: string
  excerpt: string
  techStack: string[]
  highlight: boolean
  published: boolean
  translated: boolean
  imageCount: number
}

type SaveState = 'idle' | 'saving' | 'saved' | 'error'

export default function AdminProjectList({ projects: initial }: { projects: AdminProjectItem[] }) {
  const router = useRouter()
  const [projects, setProjects] = useState(initial)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [overIndex, setOverIndex] = useState<number | null>(null)
  const [save, setSave] = useState<SaveState>('idle')

  const persist = async (next: AdminProjectItem[], previous: AdminProjectItem[]) => {
    setSave('saving')
    try {
      const res = await fetch('/api/projects/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: next.map((p) => p.id) }),
      })
      if (res.status === 401) return router.push('/admin/login')
      if (!res.ok) throw new Error()
      setSave('saved')
      window.setTimeout(() => setSave((s) => (s === 'saved' ? 'idle' : s)), 2000)
    } catch {
      setProjects(previous)
      setSave('error')
    }
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= projects.length || from === to) return
    const previous = projects
    const next = [...projects]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    setProjects(next)
    persist(next, previous)
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-sm">
        <p className="text-gray-400">
          Glisse les cartes (ou utilise ↑ ↓) : <b className="text-white">cet ordre est celui du site</b>.
        </p>
        <p aria-live="polite" className="h-5">
          {save === 'saving' && <span className="text-gray-400">Enregistrement de l&apos;ordre…</span>}
          {save === 'saved' && <span className="text-green-400">✓ Ordre enregistré</span>}
          {save === 'error' && <span className="text-red-400">Erreur : ordre non enregistré</span>}
        </p>
      </div>

      <ol className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
        {projects.map((project, index) => (
          <li
            key={project.id}
            draggable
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
            className={`bg-primary p-6 lg:p-8 border flex flex-col cursor-grab active:cursor-grabbing transition-all duration-200 ${
              overIndex === index && dragIndex !== index ? 'border-blue-400 scale-[1.02]' : 'border-white hover:border-gray-300'
            } ${dragIndex === index ? 'opacity-40' : ''} ${project.published ? '' : 'border-dashed'}`}
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-0.5 bg-white/10 text-white text-xs font-mono">#{index + 1}</span>
                {!project.published && (
                  <span className="px-2 py-0.5 bg-amber-500 text-primary text-xs font-semibold">Brouillon</span>
                )}
                {project.highlight && (
                  <span className="px-2 py-0.5 bg-yellow-400 text-primary text-xs font-semibold">⭐ Accueil</span>
                )}
                <span
                  className={`px-2 py-0.5 text-xs font-semibold ${project.translated ? 'bg-blue-500/30 text-blue-200' : 'bg-white/10 text-gray-400'}`}
                  title={project.translated ? 'Version française renseignée' : 'Pas encore traduit en français'}
                >
                  FR {project.translated ? '✓' : '—'}
                </span>
              </div>
              <div className="flex gap-1 shrink-0">
                <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0}
                  aria-label={`Monter ${project.title}`} className="w-8 h-8 bg-white/10 hover:bg-white/20 text-white disabled:opacity-30">↑</button>
                <button type="button" onClick={() => move(index, index + 1)} disabled={index === projects.length - 1}
                  aria-label={`Descendre ${project.title}`} className="w-8 h-8 bg-white/10 hover:bg-white/20 text-white disabled:opacity-30">↓</button>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-white mb-1">{project.title}</h2>
            <p className="text-xs text-gray-500 mb-4">
              /projects/{project.slug} · {project.imageCount} image{project.imageCount > 1 ? 's' : ''}
            </p>
            {project.excerpt && <p className="text-gray-400 mb-6">{project.excerpt}</p>}

            {project.techStack.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {project.techStack.map((tech) => (
                  <span key={tech} className="px-3 py-1 bg-gray-800 text-white text-sm">{tech}</span>
                ))}
              </div>
            )}

            <div className="flex gap-3 mt-auto">
              <Link href={`/admin/project/${project.id}/edit`}
                className="flex-1 text-center py-3 px-4 border border-white hover:bg-white hover:text-primary text-white transition-colors">
                Modifier
              </Link>
              {project.published && (
                <a href={`/projects/${project.slug}`} target="_blank" rel="noopener noreferrer"
                  className="py-3 px-4 border border-white/40 hover:border-white text-white transition-colors" title="Voir sur le site">
                  ↗
                </a>
              )}
              <DeleteButton projectId={project.id} />
            </div>
          </li>
        ))}
      </ol>
    </>
  )
}
