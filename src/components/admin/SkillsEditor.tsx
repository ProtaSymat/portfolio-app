'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { AdminSkillCategory } from '@/lib/skills-admin'
import { skillIcons } from '@/lib/skill-icons'

const MAX_PROOF = 160
import LocaleFlag from '../LocaleFlag'
import SaveBar from './SaveBar'
import { useUnsavedChanges } from './useUnsavedChanges'

type Status = AdminSkillCategory['skills'][number]['status']
type EditorSkill = AdminSkillCategory['skills'][number] & { uid: string }
type EditorCategory = Omit<AdminSkillCategory, 'skills'> & { uid: string; skills: EditorSkill[] }

const statuses: { value: Status; label: string; hint: string; on: string }[] = [
  { value: 'mastered', label: 'Maîtrisé', hint: 'affiché normalement', on: 'bg-green-500/25 border-green-400 text-green-100' },
  { value: 'learning', label: 'En apprentissage', hint: 'cadre en pointillés sur le site', on: 'bg-sky-500/25 border-sky-400 text-sky-100' },
  { value: 'hidden', label: 'Masqué', hint: 'pas affiché sur le site', on: 'bg-white/15 border-white/50 text-white/80' },
]

const inputClass =
  'w-full min-w-0 px-2 py-1.5 bg-white/10 border border-white/20 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/60'
const iconButton = 'w-7 h-7 shrink-0 bg-white/10 hover:bg-white/20 text-white text-sm disabled:opacity-30'

let counter = 0
const uid = () => `new-${++counter}`

function toEditor(categories: AdminSkillCategory[]): EditorCategory[] {
  return categories.map((c) => ({
    ...c,
    uid: `c${c.id}`,
    skills: c.skills.map((s) => ({ ...s, uid: `s${s.id}` })),
  }))
}

const toPayload = (categories: EditorCategory[]): AdminSkillCategory[] =>
  categories.map((c) => ({
    id: c.id,
    name: c.name.trim(),
    nameFr: c.nameFr.trim(),
    skills: c.skills.map((s) => ({
      id: s.id,
      name: s.name.trim(),
      nameFr: s.nameFr.trim(),
      status: s.status,
      featured: s.featured,
      proof: s.proof.trim(),
      proofFr: s.proofFr.trim(),
    })),
  }))
const serialize = (categories: EditorCategory[]) => JSON.stringify(toPayload(categories))

function moveItem<T>(list: T[], from: number, to: number) {
  if (to < 0 || to >= list.length) return list
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export default function SkillsEditor({ initial }: { initial: AdminSkillCategory[] }) {
  const router = useRouter()
  const [baseline, setBaseline] = useState(() => toEditor(initial))
  const [categories, setCategories] = useState(baseline)
  const [newSkill, setNewSkill] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  const dirty = serialize(categories) !== serialize(baseline)
  useUnsavedChanges(dirty && !saving)

  const counts = statuses.map((s) => ({
    ...s,
    count: categories.reduce((n, c) => n + c.skills.filter((sk) => sk.status === s.value).length, 0),
  }))

  const change = (fn: (draft: EditorCategory[]) => EditorCategory[]) => {
    setMessage(null)
    setCategories(fn)
  }
  const updateCategory = (cu: string, patch: Partial<EditorCategory>) =>
    change((list) => list.map((c) => (c.uid === cu ? { ...c, ...patch } : c)))
  const updateSkill = (cu: string, su: string, patch: Partial<EditorSkill>) =>
    change((list) =>
      list.map((c) => (c.uid === cu ? { ...c, skills: c.skills.map((s) => (s.uid === su ? { ...s, ...patch } : s)) } : c))
    )

  const moveSkillToCategory = (from: string, su: string, to: string) =>
    change((list) => {
      const skill = list.find((c) => c.uid === from)?.skills.find((s) => s.uid === su)
      if (!skill) return list
      return list.map((c) => {
        if (c.uid === from) return { ...c, skills: c.skills.filter((s) => s.uid !== su) }
        if (c.uid === to) return { ...c, skills: [...c.skills, skill] }
        return c
      })
    })

  const addSkill = (cu: string) => {
    const name = (newSkill[cu] ?? '').trim()
    if (!name) return
    const exists = categories.some((c) => c.skills.some((s) => s.name.trim().toLowerCase() === name.toLowerCase()))
    if (exists) {
      setMessage({ type: 'error', text: `« ${name} » existe déjà.` })
      return
    }
    change((list) =>
      list.map((c) => (c.uid === cu ? { ...c, skills: [...c.skills, { uid: uid(), name, nameFr: '', status: 'mastered', featured: false, proof: '', proofFr: '' }] } : c))
    )
    setNewSkill((v) => ({ ...v, [cu]: '' }))
  }

  const removeCategory = (category: EditorCategory) => {
    if (
      category.skills.length > 0 &&
      !confirm(`Supprimer la catégorie « ${category.name || 'sans nom'} » et ses ${category.skills.length} compétence(s) ?`)
    ) {
      return
    }
    change((list) => list.filter((c) => c.uid !== category.uid))
  }

  const save = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch('/api/skills', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: toPayload(categories) }),
      })
      if (res.status === 401) return router.push('/admin/login')
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) throw new Error(data?.error ?? 'Erreur serveur')
      const fresh = toEditor(data.categories)
      setBaseline(fresh)
      setCategories(fresh)
      setMessage({ type: 'ok', text: '✓ Compétences enregistrées — le site est à jour.' })
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Erreur réseau' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 mb-6 text-sm text-gray-400">
        {counts.map((s) => (
          <li key={s.value} className="flex items-center gap-2">
            <span className={`px-2 py-0.5 border text-xs ${s.on}`}>{s.label}</span>
            {s.hint} · <b className="text-white">{s.count}</b>
          </li>
        ))}
      </ul>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
        <div className="flex flex-col gap-6">
          {categories.map((category, ci) => (
            <section key={category.uid} aria-label={`Catégorie ${category.name}`} className="border border-white/20">
              <div className="flex flex-wrap items-center gap-2 p-3 bg-white/5 border-b border-white/20">
                <div className="flex gap-1">
                  <button type="button" className={iconButton} disabled={ci === 0} aria-label="Monter la catégorie"
                    onClick={() => change((list) => moveItem(list, ci, ci - 1))}>↑</button>
                  <button type="button" className={iconButton} disabled={ci === categories.length - 1} aria-label="Descendre la catégorie"
                    onClick={() => change((list) => moveItem(list, ci, ci + 1))}>↓</button>
                </div>
                <label className="flex items-center gap-2 flex-1 min-w-40">
                  <LocaleFlag locale="en" className="inline-block w-4 h-[11px] align-[-1px] shrink-0" />
                  <input value={category.name} onChange={(e) => updateCategory(category.uid, { name: e.target.value })}
                    className={`${inputClass} font-bold`} placeholder="Nom de la catégorie" maxLength={40} aria-label="Nom de la catégorie (anglais)" />
                </label>
                <label className="flex items-center gap-2 flex-1 min-w-40">
                  <LocaleFlag locale="fr" className="inline-block w-4 h-[11px] align-[-1px] shrink-0" />
                  <input value={category.nameFr} onChange={(e) => updateCategory(category.uid, { nameFr: e.target.value })}
                    className={inputClass} placeholder={category.name || 'Nom en français'} maxLength={40} aria-label="Nom de la catégorie (français)" />
                </label>
                <button type="button" onClick={() => removeCategory(category)}
                  className="px-2 py-1.5 text-xs text-red-300 border border-red-500/40 hover:bg-red-600 hover:text-white">
                  Supprimer
                </button>
              </div>

              {category.skills.length === 0 ? (
                <p className="p-4 text-sm text-gray-500">Aucune compétence : une catégorie vide n&apos;est pas affichée sur le site.</p>
              ) : (
                <ol className="divide-y divide-white/10">
                  {category.skills.map((skill, si) => (
                    <li key={skill.uid} className={`flex flex-wrap items-center gap-2 px-3 py-2 ${skill.status === 'hidden' ? 'opacity-60' : ''}`}>
                      <div className="flex gap-1">
                        <button type="button" className={iconButton} disabled={si === 0} aria-label={`Monter ${skill.name}`}
                          onClick={() => updateCategory(category.uid, { skills: moveItem(category.skills, si, si - 1) })}>↑</button>
                        <button type="button" className={iconButton} disabled={si === category.skills.length - 1} aria-label={`Descendre ${skill.name}`}
                          onClick={() => updateCategory(category.uid, { skills: moveItem(category.skills, si, si + 1) })}>↓</button>
                      </div>
                      <input value={skill.name} onChange={(e) => updateSkill(category.uid, skill.uid, { name: e.target.value })}
                        className={`${inputClass} flex-1 basis-32`} maxLength={40} aria-label="Nom" />
                      <input value={skill.nameFr} onChange={(e) => updateSkill(category.uid, skill.uid, { nameFr: e.target.value })}
                        className={`${inputClass} flex-1 basis-28`} maxLength={40} placeholder="Nom FR" aria-label={`Nom français de ${skill.name}`} />
                      <span
                        title={skillIcons[skill.name.trim()] ? 'Logo affiché sur la tête 3D au survol' : 'Pas de logo pour la tête 3D (un « ? » est affiché)'}
                        className={`w-8 text-center text-[10px] font-bold ${skillIcons[skill.name.trim()] ? 'text-green-300' : 'text-white/25'}`}
                      >
                        3D
                      </span>
                      <div role="radiogroup" aria-label={`Statut de ${skill.name}`} className="flex">
                        {statuses.map((s) => (
                          <button key={s.value} type="button" role="radio" aria-checked={skill.status === s.value} title={s.hint}
                            onClick={() => updateSkill(category.uid, skill.uid, { status: s.value })}
                            className={`px-2 py-1.5 text-xs border -ml-px first:ml-0 transition-colors ${
                              skill.status === s.value ? `${s.on} relative z-10` : 'border-white/20 text-white/50 hover:text-white'
                            }`}>
                            {s.label}
                          </button>
                        ))}
                      </div>
                      {categories.length > 1 && (
                        <select value={category.uid} aria-label={`Catégorie de ${skill.name}`}
                          onChange={(e) => moveSkillToCategory(category.uid, skill.uid, e.target.value)}
                          className="px-2 py-1.5 bg-primary border border-white/20 text-white text-xs max-w-32">
                          {categories.map((c) => (
                            <option key={c.uid} value={c.uid}>{c.name || 'Sans nom'}</option>
                          ))}
                        </select>
                      )}
                      <button type="button" aria-pressed={skill.featured} title="Mis en avant : étiquette plus grande sur le site"
                        aria-label={`Mettre en avant ${skill.name}`}
                        onClick={() => updateSkill(category.uid, skill.uid, { featured: !skill.featured })}
                        className={`w-7 h-7 text-sm border ${skill.featured ? 'bg-amber-400/25 border-amber-300 text-amber-200' : 'border-white/20 text-white/40 hover:text-white'}`}>★</button>
                      <button type="button" aria-label={`Supprimer ${skill.name}`} title="Supprimer"
                        onClick={() => updateCategory(category.uid, { skills: category.skills.filter((s) => s.uid !== skill.uid) })}
                        className="w-7 h-7 text-red-300 hover:bg-red-600 hover:text-white">✕</button>
                      {skill.status !== 'hidden' && (
                        <div className="basis-full flex flex-wrap gap-2 pl-16">
                          <label className="flex items-center gap-2 flex-1 basis-60">
                            <LocaleFlag locale="en" className="inline-block w-4 h-[11px] shrink-0" />
                            <input value={skill.proof} onChange={(e) => updateSkill(category.uid, skill.uid, { proof: e.target.value })}
                              className={`${inputClass} text-xs`} maxLength={MAX_PROOF} placeholder="Proof (e.g. 4 years of professional experience: APIs and back office)"
                              aria-label={`Justificatif anglais de ${skill.name}`} />
                          </label>
                          <label className="flex items-center gap-2 flex-1 basis-60">
                            <LocaleFlag locale="fr" className="inline-block w-4 h-[11px] shrink-0" />
                            <input value={skill.proofFr} onChange={(e) => updateSkill(category.uid, skill.uid, { proofFr: e.target.value })}
                              className={`${inputClass} text-xs`} maxLength={MAX_PROOF} placeholder="Justificatif (ex. 4 ans d’expérience pro : API et back-office)"
                              aria-label={`Justificatif français de ${skill.name}`} />
                          </label>
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}

              <form
                className="flex gap-2 p-3 border-t border-white/10"
                onSubmit={(e) => {
                  e.preventDefault()
                  addSkill(category.uid)
                }}
              >
                <input value={newSkill[category.uid] ?? ''} onChange={(e) => setNewSkill((v) => ({ ...v, [category.uid]: e.target.value }))}
                  className={inputClass} placeholder="Nouvelle compétence (ex. Vue.js) puis Entrée" maxLength={40}
                  aria-label={`Ajouter une compétence à ${category.name}`} />
                <button type="submit" className="px-3 py-1.5 text-sm bg-white/10 hover:bg-white/20 text-white whitespace-nowrap">+ Ajouter</button>
              </form>
            </section>
          ))}

          <button type="button"
            onClick={() => change((list) => [...list, { uid: uid(), name: '', nameFr: '', skills: [] }])}
            className="py-4 border border-dashed border-white/30 hover:border-white text-white/80 hover:text-white transition-colors">
            + Ajouter une catégorie
          </button>
        </div>

        <aside aria-label="Aperçu" className="lg:sticky lg:top-32 border border-white/20 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-400 mb-4">Aperçu sur le site (anglais)</p>
          <div className="flex flex-col gap-6">
            {categories.map((c) => {
              const visible = c.skills.filter((s) => s.status !== 'hidden' && s.name.trim())
              if (visible.length === 0) return null
              return (
                <div key={c.uid}>
                  <h3 className="text-secondary font-akira text-sm mb-2 italic">{c.name || '—'}</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {visible.map((s) => (
                      <li key={s.uid} title={s.proofFr || s.proof || undefined}
                        className={`px-2 py-0.5 border border-secondary text-secondary font-semibold uppercase tracking-widest ${s.featured ? 'text-xs' : 'text-[10px]'} ${s.status === 'learning' ? 'border-dashed' : ''}`}>
                        {s.name}{s.status === 'learning' && '*'}
                      </li>
                    ))}
                  </ul>
                </div>
              )
            })}
          </div>
        </aside>
      </div>

      <SaveBar
        dirty={dirty}
        saving={saving}
        onSave={save}
        disabled={!dirty}
        onReset={() => {
          setCategories(baseline)
          setMessage(null)
        }}
        status={
          message ? (
            <span className={message.type === 'ok' ? 'text-green-400' : 'text-red-400'} role={message.type === 'error' ? 'alert' : undefined}>
              {message.text}
            </span>
          ) : undefined
        }
      />
    </>
  )
}
