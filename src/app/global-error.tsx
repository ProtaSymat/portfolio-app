'use client'

import { useEffect } from 'react'
import * as Sentry from '@sentry/nextjs'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="fr">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#F2F2E6', color: '#212120', fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
        <div>
          <h1 style={{ fontSize: 48, margin: 0 }}>Oups</h1>
          <p>Une erreur est survenue. / Something went wrong.</p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: '12px 24px', background: '#212120', color: '#F2F2E6', border: 0, cursor: 'pointer' }}>
            Réessayer / Try again
          </button>
        </div>
      </body>
    </html>
  )
}
