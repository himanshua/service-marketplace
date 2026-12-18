import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { getSourceModeContract, getSourceModeContractDefinition } from '../lib/sourceModeContracts.js'

test('Realty activation is limited to the canonical named hero identity', () => {
  const identity = {
    siteKey: 'realty',
    pageKey: 'realty-home',
    pathname: '/',
    sectionKey: 'hero',
  }
  const contract = getSourceModeContract(identity)
  assert.equal(contract.contractKey, 'realty-home-hero-foundation-v1')
  assert.equal(contract.sourceKind, 'named-hero')
  assert.equal(contract.enabled, true)
  assert.equal(getSourceModeContract({ ...identity, siteKey: 'tax' }), null)
  assert.equal(getSourceModeContract({ ...identity, pageKey: 'real-estate' }), null)
  assert.equal(getSourceModeContract({ ...identity, sectionKey: 'page-visual-1' }), null)
  assert.equal(getSourceModeContract({
    ...identity,
    pageKey: 'real-estate',
    pathname: '/real-estate',
  })?.contractKey, 'realty-page-hero-foundation-v1')
})

test('Realty contract exposes only approved hero leaves with locked actions', () => {
  const contract = getSourceModeContractDefinition({
    siteKey: 'realty',
    pageKey: 'realty-home',
    pathname: '/',
    sectionKey: 'hero',
  })
  assert.deepEqual(contract.nodes.map((node) => node.bindingKey), [
    'named-hero:title',
    'named-hero:subtitle',
    'named-hero:primary-link',
    'named-hero:secondary-link',
  ])
  assert.deepEqual(contract.nodes.map((node) => node.lockedHref).filter(Boolean), [
    'https://wa.me/919336254564',
    '/pay/checkout',
  ])
  assert.equal(contract.nodes.every((node) => node.kind !== 'image'), true)
  assert.equal(contract.nodes.filter((node) => node.kind === 'link').every((node) => node.editableHref === false), true)
})

test('Realty metadata, canonical and payment JSON-LD remain source-authored', () => {
  const source = fs.readFileSync(new URL('../app/real-estate/page.js', import.meta.url), 'utf8')
  assert.equal(source.includes('canonical: "/"'), true)
  assert.equal(source.includes('title: "Real Estate Website Demo | Terra Enterprises"'), true)
  assert.equal(source.includes('href="/pay/checkout"'), true)
  assert.equal(source.includes('Pay $11 Advance (PayPal)'), true)
  assert.equal(source.includes('UniversalShareBar'), true)
  assert.equal(source.includes('"@type": "ProfessionalService"'), true)
})
