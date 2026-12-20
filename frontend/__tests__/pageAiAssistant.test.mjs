import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { recordPatchForAiProposal } from '../lib/pageAiDraft.js'
import { buildPageAiContext } from '../lib/pageAiContext.js'
import { getPageSectionDefinitions, resolveEditingIdentity } from '../lib/pageEditingRegistry.js'

test('AI selected-section application uses supported reusable blocks and preserves existing relationships', () => {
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
      blockType: 'featuresBlock',
      heading: 'New approved section',
      subtitle: 'A useful new paragraph.',
      layout: 'grid',
      items: [{ title: 'One safe point', description: 'A practical explanation.' }],
    },
    selectedImage: 'media-2',
  }
  const patch = recordPatchForAiProposal(record, 'new_section', proposal)
  const next = { ...record, ...patch }
  assert.equal(next.blocks.length, 1)
  assert.equal(next.blocks[0].blockType, 'featuresBlock')
  assert.equal(next.blocks[0].items[0].image, 'media-2')
  assert.equal(next.richContent.root.children[0].children[0].text, 'Existing paragraph')
  assert.equal(next.ctaHref, '/pay/checkout')
  assert.equal(next.image, existingImage)
  assert.equal(record.richContent.root.children.length, 1)
})

test('AI page context includes site purpose, language, SEO, and rich content without unrelated fields', () => {
  const context = buildPageAiContext(
    { siteKey: 'astro', pageKey: 'astro-home', pathname: '/' },
    {
      sectionKey: 'hero',
      title: 'Vedic astrology consultation',
      subtitle: 'व्यावहारिक ज्योतिष मार्गदर्शन',
      seo: { metaTitle: 'Astrology consultation', metaDescription: 'Professional guidance', keywords: 'astrology, consultation' },
      richContent: { root: { type: 'root', children: [{ type: 'paragraph', children: [{ type: 'text', text: 'अस्तित्व मार्गदर्शन' }] }] } },
    },
  )
  assert.equal(context.language, 'hi')
  assert.match(context.pagePurpose, /astrology/i)
  assert.match(context.seoContext, /Astrology consultation/)
  assert.match(context.sectionText, /अस्तित्व/)
})

test('AI page assistant coverage includes every supported property and Travel route family', () => {
  const pages = [
    ['aheadterra.com', '/', 'aheadterra'],
    ['aheadterra.com', '/services', 'aheadterra'],
    ['astro.aheadterra.com', '/', 'astro'],
    ['astro.aheadterra.com', '/bphs-chapter-1-sloka-1', 'astro'],
    ['travel.aheadterra.com', '/', 'travel'],
    ['travel.aheadterra.com', '/destinations/india/srinagar', 'travel'],
    ['dev.aheadterra.com', '/', 'dev'],
    ['tax.aheadterra.com', '/', 'tax'],
    ['security.aheadterra.com', '/', 'security'],
    ['realty.aheadterra.com', '/real-estate', 'realty'],
  ]
  for (const [host, pathname, siteKey] of pages) {
    const identity = resolveEditingIdentity(host, pathname)
    assert.equal(identity.siteKey, siteKey)
    assert.ok(getPageSectionDefinitions(identity).length >= 8)
  }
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
  const image = recordPatchForAiProposal(record, 'image', { selectedImage: '507f1f77bcf86cd799439011' })
  assert.deepEqual(image, { image: '507f1f77bcf86cd799439011' })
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
  assert.match(hook, /editSelectedImage/)
  assert.match(editor, /uploadPageAiImage/)
  assert.ok(editor.indexOf('const uploadPageAiImage') < editor.indexOf('onUploadImage={uploadPageAiImage}'))
  assert.match(bindings, /applySourceOverlay\(document, record, record\._previewMediaLookup, sourceContract\)\s+applyRichContent/)
  assert.match(bindings, /applySourceOverlay\(document, record, undefined, sourceContract\)\s+applyRichContent/)
  assert.match(bindings, /activePreviewRecord = event\.data\.record/)
  assert.match(bindings, /previewObserver/)
})
