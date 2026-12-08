// Sentry est chargé après le premier rendu, quand le navigateur est inactif : son SDK (~100 Ko)
// ne retarde ainsi ni l'affichage ni l'hydratation. Les erreurs survenues avant son chargement ne sont pas remontées.
type SentryModule = typeof import('@sentry/nextjs')

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN
let sentry: SentryModule | undefined

if (dsn && process.env.NODE_ENV === 'production') {
  const load = () => {
    import('@sentry/nextjs').then((Sentry) => {
      Sentry.init({ dsn, tracesSampleRate: 0.1 })
      sentry = Sentry
    })
  }

  const schedule = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 5000 })
    else setTimeout(load, 2000)
  }

  if (document.readyState === 'complete') schedule()
  else window.addEventListener('load', schedule, { once: true })
}

export function onRouterTransitionStart(href: string, navigationType: string) {
  sentry?.captureRouterTransitionStart(href, navigationType)
}
