import test from 'node:test'
import assert from 'node:assert/strict'
import { canonicalizeSourceOverlay } from '../lib/sourceOverlay.js'

const expected = [
  { bindingKey: 'hero-title', tag: 'h2' },
  { bindingKey: 'hero-link', tag: 'a' },
  { bindingKey: 'hero-image', tag: 'img' },
]

function valid() {
  return {
    version: 1,
    scope: 'page-visual-1',
    ast: [
      { bindingKey: 'hero-title', tag: 'h2', text: 'Heading', href: '', mediaId: '', alt: '', css: { color: '#0f172a' } },
      { bindingKey: 'hero-link', tag: 'a', text: 'Open', href: '/services', mediaId: '', alt: '', css: {} },
      { bindingKey: 'hero-image', tag: 'img', text: '', href: '', mediaId: '507f1f77bcf86cd799439011', alt: 'Hero', css: { 'max-width': '100%' } },
    ],
  }
}

test('source overlay canonicalizes valid AST and scoped CSS', () => {
  assert.deepEqual(canonicalizeSourceOverlay(valid(), expected), valid())
})

test('source overlay rejects executable tags, kind changes and unsafe links', () => {
  const script = valid()
  script.ast[0].tag = 'script'
  assert.throws(() => canonicalizeSourceOverlay(script, expected), /element type|invalid_source/i)
  const unsafe = valid()
  unsafe.ast[1].href = 'javascript:alert(1)'
  assert.throws(() => canonicalizeSourceOverlay(unsafe, expected), /link is not safe/i)
  const protocol = valid()
  protocol.ast[1].href = 'data:text/html,test'
  assert.throws(() => canonicalizeSourceOverlay(protocol, expected), /link is not safe/i)
})

test('source overlay rejects CSS escape and external-resource declarations', () => {
  for (const css of [
    { position: 'fixed' },
    { background: 'url(https://evil.example/image.png)' },
    { width: 'calc(100vw - 1px)' },
    { color: 'expression(alert(1))' },
  ]) {
    const proposal = valid()
    proposal.ast[0].css = css
    assert.throws(() => canonicalizeSourceOverlay(proposal, expected), /CSS/i)
  }
})

test('source overlay rejects added or removed nodes and invalid media IDs', () => {
  const added = valid()
  added.ast.push({ bindingKey: 'extra', tag: 'p', text: 'Extra', href: '', mediaId: '', alt: '', css: {} })
  assert.throws(() => canonicalizeSourceOverlay(added, expected), /unknown|cannot be added/i)
  const removed = valid()
  removed.ast.pop()
  assert.throws(() => canonicalizeSourceOverlay(removed, expected), /cannot be added or removed/i)
  const media = valid()
  media.ast[2].mediaId = 'https://evil.example/image.png'
  assert.throws(() => canonicalizeSourceOverlay(media, expected), /PublicMedia relationship ID/i)
})
