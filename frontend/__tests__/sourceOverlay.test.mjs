import test from 'node:test'
import assert from 'node:assert/strict'
import { overlayToVisualRecord, parseSourceOverlay, serializeSourceOverlay, sourceOverlayFromVisualRecord, sourceOverlayPreviewDocument, validateSourceOverlayAgainstVisual } from '../lib/sourceOverlay.js'

function overlay() {
  return {
    version: 1,
    scope: 'page-visual-1',
    ast: [
      { bindingKey: 'hero-title', tag: 'h2', text: 'Actual heading', href: '', mediaId: '', alt: '', css: { color: '#0f172a' } },
      { bindingKey: 'hero-link', tag: 'a', text: 'Open', href: '/services', mediaId: '', alt: '', css: {} },
    ],
  }
}

test('source overlay serializes and reparses actual allowlisted structure', () => {
  const source = serializeSourceOverlay(overlay())
  assert.match(source, /data-cms-key="hero-title"/)
  assert.match(source, /Actual heading/)
  const parsed = parseSourceOverlay(source, 'page-visual-1')
  assert.deepEqual(parsed.errors, [])
  assert.deepEqual(parsed.overlay, overlay())
})

test('source parser rejects executable and unsupported constructs', () => {
  const bad = [
    '<section data-cms-scope="page-visual-1">\n<script data-cms-key="x">alert(1)</script>\n</section>',
    '<section data-cms-scope="page-visual-1">\n<a data-cms-key="x" onclick="alert(1)">Open</a>\n</section>',
    '<section data-cms-scope="page-visual-1">\n<img data-cms-key="x" src="https://evil.example/a.png" />\n</section>',
    '<section data-cms-scope="page-visual-1">\n<p data-cms-key="x" style="background: url(https://evil.example)">Text</p>\n</section>',
  ]
  for (const source of bad) assert.ok(parseSourceOverlay(source, 'page-visual-1').errors.length)
})

test('source validation prevents identity, element and CSS scope changes', () => {
  const expected = overlay()
  const changed = structuredClone(expected)
  changed.ast[0].bindingKey = 'other'
  assert.match(validateSourceOverlayAgainstVisual(changed, expected).join(' '), /Unknown source identity/)
  changed.ast = structuredClone(expected.ast)
  changed.ast[0].tag = 'script'
  assert.match(validateSourceOverlayAgainstVisual(changed, expected).join(' '), /element type/)
  changed.ast = structuredClone(expected.ast)
  changed.ast[0].css = { position: 'fixed' }
  const manual = serializeSourceOverlay(expected).replace('color: #0f172a', 'position: fixed')
  assert.match(parseSourceOverlay(manual, 'page-visual-1').errors.join(' '), /CSS/)
})

test('source representation is generated from the same visual contract record', () => {
  const record = {
    sectionKey: 'page-visual-1',
    visualContract: {
      nodes: [
        { bindingKey: 'hero-title', kind: 'text', tag: 'h2', css: { color: '#111' } },
        { bindingKey: 'hero-link', kind: 'link', tag: 'a', css: {} },
      ],
    },
    items: [
      { label: 'hero-title', text: 'Actual heading' },
      { label: 'hero-link', text: 'Open', linkHref: '/services' },
    ],
  }
  const generated = sourceOverlayFromVisualRecord(record, { visualNodes: [{ tagName: 'h2' }, { tagName: 'a' }] })
  assert.deepEqual(generated.ast.map((node) => [node.bindingKey, node.text]), [['hero-title', 'Actual heading'], ['hero-link', 'Open']])
})

test('isolated preview serializes data and constructs elements without innerHTML', () => {
  const preview = sourceOverlayPreviewDocument({
    sourceOverlay: overlay(),
    _previewMediaLookup: {},
  }, 'nonce-123')
  assert.match(preview, /createElement/)
  assert.match(preview, /textContent/)
  assert.doesNotMatch(preview, /innerHTML/)
  assert.match(preview, /nonce-123/)
})

test('named hero overlay synchronizes top-level fields without allowing structure ownership changes', () => {
  const contract = {
    contractKey: 'tax-home-hero-foundation-v1',
    sourceKind: 'named-hero',
    nodes: [
      { bindingKey: 'named-hero:title', field: 'title' },
      { bindingKey: 'named-hero:primary-link', field: 'ctaLabel', hrefField: 'ctaHref' },
    ],
  }
  const record = {
    sectionKey: 'hero',
    title: 'Old heading',
    ctaLabel: 'Old action',
    ctaHref: '/old',
    visualContract: {
      nodes: [
        { bindingKey: 'named-hero:title', tag: 'h1', kind: 'text', values: { text: 'Old heading' } },
        { bindingKey: 'named-hero:primary-link', tag: 'a', kind: 'link', values: { text: 'Old action', linkHref: '/old' } },
      ],
    },
    items: [],
  }
  const changed = overlayToVisualRecord(record, {
    version: 1,
    scope: 'hero',
    ast: [
      { bindingKey: 'named-hero:title', tag: 'h1', text: 'Visible heading', href: '', mediaId: '', alt: '', css: {} },
      { bindingKey: 'named-hero:primary-link', tag: 'a', text: 'Visible action', href: '/locked', mediaId: '', alt: '', css: {} },
    ],
  }, contract)
  assert.equal(changed.title, 'Visible heading')
  assert.equal(changed.ctaLabel, 'Visible action')
  assert.equal(changed.ctaHref, '/locked')
  assert.equal(changed.sectionKey, 'hero')
})

test('isolated preview permits only trusted local or PublicMedia lookup image sources', () => {
  const preview = sourceOverlayPreviewDocument({
    sourceOverlay: {
      version: 1,
      scope: 'hero',
      ast: [{ bindingKey: 'named-hero:image', tag: 'img', text: '', href: '', mediaId: '', alt: 'Hero', css: {} }],
    },
    _previewLocalImageLookup: { 'named-hero:image': '/images/hero.jpg' },
  }, 'nonce-local')
  assert.match(preview, /localImageLookup/)
  assert.match(preview, /media.*aheadterra/)
  assert.doesNotMatch(preview, /innerHTML/)
})

test('frontend validation rejects locked named hero CTA and CSS mutations', () => {
  const contract = {
    nodes: [{
      bindingKey: 'named-hero:secondary-link',
      editableHref: false,
      lockedHref: '/pay/checkout',
      cssAllow: ['color'],
    }],
  }
  const expected = {
    scope: 'hero',
    ast: [{
      bindingKey: 'named-hero:secondary-link',
      tag: 'a',
      text: 'Explore More',
      href: '/pay/checkout',
      css: { color: '#111827' },
    }],
  }
  const changed = structuredClone(expected)
  changed.ast[0].href = 'https://evil.example/pay'
  assert.match(validateSourceOverlayAgainstVisual(changed, expected, contract).join(' '), /destination.*locked/i)
  changed.ast[0] = { ...expected.ast[0], css: { width: '100%' } }
  assert.match(validateSourceOverlayAgainstVisual(changed, expected, contract).join(' '), /CSS property "width" is locked/i)
})
