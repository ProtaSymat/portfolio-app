'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { AdminRedirect, SitePage } from '@/lib/redirects'
import {
  MAX_NOTE_LENGTH,
  MAX_PATH_LENGTH,
  destinationError,
  isExternal,
  isWildcard,
  matchRule,
  normalizeDestination,
  normalizeSource,
  sourceError,
  splitSuffix,
  traceRedirects,
  type RedirectRule,
} from '@/lib/redirect-rules'
import { primaryButtonClass } from './AdminPageHeader'

type Draft = { id?: number; source: string; destination: string; permanent: boolean; enabled: boolean; note: string }
type Issue = { level: 'error' | 'warn'; text: string }
type Filter = 'all' | 'enabled' | 'disabled' | 'issues'

const emptyDraft: Draft = { source: '', destination: '', permanent: true, enabled: true, note: '' }

const inputClass =
  'w-full min-w-0 px-3 py-2 bg-white/10 border border-white/20 text-white text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-white/60'
const smallButton = 'px-2 py-1 text-xs border border-white/20 text-white/80 hover:text-white hover:border-white transition-colors'

const filters: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Toutes' },
  { value: 'enabled', label: 'Actives' },
  { value: 'disabled', label: 'Désactivées' },
  { value: 'issues', label: 'À vérifier' },
]

function pagePath(value: string) {
  const [path] = splitSuffix(value)
  const lower = path.toLowerCase()
  if (lower === '/fr') return '/'
  return lower.startsWith('/fr/') ? lower.slice(3) : lower
}

function formatDate(iso: string | null) {
  if (!iso) return 'jamais'
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

function analyze(draft: RedirectRule, others: RedirectRule[], pages: SitePage[]): Issue[] {
  const issues: Issue[] = []
  const sourceProblem = sourceError(draft.source)
  if (sourceProblem) issues.push({ level: 'error', text: sourceProblem })
  const destinationProblem = destinationError(draft.destination, draft.source)
  if (destinationProblem) issues.push({ level: 'error', text: destinationProblem })
  if (issues.length > 0) return issues

  if (others.some((r) => r.source === draft.source)) {
    issues.push({ level: 'error', text: 'Une autre redirection utilise déjà cette source' })
  }

  const shadowed = pages.filter((p) => !p.path.includes('#') && matchRule([draft], p.path))
  if (shadowed.length > 0) {
    issues.push({
      level: 'warn',
      text: `Masque ${shadowed.length > 1 ? `${shadowed.length} pages existantes` : 'une page existante'} (${shadowed
        .slice(0, 3)
        .map((p) => p.path)
        .join(', ')}${shadowed.length > 3 ? '…' : ''}) : elle${shadowed.length > 1 ? 's' : ''} ne ser${shadowed.length > 1 ? 'ont' : 'a'} plus accessible${shadowed.length > 1 ? 's' : ''}`,
    })
  }

  if (!isExternal(draft.destination) && !isWildcard(splitSuffix(draft.destination)[0])) {
    const known = pages.some((p) => pagePath(p.path) === pagePath(draft.destination))
    const redirected = matchRule(others.filter((r) => r.enabled), splitSuffix(draft.destination)[0])
    if (!known && !redirected) issues.push({ level: 'warn', text: 'La destination ne correspond à aucune page connue (404 probable)' })
  }

  if (draft.enabled && !isWildcard(draft.source)) {
    const trace = traceRedirects([...others.filter((r) => r.enabled), draft], draft.source)
    if (trace.outcome === 'loop') issues.push({ level: 'error', text: 'Boucle : la destination finit par revenir sur la source' })
    else if (trace.outcome === 'too-long') issues.push({ level: 'error', text: 'Chaîne de redirections trop longue' })
    else if (trace.steps.length > 1) {
      issues.push({
        level: 'warn',
        text: `Chaîne de ${trace.steps.length} redirections : mieux vaut pointer directement vers ${trace.final}`,
      })
    }
  }
  return issues
}

function IssueList({ issues }: { issues: Issue[] }) {
  if (issues.length === 0) return null
  return (
    <ul className="flex flex-col gap-1 text-xs">
      {issues.map((issue) => (
        <li key={issue.text} className={issue.level === 'error' ? 'text-red-300' : 'text-amber-300'}>
          {issue.level === 'error' ? '✕' : '⚠'} {issue.text}
        </li>
      ))}
    </ul>
  )
}

function TypeBadge({ permanent }: { permanent: boolean }) {
  return (
    <span
      title={permanent ? 'Permanente : les moteurs de recherche remplacent l’ancienne adresse' : 'Temporaire : l’ancienne adresse reste indexée'}
      className={`px-1.5 py-0.5 text-[10px] uppercase tracking-wider border ${
        permanent ? 'border-sky-400/60 text-sky-200' : 'border-white/30 text-white/60'
      }`}
    >
      {permanent ? '308 permanente' : '307 temporaire'}
    </span>
  )
}

export default function RedirectsManager({ initial, pages }: { initial: AdminRedirect[]; pages: SitePage[] }) {
  const router = useRouter()
  const [redirects, setRedirects] = useState(initial)
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [testPath, setTestPath] = useState('')

  const issuesById = useMemo(
    () =>
      new Map(
        redirects.map((r) => [
          r.id,
          analyze(
            r,
            redirects.filter((o) => o.id !== r.id),
            pages
          ),
        ])
      ),
    [redirects, pages]
  )

  const candidate: RedirectRule = {
    id: draft.id ?? -1,
    source: normalizeSource(draft.source),
    destination: normalizeDestination(draft.destination),
    permanent: draft.permanent,
    enabled: draft.enabled,
  }
  const touched = draft.source.trim() !== '' || draft.destination.trim() !== ''
  const draftSourceError = draft.source.trim() ? sourceError(candidate.source) : null
  const draftIssues: Issue[] = !draft.source.trim()
    ? []
    : !draft.destination.trim()
      ? draftSourceError
        ? [{ level: 'error', text: draftSourceError }]
        : []
      : analyze(
          candidate,
          redirects.filter((r) => r.id !== draft.id),
          pages
        )
  const draftBlocked = !draft.source.trim() || !draft.destination.trim() || draftIssues.some((i) => i.level === 'error')

  const visible = redirects.filter((r) => {
    const q = query.trim().toLowerCase()
    if (q && !`${r.source} ${r.destination} ${r.note}`.toLowerCase().includes(q)) return false
    if (filter === 'enabled') return r.enabled
    if (filter === 'disabled') return !r.enabled
    if (filter === 'issues') return (issuesById.get(r.id) ?? []).length > 0
    return true
  })

  const stats = {
    total: redirects.length,
    enabled: redirects.filter((r) => r.enabled).length,
    hits: redirects.reduce((n, r) => n + r.hits, 0),
    issues: [...issuesById.values()].filter((list) => list.length > 0).length,
  }

  const request = async (url: string, method: string, body?: unknown, success?: string) => {
    setBusy(true)
    setMessage(null)
    try {
      const res = await fetch(url, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      })
      if (res.status === 401) {
        router.push('/admin/login')
        return false
      }
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) throw new Error(data?.error ?? 'Erreur serveur')
      setRedirects(data.redirects)
      if (success) setMessage({ type: 'ok', text: success })
      return true
    } catch (error) {
      setMessage({ type: 'error', text: error instanceof Error ? error.message : 'Erreur réseau' })
      return false
    } finally {
      setBusy(false)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (draftBlocked) return
    const payload = { ...draft, source: candidate.source, destination: candidate.destination }
    const ok = draft.id
      ? await request(`/api/redirects/${draft.id}`, 'PUT', payload, '✓ Redirection modifiée')
      : await request('/api/redirects', 'POST', payload, '✓ Redirection ajoutée')
    if (ok) setDraft(emptyDraft)
  }

  const edit = (r: AdminRedirect) => {
    setMessage(null)
    setDraft({ id: r.id, source: r.source, destination: r.destination, permanent: r.permanent, enabled: r.enabled, note: r.note })
    document.getElementById('redirect-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const remove = (r: AdminRedirect) => {
    if (!confirm(`Supprimer la redirection ${r.source} → ${r.destination} ?`)) return
    if (draft.id === r.id) setDraft(emptyDraft)
    void request(`/api/redirects/${r.id}`, 'DELETE', undefined, '✓ Redirection supprimée')
  }

  const startFrom = (source: string) => {
    setMessage(null)
    setDraft({ ...emptyDraft, source })
    document.getElementById('redirect-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const enabledRules = redirects.filter((r) => r.enabled)
  const trace = testPath.trim() ? traceRedirects(enabledRules, testPath) : null
  const finalKnown = trace && !isExternal(trace.final) && pages.some((p) => pagePath(p.path) === pagePath(trace.final))

  const incoming = (path: string) => enabledRules.filter((r) => pagePath(r.destination) === pagePath(path)).length
  const groups = pages.reduce<Record<string, SitePage[]>>((acc, p) => {
    ;(acc[p.group] ??= []).push(p)
    return acc
  }, {})

  return (
    <>
      <ul className="flex flex-wrap gap-x-6 gap-y-2 mb-6 text-sm text-gray-400">
        <li>Redirections · <b className="text-white">{stats.total}</b></li>
        <li>Actives · <b className="text-white">{stats.enabled}</b></li>
        <li>Visites redirigées · <b className="text-white">{stats.hits}</b></li>
        <li>
          À vérifier · <b className={stats.issues > 0 ? 'text-amber-300' : 'text-white'}>{stats.issues}</b>
        </li>
      </ul>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_340px] gap-8 items-start">
        <div className="flex flex-col gap-8 min-w-0">
          <form id="redirect-form" onSubmit={submit} className="border border-white/20 scroll-mt-32">
            <div className="flex items-center justify-between gap-3 p-3 bg-white/5 border-b border-white/20">
              <h2 className="text-white font-bold">{draft.id ? 'Modifier la redirection' : 'Nouvelle redirection'}</h2>
              {draft.id && (
                <button type="button" className={smallButton} onClick={() => setDraft(emptyDraft)}>
                  Annuler
                </button>
              )}
            </div>
            <div className="p-4 flex flex-col gap-4">
              <div className="grid sm:grid-cols-[1fr_auto_1fr] gap-3 sm:items-end">
                <label className="flex flex-col gap-1.5 text-sm text-gray-300">
                  Ancienne adresse
                  <input
                    value={draft.source}
                    onChange={(e) => setDraft((d) => ({ ...d, source: e.target.value }))}
                    className={`${inputClass} font-mono`}
                    placeholder="/ancien-projet ou /blog/*"
                    maxLength={MAX_PATH_LENGTH}
                    required
                  />
                </label>
                <span aria-hidden className="hidden sm:block pb-2 text-white/50">→</span>
                <label className="flex flex-col gap-1.5 text-sm text-gray-300">
                  Nouvelle adresse
                  <input
                    value={draft.destination}
                    onChange={(e) => setDraft((d) => ({ ...d, destination: e.target.value }))}
                    className={`${inputClass} font-mono`}
                    placeholder="/projects/mon-projet ou https://…"
                    list="redirect-pages"
                    maxLength={MAX_PATH_LENGTH}
                    required
                  />
                </label>
                <datalist id="redirect-pages">
                  {pages.map((p) => (
                    <option key={p.path} value={p.path}>
                      {p.label}
                    </option>
                  ))}
                </datalist>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div role="radiogroup" aria-label="Type de redirection" className="flex">
                  {[
                    { value: true, label: 'Permanente (308)', hint: 'Le contenu a déménagé pour de bon : Google transfère le référencement' },
                    { value: false, label: 'Temporaire (307)', hint: 'Renvoi provisoire : l’ancienne adresse garde son référencement' },
                  ].map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      role="radio"
                      aria-checked={draft.permanent === t.value}
                      title={t.hint}
                      onClick={() => setDraft((d) => ({ ...d, permanent: t.value }))}
                      className={`px-3 py-1.5 text-xs border -ml-px first:ml-0 transition-colors ${
                        draft.permanent === t.value
                          ? 'bg-sky-500/25 border-sky-400 text-sky-100 relative z-10'
                          : 'border-white/20 text-white/50 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-sm text-gray-300">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(e) => setDraft((d) => ({ ...d, enabled: e.target.checked }))}
                    className="w-4 h-4 accent-white"
                  />
                  Active
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-sm text-gray-300">
                Note <span className="sr-only">(facultative)</span>
                <input
                  value={draft.note}
                  onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
                  className={inputClass}
                  placeholder="Facultatif : pourquoi cette redirection existe"
                  maxLength={MAX_NOTE_LENGTH}
                />
              </label>

              {touched && candidate.source !== '/' && (
                <p className="text-xs text-gray-400 font-mono break-all">
                  {candidate.source} <span className="text-white/40">→</span> {candidate.destination || '…'}
                </p>
              )}
              <IssueList issues={draftIssues} />

              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={busy || draftBlocked} className={primaryButtonClass}>
                  {draft.id ? 'Enregistrer' : 'Ajouter la redirection'}
                </button>
                {message && (
                  <p
                    aria-live="polite"
                    role={message.type === 'error' ? 'alert' : undefined}
                    className={`text-sm ${message.type === 'ok' ? 'text-green-400' : 'text-red-400'}`}
                  >
                    {message.text}
                  </p>
                )}
              </div>

              <details className="text-xs text-gray-400">
                <summary className="cursor-pointer hover:text-white">Comment ça marche ?</summary>
                <ul className="mt-2 flex flex-col gap-1.5 list-disc pl-5">
                  <li>
                    <code className="text-white">/ancien</code> → <code className="text-white">/projects/nouveau</code> : une adresse précise
                    vers une autre. Les majuscules et le / final sont ignorés.
                  </li>
                  <li>
                    <code className="text-white">/blog/*</code> → <code className="text-white">/projects/*</code> : tout un dossier, la suite de
                    l’adresse est conservée (<code>/blog/abc</code> → <code>/projects/abc</code>).
                  </li>
                  <li>
                    <code className="text-white">/blog/*</code> → <code className="text-white">/projects</code> : tout un dossier vers une seule
                    page.
                  </li>
                  <li>La version anglaise a ses propres adresses (/en/…) : ajoute une redirection pour chacune si besoin.</li>
                  <li>Changer le slug d’un projet crée automatiquement les redirections (FR et EN) depuis l’ancienne adresse.</li>
                  <li>Les paramètres de l’adresse d’origine (?utm=…) sont conservés si la destination n’en a pas.</li>
                </ul>
              </details>
            </div>
          </form>

          <section aria-labelledby="redirects-list" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="redirects-list" className="text-white font-bold mr-auto">
                Redirections existantes
              </h2>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher…"
                aria-label="Rechercher une redirection"
                className={`${inputClass} w-48`}
              />
              <div role="radiogroup" aria-label="Filtrer" className="flex">
                {filters.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    role="radio"
                    aria-checked={filter === f.value}
                    onClick={() => setFilter(f.value)}
                    className={`px-2.5 py-1.5 text-xs border -ml-px first:ml-0 transition-colors ${
                      filter === f.value ? 'bg-white text-primary border-white relative z-10' : 'border-white/20 text-white/60 hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {visible.length === 0 ? (
              <p className="p-6 border border-dashed border-white/20 text-sm text-gray-500 text-center">
                {redirects.length === 0 ? 'Aucune redirection pour l’instant.' : 'Aucune redirection ne correspond.'}
              </p>
            ) : (
              <ul className="border border-white/20 divide-y divide-white/10">
                {visible.map((r) => {
                  const issues = issuesById.get(r.id) ?? []
                  return (
                    <li
                      key={r.id}
                      className={`p-3 flex flex-col gap-2 ${draft.id === r.id ? 'bg-white/10' : ''} ${r.enabled ? '' : 'opacity-60'}`}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={r.enabled}
                          aria-label={`${r.enabled ? 'Désactiver' : 'Activer'} ${r.source}`}
                          disabled={busy}
                          onClick={() => void request(`/api/redirects/${r.id}`, 'PATCH', { enabled: !r.enabled })}
                          className={`relative w-9 h-5 shrink-0 border transition-colors ${
                            r.enabled ? 'bg-green-500/40 border-green-400' : 'bg-white/10 border-white/30'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-3.5 h-3.5 bg-white transition-[left] ${r.enabled ? 'left-[18px]' : 'left-0.5'}`}
                          />
                        </button>
                        <p className="flex-1 min-w-0 font-mono text-sm text-white break-all">
                          {r.source} <span className="text-white/40">→</span>{' '}
                          <span className={isExternal(r.destination) ? 'text-sky-200' : ''}>{r.destination}</span>
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <TypeBadge permanent={r.permanent} />
                          {r.auto && (
                            <span
                              title="Créée automatiquement au changement de slug d’un projet"
                              className="px-1.5 py-0.5 text-[10px] uppercase tracking-wider border border-white/30 text-white/60"
                            >
                              Auto
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-12 text-xs text-gray-400">
                        <span>
                          <b className="text-white">{r.hits}</b> visite{r.hits > 1 ? 's' : ''} · dernière :{' '}
                          <span suppressHydrationWarning>{formatDate(r.lastHitAt)}</span>
                        </span>
                        {r.note && <span className="italic truncate max-w-full">{r.note}</span>}
                        <span className="flex gap-1.5 ml-auto">
                          {!isWildcard(r.source) && (
                            <button type="button" className={smallButton} onClick={() => setTestPath(r.source)}>
                              Tester
                            </button>
                          )}
                          <button type="button" className={smallButton} onClick={() => edit(r)}>
                            Modifier
                          </button>
                          {r.hits > 0 && (
                            <button
                              type="button"
                              className={smallButton}
                              title="Remettre le compteur de visites à zéro"
                              disabled={busy}
                              onClick={() => void request(`/api/redirects/${r.id}`, 'PATCH', { resetHits: true })}
                            >
                              0 visite
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => remove(r)}
                            className="px-2 py-1 text-xs text-red-300 border border-red-500/40 hover:bg-red-600 hover:text-white"
                          >
                            Supprimer
                          </button>
                        </span>
                      </div>
                      {issues.length > 0 && (
                        <div className="pl-12">
                          <IssueList issues={issues} />
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-32">
          <section aria-labelledby="redirect-tester" className="border border-white/20 p-4 flex flex-col gap-3">
            <h2 id="redirect-tester" className="text-xs uppercase tracking-widest text-gray-400">
              Tester une adresse
            </h2>
            <input
              value={testPath}
              onChange={(e) => setTestPath(e.target.value)}
              className={`${inputClass} font-mono`}
              placeholder="/ancien-projet"
              aria-label="Adresse à tester"
            />
            {trace && (
              <div className="flex flex-col gap-2 text-sm">
                {trace.steps.length === 0 ? (
                  <p className="text-gray-300">Aucune redirection : l’adresse s’affiche telle quelle.</p>
                ) : (
                  <ol className="flex flex-col gap-1 font-mono text-xs">
                    {trace.steps.map((step, i) => (
                      <li key={`${step.from}-${i}`} className="text-white break-all">
                        <span className="text-white/40">{i + 1}.</span> {step.from} <span className="text-white/40">→</span> {step.to}{' '}
                        <span className="text-white/40">({step.rule.permanent ? 308 : 307})</span>
                      </li>
                    ))}
                  </ol>
                )}
                {trace.outcome === 'loop' && <p className="text-red-300 text-xs">✕ Boucle infinie : le navigateur affichera une erreur.</p>}
                {trace.outcome === 'too-long' && <p className="text-red-300 text-xs">✕ Trop de redirections à la suite.</p>}
                {(trace.outcome === 'ok' || trace.outcome === 'none') &&
                  (isExternal(trace.final) ? (
                    <p className="text-sky-200 text-xs">↗ Site externe</p>
                  ) : finalKnown ? (
                    <p className="text-green-400 text-xs">✓ Arrive sur une page existante : {trace.final}</p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      <p className="text-amber-300 text-xs">⚠ {trace.final} ne correspond à aucune page connue (404 probable).</p>
                      {trace.steps.length === 0 && sourceError(normalizeSource(trace.final)) === null && (
                        <button type="button" className={smallButton} onClick={() => startFrom(normalizeSource(trace.final))}>
                          + Rediriger cette adresse
                        </button>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section aria-labelledby="redirect-pages-title" className="border border-white/20 p-4 flex flex-col gap-3">
            <h2 id="redirect-pages-title" className="text-xs uppercase tracking-widest text-gray-400">
              Destinations possibles
            </h2>
            <p className="text-xs text-gray-500">Clique sur une page pour l’utiliser comme nouvelle adresse.</p>
            <div className="flex flex-col gap-4 max-h-[50vh] overflow-y-auto pr-1">
              {Object.entries(groups).map(([group, list]) => (
                <div key={group}>
                  <h3 className="text-xs text-white/60 mb-1">{group}</h3>
                  <ul className="flex flex-col">
                    {list.map((p) => {
                      const count = incoming(p.path)
                      return (
                        <li key={p.path}>
                          <button
                            type="button"
                            onClick={() => setDraft((d) => ({ ...d, destination: p.path }))}
                            className="w-full flex items-baseline gap-2 px-2 py-1 text-left hover:bg-white/10"
                          >
                            <span className="flex-1 min-w-0">
                              <span className="block text-sm text-white truncate">
                                {p.label}
                                {p.hidden && <span className="ml-1.5 text-[10px] uppercase text-amber-300">brouillon</span>}
                              </span>
                              <span className="block font-mono text-[11px] text-white/40 truncate">{p.path}</span>
                            </span>
                            {count > 0 && (
                              <span title={`${count} redirection(s) arrivent ici`} className="text-[11px] text-white/60">
                                ←{count}
                              </span>
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </>
  )
}
