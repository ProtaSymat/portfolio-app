import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import * as Sentry from '@sentry/nextjs'
import { consume, getClientIp, RULES } from '@/lib/rate-limit'
import { defaultLocale, isLocale } from '@/i18n/config'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

type Field = 'name' | 'email' | 'message'

function validate(body: Record<string, unknown>) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim() : ''
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  const errors: Partial<Record<Field, string>> = {}
  if (name.length < 2 || name.length > 50) errors.name = 'name'
  if (!EMAIL_REGEX.test(email) || email.length > 200) errors.email = 'email'
  if (message.length < 10 || message.length > 2000) errors.message = 'message'
  return { name, email, message, errors }
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  if (!body || typeof body !== 'object') {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
  }

  if (typeof body.website === 'string' && body.website.trim()) {
    return NextResponse.json({ ok: true })
  }

  const { name, email, message, errors } = validate(body)
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ ok: false, error: 'invalid', fields: Object.keys(errors) }, { status: 400 })
  }

  if (!(await consume('contact', getClientIp(request.headers)))) {
    return NextResponse.json(
      { ok: false, error: 'rate_limited' },
      { status: 429, headers: { 'Retry-After': String(RULES.contact.windowSec) } }
    )
  }

  const apiKey = process.env.RESEND_API_KEY
  const to = process.env.CONTACT_TO_EMAIL
  if (!apiKey || !to) {
    console.error('Contact form: RESEND_API_KEY or CONTACT_TO_EMAIL is missing')
    return NextResponse.json({ ok: false, error: 'not_configured' }, { status: 500 })
  }

  const from = process.env.RESEND_FROM || 'Portfolio <onboarding@resend.dev>'
  const locale = typeof body.locale === 'string' && isLocale(body.locale) ? body.locale : defaultLocale
  const resend = new Resend(apiKey)

  const { error } = await resend.emails.send({
    from,
    to,
    replyTo: email,
    subject: `Portfolio — new message from ${name}`,
    text: `Name: ${name}\nEmail: ${email}\nLanguage: ${locale}\n\n${message}`,
    html: `
      <div style="font-family:system-ui,sans-serif;color:#212120;max-width:600px">
        <h2 style="margin:0 0 16px">New message from your portfolio</h2>
        <p><b>Name:</b> ${escapeHtml(name)}<br><b>Email:</b> <a href="mailto:${escapeHtml(email)}">${escapeHtml(email)}</a><br><b>Language:</b> ${locale}</p>
        <div style="white-space:pre-wrap;border-left:3px solid #8B0909;padding-left:12px">${escapeHtml(message)}</div>
        <p style="color:#888;font-size:12px;margin-top:24px">Reply to this email to answer ${escapeHtml(name)} directly.</p>
      </div>`,
  })

  if (error) {
    console.error('Resend error:', error)
    Sentry.captureException(new Error(`Resend: ${error.name} — ${error.message}`))
    return NextResponse.json({ ok: false, error: 'send_failed' }, { status: 502 })
  }

  if (process.env.RESEND_AUTOREPLY === 'true' && process.env.RESEND_FROM) {
    const fr = locale === 'fr'
    const { error: replyError } = await resend.emails.send({
      from,
      to: email,
      subject: fr ? 'Message bien reçu — Mathys Girault' : 'Message received — Mathys Girault',
      text: fr
        ? `Bonjour ${name},\n\nMerci pour votre message, je vous réponds très vite.\n\nMathys`
        : `Hi ${name},\n\nThanks for your message, I'll get back to you very soon.\n\nMathys`,
    })
    if (replyError) console.error('Resend auto-reply error:', replyError)
  }

  return NextResponse.json({ ok: true })
}
