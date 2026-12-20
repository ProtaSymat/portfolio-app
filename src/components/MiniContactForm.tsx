'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useI18n } from '@/i18n/client'
import { siteConfig } from '@/lib/site'

type Field = 'name' | 'email' | 'message'
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ContactForm() {
  const { dict, locale } = useI18n()
  const t = dict.contact
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formData, setFormData] = useState({ name: '', email: '', message: '', website: '' })
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error' | 'throttled'>('idle')
  const rootRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef(0)
  const [revealed, setRevealed] = useState(false)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setRevealed(true)
          observer.disconnect()
        }
      },
      { threshold: 0.25 }
    )
    observer.observe(root)
    return () => observer.disconnect()
  }, [status])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const root = rootRef.current
    if (!root || frameRef.current) return
    const { clientX, clientY } = e
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0
      const rect = root.getBoundingClientRect()
      root.style.setProperty('--mx', (((clientX - rect.left) / rect.width) * 2 - 1).toFixed(3))
      root.style.setProperty('--my', (((clientY - rect.top) / rect.height) * 2 - 1).toFixed(3))
    })
  }
  const resetMouse = () => {
    rootRef.current?.style.setProperty('--mx', '0')
    rootRef.current?.style.setProperty('--my', '0')
  }

  const handleMagnet = (e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget
    const rect = btn.getBoundingClientRect()
    btn.style.setProperty('--bx', `${((e.clientX - rect.left - rect.width / 2) * 0.3).toFixed(1)}px`)
    btn.style.setProperty('--by', `${((e.clientY - rect.top - rect.height / 2) * 0.3).toFixed(1)}px`)
  }
  const resetMagnet = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.currentTarget.style.setProperty('--bx', '0px')
    e.currentTarget.style.setProperty('--by', '0px')
  }

  const validateForm = () => {
    const newErrors: Partial<Record<Field, string>> = {}
    const name = formData.name.trim()
    const message = formData.message.trim()
    if (name.length < 2) newErrors.name = t.errors.nameShort
    else if (name.length > 50) newErrors.name = t.errors.nameLong
    if (!EMAIL_REGEX.test(formData.email.trim())) newErrors.email = t.errors.email
    if (message.length < 10) newErrors.message = t.errors.messageShort
    else if (message.length > 2000) newErrors.message = t.errors.messageLong
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const field = e.target.name as Field | 'website'
    setFormData((prev) => ({ ...prev, [field]: e.target.value }))
    if (field !== 'website' && errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
    if (status === 'error' || status === 'throttled') setStatus('idle')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'loading' || !validateForm()) return

    if (formData.website) {
      setStatus('sent')
      return
    }

    setStatus('loading')
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, locale }),
      })
      if (res.status === 429) {
        setStatus('throttled')
        return
      }
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        console.error('Contact form error:', res.status, data?.error)
        setStatus('error')
        return
      }
      setStatus('sent')
      setFormData({ name: '', email: '', message: '', website: '' })
      window.setTimeout(() => setStatus('idle'), 6000)
    } catch (error) {
      console.error('Contact form network error:', error)
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div role="status" className="relative w-full max-w-3xl mx-auto px-6 py-16 overflow-hidden">
        <div className="text-center py-10">
          <h2 className="contact-title">{t.sent}</h2>
          <p className="font-neue text-base mt-3 text-primary/70">{t.sentText}</p>
        </div>
      </div>
    )
  }

  const errorProps = (field: Field) => ({
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  })

  const typed = formData.name.length + formData.email.length + formData.message.length

  return (
    <div
      ref={rootRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetMouse}
      data-revealed={revealed || undefined}
      style={{ '--typed': typed } as React.CSSProperties}
      className="cf relative w-full max-w-3xl mx-auto px-6 pt-14 pb-20 overflow-hidden lg:overflow-visible"
    >
      <h2 className="contact-title cf-title relative z-10 mb-6 text-center">CONTACT</h2>

      <form onSubmit={handleSubmit} noValidate className="cf-form relative z-[5] flex flex-col px-0 sm:px-5">
        <div className="cf-piece cf-name w-full sm:w-60" style={{ '--i': 1 } as React.CSSProperties}>
          <div className="cf-tilt field-wrap w-full sm:w-50">
            <label htmlFor="name" className="sr-only">{t.name}</label>
            <input id="name" type="text" name="name" value={formData.name} onChange={handleChange}
              placeholder={t.namePlaceholder} autoComplete="name" maxLength={50} {...errorProps('name')}
              className={`field-input${errors.name ? ' border-red-600' : ''}`} />
            {errors.name && <span id="name-error" className="field-error">{errors.name}</span>}
          </div>
        </div>

        <div className="cf-piece cf-email w-full sm:w-80 mt-5" style={{ '--i': 2 } as React.CSSProperties}>
          <div className="cf-tilt field-wrap w-full sm:w-3/4">
            <label htmlFor="email" className="sr-only">{t.email}</label>
            <input id="email" type="email" name="email" value={formData.email} onChange={handleChange}
              placeholder={t.emailPlaceholder} autoComplete="email" inputMode="email" {...errorProps('email')}
              className={`field-input${errors.email ? ' border-red-600' : ''}`} />
            {errors.email && <span id="email-error" className="field-error">{errors.email}</span>}
          </div>
        </div>

        <div aria-hidden="true" className="cf-piece cf-logo cf-logo--1 hidden lg:block" style={{ '--i': 3 } as React.CSSProperties}>
          <div className="cf-tilt">
            <Image src="/logo.svg" alt="" width={125} height={125} />
          </div>
        </div>
        <div aria-hidden="true" className="cf-piece cf-logo cf-logo--2 hidden lg:block" style={{ '--i': 4 } as React.CSSProperties}>
          <div className="cf-tilt">
            <Image src="/logo.svg" alt="" width={105} height={105} />
          </div>
        </div>

        <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
          <label htmlFor="website">Website</label>
          <input id="website" type="text" name="website" tabIndex={-1} autoComplete="off"
            value={formData.website} onChange={handleChange} />
        </div>

        <div className="cf-piece cf-message relative w-full mt-5" style={{ '--i': 5 } as React.CSSProperties}>
          <div className="cf-tilt">
            <label htmlFor="message" className="sr-only">{t.message}</label>
            <textarea id="message" name="message" value={formData.message} onChange={handleChange}
              placeholder={t.messagePlaceholder} rows={6} maxLength={2000} {...errorProps('message')}
              className={`field-input resize-none min-h-[150px]${errors.message ? ' border-red-600' : ''}`} />
            {errors.message && <span id="message-error" className="field-error">{errors.message}</span>}
          </div>
        </div>

        {status === 'error' && (
          <p role="alert" className="field-error cf-status">
            {t.failed}
          </p>
        )}
        {status === 'throttled' && (
          <p role="alert" className="field-error cf-status">
            {t.throttled}
          </p>
        )}

        <div className="cf-piece cf-send mt-4" style={{ '--i': 6 } as React.CSSProperties}>
          <button
            type="submit"
            disabled={status === 'loading'}
            onMouseMove={handleMagnet}
            onMouseLeave={resetMagnet}
            className="cf-tilt cf-send-btn inline-flex items-center justify-center gap-2 w-fit text-secondary font-akira whitespace-nowrap bg-primary text-sm px-5 py-2.5 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === 'loading' ? (
              <>
                <span aria-hidden="true" className="inline-block w-4 h-4 border-2 border-secondary/30 border-t-secondary rounded-full animate-spin" />
                {t.sending}
              </>
            ) : (
              <>
                {t.send}
                <svg aria-hidden="true" viewBox="0 0 24 24" className="cf-arrow w-5 h-5 -rotate-45" fill="currentColor">
                  <path d="M2 10.2h13.1L9.6 4.7l2.5-2.5L22 12l-9.9 9.8-2.5-2.5 5.5-5.5H2z" />
                </svg>
              </>
            )}
          </button>
        </div>
      </form>

      <ContactExtras />
    </div>
  )
}

const ARROW_PATH = 'M2 10.2h13.1L9.6 4.7l2.5-2.5L22 12l-9.9 9.8-2.5-2.5 5.5-5.5H2z'

function Arrow({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="currentColor">
      <path d={ARROW_PATH} />
    </svg>
  )
}

function ContactExtras() {
  const { dict } = useI18n()
  const t = dict.contact
  const [copied, setCopied] = useState(false)
  const timeoutRef = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timeoutRef.current), [])

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.email)
      setCopied(true)
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = window.setTimeout(() => setCopied(false), 1600)
    } catch {
      window.location.href = `mailto:${siteConfig.email}`
    }
  }

  return (
    <div className="cf-aside">
      <div className="cf-extra cf-dispo" style={{ '--i': 7 } as React.CSSProperties}>
        <span className="cf-dispo-title">
          <span aria-hidden="true" className="cf-dispo-dot" />
          {t.available}
        </span>
        <span className="cf-dispo-text">
          {t.availableText[0]}
          <br />
          {t.availableText[1]}
        </span>
      </div>

      {siteConfig.cvPath && (
        <a href={siteConfig.cvPath} download className="cf-extra cf-tag cf-tag--line cf-cv" style={{ '--i': 8 } as React.CSSProperties}>
          {t.cv}
          <Arrow className="w-6 h-6 rotate-90" />
        </a>
      )}

      <div className="cf-extra cf-mail" style={{ '--i': 9 } as React.CSSProperties}>
        <a href={`mailto:${siteConfig.email}`} className="cf-mail-address">
          {siteConfig.email}
        </a>
        <button type="button" onClick={copyEmail} aria-label={t.copyLabel} className="cf-mail-copy" data-copied={copied || undefined}>
          <span aria-live="polite">{copied ? t.copied : t.copy}</span>
        </button>
      </div>

      <a href={siteConfig.linkedin} target="_blank" rel="noopener noreferrer" className="cf-extra cf-tag cf-tag--dark cf-linkedin" style={{ '--i': 10 } as React.CSSProperties}>
        LINKEDIN
        <Arrow className="w-[22px] h-[22px] -rotate-45" />
      </a>

      <a href={siteConfig.github} target="_blank" rel="noopener noreferrer" className="cf-extra cf-tag cf-tag--line cf-github" style={{ '--i': 11 } as React.CSSProperties}>
        GITHUB
        <Arrow className="w-[22px] h-[22px] -rotate-45" />
      </a>
    </div>
  )
}
