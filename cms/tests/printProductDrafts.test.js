import test from 'node:test'
import assert from 'node:assert/strict'
import { MongoMemoryReplSet } from 'mongodb-memory-server'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, getPayload } from 'payload'
import { WebsiteContent } from '../collections/WebsiteContent.ts'
import { PrintProductDrafts } from '../collections/PrintProductDrafts.ts'
import { PrintProductVersions } from '../collections/PrintProductVersions.ts'
import { PrintCatalogHistory } from '../collections/PrintCatalogHistory.ts'
import { handlePrintDraftRequest } from '../lib/printDraftHttp.js'
import { authenticateAheadTerraJwt } from '../lib/aheadterraAuth.js'
import { readPrintProductDraft, savePrintProductDraft, publishPrintProductDraft, rollbackPrintProductVersion } from '../lib/printProductDrafts.js'

const slug = 'mesh-aries-bright-red-rose'
const otherSlug = 'ganesha-blessing-print'

function completeDetailRecords(productSlug, imageId, minimal = false) {
  const common = {
    siteKey: 'print',
    pageKey: `print-detail-${productSlug}`,
    status: 'published',
  }
  const records = [
    { ...common, sectionKey: 'hero', title: 'Original hero', subtitle: 'Original description', image: imageId, imageAltOverride: 'Original alt', fallbackImageSrc: '/images/original.png', objectFit: 'contain', width: 900, height: 1100, loading: 'eager', visible: true, sortOrder: 1, ctaLabel: 'Open', ctaHref: '/print', ctaExternal: false, richContent: { root: { type: 'root', children: [] } } },
    { ...common, sectionKey: 'product-catalog', title: 'Collection details', subtitle: 'Original collection', items: [{ label: 'Lord-first collection', text: 'Collection description', image: imageId, linkLabel: 'View', linkHref: '/print', sortOrder: 0 }] },
    { ...common, sectionKey: 'gallery', title: 'Gallery', image: imageId, items: [{ label: 'Original gallery image', text: 'Gallery caption', image: imageId, linkLabel: 'Open image', linkHref: '/preview', sortOrder: 0 }] },
    { ...common, sectionKey: 'pricing', title: 'Price details', subtitle: 'Original price copy', printPricing: { digitalDownloadUsd: 5, minimumPrintUsd: 6, usdToInrRate: 95, sizes: [{ id: 'a4', label: 'A4', noFrame: 220, frame: 320 }], paperTypes: [{ id: 'photo', label: 'Photo paper', add: 0 }] }, items: [{ label: 'A4', text: '{"noFrame":220,"frame":320}', sortOrder: 0 }] },
    { ...common, sectionKey: 'order-process', title: 'Order details', subtitle: 'Original order copy', items: [{ label: 'Payment', text: 'Pay before printing', sortOrder: 0 }] },
    { ...common, sectionKey: 'faq', title: 'Questions', items: [{ label: 'Original question', text: 'Original answer', sortOrder: 0 }] },
    { ...common, sectionKey: 'cta', title: 'Order now', ctaLabel: 'Buy print', ctaHref: '/checkout', ctaExternal: true, visible: true },
    { ...common, sectionKey: 'seo', seoTitle: 'Original SEO', seoDescription: 'Original SEO description', seoKeywords: [{ keyword: 'print' }], canonicalUrl: `https://aheadterra.com/print/${productSlug}` },
  ]
  return minimal ? records.filter((record) => ['hero', 'gallery'].includes(record.sectionKey)) : records
}

function changedSnapshot(snapshot, imageId, secondImageId) {
  const value = structuredClone(snapshot)
  value.label = 'Draft product title'
  value.text = 'Draft product description'
  value.image = secondImageId
  value.sortOrder = 7

  const sections = value._detailSections
  Object.assign(sections.hero, {
    title: 'Draft hero',
    subtitle: 'Draft hero subtitle',
    richContent: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Draft rich text' }] }] } },
    ctaLabel: 'Draft hero CTA',
    ctaHref: '/draft-hero',
    ctaExternal: true,
    image: secondImageId,
    imageAltOverride: 'Draft hero alt',
    fallbackImageSrc: '/images/draft.png',
    objectFit: 'cover',
    width: 1200,
    height: 800,
    loading: 'lazy',
    visible: false,
    sortOrder: 4,
  })
  Object.assign(sections['product-catalog'], {
    title: 'Draft collection details',
    subtitle: 'Draft collection description',
    items: [{ ...sections['product-catalog'].items[0], label: 'Draft collection', text: 'Draft collection details', image: secondImageId, linkLabel: 'Open draft', linkHref: '/draft', sortOrder: 2 }],
  })
  Object.assign(sections.gallery, {
    title: 'Draft gallery',
    image: secondImageId,
    items: [{ ...sections.gallery.items[0], label: 'Draft gallery image', text: 'Draft caption', image: secondImageId, linkLabel: 'Draft link', linkHref: '/draft-image', sortOrder: 3 }],
  })
  Object.assign(sections.pricing, {
    title: 'Draft pricing',
    subtitle: 'Draft price copy',
    printPricing: { digitalDownloadUsd: 8, minimumPrintUsd: 9, usdToInrRate: 90, sizes: [{ id: 'a4', label: 'A4 custom', noFrame: 240, frame: 340 }], paperTypes: [{ id: 'photo', label: 'Photo paper', add: 10 }] },
    items: [{ ...sections.pricing.items[0], text: '{"noFrame":240,"frame":340}', sortOrder: 1 }],
  })
  Object.assign(sections['order-process'], {
    title: 'Draft order process',
    subtitle: 'Draft order explanation',
    items: [{ ...sections['order-process'].items[0], label: 'Draft step', text: 'Confirm proof', sortOrder: 1 }],
  })
  Object.assign(sections.faq, {
    title: 'Draft questions',
    items: [{ ...sections.faq.items[0], label: 'Draft question', text: 'Draft answer', sortOrder: 1 }],
  })
  Object.assign(sections.cta, { title: 'Draft CTA section', ctaLabel: 'Draft order', ctaHref: '/draft-order', ctaExternal: false })
  Object.assign(sections.seo, {
    seoTitle: 'Draft SEO title',
    seoDescription: 'Draft SEO description',
    seoKeywords: [{ keyword: 'draft' }],
    canonicalUrl: `https://aheadterra.com/print/${slug}?draft=1`,
  })
  assert.notEqual(imageId, secondImageId)
  return value
}

test('complete Print Store drafts, legacy history, publication, conflict handling and rollback', async (t) => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } })
  let payload
  try {
    const config = await buildConfig({
      secret: 'isolated-print-draft-test-secret',
      db: mongooseAdapter({ url: mongo.getUri() }),
      collections: [
        { slug: 'public-media', fields: [{ name: 'mimeType', type: 'text' }, { name: 'filename', type: 'text' }, { name: 'url', type: 'text' }] },
        WebsiteContent,
        PrintProductDrafts,
        PrintProductVersions,
        PrintCatalogHistory,
      ],
    })
    payload = await getPayload({ config })
    await Promise.all(Object.values(payload.db.collections).map((model) => model.init()))

    const mediaA = await payload.create({ collection: 'public-media', data: { mimeType: 'image/png', filename: 'original.png', url: 'https://media.test/original.png' } })
    const mediaB = await payload.create({ collection: 'public-media', data: { mimeType: 'image/webp', filename: 'draft.webp', url: 'https://media.test/draft.webp' } })
    const catalog = await payload.create({
      collection: 'website-content',
      data: {
        siteKey: 'print', pageKey: 'print-store', sectionKey: 'product-catalog', status: 'published',
        items: [
          { label: 'Aries Original', text: 'Aries description', image: mediaA.id, linkHref: `/print/${slug}`, sortOrder: 0 },
          { label: 'Ganesha Original', text: 'Ganesha description', image: mediaB.id, linkHref: `/print/${otherSlug}`, sortOrder: 1 },
        ],
      },
    })
    await payload.create({
      collection: 'print-catalog-history',
      overrideAccess: true,
      data: {
        documentId: String(catalog.id),
        action: 'update',
        actorId: 'legacy-admin',
        before: { items: [{ id: 'legacy-item', label: 'Preserved old audit' }] },
        after: { items: [{ id: 'legacy-item', label: 'Preserved updated audit' }] },
      },
    })
    for (const record of completeDetailRecords(slug, mediaA.id)) await payload.create({ collection: 'website-content', data: record })
    for (const record of completeDetailRecords(otherSlug, mediaA.id, true)) await payload.create({ collection: 'website-content', data: record })

    const authenticate = (args) => authenticateAheadTerraJwt({
      ...args,
      fetchImpl: async (_url, options) => {
        const token = options.headers.Authorization
        if (token === 'Bearer admin-token') return Response.json({ user: { id: 'admin', email: 'admin@example.test', role: 'useradmin' } })
        if (token === 'Bearer expert-token') return Response.json({ user: { id: 'expert', email: 'expert@example.test', role: 'userexpert' } })
        return new Response(null, { status: 401 })
      },
    })
    const api = (method, token, body, productSlug = slug) => handlePrintDraftRequest(new Request(`http://localhost/api/cms-auth/print-product-drafts?slug=${productSlug}`, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }), { getPayload: async () => payload, authenticate })

    await t.test('authentication is admin-only and missing credentials after logout are rejected', async () => {
      assert.equal((await api('GET')).status, 401)
      assert.equal((await api('GET', 'bad-token')).status, 401)
      assert.equal((await api('GET', 'expert-token')).status, 403)
      const state = await api('GET', 'admin-token')
      assert.equal(state.status, 200)
      assert.equal((await api('GET', null)).status, 401)
    })

    const original = (await readPrintProductDraft(payload, 'admin', slug)).published
    const originalVersion = (await payload.db.collections['print-product-versions'].find({ slug }).sort({ version: -1 }).lean())[0]
    const ganeshaOriginal = (await readPrintProductDraft(payload, 'admin', otherSlug)).published
    const ganeshaVersion = (await payload.db.collections['print-product-versions'].find({ slug: otherSlug }).sort({ version: -1 }).lean())[0]
    assert.ok(originalVersion)
    assert.equal(originalVersion.source, 'legacy-detail')
    assert.ok(PRINT_SECTION_KEYS.every((key) => Object.hasOwn(original._detailSections, key)))
    assert.equal((await readPrintProductDraft(payload, 'admin', otherSlug)).published.label, 'Ganesha Original')
    assert.equal((await readPrintProductDraft(payload, 'admin', otherSlug)).published._detailSections.pricing, null)
    assert.notEqual(ganeshaOriginal.image, ganeshaOriginal._detailSections.hero.image)

    await t.test('a different product shape drafts and rolls back without merging its image relationships', async () => {
      const state = await readPrintProductDraft(payload, 'admin', otherSlug)
      const candidate = structuredClone(state.published)
      candidate.label = 'Ganesha draft title'
      candidate._detailSections.hero.subtitle = 'Ganesha draft detail'
      candidate._detailSections.gallery.items[0].label = 'Ganesha draft gallery label'
      const draft = await savePrintProductDraft(payload, 'admin', otherSlug, candidate, null, state.published)
      assert.equal((await readPrintProductDraft(payload, 'admin', otherSlug)).published.label, 'Ganesha Original')
      const published = await publishPrintProductDraft(payload, 'admin', otherSlug, draft.revision)
      assert.equal(published.image, String(mediaB.id))
      assert.equal(published._detailSections.hero.image, String(mediaA.id))
      const restored = await rollbackPrintProductVersion(payload, 'admin', otherSlug, ganeshaVersion.version, published)
      assert.equal(restored.label, ganeshaOriginal.label)
      assert.equal(restored.image, ganeshaOriginal.image)
      assert.equal(restored._detailSections.hero.image, ganeshaOriginal._detailSections.hero.image)
      assert.equal(restored._detailSections.gallery.items[0].label, ganeshaOriginal._detailSections.gallery.items[0].label)
    })

    await t.test('rollback removes a section created after the selected version without deleting its record', async () => {
      const state = await readPrintProductDraft(payload, 'admin', otherSlug)
      const targetVersion = state.versions[0].version
      const candidate = structuredClone(state.published)
      candidate._detailSections.pricing = {
        siteKey: 'print',
        pageKey: `print-detail-${otherSlug}`,
        sectionKey: 'pricing',
        title: 'Added pricing',
      }
      const draft = await savePrintProductDraft(payload, 'admin', otherSlug, candidate, null, state.published)
      const published = await publishPrintProductDraft(payload, 'admin', otherSlug, draft.revision)
      assert.equal(published._detailSections.pricing.title, 'Added pricing')
      const restored = await rollbackPrintProductVersion(payload, 'admin', otherSlug, targetVersion, published)
      assert.equal(restored._detailSections.pricing, null)
      const pricingRecord = await payload.db.collections['website-content'].findOne({
        siteKey: 'print', pageKey: `print-detail-${otherSlug}`, sectionKey: 'pricing',
      }).lean()
      assert.equal(pricingRecord.status, 'draft')
      assert.ok(pricingRecord._printArchivedAt)

      const restoredState = await readPrintProductDraft(payload, 'admin', otherSlug)
      const retry = structuredClone(restoredState.published)
      retry._detailSections.pricing = candidate._detailSections.pricing
      const retryDraft = await savePrintProductDraft(payload, 'admin', otherSlug, retry, null, restoredState.published)
      const republished = await publishPrintProductDraft(payload, 'admin', otherSlug, retryDraft.revision)
      assert.equal(republished._detailSections.pricing.status, 'published')
      assert.equal(republished._detailSections.pricing.title, 'Added pricing')
      assert.equal(await payload.db.collections['website-content'].countDocuments({
        siteKey: 'print', pageKey: `print-detail-${otherSlug}`, sectionKey: 'pricing',
      }), 1)
    })

    await t.test('authenticated API persists only the admin-owned complete draft', async () => {
      const saved = await api('POST', 'admin-token', { action: 'save', slug, snapshot: original, revision: null, expectedPublished: original })
      assert.equal(saved.status, 200)
      const revision = (await saved.json()).result.revision
      assert.equal((await api('POST', 'expert-token', { action: 'discard', slug, revision })).status, 403)
      assert.equal((await readPrintProductDraft(payload, 'admin', slug)).draft.revision, revision)
      assert.equal((await readPrintProductDraft(payload, 'other-admin', slug)).draft, null)
      assert.equal((await api('POST', 'admin-token', { action: 'discard', slug, revision })).status, 200)
    })

    await t.test('every catalog and detail field is saved as one private complete snapshot', async () => {
      const candidate = changedSnapshot(original, String(mediaA.id), String(mediaB.id))
      const saved = await savePrintProductDraft(payload, 'admin', slug, candidate, null, original)
      assert.equal(saved.revision, 1)
      assert.deepEqual(Object.keys(saved.snapshot._detailSections).sort(), PRINT_SECTION_KEYS.slice().sort())
      assert.equal(saved.snapshot._detailSections.gallery.items[0].image, String(mediaB.id))
      assert.equal(saved.snapshot._detailSections.pricing.items[0].text, '{"noFrame":240,"frame":340}')

      const state = await readPrintProductDraft(payload, 'admin', slug)
      assert.deepEqual(state.draft.snapshot, saved.snapshot)
      assert.equal((await payload.findByID({ collection: 'website-content', id: catalog.id, depth: 0 })).status, 'published')
      assert.equal((await readPrintProductDraft(payload, 'admin', slug)).published.label, 'Aries Original')
      assert.equal((await readPrintProductDraft(payload, 'other-admin', slug)).draft, null)

      const secondRevision = await savePrintProductDraft(payload, 'admin', slug, {
        ...candidate,
        _detailSections: { ...candidate._detailSections, pricing: { ...candidate._detailSections.pricing, subtitle: 'Updated private pricing copy' } },
      }, saved.revision, original)
      assert.equal(secondRevision.revision, 2)
      await assert.rejects(() => savePrintProductDraft(payload, 'admin', slug, candidate, saved.revision, original), { code: 'draft_conflict' })
      await assert.rejects(() => savePrintProductDraft(payload, 'admin', slug, { ...candidate, image: '000000000000000000000000' }, secondRevision.revision, original), { code: 'invalid_media' })
      assert.equal((await readPrintProductDraft(payload, 'admin', slug)).draft.revision, 2)
    })

    await t.test('conflicts prevent publishing a draft over a legacy detail edit', async () => {
      const draftState = await readPrintProductDraft(payload, 'admin', slug)
      const current = await payload.find({ collection: 'website-content', where: { pageKey: { equals: `print-detail-${slug}` }, sectionKey: { equals: 'hero' } }, limit: 1 })
      await payload.update({ collection: 'website-content', id: current.docs[0].id, data: { title: 'Changed by legacy CMS editor' } })
      const history = await payload.db.collections['print-product-versions'].find({ slug }).sort({ version: -1 }).lean()
      assert.equal(history[0].source, 'legacy-detail')
      assert.equal(history[0].snapshot._detailSections.hero.title, 'Changed by legacy CMS editor')
      await assert.rejects(() => publishPrintProductDraft(payload, 'admin', slug, draftState.draft.revision), { code: 'publish_conflict' })
      await assert.rejects(() => rollbackPrintProductVersion(payload, 'admin', slug, originalVersion.version, draftState.published), { code: 'publish_conflict' })
      const discard = await payload.db.collections['print-product-drafts'].deleteOne({ draftKey: `admin:${slug}`, revision: draftState.draft.revision })
      assert.equal(discard.deletedCount, 1)
    })

    await t.test('failed publication is atomic; publishing and rollback restore all detail data', async () => {
      const currentState = await readPrintProductDraft(payload, 'admin', slug)
      const fresh = currentState.published
      const candidate = changedSnapshot(fresh, String(mediaA.id), String(mediaB.id))
      const draft = await savePrintProductDraft(payload, 'admin', slug, candidate, currentState.draft?.revision ?? null, fresh)
      const versions = payload.db.collections['print-product-versions']
      const versionCountBeforeFailure = await versions.countDocuments({ slug })
      const create = versions.create
      versions.create = async function (docs, options) {
        if (docs?.[0]?.source === 'published') throw new Error('injected final version failure')
        return create.call(this, docs, options)
      }
      try {
        await assert.rejects(() => publishPrintProductDraft(payload, 'admin', slug, draft.revision), /injected final version failure/)
      } finally {
        versions.create = create
      }
      const afterFailure = await readPrintProductDraft(payload, 'admin', slug)
      assert.deepEqual(afterFailure.published, fresh)
      assert.equal(afterFailure.draft.revision, draft.revision)
      assert.equal(afterFailure.versions[0].snapshot.label, fresh.label)
      assert.equal(await versions.countDocuments({ slug }), versionCountBeforeFailure)

      const initialSnapshot = afterFailure.versions.find((entry) => entry.version === originalVersion.version).snapshot
      const published = await publishPrintProductDraft(payload, 'admin', slug, draft.revision)
      assert.equal(published.label, 'Draft product title')
      assert.equal(published.image, String(mediaB.id))
      assert.equal(published._detailSections.hero.title, 'Draft hero')
      assert.equal(published._detailSections.gallery.items[0].image, String(mediaB.id))
      assert.equal(published._detailSections.pricing.items[0].text, '{"noFrame":240,"frame":340}')
      assert.equal(published._detailSections.pricing.printPricing.digitalDownloadUsd, 8)
      assert.equal(published._detailSections.pricing.printPricing.sizes[0].frame, 340)
      assert.equal(published._detailSections['order-process'].items[0].text, 'Confirm proof')
      assert.equal(published._detailSections.faq.items[0].text, 'Draft answer')
      assert.equal(published._detailSections.seo.seoTitle, 'Draft SEO title')
      assert.equal(published._detailSections.hero.status, fresh._detailSections.hero.status)

      const restored = await rollbackPrintProductVersion(payload, 'admin', slug, originalVersion.version, published)
      assert.equal(restored.label, initialSnapshot.label)
      assert.equal(restored.image, initialSnapshot.image)
      for (const key of PRINT_SECTION_KEYS) {
        assert.deepEqual(contentOnly(restored._detailSections[key]), contentOnly(initialSnapshot._detailSections[key]), `rollback section ${key}`)
      }
      const afterRollback = await readPrintProductDraft(payload, 'admin', slug)
      assert.equal(afterRollback.versions[0].source, 'rollback')
      assert.equal(afterRollback.versions[0].snapshot.label, 'Aries Original')
      assert.equal(afterRollback.versions[0].actorId, 'admin')
      await assert.rejects(() => payload.update({ collection: 'print-product-versions', id: afterRollback.versions[0].id, data: { source: 'observed' } }))
    })

    await t.test('legacy catalog writes create full snapshots; destructive legacy edits are blocked', async () => {
      const before = await readPrintProductDraft(payload, 'admin', slug)
      const catalogDoc = await payload.findByID({ collection: 'website-content', id: catalog.id, depth: 0 })
      const catalogItems = catalogDoc.items.map((item) => String(item.linkHref) === `/print/${slug}` ? { ...item, label: 'Legacy catalog title' } : item)
      await payload.update({ collection: 'website-content', id: catalog.id, data: { items: catalogItems } })
      let history = await payload.db.collections['print-product-versions'].find({ slug }).sort({ version: -1 }).lean()
      assert.equal(history[0].source, 'legacy-catalog')
      assert.equal(history[0].snapshot.label, 'Legacy catalog title')
      assert.equal(history[0].snapshot._detailSections.gallery.items[0].label, before.published._detailSections.gallery.items[0].label)

      await payload.update({ collection: 'website-content', id: catalog.id, data: { title: 'Print catalog heading update' } })
      const ganeshaHistory = await payload.db.collections['print-product-versions'].find({ slug: otherSlug }).sort({ version: -1 }).lean()
      assert.equal(ganeshaHistory[0].source, 'legacy-catalog')
      assert.equal(ganeshaHistory[0].snapshot.label, 'Ganesha Original')

      const updatedCatalog = await payload.findByID({ collection: 'website-content', id: catalog.id, depth: 0 })
      await assert.rejects(() => payload.update({
        collection: 'website-content',
        id: catalog.id,
        data: { items: updatedCatalog.items.filter((item) => item.linkHref !== `/print/${slug}`) },
      }), /Existing Print Store products cannot be removed/)
      await assert.rejects(() => payload.delete({ collection: 'website-content', id: catalog.id }), /catalog record cannot be deleted/)
      const unpublish = await payload.findByID({ collection: 'website-content', id: catalog.id, depth: 0 })
      await assert.rejects(() => payload.update({ collection: 'website-content', id: catalog.id, data: { status: 'draft' } }), /cannot be unpublished/)
      history = await payload.db.collections['print-product-versions'].find({ slug }).sort({ version: -1 }).lean()
      assert.equal(history[0].source, 'legacy-catalog')
      assert.equal((await payload.findByID({ collection: 'website-content', id: catalog.id, depth: 0 })).status, 'published')
      assert.equal((await payload.findByID({ collection: 'website-content', id: catalog.id, depth: 0 })).items.length, unpublish.items.length)

      assert.equal(await payload.db.collections['print-catalog-history'].countDocuments({}), 1)
    })

    await t.test('legacy detail deletion is versioned and full rollback restores its relationships', async () => {
      const before = await readPrintProductDraft(payload, 'admin', slug)
      const versionToRestore = before.versions[0].version
      const galleryId = before.published._detailSections.gallery._id
      const gallery = await payload.find({ collection: 'website-content', where: { pageKey: { equals: `print-detail-${slug}` }, sectionKey: { equals: 'gallery' } }, limit: 1 })
      await payload.delete({ collection: 'website-content', id: gallery.docs[0].id })
      const afterDelete = await readPrintProductDraft(payload, 'admin', slug)
      assert.equal(afterDelete.published._detailSections.gallery, null)
      assert.equal(afterDelete.versions[0].source, 'legacy-detail')
      assert.equal(afterDelete.versions[0].snapshot._detailSections.gallery, null)

      const restored = await rollbackPrintProductVersion(payload, 'admin', slug, versionToRestore, afterDelete.published)
      assert.equal(String(restored._detailSections.gallery._id), String(galleryId))
      assert.equal(restored._detailSections.gallery.items[0].image, before.published._detailSections.gallery.items[0].image)
      assert.equal(restored._detailSections.gallery.items[0].label, before.published._detailSections.gallery.items[0].label)
    })

    await t.test('transaction requirement and immutable history reject unsafe write paths', async () => {
      const doc = await payload.findByID({ collection: 'website-content', id: catalog.id, depth: 0 })
      await assert.rejects(() => payload.update({
        collection: 'website-content',
        id: catalog.id,
        disableTransaction: true,
        data: { ...doc, items: doc.items },
      }), /Print product edits require a database transaction/)
      const history = await payload.find({ collection: 'print-product-versions', where: { slug: { equals: slug } }, limit: 100 })
      assert.ok(history.docs.every((entry) => entry.snapshot?._detailSections && PRINT_SECTION_KEYS.every((key) => Object.hasOwn(entry.snapshot._detailSections, key))))
      assert.equal(await payload.db.collections['print-catalog-history'].countDocuments({}), 1)
    })
  } finally {
    if (payload) {
      await payload.destroy()
      await new Promise((resolve) => setTimeout(resolve, 150))
    }
    await mongo.stop()
  }
})

const PRINT_SECTION_KEYS = ['hero', 'product-catalog', 'gallery', 'pricing', 'order-process', 'faq', 'cta', 'seo']

function contentOnly(section) {
  if (!section) return null
  const result = structuredClone(section)
  for (const field of ['_id', 'id', 'createdAt', 'updatedAt', '__v', 'contentVersion', 'publishedAt']) delete result[field]
  return result
}
