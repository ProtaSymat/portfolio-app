import 'server-only'
import sanitizeHtml from 'sanitize-html'

/** Whitelist of the simple formatting allowed in project descriptions. */
export function sanitizeDescription(html: string) {
  // Browsers treat a stray </br> as <br>, the parser does not
  return sanitizeHtml(html.replace(/<\/br\s*>/gi, '<br>'), {
    allowedTags: ['b', 'strong', 'i', 'em', 'u', 'br', 'p', 'ul', 'ol', 'li', 'a', 'h3', 'h4'],
    allowedAttributes: { a: ['href', 'target', 'rel'] },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { target: '_blank', rel: 'noopener noreferrer' }),
    },
  })
}

const ENTITIES: Record<string, string> = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': ' ',
}

/** Plain text version (for meta descriptions and JSON-LD). */
export function htmlToText(html: string) {
  const withBreaks = html.replace(/<\/?br\s*\/?>|<\/?(p|li|h3|h4)>/gi, ' ')
  const stripped = sanitizeHtml(withBreaks, { allowedTags: [], allowedAttributes: {} })
  return stripped
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/\s+/g, ' ')
    .trim()
}

export function truncate(text: string, max = 158) {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length)}…`
}
