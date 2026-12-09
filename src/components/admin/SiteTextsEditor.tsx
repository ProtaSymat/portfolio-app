'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Locale } from '@/i18n/config'
import type { SiteTextRow } from '@/lib/site-texts-admin'
import { textLabels, textSections } from '@/i18n/text-labels'
import LocaleFlag from '../LocaleFlag'
import SaveBar from './SaveBar'
import { useUnsavedChanges } from './useUnsavedChanges'

type Values = Record<string, Record<Locale, string>>

const languages: { locale: Locale; label: string }[] = [
  { locale: 'en', label: 'Anglais' },
  { locale: 'fr', label: 'Français' },
]

const toValues = (rows: SiteTextRow[]): Values =>
  Object.fromEntries(
    rows.map((r) => [r.key, { en: r.overrides.en ?? r.defaults.en, fr: r.overrides.fr ?? r.defaults.fr }])
  )

const sectionOf = (key: string) => key.split('.')[0]

export default function SiteTextsEditor({ initial }: { initial: SiteTextRow[] }) {
  const router = useRouter()
  const [rows, setRows] = useState(initial)
  const [baseline, setBaseline] = useState(() => toValues(initial))
  const [values, setValues] = useState(baseline)
  const [query, setQuery] = useState('')
  const [onlyModified, setOnlyModified] = useState(false)
  const [hideA11y, setHideA11y] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)

  const changes = rows.flatMap((r) =>
    languages
      .filter(({ locale }) => values[r.key][locale] !== baseline[r.key][locale])
      .map(({ locale }) => ({ key: r.key, locale, value: values[r.key][locale] }))
  )
  const dirty = changes.length > 0
  useUnsavedChanges(dirty && !saving)

  const isModified = (r: SiteTextRow, locale: Locale) => {
    const v = values[r.key][locale].trim()
    return v !== '' && v !== r.defaults[locale]
  }

  const q = query.trim().toLowerCase()
  const visible = rows.filter((r) => {
    const meta = textLabels[r.key]
    if (hideA11y && meta?.a11y) return false
    if (onlyModified && !languages.some(({ locale }) => isModified(r, locale))) return false
    if (!q) return true
    return [r.key, meta?.label ?? '', values[r.key].en, values[r.key].fr].some((s) => s.toLowerCase().includes(q))
  })

  const sectionOrder = [...new Set([...Object.keys(textSections), ...rows.map((r) => sectionOf(r.key))])]
  const grouped = sectionOrder
    .map((section) => ({ section, rows: visible.filter((r) => sectionOf(r.key) === section) }))
    .filter((g) => g.rows.length > 0)

  const setValue = (key: string, locale: Locale, value: string) => {
    setMessage(null)
    setValues((v) => ({ ...v, [key]: { ...v[key], [locale]: value } }))
  }

  const save = async () => {
    setSaving(true)
    setMessage(null)
    try {
      const res = await fetch('/api/site-texts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changes }),
      })
      if (res.status === 401) return router.push('/admin/login')
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) throw new Error(data?.error ?? 'Erreur serveur')
      const fresh: SiteTextRow[] = data.rows
      const freshValues = toValues(fresh)
      setRows(fresh)
      setBaseline(freshValues)
      setValues(freshValues)
      setMessage({ type: 'ok', text: `✓ ${changes.length} texte${changes.length > 1 ? 's' : ''} enregistré${changes.length > 1 ? 's' : ''} — le site est à jour.` })
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Erreur réseau' })
    } finally {
      setSaving(false)
    }
  }

  const modifiedCount = rows.filter((r) => languages.some(({ locale }) => isModified(r, locale))).length

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center gap-4 mb-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un texte…"
          aria-label="Rechercher un texte"
          className="w-full lg:w-80 p-3 bg-white/10 border border-white/20 text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white/60"
        />
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input type="checkbox" checked={onlyModified} onChange={(e) => setOnlyModified(e.target.checked)} className="w-4 h-4" />
          Seulement les textes personnalisés ({modifiedCount})
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
          <input type="checkbox" checked={hideA11y} onChange={(e) => setHideA11y(e.target.checked)} className="w-4 h-4" />
          Masquer les textes d&apos;accessibilité
        </label>
      </div>

      <nav aria-label="Sections" className="flex flex-wrap gap-2 mb-8">
        {grouped.map((g) => (
          <a key={g.section} href={`#section-${g.section}`}
            className="px-3 py-1.5 text-sm border border-white/30 text-white/80 hover:border-white hover:text-white">
            {textSections[g.section]?.label ?? g.section} <span className="opacity-50">{g.rows.length}</span>
          </a>
        ))}
      </nav>

      {grouped.length === 0 && (
        <p className="text-center text-gray-400 py-16 border border-dashed border-white/20">Aucun texte ne correspond.</p>
      )}

      <div className="flex flex-col gap-10">
        {grouped.map((g) => (
          <section key={g.section} id={`section-${g.section}`} aria-labelledby={`title-${g.section}`} className="scroll-mt-36">
            <h2 id={`title-${g.section}`} className="text-xl font-bold text-white">{textSections[g.section]?.label ?? g.section}</h2>
            {textSections[g.section]?.description && (
              <p className="text-sm text-gray-400 mt-1">{textSections[g.section]!.description}</p>
            )}
            <div className="mt-4 border border-white/20 divide-y divide-white/10">
              {g.rows.map((r) => {
                const meta = textLabels[r.key]
                return (
                  <div key={r.key} className="p-4">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-3">
                      <span className="text-white font-semibold">{meta?.label ?? r.key}</span>
                      <code className="text-[11px] text-gray-500">{r.key}</code>
                      {meta?.a11y && (
                        <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 bg-white/10 text-gray-300"
                          title="Lu par les lecteurs d'écran ou affiché en info-bulle, pas visible directement">
                          Accessibilité
                        </span>
                      )}
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      {languages.map(({ locale, label }) => {
                        const value = values[r.key][locale]
                        const modified = isModified(r, locale)
                        const changed = value !== baseline[r.key][locale]
                        const long = meta?.long || r.defaults[locale].length > 70
                        return (
                          <div key={locale}>
                            <div className="flex items-center justify-between text-xs mb-1">
                              <label htmlFor={`${r.key}-${locale}`} className="text-gray-400">
                                <LocaleFlag locale={locale} className="inline-block w-4 h-[11px] align-[-1px] mr-1.5" />
                                {label}
                                {modified && <span className="ml-2 text-sky-300">personnalisé</span>}
                                {changed && <span className="ml-2 text-amber-300">● non enregistré</span>}
                              </label>
                              {modified && (
                                <button type="button" onClick={() => setValue(r.key, locale, r.defaults[locale])}
                                  className="text-gray-400 hover:text-white underline" title={`Par défaut : ${r.defaults[locale]}`}>
                                  Rétablir le texte d&apos;origine
                                </button>
                              )}
                            </div>
                            <textarea
                              id={`${r.key}-${locale}`}
                              value={value}
                              onChange={(e) => setValue(r.key, locale, e.target.value)}
                              rows={long ? 3 : 1}
                              maxLength={2000}
                              placeholder={r.defaults[locale] || '(vide)'}
                              className={`w-full p-2 bg-white/10 border text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/60 resize-y ${
                                changed ? 'border-amber-400/70' : modified ? 'border-sky-400/50' : 'border-white/20'
                              }`}
                            />
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      <SaveBar
        dirty={dirty}
        saving={saving}
        onSave={save}
        disabled={!dirty}
        saveLabel={dirty ? `Enregistrer (${changes.length})` : 'Enregistrer'}
        onReset={() => {
          setValues(baseline)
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
