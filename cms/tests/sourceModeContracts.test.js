import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveSourceModeContract } from '../lib/sourceModeContracts.js'
import { canonicalizeSourceOverlay } from '../lib/sourceOverlay.js'

const expected = [
  { bindingKey: 'policy-title', tag: 'h1' },
]

test('CMS source contracts are authoritative and section-scoped', () => {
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
  }), null)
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
