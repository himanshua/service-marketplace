import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { codeScopeConfiguration, codeScopeIdentity, effectiveCodeConfiguration } from '../lib/codeScopes.js'

test('scope identities are stable and global cannot inherit a property site', () => {
  const identity = { siteKey: 'realty', pageKey: 'real-estate', sectionKey: 'hero' }
  assert.deepEqual(codeScopeIdentity(identity, 'global'), { siteKey: 'aheadterra', pageKey: 'global-code', sectionKey: 'global' })
  assert.deepEqual(codeScopeIdentity(identity, 'site'), { siteKey: 'realty', pageKey: 'site-code', sectionKey: 'main' })
  assert.deepEqual(codeScopeIdentity(identity, 'page'), { siteKey: 'realty', pageKey: 'real-estate', sectionKey: 'code-page' })
  assert.deepEqual(codeScopeIdentity(identity, 'component', 'hero'), { siteKey: 'realty', pageKey: 'real-estate', sectionKey: 'code-component-hero' })
  assert.equal(codeScopeIdentity(identity, 'component', 'unsafe'), null)
})

test('inheritance concatenates CSS and uses nearest overrides for non-CSS formats', () => {
  const identity = { siteKey: 'realty', pageKey: 'real-estate' }
  const global = codeScopeConfiguration(identity, 'global', '', { css: 'global css', javascript: 'global js', react: '', html: 'global html' })
  const site = codeScopeConfiguration(identity, 'site', '', { css: 'site css', javascript: '', react: 'site jsx', html: '' })
  const page = { ...codeScopeConfiguration(identity, 'page', '', { css: 'page css', javascript: 'page js', react: '', html: '' }), override: true }
  const effective = effectiveCodeConfiguration({ global, site, page, component: null })
  assert.equal(effective.css, 'global css\n\nsite css\n\npage css')
  assert.equal(effective.javascript, 'page js')
  assert.equal(effective.react, 'site jsx')
  assert.equal(effective.html, 'global html')
  assert.deepEqual(effective.inheritedFrom, ['global', 'site', 'page'])
})

test('advanced drawer embeds scope management without creating a second editor surface', () => {
  const component = fs.readFileSync(new URL('../app/components/UniversalInlineEditor.jsx', import.meta.url), 'utf8')
  const manager = fs.readFileSync(new URL('../app/components/CodeScopeManager.jsx', import.meta.url), 'utf8')
  assert.match(component, /CodeScopeManager/)
  assert.match(manager, /Centralized scope management/)
  assert.match(manager, /Save Private Scope Draft/)
  assert.match(manager, /Publish Scope Configuration/)
  assert.match(manager, /Remove Override/)
  assert.match(manager, /scope === "component" \? componentKey : selectedIdentity\?\.sectionKey/)
})
