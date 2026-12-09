import type { Metadata } from 'next'
import { requireAdminPage } from '@/lib/auth'
import { getServicesStatus, type ServiceCard, type ServiceState } from '@/lib/services-status'
import AdminPageHeader from '@/components/admin/AdminPageHeader'
import RefreshButton from '@/components/admin/RefreshButton'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Services' }

const stateStyles: Record<ServiceState, { dot: string; label: string; text: string }> = {
  ok: { dot: 'bg-emerald-400', label: 'OK', text: 'text-emerald-300' },
  warn: { dot: 'bg-amber-400', label: 'À surveiller', text: 'text-amber-300' },
  down: { dot: 'bg-red-500', label: 'En panne', text: 'text-red-400' },
  off: { dot: 'bg-white/30', label: 'Inactif', text: 'text-white/50' },
}

function StateBadge({ state }: { state: ServiceState }) {
  const style = stateStyles[state]
  return (
    <span className={`inline-flex items-center gap-2 text-xs uppercase tracking-wider ${style.text}`}>
      <span className={`w-2 h-2 rounded-full ${style.dot}`} aria-hidden />
      {style.label}
    </span>
  )
}

function Card({ service }: { service: ServiceCard }) {
  return (
    <article className="border border-white/20 p-5 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs uppercase tracking-wider text-white/50">{service.role}</p>
          <h2 className="text-xl font-bold text-white break-words">{service.name}</h2>
        </div>
        <StateBadge state={service.state} />
      </header>

      <p className="text-gray-300 text-sm">{service.summary}</p>

      {service.details.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          {service.details.map((d) => (
            <div key={d.label} className="contents">
              <dt className="text-white/50">{d.label}</dt>
              <dd className="text-white break-words">{d.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {service.provider && (
        <p className="flex items-center gap-2 text-sm text-white/70">
          <span className={`w-2 h-2 rounded-full ${stateStyles[service.provider.state].dot}`} aria-hidden />
          Statut du fournisseur : {service.provider.label}
        </p>
      )}

      {service.env.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Variables d’environnement">
          {service.env.map((v) => (
            <li
              key={v.name}
              title={v.set ? 'Définie' : v.optional ? 'Optionnelle, non définie' : 'Manquante'}
              className={`px-2 py-0.5 text-[11px] font-mono border ${
                v.set ? 'border-emerald-400/40 text-emerald-200' : v.optional ? 'border-white/15 text-white/40' : 'border-red-500/60 text-red-300'
              }`}
            >
              {v.set ? '✓' : '✗'} {v.name}
            </li>
          ))}
        </ul>
      )}

      <div className="bg-white/5 border-l-2 border-white/30 px-3 py-2 text-sm text-gray-300">
        <span className="text-white font-semibold">À retenir · </span>
        {service.memo}
      </div>

      {service.links.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-auto pt-1 text-sm">
          {service.links.map((link) => (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="text-white/70 hover:text-white underline underline-offset-4">
              {link.label} ↗
            </a>
          ))}
        </div>
      )}
    </article>
  )
}

export default async function AdminStatusPage() {
  await requireAdminPage()
  const { services, checkedAt } = await getServicesStatus()

  const count = (state: ServiceState) => services.filter((s) => s.state === state).length
  const problems = count('down') + count('warn')
  const time = checkedAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Paris' })

  return (
    <>
      <AdminPageHeader
        title="Services"
        description={
          <>
            Tout ce qui fait tourner le site, testé en direct à {time}.{' '}
            {problems === 0 ? 'Rien à signaler.' : `${problems} service${problems > 1 ? 's' : ''} à regarder.`}
          </>
        }
      >
        <RefreshButton />
      </AdminPageHeader>

      <div className="flex flex-wrap gap-x-6 gap-y-2 mb-6">
        {(['ok', 'warn', 'down', 'off'] as const).map((state) => (
          <span key={state} className="flex items-center gap-2 text-sm text-white/70">
            <span className={`w-2 h-2 rounded-full ${stateStyles[state].dot}`} aria-hidden />
            {count(state)} {stateStyles[state].label.toLowerCase()}
          </span>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {services.map((service) => (
          <Card key={service.key} service={service} />
        ))}
      </div>
    </>
  )
}
