'use client'
import { useState } from 'react'
import emailjs from '@emailjs/browser'

type Field = 'name' | 'email' | 'message'
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const SERVICE_ID = process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID
const TEMPLATE_ID = process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID
const PUBLIC_KEY = process.env.NEXT_PUBLIC_EMAILJS_USER_ID

export default function ContactForm() {
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const [formData, setFormData] = useState({ name: '', email: '', message: '', website: '' })
  const [status, setStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle')

  const validateForm = () => {
    const newErrors: Partial<Record<Field, string>> = {}
    const name = formData.name.trim()
    const message = formData.message.trim()
    if (name.length < 2) newErrors.name = 'At least 2 characters'
    else if (name.length > 50) newErrors.name = '50 characters max'
    if (!EMAIL_REGEX.test(formData.email.trim())) newErrors.email = 'Invalid email address'
    if (message.length < 10) newErrors.message = 'At least 10 characters'
    else if (message.length > 2000) newErrors.message = '2000 characters max'
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const field = e.target.name as Field | 'website'
    setFormData((prev) => ({ ...prev, [field]: e.target.value }))
    if (field !== 'website' && errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
    if (status === 'error') setStatus('idle')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (status === 'loading' || !validateForm()) return

    // Honeypot: bots fill the hidden "website" field, humans never see it
    if (formData.website) {
      setStatus('sent')
      return
    }

    if (!SERVICE_ID || !TEMPLATE_ID || !PUBLIC_KEY) {
      console.error('EmailJS environment variables are missing')
      setStatus('error')
      return
    }

    setStatus('loading')
    try {
      await emailjs.send(
        SERVICE_ID,
        TEMPLATE_ID,
        { name: formData.name.trim(), email: formData.email.trim(), message: formData.message.trim() },
        { publicKey: PUBLIC_KEY, limitRate: { id: 'contact-form', throttle: 30_000 } }
      )
      setStatus('sent')
      setFormData({ name: '', email: '', message: '', website: '' })
      window.setTimeout(() => setStatus('idle'), 6000)
    } catch (error) {
      console.error('EmailJS error:', error)
      setStatus('error')
    }
  }

  if (status === 'sent') {
    return (
      <div role="status" className="relative w-full max-w-3xl mx-auto px-6 py-16 bg-secondary overflow-hidden">
        <div className="text-center py-10">
          <h2 className="contact-title">SENT ✓</h2>
          <p className="font-neue text-base mt-3 text-primary/70">I&apos;ll get back to you very soon!</p>
        </div>
      </div>
    )
  }

  const errorProps = (field: Field) => ({
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  })

  return (
    <div className="relative w-full max-w-3xl mx-auto px-6 pt-14 pb-20 bg-secondary overflow-hidden">
      <h2 className="contact-title relative z-10 mb-6 text-center">CONTACT</h2>

      <form onSubmit={handleSubmit} noValidate className="relative z-[5] flex flex-col px-0 sm:px-5">
        <div className="w-full sm:w-60">
          <div className="field-wrap field-wrap--name w-full sm:w-50 z-[3]">
            <label htmlFor="name" className="sr-only">Name</label>
            <input id="name" type="text" name="name" value={formData.name} onChange={handleChange}
              placeholder="Name :" autoComplete="name" maxLength={50} {...errorProps('name')}
              className={`field-input${errors.name ? ' border-red-600' : ''}`} />
            {errors.name && <span id="name-error" className="field-error">{errors.name}</span>}
          </div>
        </div>

        <div className="w-full sm:w-80 mt-5">
          <div className="field-wrap field-wrap--email w-full sm:w-3/4 z-[2]">
            <label htmlFor="email" className="sr-only">Email</label>
            <input id="email" type="email" name="email" value={formData.email} onChange={handleChange}
              placeholder="Email :" autoComplete="email" inputMode="email" {...errorProps('email')}
              className={`field-input${errors.email ? ' border-red-600' : ''}`} />
            {errors.email && <span id="email-error" className="field-error">{errors.email}</span>}
          </div>
        </div>

        {/* Honeypot (hidden from humans and screen readers) */}
        <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
          <label htmlFor="website">Website</label>
          <input id="website" type="text" name="website" tabIndex={-1} autoComplete="off"
            value={formData.website} onChange={handleChange} />
        </div>

        <div className="relative w-full z-[1] mt-5">
          <label htmlFor="message" className="sr-only">Message</label>
          <textarea id="message" name="message" value={formData.message} onChange={handleChange}
            placeholder="Message :" rows={6} maxLength={2000} {...errorProps('message')}
            className={`field-input field-wrap field-wrap--message resize-none min-h-[150px]${errors.message ? ' border-red-600' : ''}`} />
          {errors.message && <span id="message-error" className="field-error">{errors.message}</span>}

          {status === 'error' && (
            <p role="alert" className="field-error">
              Oops, the message could not be sent. Please try again in a moment.
            </p>
          )}

          <div className="mt-4">
            <button type="submit" disabled={status === 'loading'}
              className="inline-flex items-center gap-2 w-fit text-secondary font-akira whitespace-nowrap bg-primary text-sm px-5 py-2.5 transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed">
              {status === 'loading' ? (
                <>
                  <span aria-hidden="true" className="inline-block w-4 h-4 border-2 border-secondary/30 border-t-secondary rounded-full animate-spin" />
                  SENDING…
                </>
              ) : (
                <>SEND →</>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
