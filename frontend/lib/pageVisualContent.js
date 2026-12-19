import { normalizePublicMediaUrl, resolveRepeatableItemImageUrl } from './repeatableItemImage.js'
import { GENERIC_VISUAL_SECTION, PRINTING_SERVICES_ROWS, isGenericVisualSection, printingServicesRowId } from './pageEditingRegistry.js'
import { applyVisualContract, VISUAL_CONTRACT_VERSION, visualContractRecord } from './pageVisualContract.js'
import { captureRealtyDirectValues, isRealtyDirectIdentity, sanitizeDirectText } from './realtyDirectEditing.js'

export const PRINTING_COVERAGE_CARDS = 'ps-local-coverage-cards'
export const PRINTING_SERVICE_POINTS = 'ps-service-points'
export const PRINTING_PAGE_LINKS = 'ps-page-links'
export const PRINTING_DETAIL_TEXT = 'ps-detail-text'
export const PRINTING_SHOP_IMAGES = ['ps-shop-primary-image', 'ps-shop-reference-image']

function stableHash(value) {
  let hash = 2166136261
  for (const character of String(value)) {
    hash ^= character.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

function elementIsVisible(element, document) {
  if (!element?.getClientRects?.().length) return false
  const style = document.defaultView?.getComputedStyle?.(element)
  return style?.visibility !== 'hidden' && style?.visibility !== 'collapse' && style?.display !== 'none'
}

function isSharedInterfaceControl(element) {
  if (element.closest?.('[data-cms-text-source="dynamic"]')) return true
  if (element.closest?.('[data-cms-inventory-control]')) return true
  const details = element.closest?.('details')
  const summary = details?.querySelector?.(':scope > summary')
  return Boolean(details && summary?.textContent?.trim().startsWith('Share') && details.querySelectorAll?.('a,button').length)
}

function genericNodePath(node, main) {
  const parts = []
  let current = node?.nodeType === 3 ? node.parentNode : node
  while (current && current !== main) {
    const parent = current.parentNode
    const index = parent ? Array.from(parent.childNodes).indexOf(current) : 0
    parts.unshift(`${String(current.tagName || current.nodeName).toLowerCase()}:${index}`)
    current = parent
  }
  return parts.join('/')
}

function genericShapePath(node, main) {
  const parts = []
  let current = node?.nodeType === 3 ? node.parentNode : node
  while (current && current !== main) {
    const classes = Array.from(current.classList || [])
      .filter((name) => !/(active|selected|loading|open|hover|focus)/i.test(name))
      .sort()
      .join('.')
    const scope = current.getAttribute?.('data-cms-contract-scope') || ''
    parts.unshift(`${String(current.tagName || current.nodeName).toLowerCase()}${scope ? `@${scope}` : ''}${classes ? `.${classes}` : ''}`)
    current = current.parentNode
  }
  return parts.join('>')
}

function genericVisibleTargets(document) {
  const main = document.querySelector?.('main')
  if (!main) return []
  const candidates = Array.from(main.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,strong,span,summary,button,a,img'))
    .filter((element) => elementIsVisible(element, document)
      && !isSharedInterfaceControl(element))
  const entries = []
  const occurrences = new Map()

  for (const element of candidates) {
    if (element.matches?.('img')) {
      const src = element.currentSrc || element.getAttribute('src') || ''
      if (!src) continue
      const base = `image:${element.tagName.toLowerCase()}:${genericNodePath(element, main)}`
      const occurrence = occurrences.get(base) || 0
      occurrences.set(base, occurrence + 1)
      entries.push({
        label: `page-visual:image:${stableHash(base)}:${occurrence}`,
        kind: 'image',
        target: element,
        text: element.getAttribute('alt') || 'Page image',
        linkHref: src,
        imageSrc: src,
        explicitKey: element.getAttribute('data-cms-key') || '',
        shapeFingerprint: `image:${genericShapePath(element, main)}`,
        tagName: element.tagName.toLowerCase(),
        css: capturedVisualCss(element),
        sortOrder: entries.length,
      })
      continue
    }

    const textNodes = Array.from(element.childNodes || []).filter((node) => node.nodeType === 3 && node.nodeValue.trim())
    for (const [textIndex, textNode] of textNodes.entries()) {
      const control = element.closest?.('a,button') || (element.matches?.('a,button') ? element : null)
      const href = control?.matches?.('a') ? control.getAttribute('href') || '' : ''
      const text = textNode.nodeValue.trim()
      const base = `${href ? 'link' : 'text'}:${element.tagName.toLowerCase()}:${textIndex}:${genericNodePath(element, main)}`
      const occurrence = occurrences.get(base) || 0
      occurrences.set(base, occurrence + 1)
      entries.push({
        label: `page-visual:${href ? 'link' : 'text'}:${stableHash(base)}:${occurrence}`,
        kind: href ? 'link' : 'text',
        target: textNode,
        element,
        text,
        linkHref: href,
        explicitKey: control?.getAttribute?.('data-cms-key') || element.getAttribute('data-cms-key') || '',
        shapeFingerprint: `${href ? 'link' : 'text'}:${genericShapePath(element, main)}:${textIndex}`,
        tagName: element.tagName.toLowerCase(),
        css: capturedVisualCss(element),
        sortOrder: entries.length,
      })
    }
  }
  return entries
}

function capturedVisualCss(element) {
  const style = element.ownerDocument?.defaultView?.getComputedStyle?.(element)
    || element.ownerDocument?.defaultView?.getComputedStyle?.(element.parentElement)
  if (!style) return {}
  const properties = ['font-size', 'font-style', 'font-weight', 'line-height', 'letter-spacing', 'text-align', 'color', 'background-color', 'margin', 'padding', 'border-radius', 'border-width', 'border-style', 'border-color', 'max-width', 'width']
  return Object.fromEntries(properties.map((property) => [property, style.getPropertyValue?.(property) || '']).filter(([, value]) => value && value !== '0px' && value !== 'none' && value !== 'normal'))
}

function serviceContractTargets(document) {
  return genericVisibleTargets(document)
    .filter((entry) => !entry.element?.closest?.('[data-cms-contract-source="dynamic"]')
      && !entry.target?.closest?.('[data-cms-contract-source="dynamic"]')
      && ['div', 'section', 'article', 'p', 'span', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'em', 'ul', 'ol', 'li', 'br', 'a', 'img'].includes(entry.tagName))
}

function serviceContractValues(document, contract = null) {
  const targets = serviceContractTargets(document)
  const result = {}
  for (let index = 0; index < targets.length; index += 100) {
    const visualNodes = targets.slice(index, index + 100).map((node) => node.kind === 'link' && contract
      ? { ...node, editableHref: false, lockedHref: node.linkHref }
      : node)
    const sectionKey = `${GENERIC_VISUAL_SECTION}-${Math.floor(index / 100) + 1}`
    const initial = visualContractRecord({ sectionKey, items: [] }, { visualNodes })
    result[sectionKey] = {
      ...initial.record,
      visualNodes,
    }
  }
  return result
}

export function captureNamedHeroPageValues(document, contract) {
  if (!contract || contract.sourceKind !== 'named-hero') return null
  const visualNodes = (contract.nodes || []).flatMap((node, index) => {
    const element = (node.selectors || []).map((selector) => document.querySelector?.(selector)).find(Boolean)
    if (!element) return []
    const textTarget = node.kind === 'link'
      ? element.querySelector?.('[data-cms-field="cta-label"]') || element
      : element
    const text = node.kind === 'image'
      ? element.getAttribute?.('alt') || ''
      : textTarget.textContent?.trim() || ''
    const href = node.kind === 'link' ? element.getAttribute?.('href') || '' : ''
    const imageSrc = node.kind === 'image' ? element.currentSrc || element.getAttribute?.('src') || '' : ''
    const fullCss = capturedVisualCss(element)
    return [{
      label: node.bindingKey,
      bindingKey: node.bindingKey,
      explicitKey: node.bindingKey,
      kind: node.kind,
      target: element,
      textTarget,
      element,
      text,
      linkHref: href,
      imageSrc,
      tagName: node.tag,
      css: node.cssAllow
        ? Object.fromEntries(Object.entries(fullCss).filter(([property]) => node.cssAllow.includes(property)))
        : fullCss,
      shapeFingerprint: `named-hero:${node.bindingKey}`,
      sortOrder: index,
    }]
  })
  if (visualNodes.length !== contract.nodes.length) return null
  const record = visualContractRecord({
    sectionKey: contract.sectionKey || 'hero',
    items: visualNodes.map((node, sortOrder) => ({
      label: node.bindingKey,
      text: node.text,
      ...(node.kind === 'link' ? { linkHref: node.linkHref } : {}),
      ...(node.kind === 'image' ? { linkHref: node.imageSrc } : {}),
      sortOrder,
    })),
  }, { visualNodes }).record
  const fields = {}
  for (const node of contract.nodes || []) {
    if (!node.field) continue
    const visual = visualNodes.find((entry) => entry.bindingKey === node.bindingKey)
    if (!visual) continue
    if (node.field === 'ctaLabel') fields.ctaLabel = visual.text
    else if (node.field === 'title') fields.title = visual.text
    else if (node.field === 'subtitle') fields.subtitle = visual.text
  }
  for (const node of contract.nodes || []) {
    if (!node.hrefField) continue
    const visual = visualNodes.find((entry) => entry.bindingKey === node.bindingKey)
    if (visual) fields[node.hrefField] = visual.linkHref
  }
  return { ...record, ...fields, visualNodes }
}

export function captureGenericPageValues(document, excludedNodes = []) {
  const excludedTargets = new Set((excludedNodes || []).flatMap((node) => [node.target, node.textTarget, node.element]).filter(Boolean))
  const targets = genericVisibleTargets(document).filter((node) => !excludedTargets.has(node.target)
    && !excludedTargets.has(node.element)
    && !excludedTargets.has(node.textTarget))
  const result = {}
  for (let index = 0; index < targets.length; index += 100) {
    const sectionKey = `${GENERIC_VISUAL_SECTION}-${Math.floor(index / 100) + 1}`
    const visualNodes = targets.slice(index, index + 100).map((node) => node.kind === 'link'
      ? { ...node, editableHref: false, lockedHref: node.linkHref }
      : node)
    result[sectionKey] = {
      items: visualNodes.map((entry, sortOrder) => ({
        label: entry.label,
        text: entry.text,
        linkHref: entry.linkHref,
        image: null,
        sortOrder: index + sortOrder,
      })),
      visualNodes,
    }
  }
  return result
}

export function updateGenericDirectSnapshot(record, node, value, imageId = null) {
  const bindingKey = String(node.bindingKey || node.explicitKey || node.label || '')
  if (!bindingKey) return record
  return {
    ...record,
    items: (record.items || []).map((item) => item.label !== bindingKey ? item : {
      ...item,
      text: node.kind === 'image' ? item.text : sanitizeDirectText(value),
      ...(node.kind === 'image' && imageId ? { image: imageId } : {}),
      ...(node.kind === 'link' ? { linkHref: node.lockedHref || node.linkHref || item.linkHref } : {}),
    }),
  }
}

export function genericVisualReady(items, legacyItems) {
  if (!Array.isArray(items) || !Array.isArray(legacyItems) || !legacyItems.length || items.length !== legacyItems.length) return false
  const ids = items.map((item) => item?.label)
  const expected = legacyItems.map((item) => item?.label)
  return ids.every((id) => typeof id === 'string' && id.startsWith('page-visual:'))
    && new Set(ids).size === ids.length
    && expected.every((id) => typeof id === 'string' && ids.includes(id))
}

export function applyGenericPageItems(document, record, mediaLookup = {}) {
  if (record?.visualContractVersion === VISUAL_CONTRACT_VERSION) {
    const nodes = serviceContractTargets(document).map((node) => ({
      ...node,
      applyText(value) {
        if (!node.target?.nodeValue) return
        const current = node.target.nodeValue
        node.target.nodeValue = `${current.match(/^\s*/)?.[0] || ''}${value}${current.match(/\s*$/)?.[0] || ''}`
      },
      applyHref(value) {
        if (safePrintingLinkHref(value)) node.element?.closest?.('a')?.setAttribute('href', value)
      },
      applyImage(image) {
        const imageUrl = typeof image === 'object' ? image?.url : mediaLookup[String(image)]
        const normalized = normalizePublicMediaUrl(imageUrl)
        if (normalized) node.target?.setAttribute?.('src', normalized)
      },
    }))
    return applyVisualContract(nodes, record).applied > 0
  }

  if (!isGenericVisualSection(record?.sectionKey) || !genericVisualReady(record.items, captureGenericPageValues(document)[record.sectionKey]?.items)) return false
  const targets = genericVisibleTargets(document)
  const expected = captureGenericPageValues(document)[record.sectionKey]
  const byLabel = new Map(targets.map((entry) => [entry.label, entry]))
  for (const item of record.items) {
    const target = byLabel.get(item.label)
    if (!target || !expected.items.some((entry) => entry.label === item.label)) continue
    if (target.kind === 'image') {
      const mediaUrl = typeof item.image === 'object'
        ? item.image?.url
        : mediaLookup[String(item.image)]
      const imageUrl = normalizePublicMediaUrl(mediaUrl)
      if (imageUrl) {
        target.target.setAttribute('src', imageUrl)
        if (item.text?.trim()) target.target.setAttribute('alt', item.text.trim())
      }
      continue
    }
    if (item.text?.trim() && target.target?.nodeValue) {
      const current = target.target.nodeValue
      target.target.nodeValue = `${current.match(/^\s*/)?.[0] || ''}${item.text.trim()}${current.match(/\s*$/)?.[0] || ''}`
    }
    if (target.kind === 'link' && item.linkHref?.trim() && safePrintingLinkHref(item.linkHref)) {
      target.element.closest?.('a')?.setAttribute('href', item.linkHref.trim())
    }
  }
  return true
}

export function applySourceOverlay(document, record, mediaLookup = {}, contract = null) {
  if (record?.sourceOverlay?.version !== 1 || !record?.visualContract?.nodes?.length) return 0
  const scopedCss = record.sourceOverlay.codeDrafts?.css || ''
  if (scopedCss && document?.head?.appendChild) {
    const styleKey = `${record.siteKey || ''}:${record.pageKey || ''}:${record.sectionKey || ''}`
    document.querySelectorAll?.('style[data-cms-source-css]').forEach((style) => {
      if (style.dataset.cmsSourceCss === styleKey) style.remove()
    })
    const style = document.createElement('style')
    style.dataset.cmsSourceCss = styleKey
    style.textContent = scopedCss
    document.head.appendChild(style)
  }
  const namedTargets = contract?.sourceKind === 'named-hero'
    ? captureNamedHeroPageValues(document, contract)?.visualNodes || []
    : []
  const targets = namedTargets.length ? namedTargets : serviceContractTargets(document)
  const byKey = new Map(targets.map((target) => [target.bindingKey || target.explicitKey || target.label, target]))
  let applied = 0
  for (const node of record.sourceOverlay.ast || []) {
    const permissions = contract?.nodes?.find((entry) => entry.bindingKey === node.bindingKey)
    if (permissions?.readOnly) {
      applied += 1
      continue
    }
    const target = byKey.get(node.bindingKey)
    if (!target || target.kind !== (node.tag === 'img' ? 'image' : node.tag === 'a' ? 'link' : 'text')) continue
    if (target.element?.dataset) {
      target.element.dataset.cmsKey = node.bindingKey
      const scopeElement = target.element.closest?.(`[data-cms-section="${record.sectionKey}"]`)
        || target.element.closest?.('[data-cms-section]')
      if (scopeElement?.dataset) scopeElement.dataset.cmsScope = record.sectionKey
    }
    if (node.tag === 'img') {
      if (node.mediaId) {
        const imageUrl = normalizePublicMediaUrl(mediaLookup[String(node.mediaId)])
        if (imageUrl) target.target?.setAttribute?.('src', imageUrl)
      }
      if (node.alt) target.target?.setAttribute?.('alt', node.alt)
    } else if (node.text) {
      if (contract?.sourceKind === 'named-hero' && target.textTarget) {
        target.textTarget.textContent = node.text
      }
      const current = target.target?.nodeValue
      if (current) target.target.nodeValue = `${current.match(/^\s*/)?.[0] || ''}${node.text}${current.match(/\s*$/)?.[0] || ''}`
      if (node.tag === 'a' && permissions?.editableHref !== false && safePrintingLinkHref(node.href)) {
        target.element?.closest?.('a')?.setAttribute('href', node.href)
      }
    }
    for (const [property, value] of Object.entries(node.css || {})) {
      target.element?.style?.setProperty(property, value)
      target.target?.parentElement?.style?.setProperty(property, value)
    }
    applied += 1
  }
  return applied
}

export const applyServicesSourceOverlay = applySourceOverlay

export function mergePrintingFaq(items, record) {
  const saved = record?.items
  if (!Array.isArray(saved)) return items
  const requiredIds = items.flatMap((item) => [`faq-question:${item.q}`, `faq-answer:${item.q}`])
  if (new Set(requiredIds).size !== requiredIds.length
    || requiredIds.some((id) => saved.filter((entry) => entry?.label === id).length !== 1)) return items
  return items.map((item) => {
    const question = saved.find((entry) => entry.label === `faq-question:${item.q}`)?.text
    const answer = saved.find((entry) => entry.label === `faq-answer:${item.q}`)?.text
    return { ...item, sourceQuestion: item.q, q: question?.trim() ? question : item.q, a: answer?.trim() ? answer : item.a }
  })
}

export function safePrintingLinkHref(value) {
  const href = String(value || '').trim()
  if (!href || /[\u0000-\u001f\u007f\\]/.test(href)) return false
  if (href.startsWith('#') || (href.startsWith('/') && !href.startsWith('//'))) return true
  try {
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(new URL(href).protocol)
  } catch {
    return false
  }
}

export function printingServicePointsReady(items, legacyItems) {
  if (!Array.isArray(items) || !Array.isArray(legacyItems) || !legacyItems.length || items.length !== legacyItems.length) return false
  const ids = items.map((item) => item?.label)
  const expected = legacyItems.map((item) => item?.label)
  return ids.every((id) => typeof id === 'string' && id.length > 0)
    && new Set(ids).size === ids.length
    && expected.every((id) => typeof id === 'string' && id.length > 0)
    && new Set(expected).size === expected.length
    && expected.every((id) => ids.includes(id))
}

function mixedTextSegments(document) {
  const parents = Array.from(document.querySelectorAll?.('[data-cms-mixed-id]') || [])
  const segments = []
  const parentIds = new Set()
  for (const parent of parents) {
    const id = parent.getAttribute('data-cms-mixed-id')
    if (!id || parentIds.has(id)) return null
    parentIds.add(id)
    const nodes = Array.from(parent.childNodes).filter((node) => node.nodeType === 1 || (node.nodeType === 3 && node.nodeValue.trim()))
    const shape = nodes.map((node) => node.nodeType === 3 ? 'text' : node.tagName.toLowerCase()).join(',')
    if (shape !== parent.getAttribute('data-cms-mixed-shape')) return null
    for (const [index, node] of nodes.entries()) {
      if (node.nodeType === 3) {
        segments.push({ label: `mixed:${id}:${index}`, text: node.nodeValue.trim(), node, parent })
      } else if (node.tagName !== 'BR' && !node.getAttribute('data-cms-detail-id') && !node.getAttribute('data-cms-link-id')
        && node.getAttribute('data-cms-inventory-control') !== 'workflow-step-number') {
        return null
      }
    }
  }
  return segments
}

export function printingCoverageCardsReady(items, legacyItems) {
  if (!Array.isArray(items) || !Array.isArray(legacyItems) || !legacyItems.length || items.length !== legacyItems.length) return false
  const slots = items.map((item) => item.sortOrder)
  const expected = legacyItems.map((item) => item.sortOrder)
  return slots.every((slot) => Number.isInteger(slot) && slot > 0)
    && new Set(slots).size === slots.length
    && expected.every((slot) => Number.isInteger(slot) && slot > 0)
    && new Set(expected).size === expected.length
    && expected.every((slot) => slots.includes(slot))
}

const editableFields = {
  '/print': {
    hero: ['title', 'subtitle', 'cta'],
    'featured-print': ['title', 'subtitle'],
    'product-catalog': ['title', 'subtitle'],
    pricing: ['title'],
    'order-process': ['title'],
    'zodiac-rose-mapping': ['title', 'subtitle'],
  },
  '/printing-services': {
    hero: ['title', 'subtitle', 'cta'],
    about: ['title', 'subtitle', 'image'],
    'ps-shop-primary-image': ['image'],
    'ps-shop-reference-image': ['image'],
  },
}

const codePageValueCache = typeof WeakMap === 'function' ? new WeakMap() : null

function refreshCodeVisualTargets(previous, values) {
  const liveNodes = Object.values(values || {}).flatMap((section) => section?.visualNodes || [])
  if (!liveNodes.length) return previous
  const available = new Map()
  for (const node of liveNodes) {
    const key = `${node.kind}:${node.shapeFingerprint}:${node.explicitKey || ''}`
    available.set(key, [...(available.get(key) || []), node])
  }
  return Object.fromEntries(Object.entries(previous || {}).map(([sectionKey, section]) => {
    if (!section?.visualNodes) return [sectionKey, section]
    return [sectionKey, {
      ...section,
      visualNodes: section.visualNodes.map((node) => {
        const key = `${node.kind}:${node.shapeFingerprint}:${node.explicitKey || ''}`
        const live = available.get(key)?.shift()
        return live ? {
          ...node,
          target: live.target,
          textTarget: live.textTarget,
          element: live.element,
        } : node
      }),
    }]
  }))
}

export function rememberCodePageValues(document, identity, values) {
  if (!codePageValueCache || !document || !identity || typeof window === 'undefined') return values
  const key = `${identity.siteKey}:${identity.pageKey}:${identity.pathname}`
  const cached = codePageValueCache.get(window) || {}
  const previous = cached[key]
  if (!previous) {
    cached[key] = values
    codePageValueCache.set(window, cached)
  } else {
    const previousVisualCount = Object.values(previous).reduce((count, section) => count + (section?.visualNodes?.length || 0), 0)
    const nextVisualCount = Object.values(values || {}).reduce((count, section) => count + (section?.visualNodes?.length || 0), 0)
    if (identity.pathname !== '/services' && nextVisualCount > previousVisualCount) {
      cached[key] = values
      return cached[key]
    }
  }
  if (identity.pathname === '/services' && previous?.['page-visual-1']?.visualNodes && values?.['page-visual-1']?.visualNodes) {
    const previousSection = previous['page-visual-1']
    const liveSection = values['page-visual-1']
    const previousScopes = new Set(previousSection.visualNodes.map((node) => node.shapeFingerprint.match(/@([^>.]+)/)?.[1]).filter(Boolean))
    const newScopeNodes = liveSection.visualNodes.filter((node) => {
      const scope = node.shapeFingerprint.match(/@([^>.]+)/)?.[1]
      return scope && !previousScopes.has(scope)
    })
    if (newScopeNodes.length) {
      const mergedNodes = [...previousSection.visualNodes, ...newScopeNodes]
      const merged = visualContractRecord(previousSection, {
        visualNodes: mergedNodes,
      })
      cached[key] = {
        ...previous,
        'page-visual-1': { ...merged.record, visualNodes: mergedNodes },
      }
    }
  }
  cached[key] = refreshCodeVisualTargets(cached[key], values)
  return cached[key]
}

export function getCodePageValues(identity) {
  if (!codePageValueCache || typeof window === 'undefined' || !identity) return null
  const key = `${identity.siteKey}:${identity.pageKey}:${identity.pathname}`
  return codePageValueCache.get(window)?.[key] || null
}

function printingServicesRowTargets(document, sectionKey) {
  const id = printingServicesRowId(sectionKey)
  const section = id ? document.getElementById?.(id) : null
  const content = section?.querySelector('.home-content-col .at-home-content-inner')
  if (!content) return null
  const children = Array.from(content.children)
  const title = children.find((element) => element.tagName === 'H2' && !element.childElementCount) || null
  const paragraph = children.find((element) => element.tagName === 'P')
  const subtitle = paragraph && !paragraph.childElementCount ? paragraph : null
  return { section, title, subtitle, image: section.querySelector('img.home-hero-image') }
}

export function captureEditablePageValues(document, pathname, sourceContract = null) {
  const sections = editableFields[pathname] || {}
  const result = {}
  for (const [sectionKey, fields] of Object.entries(sections)) {
    const section = document.querySelector(`[data-cms-section="${sectionKey}"]`)
    if (!section) continue
    const values = {}
    for (const field of fields) {
      if (field === 'cta') {
        const link = section.querySelector('[data-cms-field="cta-href"]')
        if (link) {
          values.ctaLabel = link.textContent.trim()
          values.ctaHref = link.getAttribute('href') || ''
          values.ctaExternal = link.getAttribute('target') === '_blank'
        }
      } else if (field === 'image') {
        const image = section.querySelector('[data-cms-field="image"]')
        if (image) {
          values.fallbackImageSrc = image.getAttribute('src') || ''
          values.imageAltOverride = image.getAttribute('alt') || ''
        }
      } else {
        const element = section.querySelector(`[data-cms-field="${field}"]`)
        if (element) values[field] = element.textContent.trim()
      }
    }
    result[sectionKey] = values
  }
  if (pathname === '/printing-services') {
    for (const [id] of PRINTING_SERVICES_ROWS) {
      const sectionKey = `ps-${id}`
      const targets = printingServicesRowTargets(document, sectionKey)
      if (!targets) continue
      const values = {}
      if (targets.title) values.title = targets.title.textContent.trim()
      if (targets.subtitle) values.subtitle = targets.subtitle.textContent.trim()
      if (targets.image) {
        values.fallbackImageSrc = targets.image.getAttribute('src') || ''
        values.imageAltOverride = targets.image.getAttribute('alt') || ''
      }
      result[sectionKey] = values
    }
    const cards = document.querySelector(`[data-cms-section="${PRINTING_COVERAGE_CARDS}"]`)
    if (cards) {
      const items = Array.from(cards.querySelectorAll('[data-cms-item-slot]')).map((card) => ({
        sortOrder: Number(card.getAttribute('data-cms-item-slot')),
        label: card.querySelector('[data-cms-field="card-title"]')?.textContent.trim() || '',
        text: card.querySelector('[data-cms-field="card-text"]')?.textContent.trim() || '',
      }))
      if (items.every((item) => Number.isInteger(item.sortOrder) && item.sortOrder > 0 && item.label && item.text)
        && new Set(items.map((item) => item.sortOrder)).size === items.length) {
        result[PRINTING_COVERAGE_CARDS] = { items }
      }
    }
    const points = Array.from(document.querySelectorAll?.('[data-cms-point-id]') || []).map((element) => ({
      label: element.getAttribute('data-cms-point-id'),
      text: element.textContent.trim(),
    }))
    if (points.length <= 100 && points.every((point) => point.label && point.text)
      && new Set(points.map((point) => point.label)).size === points.length) {
      result[PRINTING_SERVICE_POINTS] = { items: points }
    }
    const details = Array.from(document.querySelectorAll?.('[data-cms-detail-id]') || []).map((element) => ({
      label: element.getAttribute('data-cms-detail-id'),
      text: element.textContent.trim(),
    }))
    const mixed = mixedTextSegments(document)
    if (mixed) details.push(...mixed.map(({ label, text }) => ({ label, text })))
    if (mixed && details.length <= 100 && details.every((item) => item.label && item.text)
      && new Set(details.map((item) => item.label)).size === details.length) {
      result[PRINTING_DETAIL_TEXT] = { items: details }
    }
    const links = Array.from(document.querySelectorAll?.('[data-cms-link-id]') || []).map((element) => ({
      label: element.getAttribute('data-cms-link-id'),
      text: element.textContent.trim(),
      linkHref: element.getAttribute('href') || '',
    }))
    if (links.length <= 100 && links.every((link) => link.label && link.text && safePrintingLinkHref(link.linkHref))
      && new Set(links.map((link) => link.label)).size === links.length) {
      result[PRINTING_PAGE_LINKS] = { items: links }
    }
  }
  if (sourceContract?.sourceKind === 'named-hero') {
    const namedHero = captureNamedHeroPageValues(document, sourceContract)
    if (namedHero) {
      const sectionKey = sourceContract.sectionKey || 'hero'
      result[sectionKey] = namedHero
      if (!isRealtyDirectIdentity({ siteKey: sourceContract.siteKey, pageKey: sourceContract.pageKey, pathname })) {
        Object.assign(result, captureGenericPageValues(document, namedHero.visualNodes))
      }
    }
    if (isRealtyDirectIdentity({ siteKey: sourceContract.siteKey, pageKey: sourceContract.pageKey, pathname })) {
      const directValues = captureRealtyDirectValues(document, { siteKey: sourceContract.siteKey, pageKey: sourceContract.pageKey, pathname })
      result['page-visual-1'] = directValues['page-visual-1']
    }
  } else if (sourceContract || pathname === '/services') {
    Object.assign(result, serviceContractValues(document, sourceContract))
  } else if (!editableFields[pathname]) {
    Object.assign(result, captureGenericPageValues(document))
  }
  return result
}

export function seedLegacyPageValues(record, published, draft, values) {
  if (record.visualContractVersion === VISUAL_CONTRACT_VERSION
    || values?.visualNodes) {
    const reconciled = visualContractRecord(record, values)
    if (values?.directEditingContractKey) {
      reconciled.record.visualContract = {
        ...(reconciled.record.visualContract || {}),
        directEditingContractKey: values.directEditingContractKey,
      }
    }
    if (values?.title != null && !reconciled.record.title) reconciled.record.title = values.title
    if (values?.subtitle != null && !reconciled.record.subtitle) reconciled.record.subtitle = values.subtitle
    if (values?.ctaLabel != null && !reconciled.record.ctaLabel) reconciled.record.ctaLabel = values.ctaLabel
    if (values?.ctaHref != null && !reconciled.record.ctaHref) reconciled.record.ctaHref = values.ctaHref
    Object.defineProperty(reconciled.record, '_visualContractConflicts', {
      value: reconciled.conflicts,
      enumerable: false,
      configurable: true,
    })
    return reconciled.record
  }
  if (isGenericVisualSection(record.sectionKey) && values?.items) {
    if (!published && !draft) return { ...record, items: values.items }
    if (!genericVisualReady(record.items, values.items)) return record
    return {
      ...record,
      items: record.items.map((item) => {
        const legacy = values.items.find((entry) => entry.label === item.label)
        return {
          ...item,
          text: item.text?.trim() ? item.text : legacy.text,
          linkHref: item.linkHref?.trim() ? item.linkHref : legacy.linkHref,
        }
      }),
    }
  }
  if (record.sectionKey === PRINTING_PAGE_LINKS && values?.items) {
    if (!published && !draft) return { ...record, items: values.items }
    if (!printingServicePointsReady(record.items, values.items)) return record
    return {
      ...record,
      items: record.items.map((item) => {
        const legacy = values.items.find((entry) => entry.label === item.label)
        return { ...item, text: item.text?.trim() ? item.text : legacy.text, linkHref: item.linkHref?.trim() ? item.linkHref : legacy.linkHref }
      }),
    }
  }
  if ([PRINTING_SERVICE_POINTS, PRINTING_DETAIL_TEXT].includes(record.sectionKey) && values?.items) {
    if (!published && !draft) return { ...record, items: values.items }
    if (!printingServicePointsReady(record.items, values.items)) return record
    return {
      ...record,
      items: record.items.map((item) => {
        const legacy = values.items.find((entry) => entry.label === item.label)
        return { ...item, text: item.text?.trim() ? item.text : legacy.text }
      }),
    }
  }
  if (record.sectionKey === PRINTING_COVERAGE_CARDS && values?.items) {
    if (!published && !draft) return { ...record, items: values.items }
    if (!printingCoverageCardsReady(record.items, values.items)) return record
    return {
      ...record,
      items: record.items.map((item) => {
        const legacy = values.items.find((entry) => entry.sortOrder === item.sortOrder)
        return { ...item, label: item.label || legacy.label, text: item.text || legacy.text }
      }),
    }
  }
  if (draft || !values) return record
  const result = { ...record }
  for (const field of ['title', 'subtitle', 'ctaLabel', 'ctaHref']) {
    if (!published?.[field] && values[field]) result[field] = values[field]
  }
  if (!published?.ctaHref && values.ctaHref) result.ctaExternal = values.ctaExternal
  if (!published?.image && !published?.fallbackImageSrc && values.fallbackImageSrc) {
    result.fallbackImageSrc = values.fallbackImageSrc
    result.imageAltOverride = values.imageAltOverride
  }
  return result
}

export function applyPrintingPageLinks(document, record) {
  if (record?.sectionKey !== PRINTING_PAGE_LINKS || !Array.isArray(record.items) || !record.items.length) return
  const links = Array.from(document.querySelectorAll('[data-cms-link-id]'))
  const expected = links.map((link) => ({ label: link.getAttribute('data-cms-link-id') }))
  if (!printingServicePointsReady(record.items, expected) || links.some((link) => link.childElementCount)
    || record.items.some((item) => item.linkHref?.trim() && !safePrintingLinkHref(item.linkHref))) {
    console.error('[AheadTerra CMS] Page links are invalid or do not match the page; links were not applied.')
    return
  }
  for (const link of links) {
    const item = record.items.find((entry) => entry.label === link.getAttribute('data-cms-link-id'))
    if (item?.text?.trim()) link.textContent = item.text
    if (item?.linkHref?.trim()) link.setAttribute('href', item.linkHref.trim())
  }
}

export function applyPrintingServicePoints(document, record) {
  if (![PRINTING_SERVICE_POINTS, PRINTING_DETAIL_TEXT].includes(record?.sectionKey) || !Array.isArray(record.items) || !record.items.length) return
  const attribute = record.sectionKey === PRINTING_DETAIL_TEXT ? 'data-cms-detail-id' : 'data-cms-point-id'
  const points = Array.from(document.querySelectorAll(`[${attribute}]`))
  const mixed = record.sectionKey === PRINTING_DETAIL_TEXT ? mixedTextSegments(document) : []
  const expected = points.map((point) => ({ label: point.getAttribute(attribute) }))
  if (mixed) expected.push(...mixed.map(({ label }) => ({ label })))
  if (!mixed || !printingServicePointsReady(record.items, expected) || points.some((point) => point.childElementCount)) {
    console.error('[AheadTerra CMS] Service list points do not match the page; points were not applied.')
    return
  }
  for (const point of points) {
    const item = record.items.find((entry) => entry.label === point.getAttribute(attribute))
    if (item?.text?.trim()) point.textContent = item.text
  }
  for (const segment of mixed) {
    const item = record.items.find((entry) => entry.label === segment.label)
    if (item?.text?.trim()) {
      const current = segment.node.nodeValue
      segment.node.nodeValue = `${current.match(/^\s*/)[0]}${item.text}${current.match(/\s*$/)[0]}`
    }
  }
}

export function applyPrintingCoverageCards(document, record) {
  if (record?.sectionKey !== PRINTING_COVERAGE_CARDS || !Array.isArray(record.items) || !record.items.length) return
  const section = document.querySelector(`[data-cms-section="${PRINTING_COVERAGE_CARDS}"]`)
  if (!section) return
  const cards = Array.from(section.querySelectorAll('[data-cms-item-slot]'))
  const expected = cards.map((card) => ({ sortOrder: Number(card.getAttribute('data-cms-item-slot')) }))
  if (!printingCoverageCardsReady(record.items, expected)) {
    console.error('[AheadTerra CMS] Local coverage card slots do not match the page; cards were not applied.')
    return
  }
  for (const card of cards) {
    const item = record.items.find((entry) => entry.sortOrder === Number(card.getAttribute('data-cms-item-slot')))
    if (!item) continue
    const title = card.querySelector('[data-cms-field="card-title"]')
    const text = card.querySelector('[data-cms-field="card-text"]')
    if (title && item.label) title.textContent = item.label
    if (text && item.text) text.textContent = item.text
  }
}

export function applyPrintingServicesSection(document, record, mediaLookup = {}) {
  const rowTargets = printingServicesRowTargets(document, record?.sectionKey)
  if (!rowTargets && !['hero', 'about', ...PRINTING_SHOP_IMAGES].includes(record?.sectionKey)) return
  const section = rowTargets?.section || document.querySelector(`[data-cms-section="${record.sectionKey}"]`)
  if (!section) return
  for (const field of ['title', 'subtitle']) {
    const element = rowTargets ? rowTargets[field] : section.querySelector(`[data-cms-field="${field}"]`)
    if (element && record[field]) element.textContent = record[field]
  }
  const link = section.querySelector('[data-cms-field="cta-href"]')
  if (link && (record.ctaLabel || record.ctaHref)) {
    if (record.ctaLabel) link.textContent = record.ctaLabel
    if (record.ctaHref) link.setAttribute('href', record.ctaHref)
    if (record.ctaExternal) link.setAttribute('target', '_blank')
    else link.removeAttribute('target')
  }
  const image = rowTargets ? rowTargets.image : section.querySelector('[data-cms-field="image"]')
  const mediaUrl = typeof record.image === 'object' ? record.image?.url : mediaLookup[String(record.image)]
  const imageUrl = record.image
    ? normalizePublicMediaUrl(mediaUrl)
    : record.fallbackImageSrc?.startsWith('/images/')
      ? record.fallbackImageSrc
      : normalizePublicMediaUrl(record.fallbackImageSrc)
  if (image && imageUrl) {
    image.setAttribute('src', imageUrl)
    if (record.imageAltOverride) image.setAttribute('alt', record.imageAltOverride)
  }
}

export function inventoryFieldSources(entry, pathname, workflow, media) {
  if (isGenericVisualSection(entry.sectionKey) && entry.genericId) {
    const published = workflow[entry.sectionKey]?.published
    const legacy = { label: entry.genericId, text: entry.text, linkHref: entry.href || entry.src || '' }
    if (!published) return 'Legacy hardcoded'
    if (!genericVisualReady(published.items, entry.expectedItems)) return 'Unresolved'
    const saved = published.items.find((item) => item.label === entry.genericId)
    if (!saved) return 'Unresolved'
    if (entry.kind === 'image') {
      const imageUrl = saved.image ? resolveRepeatableItemImageUrl({ image: saved.image }, media) : ''
      return imageUrl
        ? (normalizePublicMediaUrl(imageUrl) === normalizePublicMediaUrl(entry.src) ? 'Payload-managed' : 'Unresolved')
        : 'Legacy hardcoded'
    }
    const textMatches = String(saved.text || '').trim() === String(legacy.text || '').trim()
    const linkMatches = entry.kind !== 'link' || (saved.linkHref || '').trim() === (legacy.linkHref || '').trim()
    return textMatches && linkMatches ? 'Payload-managed' : 'Unresolved'
  }
  if (entry.control === 'row-share') return 'Shared interface: legacy labels and generated share links'
  if (entry.control === 'workflow-step-number') return 'Dynamically generated from workflow order'
  if (entry.mixedParts) {
    if (!entry.mixedParts.length) return 'Unresolved'
    const sources = entry.mixedParts.map((part) => inventoryFieldSources(part, pathname, workflow, media))
    return sources.some((source) => source.includes('Unresolved')) ? 'Unresolved' : `Composite: ${[...new Set(sources)].join('; ')}`
  }
  if (pathname === '/printing-services' && entry.linkId) {
    if (entry.mixedContent || !printingServicePointsReady(entry.expectedLinks, entry.expectedLinks)) return 'Unresolved'
    const published = workflow[PRINTING_PAGE_LINKS]?.published
    if (!published) return 'Label: Legacy hardcoded; link: Legacy hardcoded'
    if (!printingServicePointsReady(published.items, entry.expectedLinks) || published.items.some((item) => item.linkHref?.trim() && !safePrintingLinkHref(item.linkHref))) return 'Unresolved'
    const item = published.items.find((value) => value.label === entry.linkId)
    const textSource = !item.text?.trim() ? 'Legacy hardcoded' : item.text.trim() === entry.text ? 'Payload-managed' : 'Unresolved'
    const hrefSource = !item.linkHref?.trim() ? 'Legacy hardcoded' : item.linkHref.trim() === entry.href ? 'Payload-managed' : 'Unresolved'
    return `Label: ${textSource}; link: ${hrefSource}`
  }
  if (pathname === '/printing-services' && entry.pointId) {
    if (entry.mixedContent || entry.expectedPoints?.length > 100 || !printingServicePointsReady(entry.expectedPoints, entry.expectedPoints)) return 'Unresolved'
    const published = workflow[entry.sectionKey]?.published
    if (!published) return entry.hrefSource === 'dynamic' ? 'Label: Legacy hardcoded; link: Dynamically generated' : 'Legacy hardcoded'
    if (!printingServicePointsReady(published.items, entry.expectedPoints)) return 'Unresolved'
    const match = (published.items || []).filter((item) => item.label === entry.pointId)
    if (match.length !== 1) return 'Unresolved'
    const source = !match[0].text?.trim() ? 'Legacy hardcoded' : match[0].text.trim() === entry.text ? 'Payload-managed' : 'Unresolved'
    return entry.hrefSource === 'dynamic' ? `Label: ${source}; link: Dynamically generated` : source
  }
  const explicitSource = (value) => value === 'dynamic' ? 'Dynamically generated' : value === 'legacy' ? 'Legacy hardcoded' : ''
  const textSource = explicitSource(entry.textSource)
  const hrefSource = explicitSource(entry.hrefSource)
  if (entry.kind === 'link' && textSource && hrefSource) return `Label: ${textSource}; link: ${hrefSource}`
  if (textSource && entry.kind !== 'link') return textSource
  const fields = pathname === '/printing-services' && printingServicesRowId(entry.sectionKey)
    ? ['title', 'subtitle', 'image']
    : editableFields[pathname]?.[entry.sectionKey] || []
  const published = workflow[entry.sectionKey]?.published
  const source = (field, actual) => {
    const saved = published?.[field]
    if (!saved) return 'Legacy hardcoded'
    return String(saved).trim() === String(actual || '').trim() ? 'Payload-managed' : 'Unresolved'
  }
  if (['title', 'subtitle'].includes(entry.field) && fields.includes(entry.field)) {
    return source(entry.field, entry.text)
  }
  if (entry.sectionKey === PRINTING_COVERAGE_CARDS && ['card-title', 'card-text'].includes(entry.field)) {
    const items = published?.items || []
    if (published && !printingCoverageCardsReady(items, Array.from({ length: 20 }, (_, index) => ({ sortOrder: index + 1 })))) return 'Unresolved'
    const matches = items.filter((item) => item.sortOrder === entry.slot)
    if (matches.length > 1) return 'Unresolved'
    if (!matches.length) return published ? 'Unresolved' : 'Legacy hardcoded'
    const saved = entry.field === 'card-title' ? matches[0].label : matches[0].text
    if (!saved) return 'Unresolved'
    return String(saved).trim() === String(entry.text || '').trim() ? 'Payload-managed' : 'Unresolved'
  }
  if (entry.field === 'cta-href' && entry.kind === 'link' && fields.includes('cta')) {
    return `Label: ${source('ctaLabel', entry.text)}; link: ${source('ctaHref', entry.href)}`
  }
  if (entry.field === 'image' && entry.kind === 'image' && fields.includes('image')) {
    if (published?.image) {
      const saved = resolveRepeatableItemImageUrl({ image: published.image }, media)
      return saved && normalizePublicMediaUrl(saved) === normalizePublicMediaUrl(entry.src) ? 'Payload-managed' : 'Unresolved'
    }
    if (published?.fallbackImageSrc) {
      return published.fallbackImageSrc === entry.rawSrc ? 'Payload-managed' : 'Unresolved'
    }
    return 'Legacy hardcoded'
  }
  return 'Not individually mapped'
}

export function inventoryExplanation(entry, pathname, workflow, media) {
  if (isGenericVisualSection(entry.sectionKey)) {
    const source = inventoryFieldSources(entry, pathname, workflow, media)
    return source.includes('Unresolved') ? 'Unresolved: the rendered page value does not safely match the saved CMS snapshot.' : ''
  }
  if (pathname !== '/printing-services') return ''
  if (entry.control === 'workflow-step-number') {
    return 'Intentionally excluded: the step number is generated from its position and must remain synchronized with the workflow order.'
  }
  if (entry.control === 'row-share') {
    return 'Intentionally excluded: this shared share-menu control and its generated links are functional UI, not page-specific content.'
  }
  if (entry.textSource === 'dynamic' && entry.kind !== 'link') {
    return 'Intentionally excluded: the price is calculated from the customer’s amount, currency and exchange rate.'
  }
  const source = inventoryFieldSources(entry, pathname, workflow, media)
  if (entry.hrefSource === 'dynamic' && !entry.pointId) {
    return 'Unresolved: the legacy button label is not connected; its checkout URL is generated from the current payment selection.'
  }
  if (source === 'Not individually mapped') {
    if (entry.kind === 'image') return 'Unresolved: this legacy page image is not connected to a draft field.'
    if (entry.kind === 'link') return 'Unresolved: this legacy link label and destination are not connected to draft fields.'
    if (entry.mixedContent) return 'Unresolved: this legacy content contains nested markup that must be preserved when editing.'
    return 'Unresolved: this legacy page value is not connected to a draft field.'
  }
  if (source.includes('Unresolved')) return 'Unresolved: the rendered value does not match the saved CMS value.'
  return ''
}

export function inventoryClassification(entry, pathname, workflow, media) {
  if (isGenericVisualSection(entry.sectionKey)) {
    return inventoryExplanation(entry, pathname, workflow, media).startsWith('Unresolved:') ? 'Unresolved' : 'Editable and mapped'
  }
  if (pathname !== '/printing-services') return ''
  const explanation = inventoryExplanation(entry, pathname, workflow, media)
  if (explanation.startsWith('Intentionally excluded:')) return 'Intentionally excluded'
  if (explanation.startsWith('Unresolved:')) return 'Unresolved'
  return 'Editable and mapped'
}

export function capturePageInventory(document, pathname, sourceContract = null) {
  if (!editableFields[pathname]) {
    const values = sourceContract || pathname === '/services' ? serviceContractValues(document) : captureGenericPageValues(document)
    const targets = genericVisibleTargets(document)
    let offset = 0
    const entries = Object.entries(values).flatMap(([sectionKey, group]) => {
      const groupTargets = targets.slice(offset, offset + group.items.length)
      offset += group.items.length
      return groupTargets.map((target) => ({
        sectionKey,
        field: target.kind === 'image' ? 'image' : target.kind === 'link' ? 'page-link' : 'text',
        genericId: target.label,
        expectedItems: group.items,
        kind: target.kind,
        text: target.text,
        href: target.linkHref,
        src: target.kind === 'image' ? target.linkHref : '',
        rawSrc: target.kind === 'image' ? target.linkHref : '',
      }))
    })
    return entries
  }
  const main = document.querySelector('main')
  if (!main) return []
  const expectedPoints = pathname === '/printing-services'
    ? Array.from(document.querySelectorAll?.('[data-cms-point-id]') || []).map((element) => ({ label: element.getAttribute('data-cms-point-id') }))
    : []
  const expectedLinks = pathname === '/printing-services'
    ? Array.from(document.querySelectorAll?.('[data-cms-link-id]') || []).map((element) => ({ label: element.getAttribute('data-cms-link-id') }))
    : []
  const expectedDetails = pathname === '/printing-services'
    ? Array.from(document.querySelectorAll?.('[data-cms-detail-id]') || []).map((element) => ({ label: element.getAttribute('data-cms-detail-id') }))
    : []
  const mixed = pathname === '/printing-services' ? mixedTextSegments(document) : []
  if (mixed) expectedDetails.push(...mixed.map(({ label }) => ({ label })))
  return Array.from(main.querySelectorAll('h1, h2, h3, h4, h5, h6, p, li, strong, span, button, summary, img, a, .catalog-photo-wrap'))
    .filter((element) => {
      if (!element.getClientRects().length) return false
      const closedDetails = element.closest('details:not([open])')
      if (closedDetails && !closedDetails.querySelector(':scope > summary')?.contains(element)) return false
      const style = document.defaultView?.getComputedStyle(element)
      return style?.visibility !== 'hidden' && style?.visibility !== 'collapse'
    }).map((element) => {
    let sectionKey = element.closest('[data-cms-section]')?.getAttribute('data-cms-section') || ''
    let field = element.closest('[data-cms-field]')?.getAttribute('data-cms-field') || ''
    if (pathname === '/printing-services' && !sectionKey) {
      const rowId = element.closest('.home-row[id]')?.getAttribute('id')
      const rowKey = rowId ? `ps-${rowId}` : ''
      const targets = printingServicesRowTargets(document, rowKey)
      if (targets) {
        sectionKey = rowKey
        if (element === targets.title) field = 'title'
        else if (element === targets.subtitle) field = 'subtitle'
        else if (element === targets.image) field = 'image'
      }
    }
    const textSource = element.getAttribute('data-cms-text-source') || ''
    const hrefSource = element.getAttribute('data-cms-href-source') || ''
    const control = element.closest('[data-cms-inventory-control]')?.getAttribute('data-cms-inventory-control') || ''
    const slot = Number(element.closest('[data-cms-item-slot]')?.getAttribute('data-cms-item-slot')) || null
    const onlyChild = element.childElementCount === 1 ? element.firstElementChild : null
    const mirroredDetailId = onlyChild && !onlyChild.childElementCount
      && element.textContent.trim() === onlyChild.textContent.trim()
      ? onlyChild.getAttribute('data-cms-detail-id')
      : ''
    const detailId = element.getAttribute('data-cms-detail-id') || mirroredDetailId || ''
    const pointId = element.getAttribute('data-cms-point-id') || detailId
    const linkId = element.getAttribute('data-cms-link-id') || ''
    const mixedId = element.getAttribute('data-cms-mixed-id') || ''
    if (pointId) {
      sectionKey = detailId ? PRINTING_DETAIL_TEXT : PRINTING_SERVICE_POINTS
      field = 'service-point'
    }
    if (linkId) {
      sectionKey = PRINTING_PAGE_LINKS
      field = 'page-link'
    }
    let mixedParts
    if (mixedId && mixed) {
      sectionKey = PRINTING_DETAIL_TEXT
      field = 'service-point'
      mixedParts = mixed.filter((part) => part.parent === element).map((part) => ({ sectionKey, pointId: part.label, text: part.text, expectedPoints: expectedDetails }))
      for (const child of Array.from(element.children)) {
        const childDetail = child.getAttribute('data-cms-detail-id')
        const childLink = child.getAttribute('data-cms-link-id')
        if (childDetail) mixedParts.push({ sectionKey, pointId: childDetail, text: child.textContent.trim(), expectedPoints: expectedDetails })
        if (childLink) mixedParts.push({ sectionKey: PRINTING_PAGE_LINKS, linkId: childLink, kind: 'link', text: child.textContent.trim(), href: child.getAttribute('href') || '', expectedLinks })
      }
    }
    const context = { sectionKey, field, textSource, hrefSource, control, slot, pointId, expectedPoints: pointId ? (detailId ? expectedDetails : expectedPoints) : undefined, linkId, expectedLinks: linkId ? expectedLinks : undefined, mixedParts, mixedContent: Boolean(element.childElementCount) && !mirroredDetailId && !mixedParts }
    if (element.matches('img')) {
      return { ...context, kind: 'image', src: element.currentSrc || element.getAttribute('src') || '', rawSrc: element.getAttribute('src') || '', text: element.getAttribute('alt') || 'Page image' }
    }
    if (element.matches('.catalog-photo-wrap')) {
      const style = element.style.backgroundImage
      const match = style.match(/^url\(["']?(.*?)["']?\)$/)
      return { ...context, kind: 'image', src: match?.[1] || '', text: element.getAttribute('aria-label') || 'Catalog image' }
    }
    const text = element.textContent.trim()
    if (element.matches('a, button')) {
      const style = document.defaultView?.getComputedStyle(element)
      const appearance = style ? { color: style.color, backgroundColor: style.backgroundColor, borderRadius: style.borderRadius, border: style.border, padding: style.padding, fontWeight: style.fontWeight } : undefined
      return { ...context, kind: element.matches('a') ? 'link' : 'button', text, href: element.getAttribute('href') || '', appearance }
    }
    return { ...context, kind: element.tagName.toLowerCase(), text }
  }).filter((entry) => entry.text || entry.src)
}
