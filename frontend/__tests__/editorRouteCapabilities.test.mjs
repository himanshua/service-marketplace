import test from 'node:test'
import assert from 'node:assert/strict'
import { GENERIC_VISUAL_SECTION, getPageEditingCapability, isGenericVisualSection, resolveEditingIdentity, withGenericVisualSections } from '../lib/pageEditingRegistry.js'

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
