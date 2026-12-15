import test from 'node:test'
import assert from 'node:assert/strict'
import { handleRequest, resolvePublicObjectKey } from '../src/index.js'

function makeObject(overrides = {}) {
  return {
    size: 1234,
    httpEtag: 'abc123',
    httpMetadata: { contentType: 'image/png' },
    body: new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('test-image'))
        controller.close()
      },
    }),
    writeHttpMetadata(headers) {
      headers.set('Content-Type', overrides.contentType || 'image/png')
    },
    ...overrides,
  }
}

const mockEnv = (object) => ({
  MEDIA_BUCKET: {
    get: async (key) => {
      if (key === 'aheadterra/media/public/photo.png' || key === 'aheadterra/media/public/travel/Ganesha.png') return object
      return null
    },
    head: async (key) => {
      if (key === 'aheadterra/media/public/photo.png' || key === 'aheadterra/media/public/travel/Ganesha.png') return object
      return null
    },
  },
})

test('maps clean public URLs to the verified public R2 prefix', () => {
  assert.equal(resolvePublicObjectKey('https://media.aheadterra.com/photo.png'), 'aheadterra/media/public/photo.png')
})

test('maps flat and nested public URLs to the verified public R2 prefix', () => {
  assert.equal(resolvePublicObjectKey('https://media.aheadterra.com/photo.png'), 'aheadterra/media/public/photo.png')
  assert.equal(resolvePublicObjectKey('https://media.aheadterra.com/travel/Ganesha.png'), 'aheadterra/media/public/travel/Ganesha.png')
  assert.equal(resolvePublicObjectKey('https://media.aheadterra.com/travel/2026%20Ganesha.png'), 'aheadterra/media/public/travel/2026 Ganesha.png')
})

test('serves public objects for GET and HEAD', async () => {
  const env = mockEnv(makeObject())

  const getResponse = await handleRequest(new Request('https://media.aheadterra.com/photo.png'), env)
  assert.equal(getResponse.status, 200)
  assert.equal(getResponse.headers.get('Content-Type'), 'image/png')
  assert.equal(getResponse.headers.get('Content-Length'), '1234')
  assert.equal(getResponse.headers.get('ETag'), '"abc123"')
  assert.equal(getResponse.headers.get('X-Content-Type-Options'), 'nosniff')

  const headResponse = await handleRequest(new Request('https://media.aheadterra.com/photo.png', { method: 'HEAD' }), env)
  assert.equal(headResponse.status, 200)
  assert.equal(headResponse.headers.get('Content-Length'), '1234')
  assert.equal(await headResponse.text(), '')
})

test('serves nested public objects for GET and HEAD', async () => {
  const env = mockEnv(makeObject())
  const getResponse = await handleRequest(new Request('https://media.aheadterra.com/travel/Ganesha.png'), env)
  assert.equal(getResponse.status, 200)

  const headResponse = await handleRequest(new Request('https://media.aheadterra.com/travel/Ganesha.png', { method: 'HEAD' }), env)
  assert.equal(headResponse.status, 200)
  assert.equal(await headResponse.text(), '')
})

test('denies private prefix, traversal and malformed paths', () => {
  const denied = [
    'https://media.aheadterra.com/../private.pdf',
    'https://media.aheadterra.com/%2e%2e/private.pdf',
    'https://media.aheadterra.com/%252e%252e/private.pdf',
    'https://media.aheadterra.com/aheadterra/media/private/private.pdf',
    'https://media.aheadterra.com/a\\b.png',
    'https://media.aheadterra.com/%00bad.png',
    'https://media.aheadterra.com/%',
    'https://media.aheadterra.com//photo.png',
    'https://media.aheadterra.com/travel/./Ganesha.png',
    'https://media.aheadterra.com/travel/../Ganesha.png',
    'https://media.aheadterra.com/travel//Ganesha.png',
    'https://media.aheadterra.com/travel///Ganesha.png',
    'https://media.aheadterra.com/%2fprivate.pdf',
    'https://media.aheadterra.com/%252fprivate.pdf',
    'https://media.aheadterra.com/travel%5CGanesha.png',
    'https://media.aheadterra.com/travel%255CGanesha.png',
    'https://media.aheadterra.com/aheadterra/media/public/photo.png',
  ]

  for (const url of denied) {
    assert.equal(resolvePublicObjectKey(url), null)
  }
})

test('private-prefix URL cannot be served', async () => {
  const response = await handleRequest(
    new Request('https://media.aheadterra.com/aheadterra/media/private/private.pdf'),
    mockEnv(makeObject()),
  )
  assert.equal(response.status, 400)
})

test('missing files return 404', async () => {
  const env = mockEnv(makeObject())
  const response = await handleRequest(new Request('https://media.aheadterra.com/missing.png'), env)
  assert.equal(response.status, 404)
})

test('unsupported methods return 405', async () => {
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
    const response = await handleRequest(new Request('https://media.aheadterra.com/photo.png', { method }), mockEnv(makeObject()))
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('Allow'), 'GET, HEAD')
  }
})
