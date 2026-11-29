'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

export default function AdminHeader() {
  const router = useRouter()

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => null)
    router.push('/admin/login')
    router.refresh()
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-primary py-2 border-b border-white">
      <div className="mx-2 sm:mx-5 px-2 sm:px-4 flex items-center justify-between gap-4">
        <Link href="/admin/dashboard" className="flex items-center" aria-label="Dashboard">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG */}
          <img src="/logo-white.svg" alt="" width={32} height={32} className="w-8 h-8 object-contain" />
        </Link>
        <nav className="flex gap-4 sm:gap-10 items-center text-sm sm:text-base">
          <Link href="/projects" className="text-white font-neue-semibold">
            work
          </Link>
          <Link href="/" className="text-white font-neue-semibold">
            see website
          </Link>
          <button
            onClick={handleLogout}
            className="px-3 sm:px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold transition-colors"
          >
            logout
          </button>
        </nav>
      </div>
    </header>
  )
}
