'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'

type Tab = { href: string; label: string; match: (path: string) => boolean; soon?: boolean }

const tabs: Tab[] = [
  { href: '/admin/dashboard', label: 'Projets', match: (p) => p.startsWith('/admin/dashboard') || p.startsWith('/admin/project') },
  { href: '/admin/skills', label: 'Compétences', match: (p) => p.startsWith('/admin/skills') },
  { href: '/admin/texts', label: 'Textes du site', match: (p) => p.startsWith('/admin/texts') },
  { href: '/admin/redirects', label: 'Redirections', match: (p) => p.startsWith('/admin/redirects') },
  { href: '/admin/articles', label: 'Articles & SEO', match: (p) => p.startsWith('/admin/articles'), soon: true },
  { href: '/admin/status', label: 'Services', match: (p) => p.startsWith('/admin/status') },
]

export default function AdminHeader() {
  const router = useRouter()
  const pathname = usePathname()

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null)
    router.push('/admin/login')
    router.refresh()
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-primary border-b border-white/20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-wrap items-center gap-x-6">
        <Link href="/admin/dashboard" className="flex items-center gap-3 py-3" aria-label="Admin — accueil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-white.svg" alt="" width={28} height={28} className="w-7 h-7 object-contain" />
          <span className="text-white font-neue-semibold">Admin</span>
        </Link>

        <nav aria-label="Sections de l'admin" className="order-last sm:order-none w-full sm:w-auto -mx-4 sm:mx-0 overflow-x-auto">
          <ul className="flex px-4 sm:px-0">
            {tabs.map((tab) => {
              const active = tab.match(pathname)
              return (
                <li key={tab.href}>
                  <Link
                    href={tab.href}
                    aria-current={active ? 'page' : undefined}
                    className={`flex items-center gap-2 whitespace-nowrap px-3 py-4 text-sm border-b-2 transition-colors ${
                      active ? 'border-white text-white' : 'border-transparent text-white/60 hover:text-white'
                    }`}
                  >
                    {tab.label}
                    {tab.soon && (
                      <span className="px-1.5 py-0.5 text-[10px] uppercase tracking-wider bg-white/10 text-white/70">Bientôt</span>
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 py-2">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 text-sm text-white/80 hover:text-white border border-white/30 hover:border-white transition-colors"
          >
            Voir le site ↗
          </a>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-2 text-sm text-white/80 hover:text-white hover:bg-red-600 transition-colors"
          >
            Déconnexion
          </button>
        </div>
      </div>
    </header>
  )
}
