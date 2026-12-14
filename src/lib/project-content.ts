import 'server-only'
import { htmlToText } from '@/lib/html'

export type ContentItem = { label: string; html: string }
export type ContentBlock = { kind: 'html'; html: string } | { kind: 'list'; html: string } | { kind: 'item'; item: ContentItem }
export type ContentSection = { title: string; blocks: ContentBlock[] }
export type KeyFigure = { value: string; label: string }
export type ProjectContent = { intro: string[]; sections: ContentSection[]; figures: KeyFigure[] }

const BLOCK_TAG = /<(\/?)(p|ul|ol|h3|h4)\b[^>]*>/gi
const LEADING_LABEL = /^\s*<(strong|b)>([\s\S]*?)<\/\1>\s*/i
const FIGURE = /^(\d[\d\s.,  ]*\+?)\s+(\S[^:]{1,28})$/

function splitBlocks(html: string) {
  const blocks: { tag: string; outer: string; inner: string }[] = []
  let depth = 0
  let start = 0
  let innerStart = 0
  let tag = ''
  for (const match of html.matchAll(BLOCK_TAG)) {
    const closing = match[1] === '/'
    const name = match[2].toLowerCase()
    const index = match.index ?? 0
    if (!closing) {
      if (depth === 0) {
        start = index
        innerStart = index + match[0].length
        tag = name
      }
      depth++
    } else if (depth > 0) {
      depth--
      if (depth === 0 && name === tag) {
        const end = index + match[0].length
        blocks.push({ tag, outer: html.slice(start, end), inner: html.slice(innerStart, index) })
      }
    }
  }
  return blocks
}

function stripColon(text: string) {
  return text.replace(/\s*[:：]\s*$/, '').trim()
}

function headingOf(block: { tag: string; inner: string }) {
  if (block.tag === 'h3' || block.tag === 'h4') return stripColon(htmlToText(block.inner))
  if (block.tag !== 'p') return null
  const inner = block.inner.replace(/<br\s*\/?>/gi, '').trim()
  const match = inner.match(/^<(strong|b)>([\s\S]*?)<\/\1>$/i)
  return match ? stripColon(htmlToText(match[2])) || null : null
}

function itemOf(block: { tag: string; inner: string }): ContentItem | null {
  if (block.tag !== 'p') return null
  const match = block.inner.match(LEADING_LABEL)
  if (!match) return null
  const raw = htmlToText(match[2])
  const rest = block.inner.slice(match[0].length)
  const labelHasColon = /[:：]\s*$/.test(raw)
  const restStartsWithColon = /^\s*[:：]/.test(rest)
  if (!labelHasColon && !restStartsWithColon) return null
  const body = rest.replace(/^\s*[:：]\s*/, '').trim()
  if (!body) return null
  return { label: stripColon(raw), html: `<p>${body}</p>` }
}

function figuresOf(html: string) {
  const figures: KeyFigure[] = []
  const seen = new Set<string>()
  for (const match of html.matchAll(/<(strong|b)>([\s\S]*?)<\/\1>/gi)) {
    const text = htmlToText(match[2])
    const figure = text.match(FIGURE)
    if (!figure) continue
    const value = figure[1].trim()
    if (seen.has(value)) continue
    seen.add(value)
    figures.push({ value, label: figure[2].trim() })
    if (figures.length === 4) break
  }
  return figures.length >= 2 ? figures : []
}

export function parseProjectContent(html: string): ProjectContent {
  const normalized = html.replace(/(?:\s*<br\s*\/?>\s*){2,}/gi, '</p><p>').replace(/<p>\s*<\/p>/gi, '')
  const intro: string[] = []
  const sections: ContentSection[] = []

  const blocks = splitBlocks(normalized)
  if (blocks.length === 0) return { intro: normalized.trim() ? [normalized] : [], sections, figures: [] }

  for (const block of blocks) {
    const heading = headingOf(block)
    if (heading) {
      sections.push({ title: heading, blocks: [] })
      continue
    }
    const current = sections.at(-1)
    if (!current) {
      intro.push(block.outer)
      continue
    }
    const item = itemOf(block)
    if (item) {
      current.blocks.push({ kind: 'item', item })
      continue
    }
    const previous = current.blocks.at(-1)
    if ((block.tag === 'ul' || block.tag === 'ol') && previous?.kind === 'item') {
      previous.item.html += block.outer
      continue
    }
    current.blocks.push({ kind: block.tag === 'ul' || block.tag === 'ol' ? 'list' : 'html', html: block.outer })
  }

  return { intro, sections, figures: figuresOf(normalized) }
}

export function splitTitle(title: string) {
  const match = title.match(/^(.+?)\s*[:：]\s+(.+)$/)
  if (!match) return { name: title.trim(), tagline: null }
  const tagline = match[2].trim()
  return { name: match[1].trim(), tagline: tagline.charAt(0).toUpperCase() + tagline.slice(1) }
}

export function withoutAccents(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').normalize('NFC')
}
