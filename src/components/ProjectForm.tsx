'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Project } from '@prisma/client'
import AdminHeader from './AdminHeader'

const inputClass =
  'w-full p-3 sm:p-4 bg-white/10 border border-white/20 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500'
const labelClass = 'block text-sm font-medium text-slate-300 mb-2'

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
}

export default function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter()
  const isEdit = Boolean(project)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    title: project?.title ?? '',
    slug: project?.slug ?? '',
    description: project?.description ?? '',
    techStack: project?.techStack.join(', ') ?? '',
    images: project?.images.join('\n') ?? '',
    thumbnail: project?.thumbnail ?? '',
    githubUrl: project?.githubUrl ?? '',
    liveUrl: project?.liveUrl ?? '',
    category: project?.category ?? 'personal',
    year: project?.year?.toString() ?? '',
    highlight: project?.highlight ?? false,
  })

  const update = <K extends keyof typeof formData>(key: K, value: (typeof formData)[K]) =>
    setFormData((prev) => ({ ...prev, [key]: value }))

  const handleTitle = (title: string) => {
    setFormData((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugify(title) }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSaving(true)

    try {
      const res = await fetch(isEdit ? `/api/projects/${project!.id}` : '/api/projects', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          techStack: formData.techStack.split(',').map((t) => t.trim()).filter(Boolean),
          images: formData.images.split(/\r?\n/).map((i) => i.trim()).filter(Boolean),
        }),
      })
      const data = await res.json().catch(() => null)

      if (res.ok && data?.success) {
        router.push('/admin/dashboard')
        router.refresh()
        return
      }
      if (res.status === 401) {
        router.push('/admin/login')
        return
      }
      setError(data?.error ?? 'Erreur inconnue')
    } catch {
      setError('Erreur réseau')
    }
    setIsSaving(false)
  }

  return (
    <>
      <AdminHeader />
      <main className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 px-4 sm:px-8 pb-12 pt-24">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-10 text-center">
            {isEdit ? 'Modifier le projet' : 'Ajouter un projet'}
          </h1>

          <form
            onSubmit={handleSubmit}
            className="space-y-6 bg-white/10 backdrop-blur-xl rounded-2xl p-5 sm:p-8 border border-white/20"
          >
            {error && (
              <p role="alert" className="bg-red-600/20 border border-red-500 text-red-200 rounded-xl p-4">
                {error}
              </p>
            )}

            <div>
              <label htmlFor="title" className={labelClass}>Titre</label>
              <input id="title" type="text" value={formData.title} onChange={(e) => handleTitle(e.target.value)}
                className={inputClass} placeholder="Mon super projet" maxLength={120} required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="slug" className={labelClass}>Slug (URL)</label>
                <input id="slug" type="text" value={formData.slug}
                  onChange={(e) => { setSlugTouched(true); update('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')) }}
                  onBlur={() => update('slug', slugify(formData.slug))}
                  className={inputClass} placeholder="mon-super-projet" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
                <p className="text-xs text-slate-500 mt-1">Changer le slug change l&apos;URL publique (mauvais pour le SEO).</p>
              </div>
              <div>
                <label htmlFor="category" className={labelClass}>Catégorie</label>
                <select id="category" value={formData.category}
                  onChange={(e) => update('category', e.target.value as Project['category'])}
                  className="w-full p-3 sm:p-4 bg-slate-800 border border-white/20 rounded-xl text-white focus:ring-2 focus:ring-blue-500">
                  <option value="personal">Personnel</option>
                  <option value="professional">Professionnel</option>
                  <option value="academic">Académique</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="techStack" className={labelClass}>Tech Stack</label>
                <input id="techStack" type="text" value={formData.techStack}
                  onChange={(e) => update('techStack', e.target.value)}
                  className={inputClass} placeholder="React, Next.js, Three.js" />
              </div>
              <div>
                <label htmlFor="year" className={labelClass}>Année</label>
                <input id="year" type="number" value={formData.year}
                  onChange={(e) => update('year', e.target.value)}
                  className={inputClass} placeholder="2025" min="1990" max={new Date().getFullYear() + 1} />
              </div>
            </div>

            <div>
              <label htmlFor="description" className={labelClass}>
                Description <span className="text-slate-500 text-xs">(texte ou HTML simple : b, i, br, p, ul, li, a)</span>
              </label>
              <textarea id="description" value={formData.description}
                onChange={(e) => update('description', e.target.value)}
                rows={6} className={`${inputClass} resize-y`} placeholder="Description du projet..." />
              <p className="text-xs text-slate-500 mt-1">Les ~155 premiers caractères servent de description Google.</p>
            </div>

            <div>
              <label htmlFor="images" className={labelClass}>
                Images <span className="text-slate-500 text-xs">(une URL par ligne, la 1re = image principale)</span>
              </label>
              <textarea id="images" value={formData.images}
                onChange={(e) => update('images', e.target.value)}
                rows={4} className={`${inputClass} resize-y font-mono text-sm`}
                placeholder={'https://res.cloudinary.com/.../image1.jpg\nhttps://res.cloudinary.com/.../image2.jpg'} />
            </div>

            <div>
              <label htmlFor="thumbnail" className={labelClass}>
                Miniature <span className="text-slate-500 text-xs">(optionnel, sinon 1re image)</span>
              </label>
              <input id="thumbnail" type="url" value={formData.thumbnail}
                onChange={(e) => update('thumbnail', e.target.value)}
                className={inputClass} placeholder="https://res.cloudinary.com/..." />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="githubUrl" className={labelClass}>GitHub</label>
                <input id="githubUrl" type="url" value={formData.githubUrl}
                  onChange={(e) => update('githubUrl', e.target.value)}
                  className={inputClass} placeholder="https://github.com/..." />
              </div>
              <div>
                <label htmlFor="liveUrl" className={labelClass}>Live Demo</label>
                <input id="liveUrl" type="url" value={formData.liveUrl}
                  onChange={(e) => update('liveUrl', e.target.value)}
                  className={inputClass} placeholder="https://monprojet.vercel.app" />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <input type="checkbox" id="highlight" checked={formData.highlight}
                onChange={(e) => update('highlight', e.target.checked)}
                className="w-5 h-5 rounded focus:ring-blue-500" />
              <label htmlFor="highlight" className="text-slate-300 font-medium">
                Mettre en avant (affiché sur la page d&apos;accueil)
              </label>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-4">
              <Link href="/admin/dashboard"
                className="flex-1 text-center bg-gray-600 hover:bg-gray-700 text-white font-bold py-4 px-8 rounded-2xl text-lg transition-all">
                Annuler
              </Link>
              <button type="submit" disabled={isSaving}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-2xl text-lg transition-all disabled:opacity-60">
                {isSaving ? 'Enregistrement…' : isEdit ? 'Sauvegarder' : 'Ajouter le projet'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </>
  )
}
