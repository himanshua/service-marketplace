import test from 'node:test'
import assert from 'node:assert/strict'
import { getPrintDetailEditorDefaults } from '../lib/printDetailEditor.js'
import { resolvePrintDetailImage } from '../lib/websiteContent.js'
import { products } from '../app/print/printData.js'

test('all product detail editors start with the matching catalog content and image', () => {
  const catalog = { items: products.map((product) => ({
    linkHref: `/print/${product.slug}`,
    label: `CMS ${product.name}`,
    text: `CMS ${product.description}`,
    image: { id: product.slug, mimeType: 'image/png', url: `https://media.aheadterra.com/aheadterra/media/public/${product.slug}.png` },
  })) }

  for (const product of products) {
    const defaults = getPrintDetailEditorDefaults(product, catalog, null, null)
    assert.equal(defaults.title, `CMS ${product.name}`)
    assert.equal(defaults.subtitle, `CMS ${product.description}`)
    assert.equal(defaults.imageUrl, `https://media.aheadterra.com/aheadterra/media/public/${product.slug}.png?_cms=${product.slug}`)
  }
})

test('detail overrides and product fallbacks match the public detail page', () => {
  const product = products[0]
  const catalog = { items: [{ linkHref: `/print/${product.slug}`, label: 'Catalog title', text: 'Catalog description' }] }
  const image = { id: 'hero-image', mimeType: 'image/png', url: 'https://media.aheadterra.com/aheadterra/media/public/hero.png' }
  const hero = { title: 'Saved detail title', subtitle: 'Saved detail description', image }
  const defaults = getPrintDetailEditorDefaults(product, catalog, hero, null)
  assert.equal(defaults.title, hero.title)
  assert.equal(defaults.subtitle, hero.subtitle)
  assert.equal(defaults.imageUrl, resolvePrintDetailImage({ hero, fallbackImage: product.image }))
  assert.equal(getPrintDetailEditorDefaults(product, catalog, null, null).imageUrl, product.image)
})

test('the catalog image takes precedence without changing either relationship', () => {
  const product = products[0]
  const catalogImage = { id: 'catalog-image', mimeType: 'image/png', url: 'https://media.aheadterra.com/aheadterra/media/public/catalog.png' }
  const detailImage = { id: 'detail-image', mimeType: 'image/png', url: 'https://media.aheadterra.com/aheadterra/media/public/detail.png' }
  const catalog = { items: [{ linkHref: `/print/${product.slug}`, image: catalogImage }] }
  const defaults = getPrintDetailEditorDefaults(product, catalog, { image: detailImage }, null)
  assert.equal(defaults.imageUrl, `${catalogImage.url}?_cms=catalog-image`)
  assert.equal(catalog.items[0].image, catalogImage)
})
