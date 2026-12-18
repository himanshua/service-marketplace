import test from 'node:test'
import assert from 'node:assert/strict'
import { products } from '../app/print/printData.js'
import { resolveCmsPrintCatalog } from '../lib/websiteContent.js'

test('all catalog cards keep their own saved text, image and product link', () => {
  const items = products.map((product) => ({
    label: `Saved ${product.name}`,
    text: `Saved ${product.slug}`,
    linkHref: `/print/${product.slug}`,
    image: {
      id: product.slug,
      mimeType: 'image/png',
      url: `https://media.aheadterra.com/aheadterra/media/public/${product.slug}.png`,
    },
  })).reverse()
  const cards = resolveCmsPrintCatalog(products, { items })
  assert.equal(cards.length, 19)
  for (const [index, product] of products.entries()) {
    assert.equal(cards[index].cmsName, `Saved ${product.name}`)
    assert.equal(cards[index].cmsDescription, `Saved ${product.slug}`)
    assert.equal(cards[index].cmsPreviewHref, `/print/${product.slug}`)
    assert.equal(cards[index].cmsMediaImageUrl, `https://media.aheadterra.com/aheadterra/media/public/${product.slug}.png?_cms=${product.slug}`)
  }
})
