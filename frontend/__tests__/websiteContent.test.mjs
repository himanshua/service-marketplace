import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

import { buildWebsiteContentQuery, fetchWebsiteContent, fetchWebsiteSection, getWebsiteContentImage, resolveCmsPrintCatalog, serializeCmsJsonLd } from '../lib/websiteContent.js'
import { resolveEditingIdentity, getPageSectionDefinitions } from '../lib/pageEditingRegistry.js'

test('CMS content cannot terminate a JSON-LD script element', () => {
  const data = { name: '</script><script>alert(1)</script>', description: 'A < B' }
  const serialized = serializeCmsJsonLd(data)
  assert.equal(serialized.includes('<'), false)
  assert.deepEqual(JSON.parse(serialized), data)
})

test('builds exact print section query', () => {
  const query = buildWebsiteContentQuery({ siteKey: 'print', pageKey: 'print-store', sectionKey: 'hero' })
  assert.match(query, /where%5BsiteKey%5D%5Bin%5D=print/)
  assert.match(query, /print-store/)
  assert.match(query, /hero/)
})

test('filters fetched records by site, page and section', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ docs: [
    { siteKey: 'print', pageKey: 'print-store', sectionKey: 'hero', title: 'Saved hero', visible: true },
    { siteKey: 'other', pageKey: 'print-store', sectionKey: 'hero', title: 'Wrong site', visible: true },
  ] }) })

  const records = await fetchWebsiteContent({ siteKey: 'print', pageKey: 'print-store', sectionKey: 'hero', fetchImpl })
  assert.equal(records.length, 1)
  assert.equal(records[0].title, 'Saved hero')
})

test('fetchWebsiteSection sorts and returns first visible section', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ docs: [
    { siteKey: 'print', pageKey: 'print-store', sectionKey: 'pricing', title: 'Second', visible: true, sortOrder: 2 },
    { siteKey: 'print', pageKey: 'print-store', sectionKey: 'pricing', title: 'First', visible: true, sortOrder: 1 },
  ] }) })

  const record = await fetchWebsiteSection({ siteKey: 'print', pageKey: 'print-store', sectionKey: 'pricing', fetchImpl })
  assert.equal(record.title, 'First')
})

test('network failure retains empty fallback', async () => {
  const fetchImpl = async () => null
  const records = await fetchWebsiteContent({ siteKey: 'print', pageKey: 'print-store', fetchImpl })
  assert.deepEqual(records, [])
})

test('Print catalog maps Ganesha item by linkHref to Ganesha Media ID', () => {
  const catalogEntry = { items: [{ label: 'Ganesha Blessing Print', linkHref: '/print/ganesha-blessing-print', image: { id: '6b23008df9ab20bd7fc3c9ed', filename: 'OrnateLordGaneshaTemplePoster-1.png', url: 'https://example.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png', mimeType: 'image/png' } }] }
  const products = [{ slug: 'ganesha-blessing-print', name: 'Ganesha Blessing Print', image: '/images/Ganesha1.JPG' }]
  const resolved = resolveCmsPrintCatalog(products, catalogEntry)
  assert.equal(resolved[0].cmsImageUrl, 'https://media.aheadterra.com/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png')
})

test('Ganesha catalog relationship resolves its own R2 URL instead of falling back', () => {
  const ganeshaUrl = 'https://example.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png'
  assert.equal(getWebsiteContentImage({
    image: {
      id: '6b23008df9ab20bd7fc3c9ed',
      filename: 'OrnateLordGaneshaTemplePoster-1.png',
      url: ganeshaUrl,
      thumbnailURL: 'https://cms.aheadterra.com/api/public-media/file/OrnateLordGaneshaTemplePoster-1-400x300.png',
      mimeType: 'image/png',
    },
  }, '/images/Ganesha1.JPG'), 'https://media.aheadterra.com/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png')

  assert.equal(getWebsiteContentImage({
    image: {
      id: 'himanshu-media-id',
      filename: 'Himanshu-Tiwari.png',
      url: 'https://example.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/Himanshu-Tiwari.png',
      mimeType: 'image/png',
    },
  }, '/images/Ganesha1.JPG'), 'https://media.aheadterra.com/aheadterra/media/public/Himanshu-Tiwari.png')
})

test('public-media relationship resolves valid CMS image and retains fallback', () => {
  const valid = getWebsiteContentImage({
    image: { url: '/api/public-media/file/featured.png', mimeType: 'image/png', altText: 'Featured' },
  }, '/images/fallback.jpg')
  assert.equal(valid, 'https://cms.aheadterra.com/api/public-media/file/featured.png')

  assert.equal(getWebsiteContentImage({ image: { url: 'https://evil.example/image.jpg', mimeType: 'image/jpeg' } }, '/images/fallback.jpg'), '/images/fallback.jpg')
  assert.equal(getWebsiteContentImage({ image: { url: '/api/private-media/file/private.jpg', mimeType: 'image/jpeg' } }, '/images/fallback.jpg'), '/images/fallback.jpg')
})

test('resolves universal host and route identities', () => {
  assert.deepEqual(resolveEditingIdentity('travel.aheadterra.com', '/destinations/india/leh'), {
    siteKey: 'travel', pageKey: 'destinations-india-leh', pathname: '/destinations/india/leh',
  })
  assert.equal(resolveEditingIdentity('aheadterra.com', '/print').siteKey, 'print')
  assert.ok(getPageSectionDefinitions({ siteKey: 'travel', pageKey: 'destinations-india-leh', pathname: '/destinations/india/leh' }).length >= 6)
})

test('resolves Print route on the main host and Travel destination routes', () => {
  assert.deepEqual(resolveEditingIdentity('aheadterra.com', '/print'), { siteKey: 'print', pageKey: 'print-store', pathname: '/print' })
  assert.equal(resolveEditingIdentity('travel.aheadterra.com', '/destinations/india/leh').siteKey, 'travel')
  assert.equal(resolveEditingIdentity('travel.aheadterra.com', '/destinations/india/leh').pageKey, 'destinations-india-leh')
  const destinationSections = getPageSectionDefinitions(resolveEditingIdentity('travel.aheadterra.com', '/destinations/india/leh'))
  for (const required of ['hero', 'attractions', 'experiences', 'gallery', 'faq', 'cta', 'seo']) assert.ok(destinationSections.some(([key]) => key === required))
})

test('covers destination and private-route identity boundaries', () => {
  const identities = [
    resolveEditingIdentity('travel.aheadterra.com', '/destinations/india/leh'),
    resolveEditingIdentity('travel.aheadterra.com', '/destinations/nepal/nagarkot'),
    resolveEditingIdentity('aheadterra.com', '/print'),
  ]
  assert.equal(identities[0].siteKey, 'travel')
  assert.equal(identities[1].siteKey, 'travel')
  assert.equal(identities[2].siteKey, 'print')
  assert.equal(identities[2].pageKey, 'print-store')
})

test('uses one local-aware website-content API contract', () => {
  const routeSource = fs.readFileSync(new URL('../app/api/website-content/route.js', import.meta.url), 'utf8')
  assert.match(routeSource, /getCmsServerEndpoints\(\)/)
  assert.match(routeSource, /cmsEndpoints\.websiteContent/)
  assert.doesNotMatch(routeSource, /website-client/)
})

test('only the authorized draft workflow publishes and revalidates the protected Print routes', () => {
  const routeSource = fs.readFileSync(new URL('../app/api/website-content/route.js', import.meta.url), 'utf8')
  const draftRoute = fs.readFileSync(new URL('../app/api/website-content/drafts/route.js', import.meta.url), 'utf8')
  assert.match(routeSource, /Direct WebsiteContent writes are disabled/)
  assert.match(draftRoute, /revalidatePath\('\/print', 'page'\)/)
  assert.match(draftRoute, /revalidatePath\('\/print\/\[slug\]', 'page'\)/)
})

test('generic preview binds the actual richContent field through the safe Lexical renderer', () => {
  const controlSource = fs.readFileSync(new URL('../../cms/app/components/WebsiteContentControls.tsx', import.meta.url), 'utf8')
  const bindingSource = fs.readFileSync(new URL('../app/components/CmsPageBindings.jsx', import.meta.url), 'utf8')
  assert.match(controlSource, /richContent: getFieldValue\(fieldMap, 'richContent'\)/)
  assert.match(bindingSource, /lexicalContentToSafeHtml\(record\.richContent\)/)
})

test('Print Store uses the universal editor without a duplicate Print launcher', () => {
  const pageSource = fs.readFileSync(new URL('../app/print/page.js', import.meta.url), 'utf8')
  assert.match(pageSource, /<PrintStoreClient[^>]*\/?>/)
  assert.doesNotMatch(pageSource, /<PrintInlineEditor\b/)
})

test('draft records are excluded by published-only public fetch', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => ({ docs: [
    { siteKey: 'print', pageKey: 'print-store', sectionKey: 'hero', status: 'draft', title: 'Draft title' },
    { siteKey: 'print', pageKey: 'print-store', sectionKey: 'hero', status: 'published', title: 'Published title' },
  ] }) })
  const records = await fetchWebsiteContent({ siteKey: 'print', pageKey: 'print-store', sectionKey: 'hero', fetchImpl })
  assert.equal(records.length, 1)
  assert.equal(records[0].title, 'Published title')
})
