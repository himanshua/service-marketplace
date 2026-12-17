import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { resolveCmsPrintCatalog } from '../lib/websiteContent.js'

test('product detail uses the matching store catalog image without overriding detail media', () => {
  const product = { slug: 'ganesha-blessing-print', name: 'Ganesha Blessing Print', image: '/images/Ganesha1.JPG' }
  const catalog = { items: [
    { linkHref: '/print/another', image: { url: 'https://cms.aheadterra.com/api/public-media/file/other.png', mimeType: 'image/png' } },
    { linkHref: '/print/ganesha-blessing-print', image: { url: 'https://cms.aheadterra.com/api/public-media/file/ganesha.png', mimeType: 'image/png' } },
  ] }
  assert.equal(resolveCmsPrintCatalog([product], catalog)[0].cmsImageUrl, 'https://cms.aheadterra.com/api/public-media/file/ganesha.png')
  assert.equal(resolveCmsPrintCatalog([product], null)[0].cmsImageUrl, product.image)

  const page = fs.readFileSync(new URL('../app/print/[slug]/page.js', import.meta.url), 'utf8')
  const client = fs.readFileSync(new URL('../app/print/PrintProductDetailClient.jsx', import.meta.url), 'utf8')
  assert.match(page, /pageKey: 'print-store', sectionKey: 'product-catalog'/)
  assert.match(page, /resolveCmsPrintCatalog\(\[product\], storeCatalog\)/)
  assert.match(client, /getWebsiteContentImage\(detailGalleryMedia, ""\)[\s\S]*getWebsiteContentImage\(detailHeroMedia, ""\)[\s\S]*\|\| catalogImageUrl[\s\S]*\|\| product\.image/)
  assert.match(client, /crossOrigin="anonymous" src=\{activeImageUrl\}/)
})
