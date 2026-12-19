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

test('advanced code drafts are canonicalized without executable APIs', () => {
  const proposal = valid()
  proposal.codeDrafts = {
    version: 1,
    css: '[data-cms-scope="page-visual-1"] [data-cms-key="hero-title"] { color: #111827; }',
    javascript: 'const draftLabel = "Approved private note";',
    react: 'const Draft = () => <span>Private draft</span>;',
  }
  assert.deepEqual(canonicalizeSourceOverlay(proposal, expected).codeDrafts, proposal.codeDrafts)
  const unsafe = structuredClone(proposal)
  unsafe.codeDrafts.javascript = 'window.alert("no")'
  assert.throws(() => canonicalizeSourceOverlay(unsafe, expected), /browser|network|module|DOM/)
  const escaped = structuredClone(proposal)
  escaped.codeDrafts.css = 'h1 { position: fixed; }'
  assert.throws(() => canonicalizeSourceOverlay(escaped, expected), /selectors/)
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

test('nested source hierarchy and read-only container state are authoritative', () => {
  const contract = {
    contractKey: 'realty-page-hero-foundation-v1',
    nested: true,
    nodes: [
      { bindingKey: 'actions', tag: 'div', parentKey: '', readOnly: true, editableText: false, cssAllow: ['display', 'gap'] },
      { bindingKey: 'cta', tag: 'a', parentKey: 'actions', readOnly: false, editableHref: false, lockedHref: '/pay/checkout', cssAllow: ['color'] },
    ],
  }
  const expected = [
    { bindingKey: 'actions', tag: 'div', values: { text: 'Open', linkHref: '', imageSrc: '' }, css: { display: 'flex', gap: '8px' } },
    { bindingKey: 'cta', tag: 'a', values: { text: 'Open', linkHref: '/pay/checkout', imageSrc: '' }, css: {} },
  ]
  const overlay = {
    version: 1,
    contractKey: contract.contractKey,
    scope: 'hero',
    ast: [
      { bindingKey: 'actions', tag: 'div', parentKey: '', readOnly: true, locked: '', text: 'Open', href: '', mediaId: '', alt: '', css: { display: 'flex', gap: '8px' } },
      { bindingKey: 'cta', tag: 'a', parentKey: 'actions', readOnly: false, locked: 'href', text: 'Open', href: '/pay/checkout', mediaId: '', alt: '', css: {} },
    ],
  }
  assert.equal(canonicalizeSourceOverlay(overlay, expected, contract).ast.length, 2)
  const moved = structuredClone(overlay)
  moved.ast[1].parentKey = ''
  assert.throws(() => canonicalizeSourceOverlay(moved, expected, contract), /parent-child structure/)
  const changedCss = structuredClone(overlay)
  changedCss.ast[0].css.gap = '12px'
  assert.throws(() => canonicalizeSourceOverlay(changedCss, expected, contract), /Read-only element CSS/)
  const unlocked = structuredClone(overlay)
  unlocked.ast[0].readOnly = false
  assert.throws(() => canonicalizeSourceOverlay(unlocked, expected, contract), /read-only state/)
})
