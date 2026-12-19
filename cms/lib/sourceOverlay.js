import { canonicalizeCodeDrafts } from './codeDrafts.js'

const ALLOWED_TAGS = new Set(['div', 'section', 'article', 'p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'em', 'ul', 'ol', 'li', 'br', 'a', 'img'])
const ALLOWED_CSS = new Set([
  'background-color', 'border-color', 'border-radius', 'border-style', 'border-width',
  'color', 'display', 'font-size', 'font-style', 'font-weight', 'gap', 'letter-spacing',
  'line-height', 'margin', 'margin-bottom', 'margin-left', 'margin-right', 'margin-top',
  'max-height', 'max-width', 'padding', 'padding-bottom', 'padding-left', 'padding-right',
  'padding-top', 'text-align', 'text-decoration', 'text-transform', 'white-space', 'width',
])
const UNSAFE_CSS = /(?:url|image-set|expression|@|javascript|var)\s*\(/i
const SAFE_LENGTH = /^(?:auto|none|initial|inherit|[0-9]+(?:\.[0-9]+)?(?:px|rem|em|%|ch|vh|vw)?|0)$/i
const COLOR = /^(?:#[0-9a-f]{3,8}|rgba?\([0-9.,% +\-]+\)|hsla?\([0-9.,% +\-]+\)|[a-z]+)$/i

function fail(code, message) {
  throw Object.assign(new Error(message), { code })
}

function isSafeLinkHref(value) {
  const href = String(value || '')
  if (!href || href !== href.trim() || /[\u0000-\u0020\u007f\\]/.test(href)) return false
  let decoded = href
  try {
    for (let index = 0; index < 3; index += 1) {
      const next = decodeURIComponent(decoded)
      if (next === decoded) break
      decoded = next
    }
  } catch {
    return false
  }
  const normalized = decoded.trim()
  if (normalized.startsWith('//') || /[\u0000-\u0020\u007f\\]/.test(normalized)) return false
  if (normalized.startsWith('#') || normalized.startsWith('/')) return true
  try {
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(new URL(normalized).protocol)
  } catch {
    return false
  }
}

function canonicalCss(value, allowedProperties = null) {
  if (value == null) return {}
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('invalid_source', 'Scoped CSS must be an object.')
  const result = {}
  for (const [property, rawValue] of Object.entries(value)) {
    const name = String(property || '').toLowerCase()
    const cssValue = String(rawValue || '').trim()
    if (!ALLOWED_CSS.has(name)) fail('invalid_source', `CSS property "${name}" is not allowed.`)
    if (allowedProperties && !allowedProperties.has(name)) {
      fail('invalid_source', `CSS property "${name}" is locked for this source binding.`)
    }
    if (!cssValue || cssValue.length > 200 || /[;{}<>\\]/.test(cssValue) || UNSAFE_CSS.test(cssValue)) {
      fail('invalid_source', `CSS value for "${name}" is unsafe.`)
    }
    if (name === 'display' && !['block', 'inline', 'inline-block', 'flex', 'inline-flex', 'grid', 'none'].includes(cssValue)) {
      fail('invalid_source', 'CSS display value is not allowed.')
    }
    if (name === 'color' || name === 'background-color' || name === 'border-color') {
      if (!COLOR.test(cssValue)) fail('invalid_source', `CSS value for "${name}" must be a color.`)
    } else if (name === 'border-style' || name === 'font-style') {
      if (!/^(?:none|solid|dashed|dotted|normal|italic)$/.test(cssValue)) fail('invalid_source', `CSS value for "${name}" is not allowed.`)
    } else if (name === 'font-weight') {
      if (!/^(?:[1-9]00|normal|bold)$/.test(cssValue)) fail('invalid_source', 'CSS font-weight is not allowed.')
    } else if (['text-align', 'text-decoration', 'text-transform', 'white-space'].includes(name)) {
      if (!/^(?:start|end|left|right|center|justify|none|underline|uppercase|lowercase|capitalize|normal|pre-wrap|nowrap|break-spaces)$/.test(cssValue)) {
        fail('invalid_source', `CSS value for "${name}" is not allowed.`)
      }
    } else if (!['display'].includes(name)) {
      const tokens = cssValue.split(/\s+/)
      if (tokens.length > 4 || tokens.some((token) => !SAFE_LENGTH.test(token))) {
        fail('invalid_source', `CSS value for "${name}" is outside the allowed bounded syntax.`)
      }
    }
    result[name] = cssValue
  }
  return result
}

export function canonicalizeSourceOverlay(value, expected, contract = null) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('invalid_source', 'Source overlay must be an object.')
  if (Number(value.version) !== 1) fail('invalid_source', 'Unsupported source overlay version.')
  const contractKey = String(value.contractKey || '')
  if (contract) {
    if (contractKey && contractKey !== contract.contractKey) fail('invalid_source', 'Source contract key changed.')
    if (!contractKey && !contract.legacyContractKeyOptional) fail('invalid_source', 'Source contract key is required.')
  }
  if (typeof value.scope !== 'string' || !/^[a-z0-9-]{1,120}$/.test(value.scope)) fail('invalid_source', 'Source scope is invalid.')
  if (!Array.isArray(value.ast) || value.ast.length > 100) fail('invalid_source', 'Source AST must contain at most 100 nodes.')
  const expectedNodes = new Map((expected || []).map((node) => [node.bindingKey, node]))
  const contractNodes = new Map((contract?.nodes || []).map((node) => [node.bindingKey, node]))
  const seen = new Set()
  const ast = value.ast.map((node) => {
    if (!node || typeof node !== 'object' || Array.isArray(node)) fail('invalid_source', 'Source AST node is invalid.')
    if (!expectedNodes.has(node.bindingKey)) fail('invalid_source', 'Source AST contains an unknown or newly added binding.')
    if (seen.has(node.bindingKey)) fail('invalid_source', 'Source AST contains a duplicate binding.')
    seen.add(node.bindingKey)
    const visualNode = expectedNodes.get(node.bindingKey)
    const permissions = contractNodes.get(node.bindingKey) || {}
    const expectedNode = { ...visualNode, ...permissions }
    const hasChildren = [...contractNodes.values()].some((candidate) => candidate.parentKey === node.bindingKey)
    if (!ALLOWED_TAGS.has(node.tag) || node.tag !== expectedNode.tag) fail('invalid_source', 'Source element type changed.')
    if (String(node.parentKey || '') !== String(expectedNode.parentKey || '')) {
      fail('invalid_source', 'Source parent-child structure changed.')
    }
    if (Boolean(node.readOnly) !== Boolean(expectedNode.readOnly)) {
      fail('invalid_source', 'Source read-only state changed.')
    }
    if (node.text != null && (typeof node.text !== 'string' || node.text.length > 10000)) fail('invalid_source', 'Source text is invalid.')
    if ((expectedNode.editableText === false || expectedNode.readOnly === true) && !hasChildren && node.tag !== 'img'
      && String(node.text || '') !== String(expectedNode.values?.text || '')) {
      fail('invalid_source', 'Source text is locked for this binding.')
    }
    if (node.tag === 'a') {
      if (!isSafeLinkHref(node.href || '')) fail('invalid_source', 'Source link is not safe.')
      if (expectedNode.editableHref === false && String(node.href || '') !== String(expectedNode.lockedHref || expectedNode.values?.linkHref || '')) {
        fail('invalid_source', 'Source link destination is locked for this binding.')
      }
    } else if (node.href) {
      fail('invalid_source', 'Only link elements may contain href values.')
    }
    if (node.tag === 'img') {
      if (expectedNode.mediaMode === 'local-readonly' && node.mediaId) {
        fail('invalid_source', 'Local image sources are read-only in this contract.')
      }
      if (node.mediaId && !/^[a-f0-9]{24}$/i.test(String(node.mediaId))) fail('invalid_media', 'Source image must use a PublicMedia relationship ID.')
      if (node.alt != null && (typeof node.alt !== 'string' || node.alt.length > 500)) fail('invalid_source', 'Source image alt text is invalid.')
      if (expectedNode.editableText === false && String(node.alt || '') !== String(expectedNode.values?.text || '')) {
        fail('invalid_source', 'Source image alt text is locked for this binding.')
      }
    } else if (node.mediaId || node.alt) {
      fail('invalid_source', 'Only image elements may contain media values.')
    }
    const canonicalizedCss = canonicalCss(node.css, expectedNode.cssAllow && !expectedNode.readOnly ? new Set(expectedNode.cssAllow) : null)
    if (expectedNode.readOnly) {
      const expectedCss = JSON.stringify(Object.entries(expectedNode.css || {}).sort())
      const proposedCss = JSON.stringify(Object.entries(canonicalizedCss).sort())
      if (expectedCss !== proposedCss) fail('invalid_source', 'Read-only element CSS changed.')
    }
    return {
      bindingKey: String(node.bindingKey),
      tag: node.tag,
      ...(contract?.nested || Object.hasOwn(node, 'parentKey') || Object.hasOwn(node, 'readOnly') || Object.hasOwn(node, 'locked')
        ? {
            parentKey: String(node.parentKey || ''),
            readOnly: Boolean(expectedNode.readOnly),
            locked: expectedNode.editableHref === false ? 'href' : expectedNode.mediaMode === 'local-readonly' ? 'image' : '',
          }
        : {}),
      text: hasChildren ? '' : String(node.text || ''),
      href: node.tag === 'a' ? String(node.href || '') : '',
      mediaId: node.tag === 'img' ? String(node.mediaId || '') : '',
      alt: node.tag === 'img' ? String(node.alt || '') : '',
      css: canonicalizedCss,
    }
  })
  if (ast.length !== expectedNodes.size) fail('invalid_source', 'Source elements cannot be added or removed in this prototype.')
  if (contractNodes.size && contractNodes.size !== expectedNodes.size) {
    fail('invalid_source', 'Named source contract and visual contract bindings do not match.')
  }
  if (contract?.nested && ast.some((node) => node.parentKey && !expectedNodes.has(node.parentKey))) {
    fail('invalid_source', 'Source hierarchy contains an unknown parent.')
  }
  if (contract?.nested) {
    const depths = new Map()
    const parentDepth = (node, visiting = new Set()) => {
      if (!node.parentKey) return 0
      if (visiting.has(node.bindingKey)) fail('invalid_source', 'Source hierarchy contains a cycle.')
      if (depths.has(node.bindingKey)) return depths.get(node.bindingKey)
      const parent = ast.find((candidate) => candidate.bindingKey === node.parentKey)
      if (!parent) fail('invalid_source', 'Source hierarchy parent is missing.')
      visiting.add(node.bindingKey)
      const depth = parentDepth(parent, visiting) + 1
      visiting.delete(node.bindingKey)
      if (depth > 8) fail('invalid_source', 'Source hierarchy is too deep.')
      depths.set(node.bindingKey, depth)
      return depth
    }
    for (const node of ast) parentDepth(node)
  }
  return {
    version: 1,
    scope: value.scope,
    ...(value.codeDrafts != null ? { codeDrafts: canonicalizeCodeDrafts(value.codeDrafts, value.scope) } : {}),
    ...(contractKey || contract ? { contractKey: contractKey || contract.contractKey } : {}),
    ...(Object.hasOwn(value, 'reviewAcknowledged') || contract?.requiresReview
      ? { reviewAcknowledged: value.reviewAcknowledged === true }
      : {}),
    ...(Object.hasOwn(value, 'metadataReviewAcknowledged') || contract?.requiresMetadataReview
      ? { metadataReviewAcknowledged: value.metadataReviewAcknowledged === true }
      : {}),
    ast,
  }
}
