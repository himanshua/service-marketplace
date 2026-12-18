import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { resolveCmsPrintCatalog, resolvePrintDetailImage } from '../lib/websiteContent.js'

test('protected previews use each saved catalog relationship, with the editor cache key', () => {
  const products = [
    { slug: 'ganesha-blessing-print', name: 'Ganesha Blessing Print', image: '/images/Ganesha1.JPG' },
    { slug: 'other-print', name: 'Other Print', image: '/images/other.jpg' },
  ]
  const catalog = { items: [
    { linkHref: '/print/other-print', image: { id: 'other', url: 'https://cms.aheadterra.com/api/public-media/file/other.png', mimeType: 'image/png' } },
    { linkHref: '/print/ganesha-blessing-print', image: { id: 'ganesha', updatedAt: '2026-12-16T21:20:13.164Z', url: 'https://example.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png', mimeType: 'image/png' } },
  ] }
  const [ganesha, other] = resolveCmsPrintCatalog(products, catalog)
  assert.equal(ganesha.cmsMediaImageUrl, 'https://media.aheadterra.com/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png?_cms=2026-12-16T21%3A20%3A13.164Z')
  assert.equal(other.cmsMediaImageUrl, 'https://media.aheadterra.com/aheadterra/media/public/other.png?_cms=other')
  const gallery = { image: { url: '/api/public-media/file/stale.png', mimeType: 'image/png' } }
  const hero = { image: { url: '/api/public-media/file/legacy.png', mimeType: 'image/png' } }
  assert.equal(resolvePrintDetailImage({ catalogImageUrl: ganesha.cmsMediaImageUrl, gallery, fallbackImage: products[0].image }), ganesha.cmsMediaImageUrl)
  assert.equal(resolvePrintDetailImage({ catalogImageUrl: other.cmsMediaImageUrl, gallery, hero, fallbackImage: products[1].image }), other.cmsMediaImageUrl)
  assert.equal(resolvePrintDetailImage({ catalogImageUrl: ganesha.cmsMediaImageUrl, hero, preserveLegacyHero: true }), 'https://cms.aheadterra.com/api/public-media/file/legacy.png')
})

test('custom uploads and detail images remain available when appropriate', () => {
  const product = { slug: 'missing', image: '/images/fallback.jpg' }
  const catalogImageUrl = resolveCmsPrintCatalog([product], null)[0].cmsMediaImageUrl
  const gallery = { image: { url: '/api/public-media/file/gallery.png', mimeType: 'image/png' } }
  const hero = { image: { url: '/api/public-media/file/hero.png', mimeType: 'image/png' } }
  assert.equal(catalogImageUrl, '')
  assert.equal(resolvePrintDetailImage({ catalogImageUrl, gallery, hero, fallbackImage: product.image }), 'https://cms.aheadterra.com/api/public-media/file/hero.png')
  assert.equal(resolvePrintDetailImage({ catalogImageUrl, hero, fallbackImage: product.image }), 'https://cms.aheadterra.com/api/public-media/file/hero.png')
  assert.equal(resolvePrintDetailImage({ customImageUrl: 'blob:custom', catalogImageUrl: 'https://media.aheadterra.com/saved.png', gallery, fallbackImage: product.image }), 'blob:custom')
  assert.equal(resolvePrintDetailImage({ catalogImageUrl, fallbackImage: product.image }), product.image)
})

test('protected preview and store load fresh published catalog data', () => {
  const page = fs.readFileSync(new URL('../app/print/[slug]/page.js', import.meta.url), 'utf8')
  const store = fs.readFileSync(new URL('../app/print/page.js', import.meta.url), 'utf8')
  const client = fs.readFileSync(new URL('../app/print/PrintProductDetailClient.jsx', import.meta.url), 'utf8')
  assert.match(page, /export const dynamic = "force-dynamic"/)
  assert.match(page, /pageKey: 'print-store', sectionKey: 'product-catalog', revalidate: 0/)
  assert.match(store, /pageKey: "print-store", sectionKey: "product-catalog", revalidate: 0/)
  assert.match(client, /crossOrigin="anonymous" src=\{activeImageUrl\}/)
})
