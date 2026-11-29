'use client'

import { useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import type { Project } from '@/generated/prisma/client'
import AdminHeader from './AdminHeader'
import ImageUploader, { type UploadedImage } from './ImageUploader'

const RichTextEditor = dynamic(() => import('./RichTextEditor'), {
  ssr: false,
  loading: () => <div className="min-h-[224px] border border-white/20 bg-white/10" />,
})

const inputClass =
  'w-full p-3 sm:p-4 bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500'
const labelClass = 'block text-sm font-medium text-slate-300 mb-2'
const hintClass = 'text-xs text-slate-500 mt-1'

function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
}

function initialImages(project?: Project): UploadedImage[] {
  if (!project) return []
  const urls =
    project.thumbnail && !project.images.includes(project.thumbnail)
      ? [project.thumbnail, ...project.images]
      : project.images
  return urls.map((url) => ({ url, alt: project.imageAlts[project.images.indexOf(url)] ?? '' }))
}

export default function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter()
  const isEdit = Boolean(project)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState('')
  const [showFr, setShowFr] = useState(Boolean(project?.titleFr || project?.descriptionFr))
  const [formData, setFormData] = useState({
    title: project?.title ?? '',
    titleFr: project?.titleFr ?? '',
    slug: project?.slug ?? '',
    description: project?.description ?? '',
    descriptionFr: project?.descriptionFr ?? '',
    techStack: project?.techStack.join(', ') ?? '',
    images: initialImages(project),
    githubUrl: project?.githubUrl ?? '',
    liveUrl: project?.liveUrl ?? '',
    category: project?.category ?? 'personal',
    year: project?.year?.toString() ?? '',
    highlight: project?.highlight ?? false,
    published: project?.published ?? true,
  })

  const update = <K extends keyof typeof formData>(key: K, value: (typeof formData)[K]) =>
    setFormData((prev) => ({ ...prev, [key]: value }))

  const handleTitle = (title: string) => {
    setFormData((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugify(title) }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isUploading) return
    setError('')
    setIsSaving(true)

    try {
      const res = await fetch(isEdit ? `/api/projects/${project!.id}` : '/api/projects', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          techStack: formData.techStack.split(',').map((t) => t.trim()).filter(Boolean),
          images: formData.images.map((i) => i.url),
          imageAlts: formData.images.map((i) => i.alt),
          thumbnail: null, // the cover is simply the first image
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
        <div className="max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-10 text-center">
            {isEdit ? 'Modifier le projet' : 'Ajouter un projet'}
          </h1>

          <form onSubmit={handleSubmit} className="space-y-8 bg-white/10 backdrop-blur-xl p-5 sm:p-8 border border-white/20">
            {error && (
              <p role="alert" className="bg-red-600/20 border border-red-500 text-red-200 p-4">
                {error}
              </p>
            )}

            <fieldset className="flex flex-wrap items-center gap-3">
              <legend className={labelClass}>Statut</legend>
              {[
                { value: true, label: '● Publié', hint: 'visible sur le site' },
                { value: false, label: '○ Brouillon', hint: 'invisible, seulement dans l’admin' },
              ].map((option) => (
                <label
                  key={String(option.value)}
                  className={`cursor-pointer border px-4 py-2 text-sm transition-colors ${
                    formData.published === option.value
                      ? option.value
                        ? 'border-green-400 bg-green-500/20 text-green-200'
                        : 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-white/20 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <input
                    type="radio"
                    name="published"
                    className="sr-only"
                    checked={formData.published === option.value}
                    onChange={() => update('published', option.value)}
                  />
                  <b>{option.label}</b> <span className="opacity-70">— {option.hint}</span>
                </label>
              ))}
            </fieldset>

            <div>
              <label htmlFor="title" className={labelClass}>Titre (anglais)</label>
              <input id="title" type="text" value={formData.title} onChange={(e) => handleTitle(e.target.value)}
                className={inputClass} placeholder="My great project" maxLength={120} required />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label htmlFor="slug" className={labelClass}>Slug (URL)</label>
                <input id="slug" type="text" value={formData.slug}
                  onChange={(e) => { setSlugTouched(true); update('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')) }}
                  onBlur={() => update('slug', slugify(formData.slug))}
                  className={inputClass} placeholder="my-great-project" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
                <p className={hintClass}>Changer le slug change l&apos;URL publique (mauvais pour le SEO).</p>
              </div>
              <div>
                <label htmlFor="category" className={labelClass}>Catégorie</label>
                <select id="category" value={formData.category}
                  onChange={(e) => update('category', e.target.value as Project['category'])}
                  className="w-full p-3 sm:p-4 bg-slate-800 border border-white/20 text-white focus:ring-2 focus:ring-blue-500">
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
              <label htmlFor="description" className={labelClass}>Description (anglais)</label>
              <RichTextEditor id="description" value={formData.description}
                onChange={(html) => update('description', html)} placeholder="Description (EN)" />
              <p className={hintClass}>Les ~155 premiers caractères servent de description Google : commence par une phrase qui résume le projet.</p>
            </div>

            <div className="border border-white/20">
              <button type="button" onClick={() => setShowFr((v) => !v)} aria-expanded={showFr}
                className="w-full flex items-center justify-between px-4 py-3 text-left text-white font-semibold hover:bg-white/5">
                <span>🇫🇷 Version française <span className="text-slate-400 font-normal text-sm">(optionnel — sinon le texte anglais est affiché)</span></span>
                <span aria-hidden="true">{showFr ? '−' : '+'}</span>
              </button>
              {showFr && (
                <div className="space-y-6 p-4 border-t border-white/20">
                  <div>
                    <label htmlFor="titleFr" className={labelClass}>Titre (français)</label>
                    <input id="titleFr" type="text" value={formData.titleFr}
                      onChange={(e) => update('titleFr', e.target.value)}
                      className={inputClass} placeholder={formData.title || 'Mon super projet'} maxLength={120} />
                  </div>
                  <div>
                    <label htmlFor="descriptionFr" className={labelClass}>Description (français)</label>
                    <RichTextEditor id="descriptionFr" value={formData.descriptionFr}
                      onChange={(html) => update('descriptionFr', html)} placeholder="Description (FR)" />
                  </div>
                </div>
              )}
            </div>

            <div>
              <p className={labelClass}>Images</p>
              <ImageUploader
                images={formData.images}
                onChange={(images) => update('images', images)}
                onBusyChange={setIsUploading}
              />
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
                className="w-5 h-5 focus:ring-blue-500" />
              <label htmlFor="highlight" className="text-slate-300 font-medium">
                Mettre en avant (affiché sur la page d&apos;accueil)
              </label>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-4">
              <Link href="/admin/dashboard"
                className="flex-1 text-center bg-gray-600 hover:bg-gray-700 text-white font-bold py-4 px-8 text-lg transition-all">
                Annuler
              </Link>
              <button type="submit" disabled={isSaving || isUploading}
                className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 text-lg transition-all disabled:opacity-60">
                {isUploading ? 'Upload en cours…' : isSaving ? 'Enregistrement…' : isEdit ? 'Sauvegarder' : 'Ajouter le projet'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </>
  )
}
