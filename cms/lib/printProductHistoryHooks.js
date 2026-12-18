import {
  appendPrintProductVersion,
  printProductSnapshotEqual,
  printSlugFromCatalogItem,
  printProductSlugFromRecord,
  readPrintProductSnapshot,
} from './printProductSnapshot.js'

function isPrintCatalog(record) {
  return record?.siteKey === 'print' && record?.pageKey === 'print-store' && record?.sectionKey === 'product-catalog'
}

function isPrintDetail(record) {
  return Boolean(printProductSlugFromRecord(record))
}

function reqSession(req) {
  const transactionId = req.transactionID
  return Promise.resolve(transactionId).then((id) => id ? req.payload.db.sessions?.[id] : null)
}

export async function requirePrintProductTransaction({ data, originalDoc = undefined, req }) {
  const after = { ...originalDoc, ...data }
  if (!isPrintCatalog(originalDoc) && !isPrintCatalog(after) && !isPrintDetail(originalDoc) && !isPrintDetail(after)) return data
  const session = await reqSession(req)
  if (!session?.inTransaction()) throw new Error('Print product edits require a database transaction.')
  if (isPrintCatalog(originalDoc) && originalDoc.status === 'published' && data.status && data.status !== 'published') {
    throw new Error('A published Print Store catalog cannot be unpublished by an edit.')
  }
  if (isPrintDetail(originalDoc) && originalDoc.status === 'published' && data.status && data.status !== 'published') {
    throw new Error('A published product section cannot be unpublished by an edit.')
  }
  if (isPrintCatalog(originalDoc) && Array.isArray(data.items)) {
    const oldById = new Map((originalDoc.items || []).map((item) => [String(item.id), item]))
    const newIds = new Set(data.items.map((item) => String(item.id)))
    if ([...oldById.keys()].some((id) => !newIds.has(id))) {
      throw new Error('Existing Print Store products cannot be removed through catalog editing.')
    }
    for (const item of data.items) {
      const old = oldById.get(String(item.id))
      if (old && old.linkHref !== item.linkHref) {
        throw new Error('Print product URLs cannot be changed through catalog editing.')
      }
    }
  }
  return data
}

export async function requirePrintProductDeleteTransaction({ id, req }) {
  const doc = await req.payload.findByID({ collection: 'website-content', id, depth: 0, overrideAccess: true, req })
  if (isPrintCatalog(doc)) throw new Error('The Print Store catalog record cannot be deleted through legacy editing.')
  if (!isPrintDetail(doc)) return
  const session = await reqSession(req)
  if (!session?.inTransaction()) throw new Error('Print product edits require a database transaction.')
}

async function appendCurrentVersion(payload, slug, session, source, actorId) {
  const current = await readPrintProductSnapshot(payload, slug, session)
  if (current) await appendPrintProductVersion(payload, slug, current, { session, source, actorId })
}

async function ensureCurrentVersion(payload, slug, session) {
  const current = await readPrintProductSnapshot(payload, slug, session)
  if (!current) return
  const latestQuery = payload.db.collections['print-product-versions'].findOne({ slug }).sort({ version: -1 })
  if (session) latestQuery.session(session)
  const latest = await latestQuery.lean()
  if (!latest || !printProductSnapshotEqual(latest.snapshot, current)) {
    await appendPrintProductVersion(payload, slug, current, { session, source: 'observed' })
  }
}

export async function capturePrintProductBeforeChange({ data, originalDoc = undefined, req }) {
  const payload = req.payload
  const session = await reqSession(req)
  const after = { ...originalDoc, ...data }
  if (isPrintDetail(originalDoc) || isPrintDetail(after)) {
    const slug = printProductSlugFromRecord(originalDoc) || printProductSlugFromRecord(after)
    if (slug) await ensureCurrentVersion(payload, slug, session)
    return data
  }
  if (!isPrintCatalog(originalDoc) || !Array.isArray(originalDoc.items)) return data

  const nextRecord = { ...originalDoc, ...data }
  const before = new Map((originalDoc.items || []).map((item) => [printSlugFromCatalogItem(item), item]).filter(([slug]) => slug))
  const next = new Map((nextRecord.items || []).map((item) => [printSlugFromCatalogItem(item), item]).filter(([slug]) => slug))
  const envelope = (record) => {
    if (!record) return null
    const { items, _id, id, createdAt, updatedAt, contentVersion, __v, ...content } = record
    return content
  }
  const envelopeChanged = !printProductSnapshotEqual(envelope(originalDoc), envelope(nextRecord))
  for (const [slug, previousItem] of before) {
    const nextItem = next.get(slug)
    if ((nextItem && printProductSnapshotEqual(previousItem, nextItem)) && !envelopeChanged) continue
    await ensureCurrentVersion(payload, slug, session)
  }
  return data
}

export async function capturePrintProductBeforeDelete({ id, req }) {
  const doc = await req.payload.findByID({ collection: 'website-content', id, depth: 0, overrideAccess: true, req })
  if (!isPrintDetail(doc)) return
  const slug = printProductSlugFromRecord(doc)
  if (slug) await ensureCurrentVersion(req.payload, slug, await reqSession(req))
}

export async function recordPrintProductChange({ doc, previousDoc = undefined, operation, req }) {
  const payload = req.payload
  const session = await reqSession(req)
  if (isPrintCatalog(doc) || isPrintCatalog(previousDoc)) {
    const previous = new Map((previousDoc?.items || []).map((item) => [printSlugFromCatalogItem(item), item]).filter(([slug]) => slug))
    const next = new Map((doc?.items || []).map((item) => [printSlugFromCatalogItem(item), item]).filter(([slug]) => slug))
    const slugs = new Set([...previous.keys(), ...next.keys()])
    const catalogEnvelope = (record) => {
      if (!record) return null
      const { items, _id, id, createdAt, updatedAt, contentVersion, __v, ...content } = record
      return content
    }
    const envelopeChanged = !previousDoc
      || !doc
      || !printProductSnapshotEqual(catalogEnvelope(previousDoc), catalogEnvelope(doc))
    if (envelopeChanged) {
      for (const slug of next.keys()) slugs.add(slug)
    }
    for (const slug of slugs) {
      const before = previous.get(slug)
      const after = next.get(slug)
      if (before && after && printProductSnapshotEqual(before, after) && !envelopeChanged) continue
      if (after) {
        await appendCurrentVersion(payload, slug, session, 'legacy-catalog', req.user?.id)
      } else if (before) {
        const beforeSnapshot = await readPrintProductSnapshot(payload, slug, session, before)
        if (beforeSnapshot) {
          beforeSnapshot._deleted = true
          await appendPrintProductVersion(payload, slug, beforeSnapshot, { session, source: 'legacy-catalog', actorId: req.user?.id })
        }
      }
    }
    return doc
  }

  const slug = printProductSlugFromRecord(doc) || printProductSlugFromRecord(previousDoc)
  if (slug) await appendCurrentVersion(payload, slug, session, 'legacy-detail', req.user?.id)
  return doc
}

export async function recordPrintProductDelete({ doc, req }) {
  return recordPrintProductChange({ doc: null, previousDoc: doc, operation: 'delete', req })
}
