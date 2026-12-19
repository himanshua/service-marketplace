import {
  appendPrintProductVersion,
  printProductSnapshotEqual,
  printSlugFromCatalogItem,
  readPrintProductSnapshot,
} from './printProductSnapshot.js'
import { canonicalizeSourceOverlay } from './sourceOverlay.js'
import { resolveSourceModeContract } from './sourceModeContracts.js'
import { isRealtyDirectEditingIdentity, REALTY_DIRECT_CONTRACT_KEY, REALTY_DIRECT_NODES } from './realtyDirectEditing.js'
import { canonicalizePageBlocks } from './pageBlocks.js'
import { canonicalizeCodeConfiguration } from './codeScopes.js'

const editableFields = [
  'title', 'subtitle', 'richContent', 'ctaLabel', 'ctaHref', 'ctaExternal', 'image',
  'imageAltOverride', 'fallbackImageSrc', 'objectFit', 'width', 'height', 'loading',
  'visible', 'sortOrder', 'items', 'seoTitle', 'seoDescription', 'printPricing',
  'seoKeywords', 'seo', 'blocks', 'codeConfiguration', 'canonicalUrl', 'scheduledAt', 'visualContractVersion', 'visualContract', 'sourceOverlay',
]
const identityFields = ['siteKey', 'pageKey', 'sectionKey']
const protectedFields = ['id', '_id', '__v', 'createdAt', 'updatedAt', 'status', 'publishedAt', 'contentVersion']
const siteKeys = new Set(['aheadterra', 'astro', 'travel', 'dev', 'realty', 'tax', 'security', 'print'])
const keyPattern = /^[a-z0-9][a-z0-9-]{0,119}$/

function fail(code, message) {
  throw Object.assign(new Error(message), { code })
}

function requireRole(user, roles) {
  if (!user || !roles.includes(user.role)) fail('forbidden', 'You are not allowed to perform this operation.')
}

function validateIdentity(identity) {
  if (!identity || !siteKeys.has(identity.siteKey)
    || !keyPattern.test(String(identity.pageKey || ''))
    || !keyPattern.test(String(identity.sectionKey || ''))) {
    fail('invalid_identity', 'A valid site, page and section identity is required.')
  }
  if (identity.siteKey === 'print' && String(identity.pageKey).startsWith('print-detail-')) {
    fail('print_workflow_required', 'Use the Print product editor for product detail content.')
  }
}

function identityFilter(identity) {
  return {
    siteKey: identity.siteKey,
    pageKey: identity.pageKey,
    sectionKey: identity.sectionKey,
  }
}

function contentKey(identity) {
  return `${identity.siteKey}:${identity.pageKey}:${identity.sectionKey}`
}

function draftKey(userId, identity) {
  return `${String(userId)}:${contentKey(identity)}`
}

function isoDate(value) {
  if (value == null || value === '') return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function relationId(value) {
  if (value == null || value === '') return null
  if (typeof value === 'string') return value
  if (typeof value === 'object') {
    if (typeof value.toHexString === 'function') return value.toHexString()
    const nested = value._id || (typeof value.id === 'string' ? value.id : null)
    if (nested && nested !== value) return relationId(nested)
  }
  return String(value)
}

function clone(value) {
  if (value === undefined) return undefined
  return JSON.parse(JSON.stringify(value))
}

function normalizedItem(item) {
  const result = {}
  for (const field of ['label', 'text', 'linkLabel', 'linkHref', 'sortOrder']) {
    if (Object.hasOwn(item, field)) result[field] = clone(item[field])
  }
  if (Object.hasOwn(item, 'id') || Object.hasOwn(item, '_id')) {
    result.id = String(item.id || item._id)
  }
  if (Object.hasOwn(item, 'image')) result.image = relationId(item.image)
  return result
}

function normalizeSnapshot(value, identity) {
  if (!value) return null
  const snapshot = {
    id: value.id || value._id ? String(value.id || value._id) : null,
    ...identity,
    status: 'published',
    publishedAt: isoDate(value.publishedAt),
    contentVersion: Number(value.contentVersion || 0),
    createdAt: isoDate(value.createdAt),
    updatedAt: isoDate(value.updatedAt),
    blocks: Array.isArray(value.blocks) ? canonicalizePageBlocks(value.blocks) : [],
  }
  for (const field of editableFields) {
    if (!Object.hasOwn(value, field)) continue
    if (field === 'image') snapshot.image = relationId(value.image)
    else if (field === 'items') snapshot.items = Array.isArray(value.items) ? value.items.map(normalizedItem) : value.items
    else if (field === 'codeConfiguration') snapshot.codeConfiguration = clone(value.codeConfiguration)
    else if (field === 'seo') {
      snapshot.seo = {
        metaTitle: clone(value.seo?.metaTitle ?? ''),
        metaDescription: clone(value.seo?.metaDescription ?? ''),
        keywords: clone(value.seo?.keywords ?? ''),
        openGraphImage: relationId(value.seo?.openGraphImage),
      }
    }
    else if (field === 'seoKeywords' && Array.isArray(value.seoKeywords)) {
      snapshot.seoKeywords = value.seoKeywords.map((entry) => typeof entry === 'string'
        ? { keyword: entry }
        : {
            keyword: String(entry.keyword || ''),
            ...((entry.id || entry._id) ? { id: String(entry.id || entry._id) } : {}),
          })
    } else if (field === 'scheduledAt') snapshot.scheduledAt = isoDate(value.scheduledAt)
    else snapshot[field] = clone(value[field])
  }
  return snapshot
}

function normalizeCandidate(candidate, base, identity) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    fail('invalid_changes', 'Submit a complete WebsiteContent snapshot.')
  }
  for (const field of [...identityFields, ...protectedFields]) {
    if (field === 'id' || field === '_id' || field === '__v' || field === 'createdAt' || field === 'updatedAt' || field === 'status' || field === 'publishedAt' || field === 'contentVersion') continue
    if (Object.hasOwn(candidate, field) && candidate[field] != null && base?.[field] != null
      && String(candidate[field]) !== String(base[field])) {
      fail('invalid_changes', `WebsiteContent ${field} cannot be changed.`)
    }
  }
  if (candidate.siteKey !== identity.siteKey || candidate.pageKey !== identity.pageKey || candidate.sectionKey !== identity.sectionKey) {
    fail('invalid_changes', 'WebsiteContent identity cannot be changed.')
  }
  const baseId = base?.id || null
  const candidateId = candidate.id || candidate._id || null
  if (String(candidateId || '') !== String(baseId || '')) fail('invalid_changes', 'WebsiteContent record identity cannot be changed.')

  const allowed = new Set([...editableFields, ...identityFields, ...protectedFields])
  const unknown = Object.keys(candidate).find((field) => !allowed.has(field))
  if (unknown) fail('invalid_changes', `Unsupported WebsiteContent field: ${unknown}.`)
  return normalizeSnapshot({ ...base, ...candidate, ...identity, status: 'published' }, identity)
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
  const decodedHref = decoded.trim()
  if (decodedHref.startsWith('//') || /[\u0000-\u0020\u007f\\]/.test(decodedHref)) return false
  if (decodedHref.startsWith('#') || decodedHref.startsWith('/')) return true
  try {
    return ['https:', 'http:', 'mailto:', 'tel:'].includes(new URL(decodedHref).protocol)
  } catch {
    return false
  }
}

function validateSnapshot(snapshot) {
  const reject = (message) => fail('invalid_changes', message)
  if (snapshot.title != null && (typeof snapshot.title !== 'string' || snapshot.title.length > 500)) reject('Title must be 500 characters or fewer.')
  if (snapshot.subtitle != null && (typeof snapshot.subtitle !== 'string' || snapshot.subtitle.length > 10000)) reject('Subtitle must be 10,000 characters or fewer.')
  for (const field of ['ctaLabel', 'ctaHref', 'imageAltOverride', 'fallbackImageSrc', 'seoTitle', 'seoDescription', 'canonicalUrl']) {
    if (snapshot[field] != null && typeof snapshot[field] !== 'string') reject(`${field} must be text.`)
  }
  if (snapshot.seo != null) {
    if (typeof snapshot.seo !== 'object' || Array.isArray(snapshot.seo)) reject('SEO group must be an object.')
    const seo = snapshot.seo
    if (seo.metaTitle != null && (typeof seo.metaTitle !== 'string' || seo.metaTitle.length > 100)) reject('Meta title must be 100 characters or fewer.')
    if (seo.metaDescription != null && (typeof seo.metaDescription !== 'string' || seo.metaDescription.length > 320)) reject('Meta description must be 320 characters or fewer.')
    if (seo.keywords != null && (typeof seo.keywords !== 'string' || seo.keywords.length > 500)) reject('SEO keywords must be 500 characters or fewer.')
    if (seo.openGraphImage != null && !/^[a-f0-9]{24}$/i.test(String(seo.openGraphImage))) reject('Open Graph image relationship is invalid.')
  }
  if (snapshot.blocks != null) snapshot.blocks = canonicalizePageBlocks(snapshot.blocks)
  if (snapshot.codeConfiguration != null) snapshot.codeConfiguration = canonicalizeCodeConfiguration(snapshot.codeConfiguration, snapshot)
  if (snapshot.ctaHref?.trim() && !isSafeLinkHref(snapshot.ctaHref)) reject('CTA href is not a safe link.')
  if (snapshot.ctaExternal != null && typeof snapshot.ctaExternal !== 'boolean') reject('CTA external must be a boolean.')
  if (snapshot.visible != null && typeof snapshot.visible !== 'boolean') reject('Visible must be a boolean.')
  if (snapshot.sortOrder != null && !Number.isFinite(Number(snapshot.sortOrder))) reject('Section order must be a number.')
  if (snapshot.objectFit != null && !['cover', 'contain', 'fill'].includes(snapshot.objectFit)) reject('Image fit is invalid.')
  if (snapshot.loading != null && !['lazy', 'eager'].includes(snapshot.loading)) reject('Image loading mode is invalid.')
  for (const field of ['width', 'height']) {
    if (snapshot[field] != null && (!Number.isFinite(Number(snapshot[field])) || Number(snapshot[field]) < 1)) reject(`${field} must be a positive number.`)
  }
  if (snapshot.richContent != null && (typeof snapshot.richContent !== 'object' || Array.isArray(snapshot.richContent))) reject('Rich content must be a Lexical JSON object.')
  if (snapshot.scheduledAt != null && !isoDate(snapshot.scheduledAt)) reject('Scheduled publication date is invalid.')
  if (snapshot.visualContractVersion != null && (!Number.isInteger(Number(snapshot.visualContractVersion)) || Number(snapshot.visualContractVersion) < 0)) {
    reject('Visual contract version must be a non-negative integer.')
  }
  if (snapshot.visualContract != null) {
    if (typeof snapshot.visualContract !== 'object' || Array.isArray(snapshot.visualContract)) reject('Visual contract must be a JSON object.')
    if (!Array.isArray(snapshot.visualContract.nodes)) reject('Visual contract nodes must be an array.')
    if (snapshot.visualContract.nodes.length > 1000) reject('Visual contract nodes cannot exceed 1,000 entries.')
    const bindingKeys = new Set()
    for (const node of snapshot.visualContract.nodes) {
      if (!node || typeof node !== 'object' || Array.isArray(node)
        || typeof node.bindingKey !== 'string' || !node.bindingKey.trim() || node.bindingKey.length > 500
        || !['text', 'link', 'image'].includes(node.kind)
        || typeof node.shapeFingerprint !== 'string' || node.shapeFingerprint.length > 2000
        || !node.values || typeof node.values !== 'object' || Array.isArray(node.values)) {
        reject('Visual contract node is invalid.')
      }
      for (const field of ['text', 'linkHref', 'imageSrc']) {
        if (node.values[field] != null && (typeof node.values[field] !== 'string' || node.values[field].length > 10000)) {
          reject(`Visual contract node ${field} is invalid.`)
        }
      }
      if (node.kind === 'link' && node.values.linkHref && !isSafeLinkHref(node.values.linkHref)) {
        reject('Visual contract link href is not a safe link.')
      }
      if (bindingKeys.has(node.bindingKey)) reject('Visual contract binding keys must be unique.')
      bindingKeys.add(node.bindingKey)
    }
  }
  if (snapshot.sourceOverlay != null) {
    const contract = resolveSourceModeContract(snapshot)
    if (!contract) fail('invalid_source', 'Source Code Mode is not enabled for this page section.')
    const expected = Array.isArray(snapshot.visualContract?.nodes)
      ? snapshot.visualContract.nodes.map((node) => ({
          ...node,
          tag: node.tag || (node.kind === 'link' ? 'a' : node.kind === 'image' ? 'img' : 'p'),
        }))
      : []
    snapshot.sourceOverlay = canonicalizeSourceOverlay(snapshot.sourceOverlay, expected, contract)
    if (snapshot.sourceOverlay.scope !== snapshot.sectionKey) fail('invalid_source', 'Source scope does not match the page section.')
    if (contract.sourceKind === 'named-hero') {
      for (const contractNode of contract.nodes || []) {
        const overlayNode = snapshot.sourceOverlay.ast.find((node) => node.bindingKey === contractNode.bindingKey)
        if (!overlayNode) fail('invalid_source', 'Named hero source binding is missing.')
        if (contractNode.field && ['title', 'subtitle', 'ctaLabel', 'image'].includes(contractNode.field)) {
          const expectedValue = overlayNode.tag === 'img'
            ? overlayNode.mediaId || null
            : overlayNode.text
          if (String(snapshot[contractNode.field] ?? '') !== String(expectedValue ?? '')) {
            fail('invalid_source', `Named hero ${contractNode.field} does not match its source binding.`)
          }
        }
        if (contractNode.hrefField && String(snapshot[contractNode.hrefField] ?? '') !== String(overlayNode.href || '')) {
          fail('invalid_source', `Named hero ${contractNode.hrefField} does not match its locked source binding.`)
        }
      }
    }
  }
  if (snapshot.seoKeywords != null) {
    if (!Array.isArray(snapshot.seoKeywords) || snapshot.seoKeywords.length > 30
      || snapshot.seoKeywords.some((entry) => !entry || typeof entry.keyword !== 'string' || entry.keyword.length > 200)) {
      reject('SEO keywords must contain up to 30 text values.')
    }
  }
  if (snapshot.items != null) {
    if (!Array.isArray(snapshot.items) || snapshot.items.length > 100) reject('Section items must be an array of at most 100 entries.')
    for (const item of snapshot.items) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) reject('Section item is invalid.')
      if (typeof item.label !== 'string' || !item.label.trim() || item.label.length > 500) reject('Each section item requires a label.')
      for (const field of ['text', 'linkLabel', 'linkHref']) {
        if (item[field] != null && (typeof item[field] !== 'string' || item[field].length > 10000)) reject(`Section item ${field} is invalid.`)
      }
      if (item.linkHref?.trim() && !isSafeLinkHref(item.linkHref)) reject('Section item link href is not a safe link.')
      if (item.sortOrder != null && !Number.isFinite(Number(item.sortOrder))) reject('Section item order is invalid.')
      if (item.image != null && !/^[a-f0-9]{24}$/i.test(String(item.image))) reject('Section item image relationship is invalid.')
    }
  }
  if (snapshot.image != null && !/^[a-f0-9]{24}$/i.test(String(snapshot.image))) reject('Image relationship is invalid.')
  if (snapshot.printPricing != null && (snapshot.siteKey !== 'print' || snapshot.sectionKey !== 'pricing'
    || typeof snapshot.printPricing !== 'object' || Array.isArray(snapshot.printPricing))) {
    reject('Product pricing configuration is only available on Print pricing sections.')
  }
  if (snapshot.visualContract?.directEditingContractKey) {
    if (snapshot.visualContract.directEditingContractKey !== REALTY_DIRECT_CONTRACT_KEY
      || !isRealtyDirectEditingIdentity(snapshot)
      || snapshot.sectionKey !== 'page-visual-1') {
      fail('invalid_changes', 'Direct editing contract is not allowed for this section.')
    }
    const expected = REALTY_DIRECT_NODES.filter((node) => node.sectionKey === snapshot.sectionKey)
    const byKey = new Map((snapshot.items || []).map((item) => [item.label, item]))
    if (byKey.size !== expected.length || expected.some((node) => !byKey.has(node.bindingKey))) {
      fail('invalid_changes', 'Direct editing bindings do not match the Realty homepage contract.')
    }
    for (const node of expected) {
      const item = byKey.get(node.bindingKey)
      if (node.kind === 'link' && node.lockedHref && node.lockedHref !== true && String(item.linkHref || '') !== node.lockedHref) {
        fail('invalid_changes', `The destination for ${node.bindingKey} is locked.`)
      }
      if (node.kind === 'link' && node.lockedHref === true && !item.linkHref) {
        fail('invalid_changes', `${node.bindingKey} must retain its existing destination.`)
      }
      if (node.kind === 'link' && node.lockedHref === true) {
        const visualNode = (snapshot.visualContract?.nodes || []).find((entry) => entry.bindingKey === node.bindingKey)
        if (String(item.linkHref || '') !== String(visualNode?.values?.linkHref || '')) {
          fail('invalid_changes', `The destination for ${node.bindingKey} is locked.`)
        }
      }
      if (node.kind !== 'image' && item.image) {
        fail('invalid_changes', `${node.bindingKey} cannot contain an image relationship.`)
      }
    }
  }
  if (isRealtyDirectEditingIdentity(snapshot)
    && snapshot.sectionKey === 'page-visual-1'
    && snapshot.visualContract?.directEditingContractKey !== REALTY_DIRECT_CONTRACT_KEY) {
    fail('invalid_changes', 'Realty homepage direct-edit sections require the approved direct contract.')
  }
}

function validatePrintCatalogPreserved(base, candidate) {
  const identity = candidate
  if (identity.siteKey !== 'print' || identity.pageKey !== 'print-store' || identity.sectionKey !== 'product-catalog') return
  if (!base) fail('print_catalog_baseline_missing', 'The existing Print catalog is required before it can be edited.')
  const before = new Map((base.items || []).map((item) => [printSlugFromCatalogItem(item), item]).filter(([slug]) => slug))
  const after = new Map((candidate.items || []).map((item) => [printSlugFromCatalogItem(item), item]).filter(([slug]) => slug))
  if (before.size !== after.size || [...before.keys()].some((slug) => !after.has(slug))) {
    fail('print_catalog_products_locked', 'The Print catalog cannot add, remove, or replace existing product routes.')
  }

}

function validateRealtyDirectEditingPreserved(base, candidate) {
  if (candidate?.visualContract?.directEditingContractKey !== REALTY_DIRECT_CONTRACT_KEY) return
  const baseItems = new Map((base?.items || []).map((item) => [item.label, item]))
  const candidateItems = new Map((candidate.items || []).map((item) => [item.label, item]))
  for (const node of REALTY_DIRECT_NODES.filter((entry) => entry.kind === 'link' && entry.lockedHref === true)) {
    if (String(baseItems.get(node.bindingKey)?.linkHref || candidateItems.get(node.bindingKey)?.linkHref || '')
      !== String(candidateItems.get(node.bindingKey)?.linkHref || '')) {
      fail('invalid_changes', `The destination for ${node.bindingKey} is locked.`)
    }
  }
}

async function findPublished(payload, identity, session) {
  const query = payload.db.collections['website-content'].find(identityFilter(identity)).sort({ updatedAt: -1 }).limit(2)
  if (session) query.session(session)
  const rows = await query.lean()
  const published = rows.filter((entry) => entry.status === 'published')
  if (published.length > 1) fail('identity_conflict', 'Multiple published WebsiteContent records exist for this section.')
  return { published: published[0] || null, rows }
}

async function validateSnapshotMedia(payload, snapshot, session) {
  const ids = new Set()
  if (snapshot.image) ids.add(String(snapshot.image))
  for (const block of snapshot.blocks || []) {
    if (block.image) ids.add(String(block.image))
    for (const item of block.items || []) if (item.image) ids.add(String(item.image))
  }
  if (snapshot.seo?.openGraphImage) ids.add(String(snapshot.seo.openGraphImage))
  for (const item of snapshot.items || []) if (item.image) ids.add(String(item.image))
  for (const node of snapshot.sourceOverlay?.ast || []) if (node.mediaId) ids.add(String(node.mediaId))
  if (!ids.size) return
  const query = payload.db.collections['public-media'].find({ _id: { $in: [...ids] } })
  if (session) query.session(session)
  const docs = await query.lean()
  if (docs.length !== ids.size || docs.some((doc) => !/^image\/(jpeg|png|webp|avif)$/i.test(doc.mimeType || ''))) {
    fail('invalid_media', 'One or more selected public images are unavailable.')
  }
}

async function appendCompleteVersion(payload, snapshot, actor, source, session) {
  const revisions = payload.db.collections['website-content-revisions']
  const key = contentKey(snapshot)
  const latestQuery = revisions.findOne({ contentKey: key, snapshotKind: 'complete-v1' }).sort({ version: -1 })
  if (session) latestQuery.session(session)
  const latest = await latestQuery.lean()
  const version = Number(latest?.version || 0) + 1
  const recorded = normalizeSnapshot(snapshot, snapshot)
  const result = await revisions.create([{
    documentId: String(snapshot.id || ''),
    contentKey: key,
    snapshotKind: 'complete-v1',
    source,
    version,
    status: 'published',
    publishedAt: snapshot.publishedAt || new Date(),
    snapshot: recorded,
    createdById: String(actor.id),
    createdByEmail: String(actor.email || ''),
  }], session ? { session } : undefined)
  return result[0]
}

async function ensureCompleteBaseline(payload, snapshot, actor, session) {
  if (!snapshot) return
  const revisions = payload.db.collections['website-content-revisions']
  const query = revisions.findOne({ contentKey: contentKey(snapshot), snapshotKind: 'complete-v1' }).sort({ version: -1 })
  if (session) query.session(session)
  const latest = await query.lean()
  if (!latest || !printProductSnapshotEqual(latest.snapshot, snapshot)) {
    await appendCompleteVersion(payload, snapshot, actor, 'baseline', session)
  }
}

async function appendAudit(payload, snapshot, actor, action, details, session) {
  await payload.db.collections['website-content-audit'].create([{
    action,
    documentId: String(snapshot.id || ''),
    siteKey: snapshot.siteKey,
    pageKey: snapshot.pageKey,
    sectionKey: snapshot.sectionKey,
    actorId: String(actor.id),
    actorEmail: String(actor.email || ''),
    details,
  }], session ? { session } : undefined)
}

function printCatalogItems(record) {
  return (record?.items || []).map((item) => [printSlugFromCatalogItem(item), item]).filter(([slug]) => slug)
}

function sameCatalogItem(left, right) {
  if (!left || !right) return left === right
  const { id: leftId, _id: leftMongoId, ...leftContent } = left
  const { id: rightId, _id: rightMongoId, ...rightContent } = right
  return printProductSnapshotEqual(leftContent, rightContent)
}

function sameProductContent(left, right) {
  if (!left || !right) return left === right
  const { id: leftId, _id: leftMongoId, ...leftContent } = left
  const { id: rightId, _id: rightMongoId, ...rightContent } = right
  return printProductSnapshotEqual(leftContent, rightContent)
}

async function appendPrintCatalogVersions(payload, before, after, actor, session) {
  if (before?.siteKey !== 'print' || before.pageKey !== 'print-store' || before.sectionKey !== 'product-catalog') return
  const previous = new Map(printCatalogItems(before))
  const next = new Map(printCatalogItems(after))
  const stripMetadata = (record) => {
    if (!record) return null
    const { items, _id, id, createdAt, updatedAt, publishedAt, contentVersion, status, __v, ...content } = record
    return content
  }
  const envelopeChanged = !printProductSnapshotEqual(stripMetadata(before), stripMetadata(after))
  const slugs = new Set([...previous.keys(), ...next.keys()])
  for (const slug of slugs) {
    const oldItem = previous.get(slug)
    const newItem = next.get(slug)
    if (!newItem || (oldItem && sameCatalogItem(oldItem, newItem) && !envelopeChanged)) continue
    const oldSnapshot = oldItem ? await readPrintProductSnapshot(payload, slug, session, oldItem) : null
    const nextSnapshot = await readPrintProductSnapshot(payload, slug, session, newItem)
    if (!nextSnapshot) continue
    const versions = payload.db.collections['print-product-versions']
    const latestQuery = versions.findOne({ slug }).sort({ version: -1 })
    if (session) latestQuery.session(session)
    const latest = await latestQuery.lean()
    if (oldSnapshot && (!latest || !sameProductContent(latest.snapshot, oldSnapshot))) {
      await appendPrintProductVersion(payload, slug, oldSnapshot, { source: 'observed', actorId: actor.id, session })
    }
    if (!oldSnapshot || !sameProductContent(oldSnapshot, nextSnapshot)) {
      await appendPrintProductVersion(payload, slug, nextSnapshot, { source: 'legacy-catalog', actorId: actor.id, session })
    }
  }
}

function actorId(user) {
  const id = String(user?.id || '')
  if (!id) fail('invalid_actor', 'An authenticated user identity is required.')
  return id
}

function assertExpectedBase(current, expected) {
  if (!printProductSnapshotEqual(current, expected)) {
    fail('publish_conflict', 'Published content changed. Reload the editor before saving or publishing.')
  }
}

export async function readWebsiteContentDraftPage(payload, user, siteKey, pageKey) {
  requireRole(user, ['useradmin', 'userexpert'])
  const identity = { siteKey, pageKey, sectionKey: 'hero' }
  validateIdentity(identity)
  const model = payload.db.collections['website-content']
  const published = await model.find({ siteKey, pageKey, status: 'published' }).sort({ sortOrder: 1 }).lean()
  const visibility = user.role === 'useradmin' ? {} : { ownerId: actorId(user) }
  const drafts = await payload.db.collections['website-content-drafts'].find({ siteKey, pageKey, ...visibility }).sort({ updatedAt: -1 }).lean()
  const legacyRows = await model.find({ siteKey, pageKey, status: { $ne: 'published' } }).sort({ updatedAt: -1 }).lean()
  const docs = [...new Set([...published, ...drafts, ...legacyRows].map((entry) => entry.sectionKey))]
  const revisions = payload.db.collections['website-content-revisions']
  const identityKeys = docs.map((sectionKey) => contentKey({ siteKey, pageKey, sectionKey }))
  const documentIds = published.map((entry) => String(entry._id))
  const revisionQuery = revisions.find({
    $or: [
      { contentKey: { $in: identityKeys } },
      { documentId: { $in: documentIds } },
    ],
  }).sort({ version: -1, createdAt: -1 })
  const history = await revisionQuery.lean()

  return {
    docs: docs.map((sectionKey) => {
      const currentIdentity = { siteKey, pageKey, sectionKey }
      const live = published.find((entry) => entry.sectionKey === sectionKey) || null
      const allDrafts = drafts.filter((entry) => entry.sectionKey === sectionKey)
      const sectionVersions = history.filter((entry) => entry.contentKey === contentKey(currentIdentity)
        || (!entry.snapshotKind && String(entry.documentId) === String(live?._id || '')))
      return {
        ...currentIdentity,
        published: normalizeSnapshot(live, currentIdentity),
        drafts: allDrafts.map((entry) => ({
          id: String(entry._id),
          ownerId: String(entry.ownerId),
          ownerEmail: entry.ownerEmail,
          revision: Number(entry.revision),
          baseSnapshot: normalizeSnapshot(entry.baseSnapshot, currentIdentity),
          snapshot: normalizeSnapshot(entry.snapshot, currentIdentity),
          updatedAt: isoDate(entry.updatedAt),
        })),
        versions: sectionVersions.filter((entry) => entry.snapshotKind === 'complete-v1'),
        legacyRevisions: sectionVersions.filter((entry) => entry.snapshotKind !== 'complete-v1'),
        legacyDraft: legacyRows.some((entry) => entry.sectionKey === sectionKey)
          ? { status: 'legacy-draft', updatedAt: isoDate(legacyRows.find((entry) => entry.sectionKey === sectionKey)?.updatedAt) }
          : null,
      }
    }),
  }
}

export async function validateWebsiteContentSourceOverlay(payload, user, identity, sourceOverlay, visualContract) {
  requireRole(user, ['useradmin'])
  validateIdentity(identity)
  const contract = resolveSourceModeContract(identity)
  if (!contract) fail('invalid_source', 'Source Code Mode is not enabled for this page section.')
  const expected = Array.isArray(visualContract?.nodes)
    ? visualContract.nodes.map((node) => ({
        ...node,
        tag: node.tag || (node.kind === 'link' ? 'a' : node.kind === 'image' ? 'img' : 'p'),
      }))
    : []
  const canonical = canonicalizeSourceOverlay(sourceOverlay, expected, contract)
  if (canonical.scope !== identity.sectionKey) fail('invalid_source', 'Source scope does not match the page section.')
  await validateSnapshotMedia(payload, { items: [], sourceOverlay: canonical })
  return { sourceOverlay: canonical }
}

export async function saveWebsiteContentDraft(payload, user, identity, candidate, expectedRevision, expectedPublished) {
  requireRole(user, ['useradmin', 'userexpert'])
  validateIdentity(identity)
  if (expectedPublished === undefined) fail('invalid_changes', 'The published snapshot used to open this editor is required.')
  const ownerId = actorId(user)
  const model = payload.db.collections['website-content-drafts']
  const key = draftKey(ownerId, identity)
  const existing = await model.findOne({ draftKey: key }).lean()
  const { published, rows } = await findPublished(payload, identity)
  const current = normalizeSnapshot(published, identity)
  assertExpectedBase(current, expectedPublished == null ? null : normalizeSnapshot(expectedPublished, identity))
  if (!published && rows.length) fail('legacy_draft_conflict', 'A legacy WebsiteContent draft exists for this section and needs admin review before editing.')
  if (existing && expectedRevision !== existing.revision) fail('draft_conflict', 'This private draft changed elsewhere. Reload before saving.')
  if (!existing && expectedRevision != null) fail('draft_conflict', 'This private draft no longer exists. Reload before saving.')

  const base = existing ? normalizeSnapshot(existing.baseSnapshot, identity) : current
  assertExpectedBase(current, base)
  if (user.role !== 'useradmin' && candidate?.sourceOverlay != null
    && !printProductSnapshotEqual(candidate.sourceOverlay, base?.sourceOverlay || null)) {
    fail('forbidden', 'Only a useradmin can change source overlays.')
  }
  if (user.role !== 'useradmin' && candidate?.codeConfiguration != null) {
    fail('forbidden', 'Only a useradmin can change code scope configurations.')
  }
  if (user.role !== 'useradmin' && candidate?.visualContract?.directEditingContractKey) {
    fail('forbidden', 'Only a useradmin can save direct page edits.')
  }
  if (user.role !== 'useradmin' && isRealtyDirectEditingIdentity(identity)) {
    fail('forbidden', 'Only a useradmin can edit the approved Realty homepage content.')
  }
  const snapshot = normalizeCandidate(candidate, base, identity)
  validateSnapshot(snapshot)
  validateRealtyDirectEditingPreserved(base, snapshot)
  validatePrintCatalogPreserved(base, snapshot)
  await validateSnapshotMedia(payload, snapshot)

  if (existing) {
    const updated = await model.findOneAndUpdate(
      { _id: existing._id, revision: existing.revision, ownerId },
      { $set: { snapshot, publishLockKey: existing.publishLockKey || key }, $inc: { revision: 1 }, $currentDate: { updatedAt: true } },
      { new: true, lean: true },
    )
    if (!updated) fail('draft_conflict', 'This private draft changed elsewhere. Reload before saving.')
    return {
      id: String(updated._id),
      revision: Number(updated.revision),
      ownerId,
      ownerEmail: String(user.email || ''),
      baseSnapshot: base,
      snapshot,
      updatedAt: isoDate(updated.updatedAt),
    }
  }

  try {
    const saved = await model.create({
      draftKey: key,
      siteKey: identity.siteKey,
      pageKey: identity.pageKey,
      sectionKey: identity.sectionKey,
      ownerId,
      ownerEmail: String(user.email || ''),
      baseSnapshot: base,
      snapshot,
      revision: 1,
      publishLockKey: key,
    })
    return {
      id: String(saved._id),
      revision: 1,
      ownerId,
      ownerEmail: String(user.email || ''),
      baseSnapshot: base,
      snapshot,
      updatedAt: isoDate(saved.updatedAt),
    }
  } catch (error) {
    if (error?.code === 11000) fail('draft_conflict', 'A private draft was created elsewhere. Reload before saving.')
    throw error
  }
}

async function getDraft(payload, user, identity, draftId, session) {
  validateIdentity(identity)
  const model = payload.db.collections['website-content-drafts']
  const query = draftId
    ? model.findOne({ _id: draftId, siteKey: identity.siteKey, pageKey: identity.pageKey, sectionKey: identity.sectionKey })
    : model.findOne({ draftKey: draftKey(actorId(user), identity) })
  if (session) query.session(session)
  const draft = await query.lean()
  if (!draft) fail('draft_not_found', 'The private draft no longer exists.')
  if (user.role !== 'useradmin' && String(draft.ownerId) !== actorId(user)) fail('forbidden', 'You can only manage your own private drafts.')
  return draft
}

export async function discardWebsiteContentDraft(payload, user, identity, revision, draftId = null) {
  requireRole(user, ['useradmin', 'userexpert'])
  const draft = await getDraft(payload, user, identity, draftId)
  if (Number(draft.revision) !== Number(revision)) fail('draft_conflict', 'This private draft changed elsewhere. Reload before discarding.')
  const result = await payload.db.collections['website-content-drafts'].deleteOne({ _id: draft._id, revision: draft.revision })
  if (result.deletedCount !== 1) fail('draft_conflict', 'This private draft changed elsewhere. Reload before discarding.')
}

function publishedDocument(snapshot, identity, current, now) {
  const document = { ...identity, status: 'published', publishedAt: now, updatedAt: now }
  if (current?.createdAt) document.createdAt = current.createdAt
  for (const field of editableFields) {
    if (!Object.hasOwn(snapshot, field)) continue
    if (field === 'items' && Array.isArray(snapshot.items)) {
      document.items = snapshot.items.map((item) => {
        const { id, ...values } = item
        return { ...values, ...(id ? { _id: id } : {}) }
      })
    } else {
      document[field] = snapshot[field]
    }
  }
  if (current) document.contentVersion = Number(current.contentVersion || 0) + 1
  else document.contentVersion = 1
  return document
}

async function writePublished(payload, identity, before, snapshot, session) {
  const model = payload.db.collections['website-content']
  const now = new Date()
  const data = publishedDocument(snapshot, identity, before, now)
  if (!before) {
    const conflict = await model.findOne(identityFilter(identity)).session(session).lean()
    if (conflict) fail('legacy_draft_conflict', 'A WebsiteContent record already exists for this section.')
    const created = await model.create([data], { session })
    return created[0].toObject ? created[0].toObject() : created[0]
  }
  const unset = {}
  for (const field of editableFields) {
    if (!Object.hasOwn(data, field) && Object.hasOwn(before, field)) unset[field] = ''
  }
  const result = await model.updateOne(
    { _id: before._id, updatedAt: before.updatedAt, status: 'published' },
    { $set: data, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
    { session, timestamps: false },
  )
  if (result.modifiedCount !== 1) fail('publish_conflict', 'Published content changed. Reload before publishing.')
  const query = model.findById(before._id)
  query.session(session)
  return query.lean()
}

async function currentSnapshot(payload, identity, session) {
  const { published, rows } = await findPublished(payload, identity, session)
  if (!published && rows.length) fail('legacy_draft_conflict', 'A legacy WebsiteContent draft exists for this section and needs admin review.')
  return { published, snapshot: normalizeSnapshot(published, identity) }
}

async function publishDraft(payload, user, draftId, revision, session) {
  requireRole(user, ['useradmin'])
  const draftQuery = payload.db.collections['website-content-drafts'].findById(draftId)
  draftQuery.session(session)
  const draft = await draftQuery.lean()
  if (!draft) fail('draft_not_found', 'The selected private draft no longer exists.')
  if (Number(draft.revision) !== Number(revision)) fail('draft_conflict', 'This private draft changed elsewhere. Reload before publishing.')
  const identity = { siteKey: draft.siteKey, pageKey: draft.pageKey, sectionKey: draft.sectionKey }
  validateIdentity(identity)
  const lockFilter = { _id: draft._id, revision: draft.revision }
  if (draft.publishLockKey) lockFilter.publishLockKey = draft.publishLockKey
  else lockFilter.publishLockKey = { $exists: false }
  let lock
  try {
    lock = await payload.db.collections['website-content-drafts'].updateOne(
      lockFilter,
      { $set: { publishLockKey: `publish:${contentKey(identity)}` } },
      { session },
    )
  } catch (error) {
    if (error?.code === 11000) fail('publish_conflict', 'Another publication is already in progress for this section.')
    throw error
  }
  if (lock.modifiedCount !== 1) fail('publish_conflict', 'Another publication is already in progress for this draft.')
  const { published: before, snapshot: current } = await currentSnapshot(payload, identity, session)
  const base = normalizeSnapshot(draft.baseSnapshot, identity)
  assertExpectedBase(current, base)
  const candidate = normalizeCandidate(draft.snapshot, base, identity)
  validateSnapshot(candidate)
  validateRealtyDirectEditingPreserved(base, candidate)
  const sourceContract = resolveSourceModeContract(identity)
  if (candidate.sourceOverlay && sourceContract?.requiresReview && candidate.sourceOverlay.reviewAcknowledged !== true) {
    fail('invalid_source', 'Policy source changes require review acknowledgement before publication.')
  }
  if (candidate.sourceOverlay && sourceContract?.requiresMetadataReview
    && candidate.sourceOverlay.metadataReviewAcknowledged !== true) {
    fail('invalid_source', 'Named hero source changes require metadata review acknowledgement before publication.')
  }
  validatePrintCatalogPreserved(base, candidate)
  if (candidate.scheduledAt && new Date(candidate.scheduledAt).getTime() > Date.now()) {
    fail('scheduled_publish_unsupported', 'This draft has a future scheduled time. Publish it manually after that time; scheduled publishing is not yet automated.')
  }
  await validateSnapshotMedia(payload, candidate, session)

  await ensureCompleteBaseline(payload, current, user, session)
  const publishedRaw = await writePublished(payload, identity, before, candidate, session)
  const published = normalizeSnapshot(publishedRaw, identity)
  await appendPrintCatalogVersions(payload, before, publishedRaw, user, session)
  await appendCompleteVersion(payload, published, user, 'published', session)
  await appendAudit(payload, published, user, 'publish', { source: 'private-draft', version: published.contentVersion }, session)
  const removed = await payload.db.collections['website-content-drafts'].deleteOne({
    _id: draft._id,
    revision: draft.revision,
  }).session(session)
  if (removed.deletedCount !== 1) fail('draft_conflict', 'This private draft changed during publication.')
  return published
}

export async function publishWebsiteContentDraft(payload, user, identity, revision, draftId = null) {
  requireRole(user, ['useradmin'])
  validateIdentity(identity)
  const session = await payload.db.connection.getClient().startSession()
  try {
    let result
    await session.withTransaction(async () => {
      const draftQuery = draftId
        ? payload.db.collections['website-content-drafts'].findOne({ _id: draftId, ...identityFilter(identity) })
        : payload.db.collections['website-content-drafts'].findOne({ draftKey: draftKey(actorId(user), identity) })
      draftQuery.session(session)
      const draft = await draftQuery.lean()
      if (!draft) fail('draft_not_found', 'The selected private draft no longer exists.')
      result = await publishDraft(payload, user, String(draft._id), revision, session)
    })
    return result
  } finally {
    await session.endSession()
  }
}

export async function rollbackWebsiteContentVersion(payload, user, identity, version, expectedPublished) {
  requireRole(user, ['useradmin'])
  validateIdentity(identity)
  if (!Number.isSafeInteger(version) || version < 1) fail('invalid_version', 'Select a valid complete content version.')
  const session = await payload.db.connection.getClient().startSession()
  try {
    let result
    await session.withTransaction(async () => {
      const currentState = await currentSnapshot(payload, identity, session)
      const current = currentState.snapshot
      assertExpectedBase(current, expectedPublished == null ? null : normalizeSnapshot(expectedPublished, identity))
      const targetQuery = payload.db.collections['website-content-revisions'].findOne({
        contentKey: contentKey(identity),
        snapshotKind: 'complete-v1',
        version,
      })
      targetQuery.session(session)
      const target = await targetQuery.lean()
      if (!target) fail('version_not_found', 'The selected complete content version does not exist.')
      const historicalSnapshot = {
        ...target.snapshot,
        id: current?.id || null,
        ...identity,
      }
      const candidate = normalizeCandidate(historicalSnapshot, current, identity)
      validateSnapshot(candidate)
      validateRealtyDirectEditingPreserved(current, candidate)
      validatePrintCatalogPreserved(current, candidate)
      await validateSnapshotMedia(payload, candidate, session)
      await ensureCompleteBaseline(payload, current, user, session)
      const publishedRaw = await writePublished(payload, identity, currentState.published, candidate, session)
      result = normalizeSnapshot(publishedRaw, identity)
      await appendPrintCatalogVersions(payload, currentState.published, publishedRaw, user, session)
      await appendCompleteVersion(payload, result, user, 'rollback', session)
      await appendAudit(payload, result, user, 'restore', { sourceVersion: version, version: result.contentVersion }, session)
    })
    return result
  } finally {
    await session.endSession()
  }
}

export const WEBSITE_CONTENT_EDITABLE_FIELDS = editableFields
export const normalizeWebsiteContentSnapshot = normalizeSnapshot
