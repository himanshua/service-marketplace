import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { appendAiSectionToRichContent, recordPatchForAiProposal } from '../lib/pageAiDraft.js'

test('AI selected-section application preserves existing rich content and relationships', () => {
  const existingImage = { id: 'media-1' }
  const record = {
    title: 'Existing title',
    ctaHref: '/pay/checkout',
    image: existingImage,
    richContent: {
      root: {
        type: 'root',
        children: [{ type: 'paragraph', children: [{ type: 'text', text: 'Existing paragraph' }] }],
      },
    },
  }
  const proposal = {
    section: {
      heading: 'New approved section',
      paragraphs: ['A useful new paragraph.'],
      bullets: ['One safe point.'],
    },
  }
  const patch = recordPatchForAiProposal(record, 'new_section', proposal)
  const next = { ...record, ...patch }
  assert.equal(next.richContent.root.children[0].children[0].text, 'Existing paragraph')
  assert.equal(next.richContent.root.children[1].type, 'heading')
  assert.equal(next.richContent.root.children[3].type, 'list')
  assert.equal(next.ctaHref, '/pay/checkout')
  assert.equal(next.image, existingImage)
  assert.equal(record.richContent.root.children.length, 1)
})

test('AI SEO and label proposals only patch their authorized fields', () => {
  const record = {
    ctaLabel: 'Old label',
    ctaHref: 'https://wa.me/919336254564',
    seo: { metaTitle: 'Old title', canonicalUrl: 'https://aheadterra.com/' },
  }
  const label = recordPatchForAiProposal(record, 'button_label', { text: 'Contact us' })
  assert.deepEqual(label, { ctaLabel: 'Contact us' })
  assert.equal(record.ctaHref, 'https://wa.me/919336254564')
  const seo = recordPatchForAiProposal(record, 'seo', {
    seo: { metaTitle: 'New title', metaDescription: 'New description', keywords: 'security, practical' },
  })
  assert.equal(seo.seo.metaTitle, 'New title')
  assert.equal(seo.seo.canonicalUrl, 'https://aheadterra.com/')
})

test('Universal editor exposes review-first AI without a duplicate provider endpoint', () => {
  const assistant = fs.readFileSync(new URL('../app/components/PageAiAssistant.jsx', import.meta.url), 'utf8')
  const editor = fs.readFileSync(new URL('../app/components/UniversalInlineEditor.jsx', import.meta.url), 'utf8')
  const route = fs.readFileSync(new URL('../app/api/website-content/ai/route.js', import.meta.url), 'utf8')
  const hook = fs.readFileSync(new URL('../app/components/useRealtyInlineEditing.js', import.meta.url), 'utf8')
  const bindings = fs.readFileSync(new URL('../app/components/CmsPageBindings.jsx', import.meta.url), 'utf8')
  assert.match(assistant, /Accept into private draft/)
  assert.match(assistant, /Regenerate proposal/)
  assert.match(assistant, /\/api\/website-content\/ai/)
  assert.match(editor, /PageAiAssistant/)
  assert.match(editor, /recordPatchForAiProposal/)
  assert.match(editor, /directEditing\.active && panelMinimized/)
  assert.match(route, /useradmin/)
  assert.match(route, /cms-auth\/ai-blog/)
  assert.match(hook, /sectionKey: node\.sectionKey/)
  assert.match(bindings, /applySourceOverlay\(document, record, record\._previewMediaLookup, sourceContract\)\s+applyRichContent/)
  assert.match(bindings, /applySourceOverlay\(document, record, undefined, sourceContract\)\s+applyRichContent/)
  assert.match(bindings, /activePreviewRecord = event\.data\.record/)
  assert.match(bindings, /previewObserver/)
})
