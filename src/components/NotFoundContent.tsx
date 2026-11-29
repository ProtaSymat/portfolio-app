'use client'
import Link from 'next/link'
import { useI18n } from '@/i18n/client'

export default function NotFoundContent() {
  const { dict, href } = useI18n()
  return (
    <main className="min-h-svh flex flex-col items-center justify-center px-6 text-center">
      <p className="font-akira text-7xl md:text-9xl text-primary">404</p>
      <h1 className="font-neue-semibold text-2xl md:text-3xl text-primary mt-6">{dict.notFound.title}</h1>
      <p className="font-neue text-primary/70 mt-3 max-w-md">{dict.notFound.text}</p>
      <div className="flex flex-wrap justify-center gap-4 mt-10">
        <Link href={href('/')} className="px-6 py-3 bg-primary text-secondary font-semibold uppercase tracking-widest text-sm">
          {dict.notFound.home}
        </Link>
        <Link href={href('/projects')} className="px-6 py-3 border border-primary text-primary font-semibold uppercase tracking-widest text-sm">
          {dict.notFound.projects}
        </Link>
      </div>
    </main>
  )
}
