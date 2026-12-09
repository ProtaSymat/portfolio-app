import { useId } from 'react'
import type { Locale } from '@/i18n/config'

export default function LocaleFlag({ locale, className }: { locale: Locale; className?: string }) {
  const id = useId()

  if (locale === 'fr') {
    return (
      <svg viewBox="0 0 3 2" aria-hidden="true" focusable="false" className={className}>
        <rect width="1" height="2" fill="#002654" />
        <rect x="1" width="1" height="2" fill="#fff" />
        <rect x="2" width="1" height="2" fill="#CE1126" />
      </svg>
    )
  }

  const diagonalsClip = `${id}-diag`
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className={className}>
      <clipPath id={diagonalsClip}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${diagonalsClip})`} stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
    </svg>
  )
}
