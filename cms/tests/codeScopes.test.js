import test from 'node:test'
import assert from 'node:assert/strict'
import { canonicalizeCodeConfiguration } from '../lib/codeScopes.js'

test('global, site, page and component scopes use explicit identities', () => {
  const identities = [
    [{ siteKey: 'aheadterra', pageKey: 'global-code', sectionKey: 'global' }, 'global'],
    [{ siteKey: 'realty', pageKey: 'site-code', sectionKey: 'main' }, 'site'],
    [{ siteKey: 'realty', pageKey: 'real-estate', sectionKey: 'code-page' }, 'page'],
    [{ siteKey: 'realty', pageKey: 'real-estate', sectionKey: 'code-component-hero' }, 'component'],
  ]
  for (const [identity, scope] of identities) {
    const componentKey = scope === 'component' ? 'hero' : undefined
    const result = canonicalizeCodeConfiguration({
      scope,
      ...identity,
      componentKey,
      override: true,
      drafts: { version: 1, css: `[data-cms-scope="code-${scope}-${componentKey || identity.sectionKey}"] h2 { color: #111; }`, javascript: '', react: '', html: '<h2>Draft</h2>' },
    }, identity)
    assert.equal(result.scope, scope)
    assert.equal(result.enabled, false)
    assert.equal(result.override, true)
  }
})

test('scope configs reject cross-site identity and unsafe component references', () => {
  const identity = { siteKey: 'realty', pageKey: 'real-estate', sectionKey: 'code-component-unknown' }
  assert.throws(() => canonicalizeCodeConfiguration({
    scope: 'component', ...identity, componentKey: 'unknown', override: true,
    drafts: { version: 1, css: '', javascript: '', react: '', html: '' },
  }, identity), /approved component/)
  const siteIdentity = { siteKey: 'realty', pageKey: 'site-code', sectionKey: 'main' }
  assert.throws(() => canonicalizeCodeConfiguration({
    scope: 'site', ...siteIdentity, siteKey: 'travel', override: true,
    drafts: { version: 1, css: '', javascript: '', react: '', html: '' },
  }, siteIdentity), /does not match/)
})
