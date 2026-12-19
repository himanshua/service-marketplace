import test from 'node:test'
import assert from 'node:assert/strict'
import { getSourceModeContract, SOURCE_MODE_CONTRACTS } from '../lib/sourceModeContracts.js'

test('source contracts enable only explicitly approved Wave 0 and Wave 1 identities', () => {
  assert.equal(getSourceModeContract({
    siteKey: 'aheadterra',
    pageKey: 'realtor-templates',
    pathname: '/realtor-templates',
    sectionKey: 'page-visual-1',
  })?.contractKey, 'realtor-templates-generic-v1')
  assert.equal(getSourceModeContract({
    siteKey: 'aheadterra',
    pageKey: 'services',
    pathname: '/services',
    sectionKey: 'page-visual-1',
  })?.contractKey, 'services-generic-v1')
  assert.equal(getSourceModeContract({
    siteKey: 'security',
    pageKey: 'privacy',
    pathname: '/privacy',
    sectionKey: 'page-visual-2',
  })?.requiresReview, true)
  assert.equal(getSourceModeContract({
    siteKey: 'aheadterra',
    pageKey: 'furniture-services',
    pathname: '/furniture-services',
    sectionKey: 'hero',
  }), null)
  assert.equal(getSourceModeContract({
    siteKey: 'travel',
    pageKey: 'destinations-india-varanasi',
    pathname: '/destinations/india/varanasi',
    sectionKey: 'page-visual-1',
  })?.contractKey, 'travel-destination-generic-v1')
  assert.equal(getSourceModeContract({
    siteKey: 'print',
    pageKey: 'print-store',
    pathname: '/print',
    sectionKey: 'page-visual-1',
  }), null)
})

test('Wave 1 contracts contain the approved routes plus realtor templates', () => {
  const waveOne = SOURCE_MODE_CONTRACTS.filter((contract) =>
    contract.enabled !== false
    && contract.sourceKind !== 'named-hero'
    && contract.contractKey !== 'services-generic-v1'
    && !contract.pageKeyPattern
  )
  assert.equal(waveOne.length, 11)
  assert.deepEqual(
    waveOne.map((contract) => contract.pathname).sort(),
    [
      '/',
      '/business-compliance',
      '/cancellation-policy',
      '/diwali-backlit-acrylic',
      '/furniture-services',
      '/privacy',
      '/realtor-templates',
      '/refund-policy',
      '/service-disclaimer',
      '/standards',
      '/terms',
    ].sort(),
  )
  const destinationContract = getSourceModeContract({
    siteKey: 'travel',
    pageKey: 'destinations-nepal-nagarkot',
    pathname: '/destinations/nepal/nagarkot',
    sectionKey: 'page-visual-2',
  })
  assert.equal(destinationContract.contractKey, 'travel-destination-generic-v1')
  for (const identity of [
    { siteKey: 'aheadterra', pageKey: 'bphs-chapter1', pathname: '/bphs-chapter1' },
    { siteKey: 'astro', pageKey: 'online-astrology-consultation', pathname: '/online-astrology-consultation' },
    { siteKey: 'travel', pageKey: 'hotels', pathname: '/hotels' },
    { siteKey: 'dev', pageKey: 'dev-home', pathname: '/' },
    { siteKey: 'tax', pageKey: 'tax-home', pathname: '/' },
    { siteKey: 'security', pageKey: 'additional-policy', pathname: '/additional-policy' },
  ]) {
    assert.ok(getSourceModeContract({ ...identity, sectionKey: 'page-visual-1' })?.contractKey.endsWith('-generic-v1'))
  }
  assert.equal(getSourceModeContract({
    siteKey: 'aheadterra',
    pageKey: 'blog-first-post',
    pathname: '/blog/first-post',
    sectionKey: 'page-visual-1',
  }), null)
})

test('the approved Realty and AheadTerra named hero contracts are enabled', () => {
  for (const [siteKey, pageKey] of [
    ['aheadterra', 'homepage'],
    ['travel', 'travel-home'],
    ['astro', 'astro-home'],
    ['dev', 'dev-home'],
    ['realty', 'realty-home'],
    ['tax', 'tax-home'],
  ]) {
    const identity = { siteKey, pageKey, pathname: '/', sectionKey: 'hero' }
    const definition = SOURCE_MODE_CONTRACTS.find((contract) =>
      contract.siteKey === siteKey && contract.pageKey === pageKey && contract.sectionKey === 'hero'
    )
    const expectedEnabled = true
    assert.equal(definition.enabled, expectedEnabled)
    assert.equal(definition.sourceKind, 'named-hero')
    assert.equal(Boolean(getSourceModeContract(identity)), expectedEnabled)
  }
})

test('Realty submenu owns a separate enabled named hero contract', () => {
  const identity = {
    siteKey: 'realty',
    pageKey: 'real-estate',
    pathname: '/real-estate',
    sectionKey: 'hero',
  }
  const contract = getSourceModeContract(identity)
  assert.equal(contract.contractKey, 'realty-page-hero-foundation-v1')
  assert.equal(contract.sourceKind, 'named-hero')
  assert.equal(contract.enabled, true)
  assert.equal(getSourceModeContract({ ...identity, pathname: '/' }), null)
})

test('named hero stable binding keys are unique within each contract', () => {
  for (const contract of SOURCE_MODE_CONTRACTS.filter((entry) => entry.sourceKind === 'named-hero')) {
    const keys = contract.nodes.map((node) => node.bindingKey)
    assert.equal(new Set(keys).size, keys.length, contract.contractKey)
    assert.equal(keys.every((key) => key.startsWith('named-hero:')), true, contract.contractKey)
  }
})
