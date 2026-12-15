'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

const MAX_IMAGES = 20
const MAX_FILE_SIZE = 10 * 1024 * 1024
const WEB_FORMATS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif'])

type Signature = { cloudName: string; apiKey: string; folder: string; timestamp: number; signature: string }
type Upload = { id: string; name: string; progress: number; error?: string }

export type UploadedImage = { url: string; alt: string; inGallery: boolean }

type Props = {
  images: UploadedImage[]
  onChange: (images: UploadedImage[]) => void
  onBusyChange?: (busy: boolean) => void
}

function previewUrl(url: string) {
  return url.includes('/image/upload/') ? url.replace('/image/upload/', '/image/upload/c_fill,w_400,h_300,q_auto/') : url
}

function uploadFile(file: File, sig: Signature, onProgress: (p: number) => void) {
  return new Promise<string>((resolve, reject) => {
    const body = new FormData()
    body.append('file', file)
    body.append('api_key', sig.apiKey)
    body.append('timestamp', String(sig.timestamp))
    body.append('signature', sig.signature)
    body.append('folder', sig.folder)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onerror = () => reject(new Error('Erreur réseau'))
    xhr.onload = () => {
      const data = JSON.parse(xhr.responseText || '{}')
      if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
        const url: string = WEB_FORMATS.has(String(data.format).toLowerCase())
          ? data.secure_url
          : data.secure_url.replace(/\.[a-z0-9]+$/i, '.jpg')
        resolve(url)
      } else {
        reject(new Error(data.error?.message ?? `Erreur Cloudinary (${xhr.status})`))
      }
    }
    xhr.send(body)
  })
}

export default function ImageUploader({ images, onChange, onBusyChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploads, setUploads] = useState<Upload[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const [message, setMessage] = useState('')
  const imagesRef = useRef(images)
  useEffect(() => {
    imagesRef.current = images
  }, [images])

  const isUploading = uploads.some((u) => !u.error && u.progress < 100)

  const handleFiles = async (fileList: FileList | File[]) => {
    setMessage('')
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
    if (files.length === 0) return

    const room = MAX_IMAGES - imagesRef.current.length
    if (room <= 0) {
      setMessage(`Maximum ${MAX_IMAGES} images par projet`)
      return
    }
    const accepted = files.slice(0, room)
    if (files.length > room) setMessage(`Seules les ${room} premières images ont été ajoutées (max ${MAX_IMAGES})`)

    let sig: Signature
    try {
      const res = await fetch('/api/admin/upload-signature', { method: 'POST' })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.error ?? 'Impossible de préparer l’upload')
      sig = data
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Impossible de préparer l’upload')
      return
    }

    const batch: Upload[] = accepted.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      name: file.name,
      progress: 0,
      error: file.size > MAX_FILE_SIZE ? 'Fichier trop lourd (10 Mo max)' : undefined,
    }))
    setUploads((prev) => [...prev, ...batch])
    onBusyChange?.(true)

    const update = (id: string, patch: Partial<Upload>) =>
      setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)))

    const results = await Promise.all(
      accepted.map(async (file, i) => {
        const { id, error } = batch[i]
        if (error) return null
        try {
          const url = await uploadFile(file, sig, (progress) => update(id, { progress }))
          update(id, { progress: 100 })
          return url
        } catch (err) {
          update(id, { error: err instanceof Error ? err.message : 'Échec de l’upload' })
          return null
        }
      })
    )

    const uploaded = results.filter((u): u is string => Boolean(u))
    if (uploaded.length) onChange([...imagesRef.current, ...uploaded.map((url) => ({ url, alt: '', inGallery: true }))])
    setUploads((prev) => prev.filter((u) => !batch.some((b) => b.id === u.id) || u.error))
    onBusyChange?.(false)
  }

  const move = (from: number, to: number) => {
    if (to < 0 || to >= images.length || from === to) return
    const next = [...images]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  const remove = (index: number) => onChange(images.filter((_, i) => i !== index))
  const setAlt = (index: number, alt: string) =>
    onChange(images.map((img, i) => (i === index ? { ...img, alt } : img)))
  const toggleGallery = (index: number) =>
    onChange(images.map((img, i) => (i === index ? { ...img, inGallery: !img.inGallery } : img)))

  const addUrl = () => {
    const url = urlInput.trim()
    if (!url) return
    if (!/^https:\/\/res\.cloudinary\.com\//.test(url)) {
      setMessage('Seules les URL https://res.cloudinary.com/... sont acceptées')
      return
    }
    if (images.some((i) => i.url === url)) {
      setMessage('Cette image est déjà dans la liste')
      return
    }
    onChange([...images, { url, alt: '', inGallery: true }])
    setUrlInput('')
    setMessage('')
  }

  const isFileDrag = (e: React.DragEvent) => e.dataTransfer.types.includes('Files')

  return (
    <div className="space-y-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), inputRef.current?.click())}
        onDragOver={(e) => {
          if (!isFileDrag(e)) return
          e.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          if (!isFileDrag(e)) return
          e.preventDefault()
          setIsDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={`flex flex-col items-center justify-center gap-2  border-2 border-dashed p-8 text-center cursor-pointer transition-colors ${
          isDragging ? 'border-blue-400 bg-blue-500/10' : 'border-white/30 hover:border-white/60 hover:bg-white/5'
        }`}
      >
        <span className="text-4xl" aria-hidden="true">📷</span>
        <span className="text-white font-semibold">Glisse tes images ici ou clique pour choisir</span>
        <span className="text-slate-400 text-xs">JPG, PNG, WebP, HEIC… · 10 Mo max par image · plusieurs à la fois</span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.heic,.heif"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) handleFiles(e.target.files)
            e.target.value = ''
          }}
        />
      </div>

      {message && <p role="alert" className="text-amber-300 text-sm">{message}</p>}

      {uploads.length > 0 && (
        <ul className="space-y-2" aria-live="polite">
          {uploads.map((u) => (
            <li key={u.id} className="text-sm">
              <div className="flex justify-between gap-4 text-slate-300">
                <span className="truncate">{u.name}</span>
                {u.error ? (
                  <button type="button" onClick={() => setUploads((p) => p.filter((x) => x.id !== u.id))} className="text-red-300 shrink-0">
                    {u.error} ✕
                  </button>
                ) : (
                  <span className="shrink-0">{u.progress}%</span>
                )}
              </div>
              {!u.error && (
                <div className="h-1.5 mt-1 bg-white/10 overflow-hidden">
                  <div className="h-full bg-blue-500 transition-all" style={{ width: `${u.progress}%` }} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {images.length > 0 && (
        <>
          <p className="text-xs text-slate-400">
            Glisse les images pour changer l&apos;ordre. La <b className="text-slate-200">première</b> est l&apos;image principale
            (carte du projet, accueil, Google). Décoche « Galerie » pour qu&apos;une image ne serve que de vignette et
            n&apos;apparaisse pas dans la galerie de la page du projet.
          </p>
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {images.map((img, index) => (
              <li
                key={img.url}
                onDragOver={(e) => {
                  if (dragIndex === null) return
                  e.preventDefault()
                }}
                onDrop={(e) => {
                  if (dragIndex === null) return
                  e.preventDefault()
                  move(dragIndex, index)
                  setDragIndex(null)
                }}
                className={`relative group overflow-hidden border-2 bg-black/30 ${
                  index === 0 ? 'border-yellow-400' : 'border-white/10'
                } ${dragIndex === index ? 'opacity-40' : ''}`}
              >
                <div
                  className="relative aspect-[4/3] cursor-grab active:cursor-grabbing"
                  draggable
                  onDragStart={(e) => {
                    setDragIndex(index)
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragEnd={() => setDragIndex(null)}
                >
                  <Image
                    src={previewUrl(img.url)}
                    alt={img.alt || `Image ${index + 1}`}
                    fill
                    sizes="200px"
                    className={`object-cover pointer-events-none ${img.inGallery ? '' : 'opacity-50 grayscale'}`}
                  />
                </div>

                {!img.inGallery && (
                  <span className="absolute top-1.5 right-1.5 bg-slate-900/90 text-slate-200 text-[10px] font-bold uppercase px-2 py-0.5">
                    Hors galerie
                  </span>
                )}

                {index === 0 && (
                  <span className="absolute top-1.5 left-1.5 bg-yellow-400 text-slate-900 text-[10px] font-bold uppercase px-2 py-0.5">
                    Principale
                  </span>
                )}

                <div className="flex items-center justify-between gap-1 p-1.5 bg-slate-900/90">
                  <div className="flex gap-1">
                    <button type="button" onClick={() => move(index, index - 1)} disabled={index === 0}
                      aria-label="Déplacer vers la gauche" className="w-8 h-8 bg-white/10 hover:bg-white/20 text-white disabled:opacity-30">
                      ←
                    </button>
                    <button type="button" onClick={() => move(index, index + 1)} disabled={index === images.length - 1}
                      aria-label="Déplacer vers la droite" className="w-8 h-8 bg-white/10 hover:bg-white/20 text-white disabled:opacity-30">
                      →
                    </button>
                    {index !== 0 && (
                      <button type="button" onClick={() => move(index, 0)}
                        aria-label="Définir comme image principale" title="Définir comme image principale"
                        className="w-8 h-8 bg-white/10 hover:bg-yellow-400 hover:text-slate-900 text-white">
                        ★
                      </button>
                    )}
                  </div>
                  <button type="button" onClick={() => remove(index)}
                    aria-label="Retirer cette image" className="w-8 h-8 bg-red-600/80 hover:bg-red-600 text-white">
                    ✕
                  </button>
                </div>

                <label className="block p-1.5 bg-slate-900/90 border-t border-white/10">
                  <span className="sr-only">Texte alternatif de l&apos;image {index + 1}</span>
                  <input
                    type="text"
                    value={img.alt}
                    onChange={(e) => setAlt(index, e.target.value)}
                    maxLength={200}
                    placeholder="Texte alternatif (ce que montre l’image)"
                    className="w-full bg-white/10 border border-white/10 px-2 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </label>

                <label className="flex items-center gap-2 p-1.5 bg-slate-900/90 border-t border-white/10 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={img.inGallery}
                    onChange={() => toggleGallery(index)}
                    className="accent-yellow-400"
                  />
                  Afficher dans la galerie
                </label>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500">
            Le texte alternatif décrit l&apos;image pour Google Images et les lecteurs d&apos;écran (ex. « Page d&apos;accueil du site
            sur mobile »). Laissé vide, un texte générique est utilisé.
          </p>
        </>
      )}

      <details className="text-sm text-slate-400">
        <summary className="cursor-pointer select-none">Ajouter une image par URL Cloudinary</summary>
        <div className="flex gap-2 mt-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addUrl())}
            placeholder="https://res.cloudinary.com/..."
            className="flex-1 min-w-0 p-3 bg-white/10 border border-white/20 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button type="button" onClick={addUrl} className="px-4 bg-white/20 hover:bg-white/30 text-white font-semibold">
            Ajouter
          </button>
        </div>
      </details>

      {isUploading && <p className="text-xs text-blue-300">Upload en cours… attends la fin avant d&apos;enregistrer.</p>}
    </div>
  )
}
