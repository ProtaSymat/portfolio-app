'use client'
import { useEffect, useState } from 'react'
import { useI18n } from '@/i18n/client'

const formatter = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

export default function ParisClock() {
  const { dict } = useI18n()
  const [parisTime, setParisTime] = useState('--:--:--')
  const [isOpen, setIsOpen] = useState(false)
  const hour = parseInt(parisTime.split(':')[0], 10)
  const isLate = !Number.isNaN(hour) && (hour >= 20 || hour < 8)

  useEffect(() => {
    const updateTime = () => setParisTime(formatter.format(new Date()))
    const first = window.setTimeout(updateTime, 0)
    const interval = window.setInterval(updateTime, 1000)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(interval)
    }
  }, [])

  return (
    <div className="absolute top-6 right-8 z-40 md:top-12">
      <button
        type="button"
        className="relative bg-primary px-4 py-2 text-white font-mono text-lg font-semibold tracking-wider"
        onMouseEnter={() => setIsOpen(true)}
        onMouseLeave={() => setIsOpen(false)}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
        onClick={() => setIsOpen((v) => !v)}
        aria-label={dict.clock.aria(parisTime)}
        aria-expanded={isOpen}
      >
        {isOpen && (
          <span
            role="status"
            className="absolute top-full mt-4 left-1/2 -translate-x-1/2 bg-primary text-white text-sm px-3 py-2 whitespace-nowrap shadow-lg font-sans"
            style={{ animation: 'float-circular 9s ease-in-out infinite' }}
          >
            <span className={`inline-block w-2 h-2 mr-2 rounded-full ${isLate ? 'bg-red-500' : 'bg-green-500'}`} />
            {isLate ? dict.clock.late : dict.clock.free}
          </span>
        )}

        <span className="flex items-center">
          <span className="text-xs tracking-widest">PARIS</span>
          <time className="ml-2 tabular-nums" suppressHydrationWarning>
            {parisTime}
          </time>
        </span>
      </button>
    </div>
  )
}
