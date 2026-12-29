import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import {
  META_DATA_DELETION_ALLOWED_ORIGIN,
  META_DATA_DELETION_INSTRUCTIONS_URL,
  handleMetaDataDeletionRequest,
  handleMetaDataDeletionStatusOptions,
  handleMetaDataDeletionStatusRequest,
  resetDeletionStatusRateLimits,
  verifyMetaSignedRequest,
} from '../lib/metaDataDeletion.js'

const TEST_SECRET = 'test-meta-app-secret-0123456789abcdef'

function makeSignedRequest(payloadObj, secret = TEST_SECRET, { algorithm = 'HMAC-SHA256', tamperSig = false } = {}) {
  const payload = { algorithm, user_id: '123456789012345', issued_at: 1767016000, ...payloadObj }
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = createHmac('sha256', secret).update(encodedPayload).digest()
  if (tamperSig) sig[0] ^= 0xff
  const encodedSig = sig.toString('base64url')
  return `${encodedSig}.${encodedPayload}`
}

function formRequest(bodyString) {
  return new Request('https://cms.aheadterra.com/api/meta/data-deletion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: bodyString,
  })
}

function createMockPayload() {
  const docs = []
  return {
    docs,
    create: async ({ collection, data }) => {
      assert.equal(collection, 'meta-data-deletion-requests')
      const doc = { id: `req-${docs.length + 1}`, ...data }
      docs.push(doc)
      return doc
    },
    find: async ({ collection, where }) => {
      assert.equal(collection, 'meta-data-deletion-requests')
      const target = where?.confirmationCode?.equals
      return { docs: docs.filter((d) => d.confirmationCode === target) }
    },
  }
}

test('valid signed_request persists status received with hashed user ID and returns unique confirmation code', async () => {
  const mock = createMockPayload()
  const getPayload = async () => mock

  const sr1 = makeSignedRequest({ user_id: 'meta-user-999' })
  const sr2 = makeSignedRequest({ user_id: 'meta-user-999' })

  const r1 = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: sr1 }).toString()),
    { env: { META_APP_SECRET: TEST_SECRET, PAYLOAD_SECRET: 'salt-1' }, getPayload },
  )
  const r2 = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: sr2 }).toString()),
    { env: { META_APP_SECRET: TEST_SECRET, PAYLOAD_SECRET: 'salt-1' }, getPayload },
  )

  assert.equal(r1.status, 200)
  assert.equal(r2.status, 200)
  const b1 = await r1.json()
  const b2 = await r2.json()

  assert.match(b1.confirmation_code, /^atdel_[a-f0-9]{32}$/)
  assert.match(b2.confirmation_code, /^atdel_[a-f0-9]{32}$/)
  assert.notEqual(b1.confirmation_code, b2.confirmation_code)
  assert.equal(b1.url, `${META_DATA_DELETION_INSTRUCTIONS_URL}?code=${b1.confirmation_code}`)

  // Stored doc is strictly 'received' (never 'completed') and hashes meta user ID
  assert.equal(mock.docs.length, 2)
  assert.equal(mock.docs[0].status, 'received')
  assert.equal(mock.docs[0].confirmationCode, b1.confirmation_code)
  assert.match(mock.docs[0].metaUserIdHash, /^[a-f0-9]{64}$/)
  assert.ok(!JSON.stringify(mock.docs[0]).includes('meta-user-999'))
  assert.ok(!JSON.stringify(b1).includes('meta-user-999'))
  assert.ok(!JSON.stringify(b1).includes(TEST_SECRET))
})

test('status GET returns safe status without PII, returns identical 404 for malformed/unknown codes, and enforces rate limit', async () => {
  resetDeletionStatusRateLimits()
  const mock = createMockPayload()
  const getPayload = async () => mock

  const createRes = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-user-42' }) }).toString()),
    { env: { META_APP_SECRET: TEST_SECRET, PAYLOAD_SECRET: 'salt-1' }, getPayload },
  )
  const { confirmation_code: code } = await createRes.json()

  // Known received request
  const okRes = await handleMetaDataDeletionStatusRequest(
    new Request(`https://cms.aheadterra.com/api/meta/data-deletion/status?code=${code}`, {
      headers: { 'x-forwarded-for': '203.0.113.10' },
    }),
    { getPayload },
  )
  assert.equal(okRes.status, 200)
  const okBody = await okRes.json()
  assert.deepEqual(Object.keys(okBody).sort(), ['completedAt', 'ok', 'receivedAt', 'status'])
  assert.equal(okBody.status, 'received')
  assert.equal(okBody.completedAt, null)
  assert.ok(!JSON.stringify(okBody).includes('meta-user-42'))
  assert.ok(!JSON.stringify(okBody).includes(mock.docs[0].metaUserIdHash))

  // Identical 404 for malformed and unknown valid-format codes
  const badRes = await handleMetaDataDeletionStatusRequest(
    new Request('https://cms.aheadterra.com/api/meta/data-deletion/status?code=invalid', {
      headers: { 'x-forwarded-for': '203.0.113.11' },
    }),
    { getPayload },
  )
  const missingRes = await handleMetaDataDeletionStatusRequest(
    new Request(`https://cms.aheadterra.com/api/meta/data-deletion/status?code=atdel_${'0'.repeat(32)}`, {
      headers: { 'x-forwarded-for': '203.0.113.12' },
    }),
    { getPayload },
  )
  assert.equal(badRes.status, 404)
  assert.equal(missingRes.status, 404)
  assert.deepEqual(await badRes.json(), await missingRes.json())

  // Rate limit returns 429
  resetDeletionStatusRateLimits()
  const rl1 = await handleMetaDataDeletionStatusRequest(
    new Request(`https://cms.aheadterra.com/api/meta/data-deletion/status?code=${code}`, {
      headers: { 'x-forwarded-for': '203.0.113.99' },
    }),
    { getPayload, maxRequests: 2 },
  )
  const rl2 = await handleMetaDataDeletionStatusRequest(
    new Request(`https://cms.aheadterra.com/api/meta/data-deletion/status?code=${code}`, {
      headers: { 'x-forwarded-for': '203.0.113.99' },
    }),
    { getPayload, maxRequests: 2 },
  )
  const rl3 = await handleMetaDataDeletionStatusRequest(
    new Request(`https://cms.aheadterra.com/api/meta/data-deletion/status?code=${code}`, {
      headers: { 'x-forwarded-for': '203.0.113.99' },
    }),
    { getPayload, maxRequests: 2 },
  )
  assert.equal(rl1.status, 200)
  assert.equal(rl2.status, 200)
  assert.equal(rl3.status, 429)
})

test('invalid signature is rejected with 403', async () => {
  const wrongSecret = makeSignedRequest({}, 'wrong-secret')
  const tampered = makeSignedRequest({}, TEST_SECRET, { tamperSig: true })

  for (const sr of [wrongSecret, tampered]) {
    const res = await handleMetaDataDeletionRequest(
      formRequest(new URLSearchParams({ signed_request: sr }).toString()),
      { env: { META_APP_SECRET: TEST_SECRET }, getPayload: async () => createMockPayload() },
    )
    assert.equal(res.status, 403)
    const body = await res.json()
    assert.equal(body.ok, false)
    assert.equal(body.reason, 'invalid_signature')
  }
})

test('missing or malformed signed_request is rejected with 400', async () => {
  const cases = [
    '',
    'foo=bar',
    'signed_request=not-a-dotted-token',
    `signed_request=${encodeURIComponent(makeSignedRequest({ user_id: '' }))}`,
    `signed_request=${encodeURIComponent(makeSignedRequest({}, TEST_SECRET, { algorithm: 'HMAC-SHA1' }))}`,
    `signed_request=${encodeURIComponent('!!!.@@@')}`,
  ]

  for (const bodyStr of cases) {
    const res = await handleMetaDataDeletionRequest(formRequest(bodyStr), {
      env: { META_APP_SECRET: TEST_SECRET },
      getPayload: async () => createMockPayload(),
    })
    assert.equal(res.status, 400, `Expected 400 for body: ${bodyStr}`)
    const body = await res.json()
    assert.equal(body.ok, false)
  }

  const nonJsonPayload = Buffer.from('not-json', 'utf8').toString('base64url')
  const sig = createHmac('sha256', TEST_SECRET).update(nonJsonPayload).digest('base64url')
  assert.throws(
    () => verifyMetaSignedRequest(`${sig}.${nonJsonPayload}`, TEST_SECRET),
    (err) => err?.code === 'invalid_signed_request' && err.status === 400,
  )
})

test('missing META_APP_SECRET fails closed with 503', async () => {
  const sr = makeSignedRequest({})
  const res = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: sr }).toString()),
    { env: {}, getPayload: async () => createMockPayload() },
  )
  assert.equal(res.status, 503)
  const body = await res.json()
  assert.equal(body.ok, false)
  assert.equal(body.reason, 'meta_not_configured')
})

test('status endpoint CORS allows only exact https://security.aheadterra.com origin with Vary: Origin and never wildcard', async () => {
  resetDeletionStatusRateLimits()
  const mock = createMockPayload()
  const getPayload = async () => mock

  // Allowed origin GET
  const allowedGet = await handleMetaDataDeletionStatusRequest(
    new Request('https://cms.aheadterra.com/api/meta/data-deletion/status?code=invalid', {
      headers: { Origin: META_DATA_DELETION_ALLOWED_ORIGIN, 'x-forwarded-for': '203.0.113.50' },
    }),
    { getPayload },
  )
  assert.equal(allowedGet.status, 404)
  assert.equal(allowedGet.headers.get('access-control-allow-origin'), 'https://security.aheadterra.com')
  assert.equal(allowedGet.headers.get('vary'), 'Origin')
  assert.equal(allowedGet.headers.get('access-control-allow-methods'), 'GET, OPTIONS')
  assert.notEqual(allowedGet.headers.get('access-control-allow-origin'), '*')

  // Disallowed origin GET receives no Access-Control-Allow-Origin
  const disallowedGet = await handleMetaDataDeletionStatusRequest(
    new Request('https://cms.aheadterra.com/api/meta/data-deletion/status?code=invalid', {
      headers: { Origin: 'https://evil.example.com', 'x-forwarded-for': '203.0.113.51' },
    }),
    { getPayload },
  )
  assert.equal(disallowedGet.headers.get('access-control-allow-origin'), null)
  assert.equal(disallowedGet.headers.get('vary'), 'Origin')

  // Allowed origin OPTIONS preflight returns 204
  const allowedOpt = handleMetaDataDeletionStatusOptions(
    new Request('https://cms.aheadterra.com/api/meta/data-deletion/status', {
      method: 'OPTIONS',
      headers: { Origin: META_DATA_DELETION_ALLOWED_ORIGIN },
    }),
  )
  assert.equal(allowedOpt.status, 204)
  assert.equal(allowedOpt.headers.get('access-control-allow-origin'), 'https://security.aheadterra.com')
  assert.equal(allowedOpt.headers.get('vary'), 'Origin')
  assert.equal(allowedOpt.headers.get('access-control-allow-methods'), 'GET, OPTIONS')

  // Disallowed origin OPTIONS preflight returns 403
  const disallowedOpt = handleMetaDataDeletionStatusOptions(
    new Request('https://cms.aheadterra.com/api/meta/data-deletion/status', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example.com' },
    }),
  )
  assert.equal(disallowedOpt.status, 403)
  assert.equal(disallowedOpt.headers.get('access-control-allow-origin'), null)
  assert.equal(disallowedOpt.headers.get('vary'), 'Origin')
})
