'use client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'

export default function Header({ isUnlocked = true }: { isUnlocked?: boolean }) {
  const pathname = usePathname()
  const isHomePage = pathname === '/'
  const shouldShow = !isHomePage || isUnlocked

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 bg-primary py-2 transition-transform duration-400 ease-in-out focus-within:translate-y-0 ${
        shouldShow ? 'translate-y-0' : '-translate-y-full'
      }`}
    >
      <div className="mx-2 sm:mx-5 px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center" aria-label="Mathys Girault — home">
          <Image src="/logo-white.svg" alt="" width={32} height={32} className="w-8 h-8 object-contain" />
        </Link>
        <nav aria-label="Main" className="flex gap-8 sm:gap-10 items-center">
          <Link
            href="/projects"
            aria-current={pathname.startsWith('/projects') ? 'page' : undefined}
            className="text-white font-neue-semibold text-base py-2"
          >
            work
          </Link>
          <Link href="/#contact" className="text-white font-neue-semibold text-base py-2">
            contact
          </Link>
        </nav>
      </div>
    </header>
  )
}
