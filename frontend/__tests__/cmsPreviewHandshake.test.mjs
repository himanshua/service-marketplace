import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { isPreviewReadyMessage } from '../lib/cmsPreviewHandshake.js'

test('only the current same-origin preview for the edited route can request a draft', () => {
  const frame = {}
  const event = {
    origin: 'https://aheadterra.com',
    source: frame,
    data: { type: 'aheadterra-cms-preview-ready', pathname: '/printing-services' },
  }
  const accepts = (message = event, target = frame) => isPreviewReadyMessage(message, target, 'https://aheadterra.com', '/printing-services')
  assert.equal(accepts(), true)
  assert.equal(accepts({ ...event, origin: 'https://other.example' }), false)
  assert.equal(accepts({ ...event, source: {} }), false)
  assert.equal(accepts({ ...event, data: { ...event.data, pathname: '/print' } }), false)
  assert.equal(accepts(event, null), false)
})

test('sandboxed source preview accepts only the exact opaque-origin nonce', () => {
  const frame = {}
  const event = {
    origin: 'null',
    source: frame,
    data: { type: 'aheadterra-cms-preview-ready', pathname: '/services', nonce: 'source-nonce' },
  }
  assert.equal(isPreviewReadyMessage(event, frame, 'https://aheadterra.com', '/services', 'source-nonce'), true)
  assert.equal(isPreviewReadyMessage(event, frame, 'https://aheadterra.com', '/services', 'wrong'), false)
  assert.equal(isPreviewReadyMessage({ ...event, origin: 'https://evil.example' }, frame, 'https://aheadterra.com', '/services', 'source-nonce'), false)
})

test('coverage card previews use slot bindings instead of rebuilding the card layout', () => {
  const source = readFileSync(new URL('../app/components/CmsPageBindings.jsx', import.meta.url), 'utf8')
  const preview = source.slice(source.indexOf('const applyPreviewRecord'), source.indexOf('const onPreviewMessage'))
  assert.match(preview, /sectionKey === PRINTING_COVERAGE_CARDS\) \{\s*applyPrintingCoverageCards\(document, record\)\s*return\s*\}/)
  assert.match(preview, /\[PRINTING_SERVICE_POINTS, PRINTING_DETAIL_TEXT\]\.includes\(sectionKey\)\) \{\s*applyPrintingServicePoints\(document, record\)\s*return\s*\}/)
  assert.match(preview, /sectionKey === PRINTING_PAGE_LINKS\) \{\s*applyPrintingPageLinks\(document, record\)\s*return\s*\}/)
})
