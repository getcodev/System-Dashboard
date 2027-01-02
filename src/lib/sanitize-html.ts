/**
 * 严格白名单 HTML 消毒器（基于浏览器原生 DOMParser，1:1 对齐 apps/admin/src/utils/sanitizeHtml.ts）：
 * 仅放行文章正文排版标签与安全属性，剥离 script/iframe/svg/on* 事件及 javascript:/data: 协议。
 */

const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'div',
  'span',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'hr',
  'figure',
  'figcaption',
  'img',
  'a',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'section',
  'article',
])

const DROP_WITH_CONTENT_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'svg',
  'math',
  'template',
  'noscript',
  'form',
  'input',
  'button',
  'textarea',
  'select',
])

const ALLOWED_ATTRS: Record<string, Set<string>> = {
  '*': new Set(['style', 'title']),
  a: new Set(['href', 'target', 'rel']),
  img: new Set(['src', 'alt', 'width', 'height']),
  td: new Set(['colspan', 'rowspan']),
  th: new Set(['colspan', 'rowspan']),
}

const SAFE_STYLE_PROPS = new Set([
  'text-align',
  'text-indent',
  'font-size',
  'font-weight',
  'font-style',
  'text-decoration',
  'line-height',
  'color',
  'background-color',
  'margin',
  'margin-top',
  'margin-bottom',
  'padding',
  'max-width',
  'width',
  'height',
  'border-radius',
])

function isSafeUrl(raw: string, allowMailto = false): boolean {
  const val = raw.trim()
  if (!val) return false
  if (val.startsWith('/') && !val.startsWith('//')) return true
  try {
    const u = new URL(val)
    if (u.protocol === 'http:' || u.protocol === 'https:') return true
    if (allowMailto && u.protocol === 'mailto:') return true
    return false
  } catch {
    return false
  }
}

function sanitizeStyle(raw: string): string {
  const safe: string[] = []
  for (const part of raw.split(';')) {
    const idx = part.indexOf(':')
    if (idx <= 0) continue
    const prop = part.slice(0, idx).trim().toLowerCase()
    const value = part.slice(idx + 1).trim()
    if (!SAFE_STYLE_PROPS.has(prop)) continue
    if (/url\s*\(|expression\s*\(|javascript:|@import/i.test(value)) continue
    safe.push(`${prop}: ${value}`)
  }
  return safe.join('; ')
}

function cleanNode(node: Node) {
  const children = Array.from(node.childNodes)
  for (const child of children) {
    if (child.nodeType === Node.COMMENT_NODE) {
      node.removeChild(child)
      continue
    }
    if (child.nodeType !== Node.ELEMENT_NODE) continue
    const el = child as HTMLElement
    const tag = el.tagName.toLowerCase()
    if (DROP_WITH_CONTENT_TAGS.has(tag)) {
      node.removeChild(el)
      continue
    }
    if (!ALLOWED_TAGS.has(tag)) {
      cleanNode(el)
      while (el.firstChild) node.insertBefore(el.firstChild, el)
      node.removeChild(el)
      continue
    }
    const tagAllowed = ALLOWED_ATTRS[tag]
    const globalAllowed = ALLOWED_ATTRS['*']
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase()
      if (
        name.startsWith('on') ||
        (!globalAllowed.has(name) && !tagAllowed?.has(name))
      ) {
        el.removeAttribute(attr.name)
        continue
      }
      if (name === 'href') {
        if (!isSafeUrl(attr.value, true)) el.removeAttribute(attr.name)
        else {
          el.setAttribute('rel', 'noopener noreferrer')
          if (el.getAttribute('target') === '_blank') {
            el.setAttribute('target', '_blank')
          }
        }
      } else if (name === 'src') {
        if (!isSafeUrl(attr.value, false)) el.removeAttribute(attr.name)
      } else if (name === 'style') {
        const cleaned = sanitizeStyle(attr.value)
        if (cleaned) el.setAttribute('style', cleaned)
        else el.removeAttribute('style')
      }
    }
    cleanNode(el)
  }
}

export function sanitizeArticleHtml(raw: string): string {
  const input = String(raw || '')
  if (!input.trim()) return ''
  if (typeof DOMParser === 'undefined') {
    return input.replace(/<script[\s\S]*?<\/script>/gi, '')
  }
  const doc = new DOMParser().parseFromString(input, 'text/html')
  cleanNode(doc.body)
  return doc.body.innerHTML
}
