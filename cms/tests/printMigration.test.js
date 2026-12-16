import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPrintMigrationPreview } from '../scripts/previewPrintMigration.mjs'

test('Print migration preview contains exactly six safe draft section records', () => {
  const preview = buildPrintMigrationPreview()
  assert.equal(preview.records.length, 6)

  const keys = preview.records.map((record) => `${record.siteKey}/${record.pageKey}/${record.sectionKey}`)
  assert.deepEqual(keys, [
    'print/print-store/hero',
    'print/print-store/featured-print',
    'print/print-store/product-catalog',
    'print/print-store/pricing',
    'print/print-store/order-process',
    'print/print-store/zodiac-rose-mapping',
  ])

  for (const record of preview.records) {
    assert.equal(record.status, 'draft')
    assert.equal(record.visible, true)
  }
})

test('Print migration preserves catalog and zodiac legacy content', () => {
  const preview = buildPrintMigrationPreview()
  const catalog = preview.records.find((record) => record.sectionKey === 'product-catalog')
  const zodiac = preview.records.find((record) => record.sectionKey === 'zodiac-rose-mapping')

  assert.ok(preview.productCount >= 19)
  assert.ok(catalog.items.some((item) => item.label === 'Ganesha Blessing Print'))
  assert.ok(catalog.items.some((item) => item.linkHref === '/print/ganesha-blessing-print'))
  assert.equal(preview.zodiacCount, 12)
  assert.ok(zodiac.items.some((item) => item.label === 'Mesh (Aries)' && item.text === 'Bright Red Rose'))

  const featured = preview.records.find((record) => record.sectionKey === 'featured-print')
  assert.equal(featured.title, 'Aapki Yaad Photo Frame Studio')
})

test('Print migration reports unsupported dynamic or relationship content', () => {
  const preview = buildPrintMigrationPreview()
  assert.ok(preview.unsupported.pricingDynamicValues.length)
  assert.ok(preview.unsupported.productImageRelationships.length)
  assert.ok(preview.unsupported.checkoutAndPayment.length)
})

test('Print migration authentication options never enter preview records', () => {
  const preview = buildPrintMigrationPreview()
  for (const record of preview.records) {
    assert.equal(Object.prototype.hasOwnProperty.call(record, 'CMS_ADMIN_TOKEN'), false)
    assert.equal(Object.prototype.hasOwnProperty.call(record, 'CMS_ADMIN_PASSWORD'), false)
  }
})
