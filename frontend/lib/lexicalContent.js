function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  const url = value.trim()
  if (url.startsWith('/') && !url.startsWith('//')) return url
  try {
    const parsed = new URL(url)
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol) ? url : null
  } catch {
    return null
  }
}

function safeImageUrl(node) {
  const candidate = safeUrl(node?.src || node?.url || node?.value?.url || node?.value?.sizes?.large?.url)
  if (!candidate) return null
  if (candidate.startsWith('/')) return candidate
  try {
    const url = new URL(candidate)
    const host = url.hostname.toLowerCase()
    return url.protocol === 'https:'
      && (
        host === 'cms.aheadterra.com'
        || host === 'media.aheadterra.com'
        || host.endsWith('.r2.cloudflarestorage.com')
      )
      ? candidate
      : null
  } catch {
    return null
  }
}

function slugifyHeading(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 72) || 'section'
}

function nodeText(node) {
  if (!node || typeof node !== 'object') return ''
  if (node.type === 'text') return node.text || ''
  return Array.isArray(node.children) ? node.children.map(nodeText).join('') : ''
}

function childrenHtml(node, state) {
  return Array.isArray(node?.children) ? node.children.map((child) => renderNode(child, state)).join('') : ''
}

function renderText(node) {
  let html = escapeHtml(node.text || '')
  const format = typeof node.format === 'number' ? node.format : 0
  if (format & 16) html = `<code>${html}</code>`
  if (format & 8) html = `<u>${html}</u>`
  if (format & 4) html = `<s>${html}</s>`
  if (format & 2) html = `<em>${html}</em>`
  if (format & 1) html = `<strong>${html}</strong>`
  return html
}

function renderNode(node, state) {
  if (!node || typeof node !== 'object') return ''
  if (node.type === 'text') return renderText(node)
  if (node.type === 'linebreak') return '<br>'
  if (node.type === 'horizontalrule') return '<hr>'
  if (node.type === 'upload' || node.type === 'image') {
    const src = safeImageUrl(node)
    return src ? `<img src="${escapeHtml(src)}" alt="${escapeHtml(node.altText || node.value?.altText || '')}" loading="lazy">` : ''
  }

  const contents = childrenHtml(node, state)
  switch (node.type) {
    case 'root': return contents
    case 'paragraph': return `<p>${contents}</p>`
    case 'heading': {
      const tag = /^h[1-6]$/.test(node.tag) ? node.tag : 'h2'
      if (!state?.withHeadingIds) return `<${tag}>${contents}</${tag}>`
      const base = slugifyHeading(nodeText(node))
      const count = (state.headingCounts.get(base) || 0) + 1
      state.headingCounts.set(base, count)
      const id = count === 1 ? base : `${base}-${count}`
      return `<${tag} id="${escapeHtml(id)}">${contents}</${tag}>`
    }
    case 'list': return node.tag === 'ol' || node.listType === 'number' ? `<ol>${contents}</ol>` : `<ul>${contents}</ul>`
    case 'listitem': return `<li>${contents}</li>`
    case 'quote': return `<blockquote>${contents}</blockquote>`
    case 'table': return `<table><tbody>${contents}</tbody></table>`
    case 'tablerow': return `<tr>${contents}</tr>`
    case 'tablecell': {
      const cellTag = node.headerState === 1 || node.headerState === 2 ? 'th' : 'td'
      const colSpan = Math.max(1, Math.min(20, Number(node.colSpan) || 1))
      const rowSpan = Math.max(1, Math.min(100, Number(node.rowSpan) || 1))
      const span = `${colSpan > 1 ? ` colspan="${colSpan}"` : ''}${rowSpan > 1 ? ` rowspan="${rowSpan}"` : ''}`
      return `<${cellTag}${span}>${contents}</${cellTag}>`
    }
    case 'link':
    case 'autolink': {
      const href = safeUrl(node.fields?.url || node.url)
      return href ? `<a href="${escapeHtml(href)}" rel="noopener noreferrer">${contents}</a>` : contents
    }
    default: return contents
  }
}

export function lexicalContentToSafeHtml(value, options = {}) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''
  const root = value.root && typeof value.root === 'object' ? value.root : value
  return renderNode(root, {
    withHeadingIds: options.withHeadingIds === true,
    headingCounts: new Map(),
  })
}

export function lexicalHeadings(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return []
  const root = value.root && typeof value.root === 'object' ? value.root : value
  const counts = new Map()
  const headings = []
  const walk = (node) => {
    if (!node || typeof node !== 'object') return
    if (node.type === 'heading') {
      const tag = /^h[1-6]$/.test(node.tag) ? node.tag : 'h2'
      const text = nodeText(node).trim()
      if (text) {
        const base = slugifyHeading(text)
        const count = (counts.get(base) || 0) + 1
        counts.set(base, count)
        headings.push({ id: count === 1 ? base : `${base}-${count}`, text, level: Number(tag.slice(1)) })
      }
    }
    if (Array.isArray(node.children)) node.children.forEach(walk)
  }
  walk(root)
  return headings
}

export function lexicalContentToPlainText(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ''
  const root = value.root && typeof value.root === 'object' ? value.root : value
  return nodeText(root).replace(/\s+/g, ' ').trim()
}
