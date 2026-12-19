import test from 'node:test'
import assert from 'node:assert/strict'
import { keywordList, mergeCmsSeoMetadata, resolvePageMetadata } from '../lib/cmsSeo.js'
import fs from 'node:fs'

const fallback = {
  title: 'Existing title',
  description: 'Existing description',
  keywords: ['existing keyword'],
  alternates: { canonical: '/existing', languages: { 'en-IN': '/existing' } },
  robots: { index: true, follow: true },
  openGraph: { title: 'Existing OG title', description: 'Existing OG description', url: 'https://example.test', images: ['/existing-og.jpg'] },
  twitter: { card: 'summary_large_image', title: 'Existing Twitter title', description: 'Existing Twitter description', images: ['/existing-twitter.jpg'] },
}

test('empty native SEO fields preserve every existing metadata fallback', () => {
  assert.deepEqual(mergeCmsSeoMetadata(fallback, { seo: {} }), fallback)
  assert.deepEqual(keywordList(' real estate, property , , website '), ['real estate', 'property', 'website'])
})

test('legacy CMS SEO fields remain a fallback before static metadata', () => {
  const merged = mergeCmsSeoMetadata(fallback, {
    seoTitle: 'Legacy CMS title',
    seoDescription: 'Legacy CMS description',
    seoKeywords: [{ keyword: 'legacy keyword' }],
    seo: {},
  })
  assert.equal(merged.title, 'Legacy CMS title')
  assert.equal(merged.description, 'Legacy CMS description')
  assert.deepEqual(merged.keywords, ['legacy keyword'])
})

test('native SEO overrides title description keywords and safe PublicMedia OG image', () => {
  const merged = mergeCmsSeoMetadata(fallback, {
    seo: {
      metaTitle: 'CMS title',
      metaDescription: 'CMS description',
      keywords: 'cms, real estate',
      openGraphImage: {
        url: 'https://media.aheadterra.com/aheadterra/media/public/realty-og.webp',
        mimeType: 'image/webp',
      },
    },
  })
  assert.equal(merged.title, 'CMS title')
  assert.equal(merged.description, 'CMS description')
  assert.deepEqual(merged.keywords, ['cms', 'real estate'])
  assert.deepEqual(merged.openGraph.images, ['https://media.aheadterra.com/aheadterra/media/public/realty-og.webp'])
  assert.deepEqual(merged.twitter.images, ['https://media.aheadterra.com/aheadterra/media/public/realty-og.webp'])
  assert.deepEqual(merged.alternates, fallback.alternates)
  assert.deepEqual(merged.robots, fallback.robots)
})

test('unsafe OG media falls back and published-only CMS fetches are isolated from drafts', async () => {
  const merged = mergeCmsSeoMetadata(fallback, {
    seo: { openGraphImage: { url: 'https://evil.example/image.png', mimeType: 'image/png' } },
  })
  assert.deepEqual(merged.openGraph.images, fallback.openGraph.images)
  const fetchImpl = async (url) => {
    assert.match(url, /where%5Bstatus%5D%5Bequals%5D=published/)
    assert.match(url, /where%5BsectionKey%5D%5Bequals%5D=seo/)
    return {
      ok: true,
      json: async () => ({
        docs: [{ siteKey: 'realty', pageKey: 'real-estate', sectionKey: 'seo', status: 'published', visible: true, seo: { metaTitle: 'Published CMS title' } }],
      }),
    }
  }
  const metadata = await resolvePageMetadata({ siteKey: 'realty', pageKey: 'real-estate', fallback, fetchImpl, revalidate: 0 })
  assert.equal(metadata.title, 'Published CMS title')
})

test('Realty exposes the SEO editor beside its direct-edit sections', () => {
  const source = fs.readFileSync(new URL('../app/components/UniversalInlineEditor.jsx', import.meta.url), 'utf8')
  assert.match(source, /REALTY_DIRECT_SECTION_KEYS\.includes\(key\) \|\| key === "seo"/)
  assert.match(source, />Meta Title</)
  assert.match(source, />Open Graph image</)
  assert.match(source, /activeRecord\.seo\.openGraphImage\?\.id/)
})
