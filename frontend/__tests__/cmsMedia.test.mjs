import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const {
  buildPublicMediaQuery,
  fetchCmsPublicMedia,
  getCmsPublicImage,
  isAllowedCmsImageMimeType,
  isSafePayloadPublicMediaUrl,
  resolveCmsPublicImage,
  normalizeLocalFallbackSrc,
  normalizePublicMediaUrl,
} = await import('../lib/cmsMedia.js')

const validDocument = {
  filename: 'Ganesha.png',
  mimeType: 'image/png',
  url: 'https://cms.aheadterra.com/api/public-media/file/Ganesha.png',
  siteKey: 'aheadterra',
}

test('normalizes private R2 S3 URLs to the public media domain', () => {
  assert.equal(normalizePublicMediaUrl('https://b1d0aa9b3c81917a0f74af68f1e38fe2.r2.cloudflarestorage.com/aheadterra-media/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png'), 'https://media.aheadterra.com/aheadterra/media/public/OrnateLordGaneshaTemplePoster-1.png')
  assert.equal(normalizePublicMediaUrl('https://cms.aheadterra.com/api/public-media/file/diwali1-7.png'), 'https://media.aheadterra.com/aheadterra/media/public/diwali1-7.png')
  assert.equal(normalizePublicMediaUrl('https://cms.aheadterra.com/api/public-media/file/diwali1-7-400x300.png'), 'https://media.aheadterra.com/aheadterra/media/public/diwali1-7-400x300.png')
})

test('accepts local and production Payload public file URLs', () => {
  assert.equal(isSafePayloadPublicMediaUrl('http://localhost:3100/api/public-media/file/diwali1-7.png'), true)
  assert.equal(isSafePayloadPublicMediaUrl(validDocument.url), true)
  assert.equal(isSafePayloadPublicMediaUrl('/api/public-media/file/travel/Ganesha.png'), true)
  assert.equal(isSafePayloadPublicMediaUrl('https://media.aheadterra.com/aheadterra/media/public/diwali1-7.png'), true)
  assert.equal(isSafePayloadPublicMediaUrl('https://media.aheadterra.com/aheadterra/media/public/object-123/diwali1-7-400x300.png'), true)
})

test('rejects private external traversal and manipulated URLs', () => {
  assert.equal(isSafePayloadPublicMediaUrl('https://evil.example/file.png'), false)
  assert.equal(isSafePayloadPublicMediaUrl('https://cms.aheadterra.com/api/public-media/file/aheadterra/media/private/test.png'), false)
  assert.equal(isSafePayloadPublicMediaUrl('https://cms.aheadterra.com/api/public-media/file/../test.png'), false)
  assert.equal(isSafePayloadPublicMediaUrl('https://cms.aheadterra.com/api/public-media/file/travel%2F..%2Ftest.png'), false)
  assert.equal(isSafePayloadPublicMediaUrl('https://cms.aheadterra.com/api/public-media/file/test.png?prefix=aheadterra/media/private'), false)
})

test('accepts only supported image MIME types', () => {
  assert.equal(isAllowedCmsImageMimeType('image/jpeg'), true)
  assert.equal(isAllowedCmsImageMimeType('image/png'), true)
  assert.equal(isAllowedCmsImageMimeType('image/webp'), true)
  assert.equal(isAllowedCmsImageMimeType('image/avif'), true)
  assert.equal(isAllowedCmsImageMimeType('image/svg+xml'), false)
  assert.equal(isAllowedCmsImageMimeType('application/pdf'), false)
})

test('builds Payload siteKey filtering and pagination query', () => {
  const query = buildPublicMediaQuery({ siteKey: 'aheadterra', page: 3, limit: 50 })
  assert.match(query, /page=3/)
  assert.match(query, /limit=50/)
  assert.match(query, /pagination=true/)
  assert.match(query, /where%5BsiteKey%5D%5Bin%5D=aheadterra/)
})

test('paginates through all public-media pages', async () => {
  const calls = []
  const fetchImpl = async (url) => {
    calls.push(url)
    if (url.includes('page=1')) {
      return { ok: true, json: async () => ({ docs: [validDocument], hasNextPage: true, nextPage: 2 }) }
    }
    return { ok: true, json: async () => ({ docs: [{ ...validDocument, filename: 'Second.png', url: 'https://cms.aheadterra.com/api/public-media/file/Second.png' }], hasNextPage: false, nextPage: null }) }
  }

  const documents = await fetchCmsPublicMedia({ siteKey: 'aheadterra', fetchImpl })
  assert.equal(documents.length, 2)
  assert.equal(calls.length, 2)
})

test('CMS endpoints stay local in development and production in production', async () => {
  const source = await readFile(new URL('../lib/cmsEndpoints.js', import.meta.url), 'utf8')
  const helper = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
  assert.deepEqual(helper.getCmsEndpoints('development'), {
    origin: 'http://localhost:3100',
    publicMedia: 'http://localhost:3100/api/public-media',
    websiteContent: 'http://localhost:3100/api/website-content',
    cmsAuthMe: 'http://localhost:3100/api/cms-auth/me',
    publicMediaUploadAuthorize: 'http://localhost:3100/api/cms-auth/public-media-upload/authorize',
    publicMediaUploadConfirm: 'http://localhost:3100/api/cms-auth/public-media-upload/confirm',
  })
  assert.equal(helper.getCmsEndpoints('production').publicMedia, 'https://cms.aheadterra.com/api/public-media')
  assert.equal(helper.getCmsServerEndpoints('production').cmsAuthMe, 'https://service-marketplace-vz1w.vercel.app/api/cms-auth/me')
  assert.deepEqual(helper.getCmsServerEndpoints('development'), helper.getCmsEndpoints('development'))
})

test('browser JWT helper reads localStorage, mirrors production tokens, and never exposes them server-side', async () => {
  const source = await readFile(new URL('../lib/cmsEndpoints.js', import.meta.url), 'utf8')
  const helper = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`)
  const originalWindow = globalThis.window
  let cookie = ''
  globalThis.window = {
    localStorage: { getItem: (key) => key === 'token' ? 'test-jwt-not-a-secret' : null },
    location: { protocol: 'https:', hostname: 'aheadterra.com' },
    document: {
      get cookie() { return cookie },
      set cookie(value) { cookie = value.split(';')[0] },
    },
  }
  try {
    assert.equal(helper.getBrowserAheadTerraJwt(), 'test-jwt-not-a-secret')
    assert.equal(helper.getBrowserBearerAuthorization(), 'Bearer test-jwt-not-a-secret')
    assert.match(cookie, /^aheadterra_editor_jwt=/)
    globalThis.window.localStorage.getItem = () => null
    assert.equal(helper.getBrowserAheadTerraJwt(), 'test-jwt-not-a-secret')
    helper.clearBrowserAheadTerraJwt(globalThis.window)
    assert.equal(cookie, 'aheadterra_editor_jwt=')
    assert.equal(helper.getBrowserAheadTerraJwt(globalThis.window), '')
  } finally {
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  }
})

test('direct upload rejects missing browser JWT', async () => {
  const originalWindow = globalThis.window
  delete globalThis.window
  try {
    const blob = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' })
    blob.name = 'missing-token.png'
    const result = await import('../lib/mediaUpload.js').then((m) => m.uploadPublicMediaDirect({ file: blob, altText: 'Auth test', siteKey: 'aheadterra', token: '' }))
    assert.equal(result.status, 401)
  } finally {
    if (originalWindow !== undefined) globalThis.window = originalWindow
  }
})

test('uses fallback for missing invalid unavailable media', async () => {
  assert.equal(resolveCmsPublicImage({ documents: [], fallbackSrc: '/images/fallback.jpg' }), '/images/fallback.jpg')
  assert.equal(resolveCmsPublicImage({ documents: [{ ...validDocument, mimeType: 'image/svg+xml' }], fallbackSrc: '/images/fallback.jpg' }), '/images/fallback.jpg')

  const unavailable = await getCmsPublicImage({ fallbackSrc: '/images/fallback.jpg', fetchImpl: async () => ({ ok: false }) })
  assert.equal(unavailable, '/images/fallback.jpg')
})

test('handles malformed CMS responses and network failures', async () => {
  const malformed = await fetchCmsPublicMedia({ fetchImpl: async () => ({ ok: true, json: async () => ({ docs: null }) }) })
  assert.deepEqual(malformed, [])

  const networkFailure = await fetchCmsPublicMedia({ fetchImpl: async () => { throw new Error('network unavailable') } })
  assert.deepEqual(networkFailure, [])
})

test('rejects browser CMS execution and normalizes local fallbacks', async () => {
  const originalWindow = globalThis.window
  globalThis.window = {}
  try {
    await assert.rejects(() => fetchCmsPublicMedia({}), /server/)
  } finally {
    if (originalWindow === undefined) delete globalThis.window
    else globalThis.window = originalWindow
  }

  assert.equal(normalizeLocalFallbackSrc('/images/fallback.jpg'), '/images/fallback.jpg')
  assert.equal(normalizeLocalFallbackSrc('https://evil.example/fallback.jpg'), null)
  assert.equal(normalizeLocalFallbackSrc('/images/../fallback.jpg'), null)
})

test('resolves the Ganesha and Lakshmi print filename with its AheadTerra site key', () => {
  const ganeshaDocument = {
    filename: 'GaneshaandLakshmiTempleBlessings1.png',
    mimeType: 'image/png',
    siteKey: 'aheadterra',
    url: 'https://cms.aheadterra.com/api/public-media/file/GaneshaandLakshmiTempleBlessings1.png',
  }
  assert.equal(resolveCmsPublicImage({
    documents: [ganeshaDocument],
    filename: 'GaneshaandLakshmiTempleBlessings1.png',
    fallbackSrc: '/images/Ganesha1.JPG',
  }), 'https://media.aheadterra.com/aheadterra/media/public/GaneshaandLakshmiTempleBlessings1.png')
})
