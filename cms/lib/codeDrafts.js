export const CODE_DRAFT_VERSION = 1
export const CODE_DRAFT_LIMIT = 20000

const UNSAFE_JAVASCRIPT = /\b(?:eval|Function|fetch|XMLHttpRequest|WebSocket|document|window|globalThis|localStorage|sessionStorage|require|process|import|export)\b|=>\s*window|on[a-z]+\s*=|dangerouslySetInnerHTML|<\/?script\b/i
const ALLOWED_SCOPED_CSS = new Set(['background-color', 'border-color', 'border-radius', 'border-style', 'border-width', 'color', 'display', 'font-size', 'font-style', 'font-weight', 'gap', 'letter-spacing', 'line-height', 'margin', 'margin-bottom', 'margin-left', 'margin-right', 'margin-top', 'max-height', 'max-width', 'padding', 'padding-bottom', 'padding-left', 'padding-right', 'padding-top', 'text-align', 'text-decoration', 'text-transform', 'white-space', 'width'])

export function canonicalizeCodeDrafts(value, scope) {
  if (value == null) return undefined
  if (!value || typeof value !== 'object' || Array.isArray(value) || Number(value.version) !== CODE_DRAFT_VERSION) {
    throw Object.assign(new Error('Unsupported code drafts.'), { code: 'invalid_source' })
  }
  for (const format of ['css', 'javascript', 'react']) {
    if (typeof value[format] !== 'string' || value[format].length > CODE_DRAFT_LIMIT) {
      throw Object.assign(new Error(`${format} draft must be text no longer than ${CODE_DRAFT_LIMIT} characters.`), { code: 'invalid_source' })
    }
    if (value.html != null && (typeof value.html !== 'string' || value.html.length > CODE_DRAFT_LIMIT)) {
      throw Object.assign(new Error(`html draft must be text no longer than ${CODE_DRAFT_LIMIT} characters.`), { code: 'invalid_source' })
    }
  }
  const css = value.css.replace(/\/\*[\s\S]*?\*\//g, '')
  if (/@|javascript:|expression\s*\(|url\s*\(|image-set\s*\(|var\s*\(|calc\s*\(|min\s*\(|max\s*\(|clamp\s*\(/i.test(css)) {
    throw Object.assign(new Error('Scoped CSS contains an unsupported rule or external resource.'), { code: 'invalid_source' })
  }
  const requiredScope = `[data-cms-scope="${String(scope || '')}"]`
  const rulePattern = /([^{}]+)\{([^{}]*)\}/g
  for (const match of css.matchAll(rulePattern)) {
    const selectors = match[1].split(',').map((selector) => selector.trim())
    if (selectors.some((selector) => !selector.startsWith(requiredScope))) {
      throw Object.assign(new Error(`Scoped CSS selectors must begin with ${requiredScope}.`), { code: 'invalid_source' })
    }
    for (const declaration of match[2].split(';')) {
      if (!declaration.trim()) continue
      const separator = declaration.indexOf(':')
      const property = declaration.slice(0, separator).trim().toLowerCase()
      const cssValue = declaration.slice(separator + 1).trim()
      if (separator < 1 || !ALLOWED_SCOPED_CSS.has(property) || !cssValue || cssValue.length > 200 || /[;{}<>\\]/.test(cssValue)) {
        throw Object.assign(new Error('Scoped CSS contains a locked property or invalid declaration.'), { code: 'invalid_source' })
      }
    }
  }
  if (css.replace(rulePattern, '').trim()) {
    throw Object.assign(new Error('Scoped CSS contains incomplete or nested rules.'), { code: 'invalid_source' })
  }
  for (const format of ['javascript', 'react']) {
    if (UNSAFE_JAVASCRIPT.test(value[format])) {
      throw Object.assign(new Error(`${format === 'react' ? 'React/JSX' : 'JavaScript'} drafts cannot access browser, network, module or DOM execution APIs.`), { code: 'invalid_source' })
    }
  }
  if (/<\/?script\b|on[a-z]+\s*=|javascript:|<iframe|<object|<embed|<!doctype|@import/i.test(value.html || '')) {
    throw Object.assign(new Error('HTML drafts cannot contain executable, embedded or imported content.'), { code: 'invalid_source' })
  }
  return {
    version: CODE_DRAFT_VERSION,
    css: value.css,
    javascript: value.javascript,
    react: value.react,
    ...(value.html != null ? { html: String(value.html) } : {}),
  }
}
