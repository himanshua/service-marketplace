import test from 'node:test'
import assert from 'node:assert/strict'
import { printDraftChanges, printDraftValues, printDraftSectionValue } from '../lib/printProductDraftEditor.js'
import { resolvePrintProductPricing } from '../lib/printProductPricing.js'

test('draft snapshots retain every catalog and product detail field', () => {
  const base = {
    id: 'catalog-id',
    label: 'Original',
    text: 'Description',
    image: { id: 'a'.repeat(24) },
    linkHref: '/print/example',
    sortOrder: 3,
    _detailSections: {
      hero: { siteKey: 'print', pageKey: 'print-detail-example', sectionKey: 'hero', status: 'published', title: 'Hero', richContent: { root: {} } },
      gallery: { siteKey: 'print', pageKey: 'print-detail-example', sectionKey: 'gallery', items: [{ label: 'First', image: { id: 'b'.repeat(24) } }] },
      pricing: { siteKey: 'print', pageKey: 'print-detail-example', sectionKey: 'pricing', title: 'Price copy', subtitle: 'USD', items: [{ label: 'A4', text: '{"price":20}' }] },
      'order-process': { siteKey: 'print', pageKey: 'print-detail-example', sectionKey: 'order-process', items: [{ label: 'Step', text: 'Pay' }] },
      faq: null,
      cta: null,
      seo: null,
      'product-catalog': null,
    },
  }
  const values = printDraftValues(base)
  assert.equal(values.image, 'a'.repeat(24))
  assert.equal(values._detailSections.gallery.items[0].image, 'b'.repeat(24))
  values.label = 'Draft title'
  values._detailSections.gallery.items[0].label = 'Changed gallery'
  values._detailSections.pricing.items[0].text = '{"price":30}'
  values._detailSections['order-process'].items[0].text = 'Confirm'
  assert.deepEqual(printDraftChanges(base, values), values)
  assert.equal(base._detailSections.gallery.items[0].label, 'First')
})

test('opening a saved draft reopens the full snapshot without changing protected identity', () => {
  const base = {
    id: 'catalog-id',
    label: 'Original',
    text: 'Description',
    image: null,
    linkHref: '/print/example',
    sortOrder: 0,
    _detailSections: { hero: null, gallery: null, pricing: null, 'order-process': null, faq: null, cta: null, seo: null, 'product-catalog': null },
  }
  const draft = structuredClone(base)
  draft.label = 'Private title'
  draft.image = 'c'.repeat(24)
  draft._detailSections.gallery = {
    siteKey: 'print', pageKey: 'print-detail-example', sectionKey: 'gallery',
    items: [{ label: 'Gallery item', image: 'd'.repeat(24) }],
  }
  const reopened = printDraftValues(base, draft)
  assert.equal(reopened.label, 'Private title')
  assert.equal(reopened.image, 'c'.repeat(24))
  assert.equal(reopened._detailSections.gallery.items[0].image, 'd'.repeat(24))
  assert.equal(reopened.linkHref, '/print/example')
})

test('new sections are initialized with the correct CMS identity', () => {
  const section = printDraftSectionValue(null, 'title', 'Price details', { siteKey: 'print', pageKey: 'print-detail-example' }, 'pricing')
  assert.deepEqual(section, {
    siteKey: 'print',
    pageKey: 'print-detail-example',
    sectionKey: 'pricing',
    title: 'Price details',
  })

  test('product-specific CMS prices override defaults while absent prices preserve checkout defaults', () => {
    const defaults = resolvePrintProductPricing()
    assert.equal(defaults.digitalDownloadUsd, 5)
    assert.equal(defaults.minimumPrintUsd, 6)
    assert.equal(defaults.sizes[0].id, 'a5')
    const custom = resolvePrintProductPricing({
      digitalDownloadUsd: 8,
      minimumPrintUsd: 9,
      usdToInrRate: 90,
      sizes: [{ id: 'custom', label: 'Custom size', noFrame: 300, frame: 450 }],
      paperTypes: [{ id: 'premium', label: 'Premium paper', add: 25 }],
    })
    assert.equal(custom.digitalDownloadUsd, 8)
    assert.equal(custom.minimumPrintUsd, 9)
    assert.equal(custom.usdToInrRate, 90)
    assert.deepEqual(custom.sizes, [{ id: 'custom', label: 'Custom size', noFrame: 300, frame: 450 }])
    assert.deepEqual(custom.paperTypes, [{ id: 'premium', label: 'Premium paper', add: 25 }])
    assert.equal(resolvePrintProductPricing({ sizes: [{ id: 'bad', label: 'bad', frame: 3 }] }).sizes[0].id, 'a5')
  })
})
