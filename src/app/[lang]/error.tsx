'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import * as Sentry from '@sentry/nextjs'
import { useI18n } from '@/i18n/client'

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { dict, href } = useI18n()

  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <main className="min-h-svh flex flex-col items-center justify-center px-6 text-center">
      <h1 className="font-akira text-4xl md:text-6xl text-primary">{dict.error.title}</h1>
      <p className="font-neue text-primary/70 mt-4 max-w-md">{dict.error.text}</p>
      <div className="flex flex-wrap justify-center gap-4 mt-10">
        <button
          type="button"
          onClick={reset}
          className="px-6 py-3 bg-primary text-secondary font-semibold uppercase tracking-widest text-sm"
        >
          {dict.error.retry}
        </button>
        <Link href={href('/')} className="px-6 py-3 border border-primary text-primary font-semibold uppercase tracking-widest text-sm">
          {dict.error.home}
        </Link>
      </div>
    </main>
  )
}
