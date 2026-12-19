export const CODE_DRAFT_VERSION = 1
export const CODE_DRAFT_LIMIT = 20000

const UNSAFE_JAVASCRIPT = /\b(?:eval|Function|fetch|XMLHttpRequest|WebSocket|document|window|globalThis|localStorage|sessionStorage|require|process|import|export)\b|=>\s*window|on[a-z]+\s*=|dangerouslySetInnerHTML|<\/?script\b/i
const ALLOWED_SCOPED_CSS = new Set(['background-color', 'border-color', 'border-radius', 'border-style', 'border-width', 'color', 'display', 'font-size', 'font-style', 'font-weight', 'gap', 'letter-spacing', 'line-height', 'margin', 'margin-bottom', 'margin-left', 'margin-right', 'margin-top', 'max-height', 'max-width', 'padding', 'padding-bottom', 'padding-left', 'padding-right', 'padding-top', 'text-align', 'text-decoration', 'text-transform', 'white-space', 'width'])

export function emptyCodeDrafts() {
  return { version: CODE_DRAFT_VERSION, css: '', javascript: '', react: '', html: '' }
}

export function validateCodeDrafts(drafts, scope) {
  const errors = []
  if (!drafts) return { drafts: emptyCodeDrafts(), errors }
  if (Number(drafts.version) !== CODE_DRAFT_VERSION) errors.push('Unsupported code draft version.')
  for (const format of ['css', 'javascript', 'react']) {
    const value = drafts[format]
    if (typeof value !== 'string' || value.length > CODE_DRAFT_LIMIT) {
      errors.push(`${format} draft must be text no longer than ${CODE_DRAFT_LIMIT} characters.`)
    }
  }
  if (typeof drafts.css === 'string' && drafts.css.trim()) {
    const withoutComments = drafts.css.replace(/\/\*[\s\S]*?\*\//g, '')
    if (/@|javascript:|expression\s*\(|url\s*\(|image-set\s*\(|var\s*\(|calc\s*\(|min\s*\(|max\s*\(|clamp\s*\(/i.test(withoutComments)) {
      errors.push('Scoped CSS contains an unsupported rule or external resource.')
    }
    const requiredScope = `[data-cms-scope="${String(scope || '')}"]`
    const rulePattern = /([^{}]+)\{([^{}]*)\}/g
    let consumed = ''
    for (const match of withoutComments.matchAll(rulePattern)) {
      consumed += match[0]
      const selectors = match[1].split(',').map((selector) => selector.trim())
      if (selectors.some((selector) => !selector.startsWith(requiredScope))) {
        errors.push(`Scoped CSS selectors must begin with ${requiredScope}.`)
      }
      for (const declaration of match[2].split(';')) {
        if (!declaration.trim()) continue
        const property = declaration.slice(0, declaration.indexOf(':')).trim().toLowerCase()
        const cssValue = declaration.slice(declaration.indexOf(':') + 1).trim()
        if (declaration.indexOf(':') < 1 || !ALLOWED_SCOPED_CSS.has(property) || !cssValue || cssValue.length > 200 || /[;{}<>\\]/.test(cssValue)) {
          errors.push('Scoped CSS contains a locked property or invalid declaration.')
        }
      }
    }
    if (withoutComments.replace(rulePattern, '').trim()) errors.push('Scoped CSS contains incomplete or nested rules.')
  }
  for (const format of ['javascript', 'react']) {
    const value = drafts[format]
    if (typeof value === 'string' && UNSAFE_JAVASCRIPT.test(value)) {
      errors.push(`${format === 'react' ? 'React/JSX' : 'JavaScript'} drafts cannot access browser, network, module or DOM execution APIs.`)
    }
    if (drafts.html != null && (typeof drafts.html !== 'string' || drafts.html.length > CODE_DRAFT_LIMIT || /<\/?script\b|on[a-z]+\s*=|javascript:|<iframe|<object|<embed|<!doctype|@import/i.test(drafts.html))) {
      errors.push('HTML drafts cannot contain executable, embedded or imported content.')
    }
  }
  return {
    drafts: {
      version: CODE_DRAFT_VERSION,
      css: String(drafts.css || ''),
      javascript: String(drafts.javascript || ''),
      react: String(drafts.react || ''),
      html: String(drafts.html || ''),
    },
    errors,
  }
}
