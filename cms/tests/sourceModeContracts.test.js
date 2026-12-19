import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveSourceModeContract, resolveSourceModeContractDefinition } from '../lib/sourceModeContracts.js'
import { canonicalizeSourceOverlay } from '../lib/sourceOverlay.js'

const expected = [
  { bindingKey: 'policy-title', tag: 'h1' },
]

test('CMS source contracts are authoritative and section-scoped', () => {
  assert.equal(resolveSourceModeContract({
    siteKey: 'aheadterra',
    pageKey: 'realtor-templates',
    sectionKey: 'page-visual-1',
  })?.contractKey, 'realtor-templates-generic-v1')
  for (const [siteKey, pageKey] of [
    ['aheadterra', 'bphs-chapter1'],
    ['astro', 'online-astrology-consultation'],
    ['travel', 'hotels'],
    ['dev', 'dev-home'],
    ['tax', 'tax-home'],
    ['security', 'additional-policy'],
  ]) {
    assert.ok(resolveSourceModeContract({
      siteKey,
      pageKey,
      sectionKey: 'page-visual-1',
    })?.contractKey.endsWith('-generic-v1'))
  }
  assert.equal(resolveSourceModeContract({
    siteKey: 'aheadterra',
    pageKey: 'blog-first-post',
    sectionKey: 'page-visual-1',
  }), null)
  assert.equal(resolveSourceModeContract({
    siteKey: 'security',
    pageKey: 'privacy',
    sectionKey: 'page-visual-1',
  })?.contractKey, 'privacy-policy-v1')
  assert.equal(resolveSourceModeContract({
    siteKey: 'security',
    pageKey: 'privacy',
    sectionKey: 'hero',
  }), null)
  assert.equal(resolveSourceModeContract({
    siteKey: 'travel',
    pageKey: 'destinations-india-varanasi',
    sectionKey: 'page-visual-1',
  })?.contractKey, 'travel-destination-generic-v1')
  assert.equal(resolveSourceModeContract({
    siteKey: 'print',
    pageKey: 'print-store',
    sectionKey: 'page-visual-1',
  }), null)
})

test('new contracts reject missing or cross-page contract keys', () => {
  const contract = resolveSourceModeContract({
    siteKey: 'security',
    pageKey: 'privacy',
    sectionKey: 'page-visual-1',
  })
  const overlay = {
    version: 1,
    contractKey: contract.contractKey,
    scope: 'page-visual-1',
    reviewAcknowledged: true,
    ast: [{ bindingKey: 'policy-title', tag: 'h1', text: 'Policy title', href: '', mediaId: '', alt: '', css: {} }],
  }
  assert.equal(canonicalizeSourceOverlay(overlay, expected, contract).contractKey, contract.contractKey)
  assert.throws(
    () => canonicalizeSourceOverlay({ ...overlay, contractKey: '' }, expected, contract),
    /contract key is required/,
  )
  assert.throws(
    () => canonicalizeSourceOverlay({ ...overlay, contractKey: 'terms-policy-v1' }, expected, contract),
    /contract key changed/,
  )
})

test('services contract preserves legacy version-one overlays without a contract key', () => {
  const contract = resolveSourceModeContract({
    siteKey: 'aheadterra',
    pageKey: 'services',
    sectionKey: 'page-visual-1',
  })
  const canonical = canonicalizeSourceOverlay({
    version: 1,
    scope: 'page-visual-1',
    ast: [{ bindingKey: 'policy-title', tag: 'h1', text: 'Services', href: '', mediaId: '', alt: '', css: {} }],
  }, expected, contract)
  assert.equal(canonical.contractKey, 'services-generic-v1')
})

test('approved Realty and AheadTerra named hero contracts are authorized and enabled', () => {
  for (const [siteKey, pageKey] of [
    ['aheadterra', 'homepage'],
    ['travel', 'travel-home'],
    ['astro', 'astro-home'],
    ['dev', 'dev-home'],
    ['realty', 'realty-home'],
    ['tax', 'tax-home'],
  ]) {
    const identity = { siteKey, pageKey, sectionKey: 'hero' }
    const definition = resolveSourceModeContractDefinition(identity)
    assert.equal(definition.sourceKind, 'named-hero')
    const expectedEnabled = true
    assert.equal(definition.enabled, expectedEnabled)
    assert.equal(Boolean(resolveSourceModeContract(identity)), expectedEnabled)
  }
  assert.equal(resolveSourceModeContract({
    siteKey: 'tax',
    pageKey: 'realty-home',
    sectionKey: 'hero',
  }), null)
  assert.equal(resolveSourceModeContract({
    siteKey: 'realty',
    pageKey: 'real-estate',
    sectionKey: 'hero',
  })?.contractKey, 'realty-page-hero-foundation-v1')
})

test('named hero permissions lock CTA destinations and responsive CSS', () => {
  const contract = resolveSourceModeContractDefinition({
    siteKey: 'tax',
    pageKey: 'tax-home',
    sectionKey: 'hero',
  })
  const expected = contract.nodes.map((node) => ({
    bindingKey: node.bindingKey,
    tag: node.tag,
    values: {
      text: node.kind === 'link' ? 'Locked action' : 'Tax heading',
      linkHref: node.lockedHref || '',
      imageSrc: '',
    },
  }))
  const overlay = {
    version: 1,
    contractKey: contract.contractKey,
    scope: 'hero',
    metadataReviewAcknowledged: true,
    ast: contract.nodes.map((node) => ({
      bindingKey: node.bindingKey,
      tag: node.tag,
      text: node.kind === 'link' ? 'Locked action' : 'Tax heading',
      href: node.lockedHref || '',
      mediaId: '',
      alt: '',
      css: {},
    })),
  }
  assert.equal(canonicalizeSourceOverlay(overlay, expected, contract).contractKey, contract.contractKey)
  const unsafeHref = structuredClone(overlay)
  unsafeHref.ast.find((node) => node.bindingKey.endsWith('secondary-link')).href = '/pay/alternative'
  assert.throws(() => canonicalizeSourceOverlay(unsafeHref, expected, contract), /destination is locked/)
  const unsafeCss = structuredClone(overlay)
  unsafeCss.ast[0].css = { width: '100%' }
  assert.throws(() => canonicalizeSourceOverlay(unsafeCss, expected, contract), /locked/)
})

test('local image permission remains read-only', () => {
  const contract = resolveSourceModeContractDefinition({
    siteKey: 'travel',
    pageKey: 'travel-home',
    sectionKey: 'hero',
  })
  const expected = contract.nodes.map((node) => ({
    bindingKey: node.bindingKey,
    tag: node.tag,
    values: { text: node.kind === 'image' ? 'Travel hero' : node.kind === 'link' ? 'Open' : 'Travel', linkHref: node.lockedHref || '', imageSrc: '/images/wiki/destinations/leh.jpg' },
  }))
  const overlay = {
    version: 1,
    contractKey: contract.contractKey,
    scope: 'hero',
    metadataReviewAcknowledged: true,
    ast: contract.nodes.map((node) => ({
      bindingKey: node.bindingKey,
      tag: node.tag,
      text: node.kind === 'link' ? 'Open' : 'Travel',
      href: node.lockedHref || '',
      mediaId: '',
      alt: node.kind === 'image' ? 'Travel hero' : '',
      css: {},
    })),
  }
  const changed = structuredClone(overlay)
  changed.ast.find((node) => node.tag === 'img').mediaId = '507f1f77bcf86cd799439011'
  assert.throws(() => canonicalizeSourceOverlay(changed, expected, contract), /Local image sources are read-only/)
})
