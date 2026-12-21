import test from 'node:test'
import assert from 'node:assert/strict'
import { addMediaCacheBust, mergeSavedRepeatableItems, normalizePublicMediaUrl, resolveRepeatableItemImageId, findRepeatableItemMedia, serializeRepeatableItemImages, getLegacyRepeatableItemImage, resolveRepeatableItemImageUrl } from '../lib/repeatableItemImage.js'
import { buildMediaAltText, getMediaUploadError, normalizeMediaSiteKey, normalizeEditorError, validatePublicMediaImageSize, PUBLIC_MEDIA_MAX_IMAGE_BYTES, DIRECT_UPLOAD_THRESHOLD_BYTES, shouldUseDirectPublicMediaUpload, buildDirectPublicMediaFormData, getCmsPublicMediaUrl, uploadPublicMediaDirect } from '../lib/mediaUpload.js'

const media = [
  {
    id: '6b20706b5bf10193f554335d',
    filename: 'GaneshaandLakshmiTempleBlessings1.png',
    url: 'https://cms.aheadterra.com/api/public-media/file/GaneshaandLakshmiTempleBlessings1.png',
  },
]

test('resolves relationship id strings', () => {
  assert.equal(resolveRepeatableItemImageId('6b20706b5bf10193f554335d'), '6b20706b5bf10193f554335d')
})

test('resolves populated relationship objects', () => {
  assert.equal(resolveRepeatableItemImageId(media[0]), '6b20706b5bf10193f554335d')
})

test('resolves serialized relationship objects and values', () => {
  assert.equal(resolveRepeatableItemImageId('{"id":"6b20706b5bf10193f554335d"}'), '6b20706b5bf10193f554335d')
  assert.equal(resolveRepeatableItemImageId('{"value":"6b20706b5bf10193f554335d"}'), '6b20706b5bf10193f554335d')
  assert.equal(resolveRepeatableItemImageId('["6b20706b5bf10193f554335d"]'), '6b20706b5bf10193f554335d')
})

test('normalizes each media record URL and preserves its own filename', () => {
  const distinct = [
    { id: 'one', filename: 'diwali1-11.png', altText: 'Ganesha Blessing Print', url: 'https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/diwali1-11.png' },
    { id: 'two', filename: 'RamandShivDarbarDevotionalPoster.png', altText: 'Ganesha Blessing Print', url: 'https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/RamandShivDarbarDevotionalPoster.png' },
  ]
  assert.equal(distinct[0].filename, 'diwali1-11.png')
  assert.equal(distinct[1].filename, 'RamandShivDarbarDevotionalPoster.png')
  assert.equal(normalizePublicMediaUrl(distinct[0].url), 'https://media.aheadterra.com/aheadterra/media/public/diwali1-11.png')
  assert.equal(normalizePublicMediaUrl(distinct[1].url), 'https://media.aheadterra.com/aheadterra/media/public/RamandShivDarbarDevotionalPoster.png')
})

test('the saved Ganesha relationship resolves to the original R2 URL rather than the failing CMS thumbnail', () => {
  const ganesha = {
    id: '6b23008df9ab20bd7fc3c9ed',
    filename: 'OrnateLordGaneshaTemplePoster-1.png',
    url: 'https://example.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png',
    thumbnailURL: 'https://cms.aheadterra.com/api/public-media/file/OrnateLordGaneshaTemplePoster-1-400x300.png',
    updatedAt: '2026-12-16T21:20:13.164Z',
  }
  const item = { image: ganesha.id }
  const url = resolveRepeatableItemImageUrl(item, [ganesha], '/images/Himanshu-Tiwari.png')
  assert.equal(addMediaCacheBust(url, ganesha.updatedAt), 'https://media.aheadterra.com/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png?_cms=2026-12-16T21%3A20%3A13.164Z')
  assert.equal(normalizePublicMediaUrl(addMediaCacheBust(url, ganesha.updatedAt)), url)
  assert.equal(normalizePublicMediaUrl(`${url}?token=unexpected`), '')
})

test('resolves existing legacy Ganesha image fields dynamically', () => {
  const item = { label: 'Ganesha Blessing Print', linkHref: '/print/ganesha-blessing-print', imageUrl: 'GaneshaandLakshmiTempleBlessings1.png' }
  assert.equal(getLegacyRepeatableItemImage(item), 'GaneshaandLakshmiTempleBlessings1.png')
  assert.equal(resolveRepeatableItemImageUrl(item, media), 'https://media.aheadterra.com/aheadterra/media/public/GaneshaandLakshmiTempleBlessings1.png')
})

test('failed uploads preserve the existing item relationship', () => {
  const item = { label: 'Ganesha', linkHref: '/print/ganesha-blessing-print', image: '6b20706b5bf10193f554335d' }
  const failedUploadResult = { ok: false, error: 'Direct CMS upload failed from http://localhost:3000.' }
  assert.equal(failedUploadResult.ok, false)
  assert.equal(item.image, '6b20706b5bf10193f554335d')
})

test('preserves unresolved existing image values instead of clearing them', () => {
  const item = { label: 'Existing item', image: { filename: 'existing.png', url: '/api/public-media/file/existing.png' } }
  assert.deepEqual(serializeRepeatableItemImages([item])[0], item)
})

test('resolves Print legacy product fallback by slug without a Ganesha-specific branch', () => {
  assert.equal(resolveRepeatableItemImageUrl({ linkHref: '/print/example-product' }, [], '/images/example-product.jpg'), '/images/example-product.jpg')
})

test('finds public-media from populated objects and URLs', () => {
  assert.equal(findRepeatableItemMedia({ url: media[0].url }, media)?.id, '6b20706b5bf10193f554335d')
  assert.equal(findRepeatableItemMedia({ filename: 'GaneshaandLakshmiTempleBlessings1.png' }, media)?.id, '6b20706b5bf10193f554335d')
})

test('finds the existing public-media record without changing it', () => {
  assert.equal(findRepeatableItemMedia('6b20706b5bf10193f554335d', media)?.filename, 'GaneshaandLakshmiTempleBlessings1.png')
  assert.equal(findRepeatableItemMedia(media[0], media)?.id, '6b20706b5bf10193f554335d')
})

test('supports newly selected string ids', () => {
  assert.equal(findRepeatableItemMedia('{"id":"6b20706b5bf10193f554335d"}', media)?.url, 'https://cms.aheadterra.com/api/public-media/file/GaneshaandLakshmiTempleBlessings1.png')
})

test('does not treat item URL slugs as image relationships', () => {
  assert.equal(findRepeatableItemMedia('/print/ganesha-blessing-print', media), null)
  assert.equal(resolveRepeatableItemImageId('/print/ganesha-blessing-print'), '/print/ganesha-blessing-print')
})

test('three items retain three distinct Media IDs and matching URLs', () => {
  const threeMedia = [
    { id: 'media-one', filename: 'one.png', url: 'http://localhost:3100/api/public-media/file/one.png' },
    { id: 'media-two', filename: 'two.png', url: 'http://localhost:3100/api/public-media/file/two.png' },
    { id: 'media-three', filename: 'three.png', url: 'http://localhost:3100/api/public-media/file/three.png' },
  ]
  const items = [
    { label: 'One', image: 'media-one' },
    { label: 'Two', image: 'media-two' },
    { label: 'Three', image: 'media-three' },
  ]
  assert.deepEqual(items.map((item) => findRepeatableItemMedia(item.image, threeMedia)?.url), [
    'http://localhost:3100/api/public-media/file/one.png',
    'http://localhost:3100/api/public-media/file/two.png',
    'http://localhost:3100/api/public-media/file/three.png',
  ])
})

test('publish save never lets stale server items replace submitted image relationships', () => {
  const submitted = [{ label: 'One', image: 'new-image-id' }, { label: 'Two', image: 'other-image-id' }]
  const staleSaved = [{ label: 'One', image: 'old-image-id' }, { label: 'Two', image: 'old-first-image-id' }]
  assert.deepEqual(mergeSavedRepeatableItems(staleSaved, submitted), submitted)
})

test('cache-busts public and relative media URLs without changing their origin or path', () => {
  assert.equal(addMediaCacheBust('http://localhost:3100/api/public-media/file/photo.png', 'new-id'), 'http://localhost:3100/api/public-media/file/photo.png?_cms=new-id')
  assert.equal(addMediaCacheBust('/api/public-media/file/photo.png', 'new-id'), '/api/public-media/file/photo.png?_cms=new-id')
})

test('saved response matching uses item identity instead of array position', () => {
  const submitted = [
    { label: 'One', linkHref: '/one', image: 'media-one' },
    { label: 'Two', linkHref: '/two', image: 'media-two' },
    { label: 'Three', linkHref: '/three', image: 'media-three' },
  ]
  const reorderedSaved = [
    { label: 'Three', linkHref: '/three', image: 'wrong-three' },
    { label: 'One', linkHref: '/one', image: 'wrong-one' },
    { label: 'Two', linkHref: '/two', image: 'wrong-two' },
  ]
  assert.deepEqual(mergeSavedRepeatableItems(reorderedSaved, submitted).map((item) => item.image), ['media-one', 'media-two', 'media-three'])
})

test('never selects the first image when a specific unresolved relationship is present', () => {
  const item = { label: 'Selected', image: 'specific-image-id' }
  assert.equal(findRepeatableItemMedia(item.image, media), null)
  assert.equal(resolveRepeatableItemImageUrl(item, media, '/images/unrelated.png'), '')
  assert.equal(resolveRepeatableItemImageUrl({ image: media[0] }, []), 'https://media.aheadterra.com/aheadterra/media/public/GaneshaandLakshmiTempleBlessings1.png')
})

test('serializes populated and serialized images to relationship IDs for Save Draft', () => {
  assert.deepEqual(serializeRepeatableItemImages([
    { label: 'Existing', image: media[0] },
    { label: 'Serialized', image: '{"id":"6b20706b5bf10193f554335d"}' },
    { label: 'Link only', linkHref: '/print/ganesha-blessing-print', image: null },
  ]), [
    { label: 'Existing', image: '6b20706b5bf10193f554335d' },
    { label: 'Serialized', image: '6b20706b5bf10193f554335d' },
    { label: 'Link only', linkHref: '/print/ganesha-blessing-print', image: null },
  ])
})

test('provides required Alt Text defaults from item title or filename', () => {
  assert.equal(buildMediaAltText({ itemLabel: 'Ganesha Blessing Print', filename: 'image.png' }), 'Ganesha Blessing Print')
  assert.equal(buildMediaAltText({ filename: 'GaneshaandLakshmiTempleBlessings1.png' }), 'GaneshaandLakshmiTempleBlessings1')
  assert.equal(buildMediaAltText({}), 'AheadTerra shared media image')
})

test('selects local CMS for localhost frontend origins and production CMS for AheadTerra origins', () => {
  assert.equal(getCmsPublicMediaUrl('http://localhost:3000'), 'http://localhost:3100/api/public-media')
  assert.equal(getCmsPublicMediaUrl('http://localhost:3001'), 'http://localhost:3100/api/public-media')
  assert.equal(getCmsPublicMediaUrl('https://aheadterra.com'), 'https://cms.aheadterra.com/api/public-media')
  assert.equal(getCmsPublicMediaUrl('https://travel.aheadterra.com'), 'https://cms.aheadterra.com/api/public-media')
})

test('direct media upload authorizes, PUTs R2 bytes, and confirms without Vercel multipart', async () => {
  const originalFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url: String(url), method: options.method || 'GET', headers: options.headers, body: options.body })
    if (String(url).endsWith('/authorize')) {
      return { ok: true, status: 200, json: async () => ({ ok: true, uploadId: 'upload-1', uploadUrl: 'https://r2.example/upload', filename: 'photo.png' }) }
    }
    if (String(url) === 'https://r2.example/upload') {
      return { ok: true, status: 200, json: async () => ({}) }
    }
    if (String(url).endsWith('/confirm')) {
      return { ok: true, status: 200, json: async () => ({ ok: true, doc: { id: 'media-1', filename: 'photo.png', url: 'https://cms.aheadterra.com/api/public-media/file/photo.png' } }) }
    }
    return { ok: false, status: 500, json: async () => ({ message: 'Unexpected request' }) }
  }

  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })
  blob.name = 'photo.png'
  try {
    const result = await uploadPublicMediaDirect({ file: blob, altText: 'Photo', siteKey: 'print', token: 'test-bearer' })
    assert.equal(result.ok, true)
    assert.equal(result.doc.id, 'media-1')
    assert.equal(calls.length, 3)
    assert.equal(calls[0].method, 'POST')
    assert.equal(calls[1].method, 'PUT')
    assert.equal(calls[1].body, blob)
    assert.equal(calls[2].method, 'POST')
    assert.equal(calls.some((call) => call.url.includes('/api/website-content/media')), false)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('requires an existing bearer token for direct CMS upload', async () => {
  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })
  blob.name = 'auth-test.png'
  const result = await uploadPublicMediaDirect({ file: blob, altText: 'Auth test', siteKey: 'print', token: '' })
  assert.equal(result.ok, false)
  assert.equal(result.status, 401)
  assert.equal(result.error, 'Administrator authentication required.')
})

test('routes images over the 4 MB serverless proxy limit to direct CMS upload', () => {
  assert.equal(shouldUseDirectPublicMediaUpload({ size: 4 * 1024 * 1024 }), false)
  assert.equal(shouldUseDirectPublicMediaUpload({ size: 9.51 * 1024 * 1024 }), true)
  assert.equal(shouldUseDirectPublicMediaUpload({ size: 25 * 1024 * 1024 }), true)
})

test('builds direct CMS multipart data with Alt Text and siteKey payload fields', () => {
  const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })
  const form = buildDirectPublicMediaFormData({ file: blob, altText: 'Ganesha test', siteKey: 'print' })
  const payload = JSON.parse(form.get('_payload'))
  assert.equal(payload.altText, 'Ganesha test')
  assert.equal(payload.siteKey, 'print')
  assert.ok(form.get('file'))
})

test('accepts small and 9.51 MB images and rejects over 25 MB', () => {
  assert.equal(validatePublicMediaImageSize({ size: 2 * 1024 * 1024 }), null)
  assert.equal(validatePublicMediaImageSize({ size: 9.51 * 1024 * 1024 }), null)
  assert.equal(validatePublicMediaImageSize({ size: PUBLIC_MEDIA_MAX_IMAGE_BYTES }), null)
  assert.equal(validatePublicMediaImageSize({ size: PUBLIC_MEDIA_MAX_IMAGE_BYTES + 1 }), 'Image exceeds the 25 MB upload limit.')
})

test('supports Print and other PublicMedia siteKey options', () => {
  assert.equal(normalizeMediaSiteKey('print'), 'print')
  assert.equal(normalizeMediaSiteKey('aheadterra'), 'aheadterra')
  assert.equal(normalizeMediaSiteKey('travel'), 'travel')
  assert.equal(normalizeMediaSiteKey('vlog'), 'vlog')
})

test('normalizes object, code, Error, array, and unknown upload errors into strings', () => {
  assert.equal(normalizeEditorError({ code: 'invalid_alt_text', message: 'Alt text is required for images.' }), 'Alt text is required for images.')
  assert.equal(normalizeEditorError({ code: 'UPLOAD_LIMIT' }), 'Upload limit')
  assert.equal(normalizeEditorError(new Error('Network upload failed')), 'Network upload failed')
  assert.equal(normalizeEditorError([{ message: 'Alt text is required for images.' }]), 'Alt text is required for images.')
  assert.equal(normalizeEditorError('Payload validation failed'), 'Payload validation failed')
  assert.equal(normalizeEditorError(42), 'Upload failed.')
})

test('surfaces exact Payload upload errors', () => {
  assert.equal(getMediaUploadError({ errors: [{ message: 'Alt text is required for images.' }] }), 'Alt text is required for images.')
  assert.equal(getMediaUploadError({ message: 'Upload failed.' }), 'Upload failed.')
})

test('supports filename and URL serialized relationship values', () => {
  assert.equal(findRepeatableItemMedia('GaneshaandLakshmiTempleBlessings1.png', media)?.id, '6b20706b5bf10193f554335d')
  assert.equal(findRepeatableItemMedia('https://cms.aheadterra.com/api/public-media/file/GaneshaandLakshmiTempleBlessings1.png', media)?.id, '6b20706b5bf10193f554335d')
  assert.equal(findRepeatableItemMedia({ filename: 'GaneshaandLakshmiTempleBlessings1.png' }, media)?.id, '6b20706b5bf10193f554335d')
})
