import {
  appendPrintProductVersion,
  PRINT_CATALOG_ITEM_FIELDS,
  PRINT_DETAIL_CONTENT_FIELDS,
  PRINT_DETAIL_SECTION_KEYS,
  printProductSnapshot,
  printProductSnapshotEqual,
  readPrintProductSnapshot,
  validateCompletePrintProductSnapshot,
  validatePrintSnapshotMedia,
} from './printProductSnapshot.js'

function fail(code, message) {
  throw Object.assign(new Error(message), { code })
}

function validateSlug(slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    fail('invalid_slug', 'Invalid product slug.')
  }
}

function draftKey(actorId, slug) {
  if (typeof actorId !== 'string' || !actorId.trim()) fail('invalid_actor', 'An administrator identity is required.')
  return `${actorId}:${slug}`
}

function validateRevision(revision) {
  if (!Number.isSafeInteger(revision) || revision < 1) fail('draft_conflict', 'A current draft revision is required.')
}

function isCompleteSnapshot(value) {
  return Boolean(value?._detailSections)
    && PRINT_DETAIL_SECTION_KEYS.every((key) => Object.hasOwn(value._detailSections, key))
}

function completeSnapshot(value) {
  const result = printProductSnapshot(value)
  result._detailSections = Object.fromEntries([
    ...new Set([...PRINT_DETAIL_SECTION_KEYS, ...Object.keys(result._detailSections || {})]),
  ].map((key) => [key, result._detailSections?.[key] || null]))
  return result
}

function upgradeLegacyDraft(draft) {
  if (!draft) return null
  if (draft.snapshot && isCompleteSnapshot(draft.snapshot)) return draft
  const base = completeSnapshot(draft.base)
  const snapshot = printProductSnapshot(base)
  for (const [key, value] of Object.entries(draft.changes || {})) snapshot[key] = value
  return { ...draft, base, snapshot: completeSnapshot(snapshot) }
}

async function getCatalogProduct(payload, slug, session) {
  const query = payload.db.collections['website-content'].findOne({
    siteKey: 'print',
    pageKey: 'print-store',
    sectionKey: 'product-catalog',
    status: 'published',
  })
  if (session) query.session(session)
  const catalog = await query.lean()
  const items = (catalog?.items || []).filter((entry) => entry.linkHref === `/print/${slug}`)
  if (items.length > 1) fail('product_not_unique', 'The published catalog product could not be identified uniquely.')
  if (!catalog || !items[0]) fail('product_not_found', 'The published catalog product could not be identified.')
  return { catalog, item: items[0] }
}

function mediaIdsInSnapshot(value) {
  const ids = new Set()
  const add = (entry) => {
    const id = typeof entry === 'string' ? entry : entry?.id || entry?._id
    if (typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id)) ids.add(id)
  }
  add(value?.image)
  for (const section of Object.values(value?._detailSections || {})) {
    if (!section) continue
    add(section.image)
    for (const item of section.items || []) add(item.image)
  }
  return [...ids]
}

export async function readPrintProductDraft(payload, actorId, slug) {
  validateSlug(slug)
  const { catalog, item } = await getCatalogProduct(payload, slug)
  const published = await readPrintProductSnapshot(payload, slug)
  const rawDraft = await payload.db.collections['print-product-drafts'].findOne({ draftKey: draftKey(actorId, slug) }).lean()
  const draft = upgradeLegacyDraft(rawDraft)
  const versions = await payload.db.collections['print-product-versions'].find({ slug }).sort({ version: -1 }).lean()
  const catalogHistory = await payload.db.collections['print-catalog-history'].find({ documentId: String(catalog._id) }).sort({ createdAt: -1 }).lean()
  const itemId = String(item.id)
  const itemFrom = (doc) => doc?.items?.find((entry) => String(entry.id) === itemId) || null
  const legacyChanges = catalogHistory.map((entry) => ({
    id: String(entry._id),
    action: entry.action,
    actorId: entry.actorId,
    createdAt: entry.createdAt,
    before: itemFrom(entry.before),
    after: itemFrom(entry.after),
  })).filter((entry) => entry.before || entry.after)
  const imageIds = new Set([
    ...mediaIdsInSnapshot(published),
    ...mediaIdsInSnapshot(draft?.snapshot),
    ...versions.flatMap((version) => mediaIdsInSnapshot(version.snapshot)),
  ])
  const media = imageIds.size
    ? await payload.db.collections['public-media'].find({ _id: { $in: [...imageIds] } }).lean()
    : []
  return {
    published,
    draft: draft ? printProductSnapshot(draft) : null,
    versions: printProductSnapshot(versions),
    legacyChanges: printProductSnapshot(legacyChanges),
    media: media.map((entry) => ({ ...printProductSnapshot(entry), id: String(entry._id) })),
  }
}

export async function savePrintProductDraft(payload, actorId, slug, candidate, expectedRevision, expectedPublished) {
  validateSlug(slug)
  if (!expectedPublished || !isCompleteSnapshot(candidate)) fail('invalid_changes', 'Submit the complete editable product snapshot.')
  const model = payload.db.collections['print-product-drafts']
  const key = draftKey(actorId, slug)
  const existing = upgradeLegacyDraft(await model.findOne({ draftKey: key }).lean())
  const { item } = await getCatalogProduct(payload, slug)
  const current = await readPrintProductSnapshot(payload, slug)
  if (!printProductSnapshotEqual(current, expectedPublished)) {
    fail('publish_conflict', 'The published product changed. Reload before saving this draft.')
  }
  const base = existing?.base || current
  if (!printProductSnapshotEqual(base, current)) {
    fail('publish_conflict', 'The published product changed after this draft was created.')
  }
  if (existing && expectedRevision !== existing.revision) fail('draft_conflict', 'This draft changed elsewhere. Reload before saving.')
  if (!existing && expectedRevision != null) fail('draft_conflict', 'This draft no longer exists. Reload before saving.')
  validateCompletePrintProductSnapshot(base, candidate, slug)
  await validatePrintSnapshotMedia(payload, candidate)
  const saved = printProductSnapshot(candidate)
  if (existing) {
    const updated = await model.findOneAndUpdate(
      { draftKey: key, revision: existing.revision },
      { $set: { snapshot: saved }, $unset: { changes: '' }, $inc: { revision: 1 } },
      { new: true, lean: true },
    )
    if (!updated) fail('draft_conflict', 'This draft changed elsewhere. Reload before saving.')
    return printProductSnapshot({ ...updated, snapshot: saved })
  }
  try {
    return printProductSnapshot(await model.create({
      draftKey: key,
      slug,
      ownerId: actorId,
      base: current,
      snapshot: saved,
      revision: 1,
    }))
  } catch (error) {
    if (error?.code === 11000) fail('draft_conflict', 'A draft was created elsewhere. Reload before saving.')
    throw error
  }
}

export async function discardPrintProductDraft(payload, actorId, slug, expectedRevision) {
  validateSlug(slug)
  validateRevision(expectedRevision)
  const result = await payload.db.collections['print-product-drafts'].deleteOne({
    draftKey: draftKey(actorId, slug),
    revision: expectedRevision,
  })
  if (result.deletedCount !== 1) fail('draft_conflict', 'This draft changed elsewhere. Reload before discarding.')
}

function editableValues(record, allowedFields) {
  return Object.fromEntries(allowedFields.filter((field) => Object.hasOwn(record, field)).map((field) => [field, record[field]]))
}

async function applyProductSnapshot(payload, slug, target, session, { rollback = false } = {}) {
  const { catalog, item } = await getCatalogProduct(payload, slug, session)
  const targetItem = Object.fromEntries(PRINT_CATALOG_ITEM_FIELDS.map((field) => [
    field,
    target[field] === undefined && field === 'image' ? null : target[field],
  ]))
  const updatedItems = catalog.items.map((entry) => String(entry.id) === String(item.id)
    ? { ...entry, ...targetItem }
    : entry)
  const catalogResult = await payload.db.collections['website-content'].updateOne(
    { _id: catalog._id, updatedAt: catalog.updatedAt, 'items.id': item.id },
    { $set: { items: updatedItems, updatedAt: new Date() }, $inc: { contentVersion: 1 } },
    { session, timestamps: false },
  )
  if (catalogResult.modifiedCount !== 1) fail('publish_conflict', 'The product catalog changed. Reload before publishing.')

  const model = payload.db.collections['website-content']
  const sectionQuery = model.find({ siteKey: 'print', pageKey: `print-detail-${slug}` })
  sectionQuery.session(session)
  const existingSections = await sectionQuery.lean()
  const currentByKey = new Map(existingSections.map((record) => [record.sectionKey, record]))
  const targetSections = target._detailSections
  const allKeys = new Set([...currentByKey.keys(), ...Object.keys(targetSections)])

  for (const sectionKey of allKeys) {
    const desired = targetSections[sectionKey] || null
    const current = currentByKey.get(sectionKey)
    if (!desired) {
      if (rollback && current && !current._printArchivedAt) {
        const result = await model.updateOne(
          { _id: current._id, updatedAt: current.updatedAt },
          { $set: { status: 'draft', visible: false, _printArchivedAt: new Date(), updatedAt: new Date() }, $inc: { contentVersion: 1 } },
          { session, timestamps: false },
        )
        if (result.modifiedCount !== 1) fail('publish_conflict', `The ${sectionKey} section changed during rollback.`)
      }
      continue
    }

    const values = editableValues(desired, PRINT_DETAIL_CONTENT_FIELDS)
    if (!current) {
      const newRecord = {
        ...values,
        siteKey: 'print',
        pageKey: `print-detail-${slug}`,
        sectionKey,
        status: rollback ? (desired.status || 'published') : 'published',
        publishedAt: desired.publishedAt || new Date(),
      }
      if (desired._id || desired.id) newRecord._id = desired._id || desired.id
      await model.create([newRecord], { session })
      continue
    }

    const set = { ...values, updatedAt: new Date() }
    const unset = {}
    for (const field of PRINT_DETAIL_CONTENT_FIELDS) {
      if (!Object.hasOwn(desired, field) && Object.hasOwn(current, field)) unset[field] = ''
    }
    if (rollback) {
      if (desired.status) set.status = desired.status
      if (desired.publishedAt) set.publishedAt = desired.publishedAt
    }
    if (current._printArchivedAt) {
      unset._printArchivedAt = ''
      if (!rollback) {
        set.status = 'published'
        set.publishedAt = new Date()
      }
    }
    const result = await model.updateOne(
      { _id: current._id, updatedAt: current.updatedAt },
      { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}), $inc: { contentVersion: 1 } },
      { session, timestamps: false },
    )
    if (result.modifiedCount !== 1) fail('publish_conflict', `The ${sectionKey} section changed during publication.`)
  }
}

async function currentAndDraft(payload, actorId, slug, expectedRevision, session) {
  const draftQuery = payload.db.collections['print-product-drafts'].findOne({
    draftKey: draftKey(actorId, slug),
    revision: expectedRevision,
  })
  draftQuery.session(session)
  const draft = upgradeLegacyDraft(await draftQuery.lean())
  if (!draft) fail('draft_conflict', 'This draft changed elsewhere. Reload before publishing.')
  if (!isCompleteSnapshot(draft.base) || !isCompleteSnapshot(draft.snapshot)) fail('incomplete_snapshot', 'This draft does not contain a complete product snapshot.')
  const before = await readPrintProductSnapshot(payload, slug, session)
  if (!before || !printProductSnapshotEqual(before, draft.base)) {
    fail('publish_conflict', 'The published product changed after this draft was created.')
  }
  validateCompletePrintProductSnapshot(draft.base, draft.snapshot, slug)
  await validatePrintSnapshotMedia(payload, draft.snapshot, session)
  return { draft, before }
}

export async function publishPrintProductDraft(payload, actorId, slug, expectedRevision) {
  validateSlug(slug)
  validateRevision(expectedRevision)
  const session = await payload.db.connection.getClient().startSession()
  let published
  try {
    await session.withTransaction(async () => {
      const { draft, before } = await currentAndDraft(payload, actorId, slug, expectedRevision, session)
      const versions = payload.db.collections['print-product-versions']
      const latestQuery = versions.findOne({ slug }).sort({ version: -1 }).session(session)
      const latest = await latestQuery.lean()
      if (!latest || !printProductSnapshotEqual(latest.snapshot, before)) {
        await appendPrintProductVersion(payload, slug, before, { source: 'observed', session })
      }
      await applyProductSnapshot(payload, slug, draft.snapshot, session)
      published = await readPrintProductSnapshot(payload, slug, session)
      const publishedAt = new Date()
      await appendPrintProductVersion(payload, slug, published, { source: 'published', actorId, session, publishedAt })
      const removed = await payload.db.collections['print-product-drafts'].deleteOne({
        draftKey: draftKey(actorId, slug),
        revision: expectedRevision,
      }).session(session)
      if (removed.deletedCount !== 1) fail('draft_conflict', 'This draft changed elsewhere. Reload before publishing.')
    })
    return published
  } finally {
    await session.endSession()
  }
}

export async function rollbackPrintProductVersion(payload, actorId, slug, version, expectedPublished) {
  validateSlug(slug)
  draftKey(actorId, slug)
  if (!Number.isSafeInteger(version) || version < 1 || !expectedPublished || typeof expectedPublished !== 'object') {
    fail('invalid_version', 'A version and current published snapshot are required.')
  }
  const session = await payload.db.connection.getClient().startSession()
  let published
  try {
    await session.withTransaction(async () => {
      const versions = payload.db.collections['print-product-versions']
      const targetQuery = versions.findOne({ slug, version }).session(session)
      const target = await targetQuery.lean()
      if (!target) fail('version_not_found', 'The selected product version does not exist.')
      if (!isCompleteSnapshot(target.snapshot)) fail('incomplete_rollback', 'This historical version does not contain every product detail section.')
      const before = await readPrintProductSnapshot(payload, slug, session)
      if (!before || !printProductSnapshotEqual(before, expectedPublished)) {
        fail('publish_conflict', 'The published product changed. Reload before rolling back.')
      }
      if (target.snapshot.id !== before.id || target.snapshot.linkHref !== before.linkHref) {
        fail('invalid_version', 'The selected version belongs to a different product.')
      }
      validateCompletePrintProductSnapshot(before, target.snapshot, slug, { allowHistoricalMetadata: true })
      await validatePrintSnapshotMedia(payload, target.snapshot, session)
      await applyProductSnapshot(payload, slug, target.snapshot, session, { rollback: true })
      published = await readPrintProductSnapshot(payload, slug, session)
      await appendPrintProductVersion(payload, slug, published, {
        source: 'rollback',
        actorId,
        session,
        publishedAt: new Date(),
      })
    })
    return published
  } finally {
    await session.endSession()
  }
}
