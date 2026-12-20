import test from 'node:test'
import assert from 'node:assert/strict'
import { GENERIC_VISUAL_SECTION, getPageEditingCapability, isGenericVisualSection, resolveEditingIdentity, withGenericVisualSections } from '../lib/pageEditingRegistry.js'
import { ALL_DESTINATIONS } from '../app/destinations/destinationData.js'

test('public AheadTerra pages use universal visual editing', () => {
  for (const pathname of ['/', '/printing-services', '/print', '/services', '/services/example', '/real-estate', '/realtor-templates', '/tax-consultant', '/furniture-services']) {
    assert.equal(getPageEditingCapability(resolveEditingIdentity('aheadterra.com', pathname)), 'universal')
  }
})

test('canonical main-domain aliases use the aheadterra CMS site identity', () => {
  for (const hostname of ['aheadterra.com', 'www.aheadterra.com', 'others.aheadterra.com']) {
    const identity = resolveEditingIdentity(hostname, '/services')
    assert.equal(identity.siteKey, 'aheadterra')
    assert.equal(identity.pageKey, 'services')
  }
})

test('Print details retain the dedicated product draft editor', () => {
  const identity = resolveEditingIdentity('aheadterra.com', '/print/ganesha-blessing-print')
  assert.equal(identity.siteKey, 'print')
  assert.equal(getPageEditingCapability(identity), 'print-product')
})

test('all supported property route families use the shared universal editor', () => {
  const pages = [
    ['aheadterra.com', '/', 'aheadterra', 'homepage'],
    ['aheadterra.com', '/services', 'aheadterra', 'services'],
    ['astro.aheadterra.com', '/', 'astro', 'astro-home'],
    ['astro.aheadterra.com', '/bphs-chapter-1-sloka-1', 'astro', 'bphs-chapter-1-sloka-1'],
    ['travel.aheadterra.com', '/', 'travel', 'travel-home'],
    ['travel.aheadterra.com', '/destinations', 'travel', 'destinations'],
    ['dev.aheadterra.com', '/', 'dev', 'dev-home'],
    ['tax.aheadterra.com', '/', 'tax', 'tax-home'],
    ['security.aheadterra.com', '/', 'security', 'security-home'],
    ['realty.aheadterra.com', '/', 'realty', 'realty-home'],
    ['realty.aheadterra.com', '/real-estate', 'realty', 'real-estate'],
  ]
  for (const [host, pathname, siteKey, pageKey] of pages) {
    const identity = resolveEditingIdentity(host, pathname)
    assert.equal(identity.siteKey, siteKey, `${host}${pathname} site`)
    assert.equal(identity.pageKey, pageKey, `${host}${pathname} page key`)
    assert.equal(getPageEditingCapability(identity), 'universal')
  }
})

test('all 237 Travel destinations are unique and use universal editor contracts', () => {
  assert.equal(ALL_DESTINATIONS.length, 237)
  assert.equal(new Set(ALL_DESTINATIONS.map((item) => `${item.country}:${item.slug}`)).size, 237)
  for (const item of ALL_DESTINATIONS) {
    const pathname = `/destinations/${item.country}/${item.slug}`
    const identity = resolveEditingIdentity('travel.aheadterra.com', pathname)
    assert.equal(identity.siteKey, 'travel')
    assert.equal(identity.pageKey, `destinations-${item.country}-${item.slug}`)
    assert.equal(getPageEditingCapability(identity), 'universal')
  }
})

test('administrative and transaction routes do not expose editing controls', () => {
  for (const pathname of ['/admin', '/login', '/signup', '/profile', '/pay/checkout', '/share/preview/token', '/services/example/edit']) {
    assert.equal(getPageEditingCapability(resolveEditingIdentity('aheadterra.com', pathname)), 'hidden')
  }
})

test('rendered content sections are appended without replacing existing registered sections', () => {
  const sections = withGenericVisualSections([['hero', 'Hero']], {
    [`${GENERIC_VISUAL_SECTION}-1`]: { items: [] },
    [`${GENERIC_VISUAL_SECTION}-2`]: { items: [] },
  })
  assert.deepEqual(sections, [[`${GENERIC_VISUAL_SECTION}-1`, 'Page content 1'], [`${GENERIC_VISUAL_SECTION}-2`, 'Page content 2'], ['hero', 'Hero']])
  assert.equal(isGenericVisualSection(`${GENERIC_VISUAL_SECTION}-2`), true)
  assert.equal(isGenericVisualSection('hero'), false)
})
