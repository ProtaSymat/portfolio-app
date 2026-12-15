'use client'

import { useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import type { Project } from '@/generated/prisma/client'
import LocaleFlag from './LocaleFlag'
import ImageUploader, { type UploadedImage } from './ImageUploader'
import AdminPageHeader, { secondaryButtonClass } from './admin/AdminPageHeader'
import SaveBar from './admin/SaveBar'
import { useUnsavedChanges } from './admin/useUnsavedChanges'

const RichTextEditor = dynamic(() => import('./RichTextEditor'), {
  ssr: false,
  loading: () => <div className="min-h-[224px] border border-white/20 bg-white/10" />,
})

const inputClass =
  'w-full p-3 bg-white/10 border border-white/20 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/60'
const labelClass = 'block text-sm font-medium text-gray-300 mb-2'
const hintClass = 'text-xs text-gray-500 mt-1'
const FORM_ID = 'project-form'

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
  return urls.map((url) => ({
    url,
    alt: project.imageAlts[project.images.indexOf(url)] ?? '',
    inGallery: !project.galleryHidden.includes(url),
  }))
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="border border-white/20 p-5 sm:p-6 space-y-6">
      <div>
        <h2 className="text-lg font-bold text-white">{title}</h2>
        {description && <p className="text-sm text-gray-400 mt-1">{description}</p>}
      </div>
      {children}
    </section>
  )
}

export default function ProjectForm({ project }: { project?: Project }) {
  const router = useRouter()
  const isEdit = Boolean(project)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState('')
  const [lang, setLang] = useState<'en' | 'fr'>('en')
  const [initial] = useState(() => ({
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
  }))
  const [formData, setFormData] = useState(initial)
  const dirty = JSON.stringify(formData) !== JSON.stringify(initial)
  useUnsavedChanges(dirty && !isSaving)

  const update = <K extends keyof typeof formData>(key: K, value: (typeof formData)[K]) =>
    setFormData((prev) => ({ ...prev, [key]: value }))

  const handleTitle = (title: string) => {
    setFormData((prev) => ({ ...prev, title, slug: slugTouched ? prev.slug : slugify(title) }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isUploading) return
    setError('')
    if (!formData.title.trim()) {
      setLang('en')
      setError('Le titre anglais est obligatoire (onglet Anglais).')
      return
    }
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
          galleryHidden: formData.images.filter((i) => !i.inGallery).map((i) => i.url),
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

  const frFilled = Boolean(formData.titleFr.trim() || formData.descriptionFr.replace(/<[^>]*>/g, '').trim())

  return (
    <>
      <Link href="/admin/dashboard" className="inline-block text-sm text-gray-400 hover:text-white mb-4">
        ← Retour aux projets
      </Link>
      <AdminPageHeader title={isEdit ? 'Modifier le projet' : 'Nouveau projet'} description={isEdit ? project!.title : undefined}>
        {isEdit && project!.published && (
          <a href={`/projects/${project!.slug}`} target="_blank" rel="noopener noreferrer" className={secondaryButtonClass}>
            Voir sur le site ↗
          </a>
        )}
      </AdminPageHeader>

      <form id={FORM_ID} onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        {error && (
          <p role="alert" className="bg-red-600/20 border border-red-500 text-red-200 p-4">
            {error}
          </p>
        )}

        <Section title="Visibilité">
          <fieldset className="flex flex-wrap items-center gap-3">
            <legend className="sr-only">Statut</legend>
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
                    : 'border-white/20 text-gray-300 hover:bg-white/10'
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
          <label htmlFor="highlight" className="flex items-center gap-3 text-gray-300 cursor-pointer">
            <input type="checkbox" id="highlight" checked={formData.highlight}
              onChange={(e) => update('highlight', e.target.checked)} className="w-5 h-5" />
            <span>
              <b className="text-white">★ Mettre en avant</b> — affiché dans le carrousel de la page d&apos;accueil
            </span>
          </label>
        </Section>

        <Section title="Contenu" description="Le texte anglais est obligatoire. Sans version française, le site affiche l’anglais aux visiteurs francophones.">
          <div role="tablist" aria-label="Langue du contenu" className="flex border-b border-white/20">
            {([
              { value: 'en', label: 'Anglais', badge: null },
              { value: 'fr', label: 'Français', badge: frFilled ? '✓' : 'optionnel' },
            ] as const).map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                id={`tab-${tab.value}`}
                aria-selected={lang === tab.value}
                aria-controls={`panel-${tab.value}`}
                onClick={() => setLang(tab.value)}
                className={`px-4 py-3 text-sm -mb-px border-b-2 transition-colors ${
                  lang === tab.value ? 'border-white text-white' : 'border-transparent text-gray-400 hover:text-white'
                }`}
              >
                <LocaleFlag locale={tab.value} className="inline-block w-4 h-[11px] align-[-1px] mr-2" />
                {tab.label}
                {tab.badge && <span className="ml-2 text-xs opacity-60">{tab.badge}</span>}
              </button>
            ))}
          </div>

          <div role="tabpanel" id="panel-en" aria-labelledby="tab-en" hidden={lang !== 'en'} className="space-y-6">
            <div>
              <label htmlFor="title" className={labelClass}>Titre</label>
              <input id="title" type="text" value={formData.title} onChange={(e) => handleTitle(e.target.value)}
                className={inputClass} placeholder="My great project" maxLength={120} />
            </div>
            <div>
              <label htmlFor="description" className={labelClass}>Description</label>
              <RichTextEditor id="description" value={formData.description}
                onChange={(html) => update('description', html)} placeholder="Description (EN)" />
              <p className={hintClass}>Les ~155 premiers caractères servent de description Google : commence par une phrase qui résume le projet.</p>
            </div>
          </div>

          <div role="tabpanel" id="panel-fr" aria-labelledby="tab-fr" hidden={lang !== 'fr'} className="space-y-6">
            <div>
              <label htmlFor="titleFr" className={labelClass}>Titre</label>
              <input id="titleFr" type="text" value={formData.titleFr}
                onChange={(e) => update('titleFr', e.target.value)}
                className={inputClass} placeholder={formData.title || 'Mon super projet'} maxLength={120} />
              <p className={hintClass}>Vide = titre anglais affiché.</p>
            </div>
            <div>
              <label htmlFor="descriptionFr" className={labelClass}>Description</label>
              <RichTextEditor id="descriptionFr" value={formData.descriptionFr}
                onChange={(html) => update('descriptionFr', html)} placeholder="Description (FR)" />
            </div>
          </div>
        </Section>

        <Section title="Informations">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="slug" className={labelClass}>Adresse de la page (slug)</label>
              <div className="flex items-stretch">
                <span className="flex items-center px-3 bg-white/5 border border-r-0 border-white/20 text-gray-500 text-sm">/projects/</span>
                <input id="slug" type="text" value={formData.slug}
                  onChange={(e) => { setSlugTouched(true); update('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-')) }}
                  onBlur={() => update('slug', slugify(formData.slug))}
                  className={inputClass} placeholder="my-great-project" pattern="[a-z0-9]+(-[a-z0-9]+)*" required />
              </div>
              <p className={hintClass}>
                {isEdit ? 'Changer le slug change l’URL publique (les anciens liens ne marcheront plus).' : 'Généré à partir du titre.'}
              </p>
            </div>
            <div>
              <label htmlFor="category" className={labelClass}>Catégorie</label>
              <select id="category" value={formData.category}
                onChange={(e) => update('category', e.target.value as Project['category'])}
                className={`${inputClass} bg-primary`}>
                <option value="personal">Personnel</option>
                <option value="professional">Professionnel</option>
                <option value="academic">Académique</option>
                <option value="fun">Ludique (jeux, expériences…)</option>
              </select>
            </div>
            <div>
              <label htmlFor="techStack" className={labelClass}>Technologies</label>
              <input id="techStack" type="text" value={formData.techStack}
                onChange={(e) => update('techStack', e.target.value)}
                className={inputClass} placeholder="React, Next.js, Three.js" />
              <p className={hintClass}>Séparées par des virgules.</p>
            </div>
            <div>
              <label htmlFor="year" className={labelClass}>Année</label>
              <input id="year" type="number" value={formData.year}
                onChange={(e) => update('year', e.target.value)}
                className={inputClass} placeholder="2025" min="1990" max={new Date().getFullYear() + 1} />
            </div>
          </div>
        </Section>

        <Section title="Images" description="La première image sert de couverture (liste des projets, partage sur les réseaux).">
          <ImageUploader
            images={formData.images}
            onChange={(images) => update('images', images)}
            onBusyChange={setIsUploading}
          />
        </Section>

        <Section title="Liens">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label htmlFor="githubUrl" className={labelClass}>Code source (GitHub)</label>
              <input id="githubUrl" type="url" value={formData.githubUrl}
                onChange={(e) => update('githubUrl', e.target.value)}
                className={inputClass} placeholder="https://github.com/..." />
            </div>
            <div>
              <label htmlFor="liveUrl" className={labelClass}>Site en ligne</label>
              <input id="liveUrl" type="url" value={formData.liveUrl}
                onChange={(e) => update('liveUrl', e.target.value)}
                className={inputClass} placeholder="https://monprojet.vercel.app" />
            </div>
          </div>
        </Section>
      </form>

      <SaveBar
        dirty={dirty}
        saving={isSaving}
        form={FORM_ID}
        disabled={isUploading}
        saveLabel={isUploading ? 'Upload en cours…' : isEdit ? 'Sauvegarder' : 'Ajouter le projet'}
        status={isEdit || dirty ? undefined : <span className="text-gray-400">Nouveau projet</span>}
        secondary={
          <Link href="/admin/dashboard" className={secondaryButtonClass}>
            Annuler
          </Link>
        }
      />
    </>
  )
}
