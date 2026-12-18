export const SOURCE_OVERLAY_VERSION = 1

export const SOURCE_TAGS = new Set(['div', 'section', 'article', 'p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'em', 'ul', 'ol', 'li', 'br', 'a', 'img'])

export const SOURCE_CSS_PROPERTIES = new Set([
  'background-color',
  'border-color',
  'border-radius',
  'border-style',
  'border-width',
  'color',
  'display',
  'font-size',
  'font-style',
  'font-weight',
  'gap',
  'letter-spacing',
  'line-height',
  'margin',
  'margin-bottom',
  'margin-left',
  'margin-right',
  'margin-top',
  'max-height',
  'max-width',
  'padding',
  'padding-bottom',
  'padding-left',
  'padding-right',
  'padding-top',
  'text-align',
  'text-decoration',
  'text-transform',
  'white-space',
  'width',
])

const UNSAFE_CSS = /(?:url|image-set|expression|@|javascript|var)\s*\(/i
const SAFE_LENGTH = /^(?:auto|none|initial|inherit|[0-9]+(?:\.[0-9]+)?(?:px|rem|em|%|ch|vh|vw)?|0)$/i
const COLOR = /^(?:#[0-9a-f]{3,8}|rgba?\([0-9.,% +\-]+\)|hsla?\([0-9.,% +\-]+\)|[a-z]+)$/i

export function escapeHtml(value) {
  return String(value || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function decodeHtml(value) {
  return String(value || '')
    .replaceAll('&quot;', '"')
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('&amp;', '&')
}

export function validateCssDeclarations(declarations) {
  const errors = []
  for (const [property, rawValue] of Object.entries(declarations || {})) {
    const name = String(property || '').toLowerCase()
    const value = String(rawValue || '').trim()
    if (!SOURCE_CSS_PROPERTIES.has(name)) {
      errors.push(`CSS property "${name}" is not allowed.`)
      continue
    }
    if (!value || value.length > 200 || /[;{}<>\\]/.test(value) || UNSAFE_CSS.test(value)) {
      errors.push(`CSS value for "${name}" is unsafe.`)
      continue
    }
    if (['display', 'font-style', 'font-weight', 'letter-spacing', 'line-height', 'text-align', 'text-decoration', 'text-transform', 'white-space'].includes(name)) continue
    if (name === 'color' || name === 'background-color' || name === 'border-color') {
      if (!COLOR.test(value)) errors.push(`CSS value for "${name}" must be a color.`)
      continue
    }
    if (name === 'gap' || name === 'font-size' || name === 'margin' || name.startsWith('margin-')
      || name === 'padding' || name.startsWith('padding-') || name === 'width' || name === 'max-width'
      || name === 'max-height' || name === 'border-radius' || name === 'border-width') {
      const tokens = value.split(/\s+/)
      if (tokens.length > 4 || tokens.some((token) => !SAFE_LENGTH.test(token))) {
        errors.push(`CSS value for "${name}" is outside the allowed bounded syntax.`)
      }
    }
  }
  return errors
}

export function parseCssString(value) {
  const declarations = {}
  const errors = []
  for (const entry of String(value || '').split(';')) {
    if (!entry.trim()) continue
    const separator = entry.indexOf(':')
    if (separator < 1) {
      errors.push(`Invalid CSS declaration "${entry.trim()}".`)
      continue
    }
    const property = entry.slice(0, separator).trim().toLowerCase()
    const cssValue = entry.slice(separator + 1).trim()
    declarations[property] = cssValue
  }
  errors.push(...validateCssDeclarations(declarations))
  return { declarations, errors }
}

export function serializeCss(declarations) {
  return Object.entries(declarations || {})
    .filter(([property]) => SOURCE_CSS_PROPERTIES.has(property))
    .map(([property, value]) => `${property}: ${value}`)
    .join('; ')
}

export function sourceOverlayFromVisualRecord(record, pageValues, contract = null) {
  const values = pageValues || {}
  const nodeMeta = values.visualNodes || []
  const items = record?.items || []
  const contractNodes = record?.visualContract?.nodes || []
  return {
    version: SOURCE_OVERLAY_VERSION,
    contractKey: contract?.contractKey || record?.sourceOverlay?.contractKey || '',
    scope: record?.sectionKey || 'page-visual-1',
    reviewAcknowledged: Boolean(record?.sourceOverlay?.reviewAcknowledged),
    ...(contract?.requiresMetadataReview
      ? { metadataReviewAcknowledged: Boolean(record?.sourceOverlay?.metadataReviewAcknowledged) }
      : {}),
    ast: contractNodes.map((contractNode, sortOrder) => {
      const sourceNode = contract?.nodes?.find((node) => node.bindingKey === contractNode.bindingKey)
      const savedItem = items.find((entry) => entry.label === contractNode.bindingKey)
      const sourceFieldValue = sourceNode?.field ? record?.[sourceNode.field] : undefined
      const sourceHrefValue = sourceNode?.hrefField ? record?.[sourceNode.hrefField] : undefined
      const item = {
        label: contractNode.bindingKey,
        text: sourceNode?.field
          ? String(sourceFieldValue !== '' && sourceFieldValue != null ? sourceFieldValue : savedItem?.text ?? contractNode.values?.text ?? '')
          : savedItem?.text ?? contractNode.values?.text ?? '',
        linkHref: sourceNode?.hrefField
          ? String(sourceHrefValue !== '' && sourceHrefValue != null ? sourceHrefValue : savedItem?.linkHref ?? contractNode.values?.linkHref ?? '')
          : savedItem?.linkHref ?? contractNode.values?.linkHref ?? '',
        image: sourceNode?.field === 'image' ? record?.image ?? savedItem?.image : savedItem?.image,
      }
      const visual = nodeMeta[sortOrder] || nodeMeta.find((node) => node.bindingKey === item.label) || {}
      const sourceTag = String(visual.tagName || (item.label.includes(':image:') ? 'img' : item.label.includes(':link:') ? 'a' : 'p')).toLowerCase()
      const tag = SOURCE_TAGS.has(sourceTag) ? sourceTag : 'p'
      const css = sourceNode?.cssAllow
        ? Object.fromEntries(Object.entries(visual.css || {}).filter(([property]) => sourceNode.cssAllow.includes(property)))
        : { ...(visual.css || {}) }
      return {
        bindingKey: String(item.label || ''),
        tag,
        text: String(item.text || ''),
        href: tag === 'a' ? String(item.linkHref || '') : '',
        mediaId: tag === 'img' ? String(typeof item.image === 'object' ? item.image?.id || '' : item.image || '') : '',
        alt: tag === 'img' ? String(item.text || '') : '',
        css,
      }
    }).filter((node) => node.bindingKey),
  }
}

export function overlayToVisualRecord(record, overlay, contract = null) {
  const byKey = new Map((record?.items || []).map((item) => [item.label, item]))
  const items = overlay.ast.map((node, sortOrder) => {
    const previous = byKey.get(node.bindingKey)
    return {
      ...previous,
      label: node.bindingKey,
      text: node.tag === 'img' ? node.alt : node.text,
      ...(node.tag === 'a' ? { linkHref: node.href } : {}),
      ...(node.tag === 'img' && node.mediaId ? { image: node.mediaId } : {}),
      sortOrder,
    }
  })
  const fields = {}
  for (const node of overlay.ast || []) {
    const sourceNode = contract?.nodes?.find((entry) => entry.bindingKey === node.bindingKey)
    if (!sourceNode) continue
    if (sourceNode.field && ['title', 'subtitle', 'ctaLabel', 'image'].includes(sourceNode.field)) {
      fields[sourceNode.field] = node.tag === 'img' ? node.mediaId || null : node.text
    }
    if (sourceNode.hrefField) fields[sourceNode.hrefField] = node.href
  }
  return { ...record, ...fields, items, sourceOverlay: overlay }
}

export function serializeSourceOverlay(overlay) {
  const rootAttrs = [`data-cms-scope="${escapeHtml(overlay?.scope || 'page-visual-1')}"`]
  if (overlay?.contractKey) rootAttrs.push(`data-cms-contract="${escapeHtml(overlay.contractKey)}"`)
  if (Object.hasOwn(overlay || {}, 'reviewAcknowledged')) {
    rootAttrs.push(`data-cms-reviewed="${overlay.reviewAcknowledged ? 'true' : 'false'}"`)
  }
  if (Object.hasOwn(overlay || {}, 'metadataReviewAcknowledged')) {
    rootAttrs.push(`data-cms-metadata-reviewed="${overlay.metadataReviewAcknowledged ? 'true' : 'false'}"`)
  }
  const lines = [`<section ${rootAttrs.join(' ')}>`]
  for (const node of overlay?.ast || []) {
    const attrs = [`data-cms-key="${escapeHtml(node.bindingKey)}"`]
    if (node.href) attrs.push(`href="${escapeHtml(node.href)}"`)
    if (node.mediaId) attrs.push(`data-media-id="${escapeHtml(node.mediaId)}"`)
    if (node.alt) attrs.push(`alt="${escapeHtml(node.alt)}"`)
    const css = serializeCss(node.css)
    if (css) attrs.push(`style="${escapeHtml(css)}"`)
    if (node.tag === 'img') lines.push(`  <img ${attrs.join(' ')} />`)
    else lines.push(`  <${node.tag} ${attrs.join(' ')}>${escapeHtml(node.text)}</${node.tag}>`)
  }
  lines.push('</section>')
  return lines.join('\n')
}

function parseAttributes(source) {
  const result = {}
  const errors = []
  const matcher = /([a-zA-Z][\w-]*)\s*=\s*"([^"]*)"/g
  let match
  let cursor = 0
  while ((match = matcher.exec(source))) {
    if (source.slice(cursor, match.index).trim()) {
      errors.push(`Unsupported attributes near "${source.slice(cursor, match.index).trim()}".`)
    }
    result[match[1]] = decodeHtml(match[2])
    cursor = matcher.lastIndex
  }
  if (source.slice(cursor).trim()) errors.push(`Unsupported attributes near "${source.slice(cursor).trim()}".`)
  return { attrs: result, errors }
}

export function parseSourceOverlay(source, expectedScope = 'page-visual-1', expectedContractKey = '') {
  const lines = String(source || '').replace(/\r/g, '').split('\n')
  const cleaned = lines.map((line) => line.trim()).filter(Boolean)
  const root = cleaned.shift() || ''
  const rootMatch = root.match(/^<section\s+(.*)>$/)
  if (!rootMatch || cleaned.pop() !== '</section>') {
    return { overlay: null, errors: ['Source must be wrapped in one section element.'] }
  }
  const rootAttributes = parseAttributes(rootMatch[1])
  const contractKey = rootAttributes.attrs['data-cms-contract'] || ''
  if (rootAttributes.errors.length || rootAttributes.attrs['data-cms-scope'] !== expectedScope
    || (expectedContractKey && contractKey && contractKey !== expectedContractKey)) {
    return {
      overlay: null,
      errors: [
        ...rootAttributes.errors,
        `Section scope must remain "${expectedScope}".`,
        ...(expectedContractKey && contractKey && contractKey !== expectedContractKey
          ? [`Source contract must remain "${expectedContractKey}".`]
          : []),
      ],
    }
  }
  const ast = []
  const errors = []
  for (const line of cleaned) {
    const image = line.match(/^<img\s+(.+?)\s*\/>$/)
    const paired = line.match(/^<([a-z0-9]+)\s+(.+?)>(.*?)<\/\1>$/)
    const match = image || paired
    if (!match) {
      errors.push(`Only one allowlisted element is permitted per line: "${line}"`)
      continue
    }
    const tag = image ? 'img' : paired[1].toLowerCase()
    const attrsSource = image ? image[1] : paired[2]
    if (!SOURCE_TAGS.has(tag)) {
      errors.push(`Element "${tag}" is not allowed.`)
      continue
    }
    const parsed = parseAttributes(attrsSource)
    errors.push(...parsed.errors)
    const allowedAttrs = new Set(['data-cms-key', 'href', 'data-media-id', 'alt', 'style'])
    const unknown = Object.keys(parsed.attrs).find((name) => !allowedAttrs.has(name))
    if (unknown) {
      errors.push(`Attribute "${unknown}" is not allowed.`)
      continue
    }
    if (!parsed.attrs['data-cms-key']) {
      errors.push('Every source element requires a stable data-cms-key.')
      continue
    }
    const css = parseCssString(parsed.attrs.style || '')
    errors.push(...css.errors)
    ast.push({
      bindingKey: parsed.attrs['data-cms-key'],
      tag,
      text: image ? '' : decodeHtml(paired[3]),
      href: tag === 'a' ? decodedAttribute(parsed.attrs.href) : '',
      mediaId: tag === 'img' ? decodedAttribute(parsed.attrs['data-media-id']) : '',
      alt: tag === 'img' ? decodedAttribute(parsed.attrs.alt) : '',
      css: css.declarations,
    })
  }
  const keys = new Set()
  for (const node of ast) {
    if (keys.has(node.bindingKey)) errors.push(`Duplicate data-cms-key "${node.bindingKey}".`)
    keys.add(node.bindingKey)
  }
  return {
    overlay: errors.length ? null : {
      version: SOURCE_OVERLAY_VERSION,
      scope: expectedScope,
      ...(contractKey || expectedContractKey ? { contractKey: contractKey || expectedContractKey } : {}),
      ...(Object.hasOwn(rootAttributes.attrs, 'data-cms-reviewed')
        ? { reviewAcknowledged: rootAttributes.attrs['data-cms-reviewed'] === 'true' }
        : {}),
      ...(Object.hasOwn(rootAttributes.attrs, 'data-cms-metadata-reviewed')
        ? { metadataReviewAcknowledged: rootAttributes.attrs['data-cms-metadata-reviewed'] === 'true' }
        : {}),
      ast,
    },
    errors,
  }
}

function decodedAttribute(value) {
  return String(value || '')
}

export function validateSourceOverlayAgainstVisual(overlay, visualOverlay, contract = null) {
  const errors = []
  const expected = new Map((visualOverlay?.ast || []).map((node) => [node.bindingKey, node]))
  const permissions = new Map((contract?.nodes || []).map((node) => [node.bindingKey, node]))
  if (overlay.scope !== visualOverlay.scope) errors.push('The source scope changed.')
  if (overlay.ast.length !== expected.size) errors.push('Source elements cannot be added or removed in this prototype.')
  for (const node of overlay.ast) {
    const original = expected.get(node.bindingKey)
    if (!original) {
      errors.push(`Unknown source identity "${node.bindingKey}".`)
      continue
    }
    if (original.tag !== node.tag) errors.push(`The element type for "${node.bindingKey}" cannot change.`)
    const permission = permissions.get(node.bindingKey)
    if (permission?.editableHref === false
      && node.href !== String(permission.lockedHref || original.href || '')) {
      errors.push(`The destination for "${node.bindingKey}" is locked.`)
    }
    if (permission?.mediaMode === 'local-readonly' && node.mediaId) {
      errors.push(`The local image for "${node.bindingKey}" is read-only.`)
    }
    if (permission?.editableText === false && node.text !== original.text) {
      errors.push(`The text for "${node.bindingKey}" is locked.`)
    }
    if (permission?.cssAllow) {
      for (const property of Object.keys(node.css || {})) {
        if (!permission.cssAllow.includes(property)) errors.push(`CSS property "${property}" is locked for "${node.bindingKey}".`)
      }
    }
    if (original.tag === 'img' && node.mediaId && !/^[a-f0-9]{24}$/i.test(node.mediaId)) {
      errors.push(`Image "${node.bindingKey}" requires a PublicMedia relationship ID.`)
    }
  }
  errors.push(...validateCssDeclarations(Object.fromEntries(
    (overlay.ast || []).flatMap((node) => Object.entries(node.css || {})),
  )))
  return errors
}

export function sourceOverlayPreviewDocument(record, nonce = '') {
  const payload = {
    nonce,
    overlay: record?.sourceOverlay || null,
    mediaLookup: record?._previewMediaLookup || {},
    localImageLookup: record?._previewLocalImageLookup || {},
  }
  const encoded = encodeURIComponent(JSON.stringify(payload))
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Source preview</title>
<style>html,body{margin:0;min-height:100%;background:#f8fafc;font-family:system-ui,sans-serif}main{min-height:100vh;padding:24px;box-sizing:border-box}section{max-width:1100px;margin:0 auto}</style></head>
<body><main id="source-preview-root"></main><script>
(()=>{"use strict";
const payload=JSON.parse(decodeURIComponent(${JSON.stringify(encoded)}));
const allowed=new Set(["div","section","article","p","span","h1","h2","h3","h4","h5","h6","strong","em","ul","ol","li","br","a","img"]);
const css=new Set(["background-color","border-color","border-radius","border-style","border-width","color","display","font-size","font-style","font-weight","gap","letter-spacing","line-height","margin","margin-bottom","margin-left","margin-right","margin-top","max-height","max-width","padding","padding-bottom","padding-left","padding-right","padding-top","text-align","text-decoration","text-transform","white-space","width"]);
const root=document.getElementById("source-preview-root");root.dataset.previewNonce=payload.nonce||"";
const wrapper=document.createElement("section");
wrapper.dataset.cmsScope=payload.overlay?.scope||"page-visual-1";
for(const node of payload.overlay?.ast||[]){
 if(!allowed.has(node.tag))continue;
 const element=document.createElement(node.tag);
 element.dataset.sourceBinding=node.bindingKey||"";
 for(const [property,value] of Object.entries(node.css||{})){
  if(css.has(property))element.style.setProperty(property,String(value));
 }
 if(node.tag==="a"){
  const href=String(node.href||"");
  try{if(href.startsWith("#")||(href.startsWith("/")&&!href.startsWith("//"))||["https:","http:","mailto:","tel:"].includes(new URL(href).protocol))element.href=href}catch{}
 }
 if(node.tag==="img"){
  const src=payload.mediaLookup[String(node.mediaId||"")]||payload.localImageLookup[String(node.bindingKey||"")]||"";
  if(typeof src==="string"&&(src.startsWith("/")&&!src.startsWith("//")||/^https:\\/\\/media\\.aheadterra\\.com\\//.test(src)))element.src=src;
  element.alt=String(node.alt||"");element.loading="lazy";
 } else {
  element.textContent=String(node.text||"");
 }
 wrapper.append(element);
}
root.append(wrapper);
})();
</script></body></html>`
}
