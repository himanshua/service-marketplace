const detailSectionKeys = ['hero', 'product-catalog', 'gallery', 'pricing', 'order-process', 'faq', 'cta', 'seo']
const detailContentFields = [
  'title', 'subtitle', 'richContent', 'ctaLabel', 'ctaHref', 'ctaExternal', 'image',
  'imageAltOverride', 'fallbackImageSrc', 'objectFit', 'width', 'height', 'loading',
  'visible', 'sortOrder', 'items', 'seoTitle', 'seoDescription', 'printPricing', 'seoKeywords', 'seo', 'blocks', 'codeConfiguration', 'canonicalUrl',
]
const repeatableItemFields = ['label', 'text', 'image', 'linkLabel', 'linkHref', 'sortOrder']
const catalogItemFields = ['label', 'text', 'image', 'sortOrder']
const protectedFields = ['_id', 'id', 'createdAt', 'updatedAt', '__v', 'siteKey', 'pageKey', 'sectionKey', 'contentVersion', 'status', 'publishedAt']

export function printProductSnapshot(value) {
  return JSON.parse(JSON.stringify(value))
}

export function printProductSnapshotEqual(left, right) {
  const canonical = (value) => {
    if (Array.isArray(value)) return value.map(canonical)
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonical(value[key])]))
    }
    return value
  }
  return JSON.stringify(canonical(left)) === JSON.stringify(canonical(right))
}

export function printProductSlugFromRecord(record) {
  const pageKey = record?.pageKey
  return record?.siteKey === 'print' && typeof pageKey === 'string' && pageKey.startsWith('print-detail-')
    ? pageKey.slice('print-detail-'.length)
    : null
}

export function printSlugFromCatalogItem(item) {
  const match = typeof item?.linkHref === 'string' && item.linkHref.match(/^\/print\/([a-z0-9]+(?:-[a-z0-9]+)*)$/)
  return match?.[1] || null
}

export async function readPrintProductSnapshot(payload, slug, session, catalogItemOverride = undefined) {
  const catalogQuery = payload.db.collections['website-content'].findOne({
    siteKey: 'print',
    pageKey: 'print-store',
    sectionKey: 'product-catalog',
    status: 'published',
  })
  if (session) catalogQuery.session(session)
  const catalog = await catalogQuery.lean()
  const matches = catalogItemOverride
    ? [catalogItemOverride]
    : (catalog?.items || []).filter((item) => item.linkHref === `/print/${slug}`)
  const catalogItem = matches.length === 1 ? matches[0] : null
  if (matches.length > 1) {
    const error = new Error('The published catalog product could not be identified uniquely.')
    error.code = 'product_not_unique'
    throw error
  }
  if ((!catalog && !catalogItemOverride) || !catalogItem) return null

  const sectionsQuery = payload.db.collections['website-content'].find({
    siteKey: 'print',
    pageKey: `print-detail-${slug}`,
  })
  if (session) sectionsQuery.session(session)
  const rows = await sectionsQuery.lean()
  const sections = Object.fromEntries(detailSectionKeys.map((key) => [key, null]))
  for (const row of rows) {
    if (!row.sectionKey || Object.hasOwn(sections, row.sectionKey) && sections[row.sectionKey]) {
      const error = new Error('Product detail sections cannot be identified uniquely.')
      error.code = 'product_not_unique'
      throw error
    }
    if (row._printArchivedAt) continue
    sections[row.sectionKey] = printProductSnapshot(row)
  }
  return { ...printProductSnapshot(catalogItem), _detailSections: sections }
}

export function validateCompletePrintProductSnapshot(base, candidate, slug, { allowHistoricalMetadata = false } = {}) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) || !candidate._detailSections || typeof candidate._detailSections !== 'object') {
    throw Object.assign(new Error('A complete product snapshot is required.'), { code: 'invalid_changes' })
  }
  if (candidate.id !== base.id || candidate.linkHref !== `/print/${slug}`) {
    throw Object.assign(new Error('Product identity and URL cannot be changed.'), { code: 'invalid_changes' })
  }

  const reject = (message) => { throw Object.assign(new Error(message), { code: 'invalid_changes' }) }
  for (const key of new Set([...Object.keys(base), ...Object.keys(candidate)])) {
    if (key === '_detailSections' || catalogItemFields.includes(key) || key === 'id' || key === 'linkHref') continue
    if (!printProductSnapshotEqual(base[key], candidate[key])) reject(`Unsupported catalog product field: ${key}.`)
  }
  if (typeof candidate.label !== 'string' || !candidate.label.trim() || candidate.label.length > 500) reject('A product title is required.')
  if (candidate.text !== undefined && (typeof candidate.text !== 'string' || candidate.text.length > 10000)) reject('Invalid product description.')
  if (candidate.sortOrder !== undefined && !Number.isFinite(Number(candidate.sortOrder))) reject('Invalid product order.')

  const checkMediaId = (id) => {
    if (id !== null && id !== undefined && id !== '' && (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id))) reject('Invalid media relationship.')
  }
  checkMediaId(candidate.image)

  const baseSections = base._detailSections || {}
  const keys = new Set([...Object.keys(baseSections), ...Object.keys(candidate._detailSections)])
  for (const sectionKey of keys) {
    if (!/^[a-z0-9-]+$/.test(sectionKey)) reject('Invalid detail section.')
    const before = baseSections[sectionKey] || null
    const after = candidate._detailSections[sectionKey] || null
    if (before && !after && !allowHistoricalMetadata) reject('Existing detail sections cannot be removed from a draft.')
    if (!after) continue
    if (after.siteKey !== 'print' || after.pageKey !== `print-detail-${slug}` || after.sectionKey !== sectionKey) {
      reject('Detail section identity cannot be changed.')
    }
    for (const field of protectedFields) {
      const historicalField = allowHistoricalMetadata && ['_id', 'id', 'createdAt', 'updatedAt', '__v', 'contentVersion', 'status', 'publishedAt'].includes(field)
      if (before && !historicalField && !printProductSnapshotEqual(before[field], after[field])) reject(`Section metadata cannot be changed: ${field}.`)
      if (!before && !allowHistoricalMetadata && ['status', 'publishedAt', 'contentVersion', 'id', '_id', '__v', 'createdAt', 'updatedAt'].includes(field) && after[field] !== undefined) {
        reject(`New section metadata is managed by the CMS: ${field}.`)
      }
    }
    const permitted = new Set([...detailContentFields, ...protectedFields])
    for (const field of new Set([...Object.keys(before || {}), ...Object.keys(after)])) {
      if (!permitted.has(field) && !printProductSnapshotEqual(before?.[field], after[field])) reject(`Unsupported detail field: ${field}.`)
    }
    checkMediaId(after.image)
    if (after.seo !== undefined) {
      if (!after.seo || typeof after.seo !== 'object' || Array.isArray(after.seo)) reject('SEO group must be an object.')
      checkMediaId(after.seo.openGraphImage)
    }
    if (after.blocks !== undefined && !Array.isArray(after.blocks)) reject('Reusable blocks must be an array.')
    for (const block of after.blocks || []) {
      checkMediaId(block?.image)
      for (const item of block?.items || []) checkMediaId(item.image)
    }
    if (after.items !== undefined && !Array.isArray(after.items)) reject('Section items must be an array.')
    for (const item of after.items || []) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) reject('Invalid repeatable section item.')
      for (const field of Object.keys(item)) {
        if (![...repeatableItemFields, 'id', '_id'].includes(field)) reject(`Unsupported repeatable item field: ${field}.`)
      }
      if (typeof item.label !== 'string' || !item.label.trim()) reject('Repeatable item labels are required.')
      checkMediaId(item.image)
    }
    if (after.seoKeywords !== undefined && !Array.isArray(after.seoKeywords)) reject('SEO keywords must be an array.')
    if (after.printPricing !== undefined) {
      if (sectionKey !== 'pricing' || !after.printPricing || typeof after.printPricing !== 'object' || Array.isArray(after.printPricing)) {
        reject('Product pricing configuration belongs to the pricing section.')
      }
      const pricing = after.printPricing
      const pricingFields = ['digitalDownloadUsd', 'minimumPrintUsd', 'usdToInrRate', 'sizes', 'paperTypes']
      if (Object.keys(pricing).some((field) => !pricingFields.includes(field))) reject('Unsupported product pricing setting.')
      for (const field of ['digitalDownloadUsd', 'minimumPrintUsd', 'usdToInrRate']) {
        if (pricing[field] !== undefined && (!Number.isFinite(pricing[field]) || pricing[field] < 0 || pricing[field] > 100000)) {
          reject(`Invalid product pricing setting: ${field}.`)
        }
      }
      for (const [field, numericFields] of [['sizes', ['noFrame', 'frame']], ['paperTypes', ['add']]]) {
        if (pricing[field] === undefined) continue
        if (!Array.isArray(pricing[field])) reject(`Product pricing ${field} must be an array.`)
        const ids = new Set()
        for (const option of pricing[field]) {
          if (!option || typeof option !== 'object' || !/^[a-z0-9][a-z0-9-]*$/.test(option.id || '') || typeof option.label !== 'string' || !option.label.trim()) {
            reject(`Invalid product pricing option in ${field}.`)
          }
          if (ids.has(option.id)) reject(`Duplicate product pricing option in ${field}.`)
          ids.add(option.id)
          for (const numericField of numericFields) {
            if (!Number.isFinite(option[numericField]) || option[numericField] < 0 || option[numericField] > 100000) {
              reject(`Invalid ${numericField} value in product pricing ${field}.`)
            }
          }
        }
      }
    }
  }
}

export async function validatePrintSnapshotMedia(payload, snapshot, session) {
  const ids = new Set()
  const add = (value) => {
    if (typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value)) ids.add(value)
    else if (value && typeof value === 'object') {
      const id = value.id || value._id
      if (typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id)) ids.add(id)
    }
  }
  add(snapshot.image)
  for (const section of Object.values(snapshot._detailSections || {})) {
    if (!section) continue
    add(section.image)
    for (const item of section.items || []) add(item.image)
  }
  if (!ids.size) return
  const query = payload.db.collections['public-media'].find({ _id: { $in: [...ids] } })
  if (session) query.session(session)
  const media = await query.lean()
  if (media.length !== ids.size || media.some((entry) => !/^image\/(jpeg|png|webp|avif)$/i.test(entry.mimeType || ''))) {
    throw Object.assign(new Error('One or more selected product images are unavailable.'), { code: 'invalid_media' })
  }
}

export async function appendPrintProductVersion(payload, slug, snapshot, {
  source,
  actorId,
  session,
  publishedAt = undefined,
} = {}) {
  const versions = payload.db.collections['print-product-versions']
  const latestQuery = versions.findOne({ slug }).sort({ version: -1 })
  if (session) latestQuery.session(session)
  const latest = await latestQuery.lean()
  const version = Number(latest?.version || 0) + 1
  const recordedAt = new Date()
  await versions.create([{
    slug,
    version,
    source,
    recordedAt,
    ...(publishedAt ? { publishedAt } : {}),
    ...(actorId ? { actorId: String(actorId) } : {}),
    ...(actorId && ['published', 'rollback'].includes(source) ? { publishedById: String(actorId) } : {}),
    snapshot: printProductSnapshot(snapshot),
  }], session ? { session } : undefined)
  return version
}

export const PRINT_DETAIL_SECTION_KEYS = detailSectionKeys
export const PRINT_DETAIL_CONTENT_FIELDS = detailContentFields
export const PRINT_CATALOG_ITEM_FIELDS = catalogItemFields
