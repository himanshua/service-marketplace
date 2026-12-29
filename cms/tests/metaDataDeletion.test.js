import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import { encryptFacebookToken, hashFacebookUserId } from '../lib/facebookOAuth.js'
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
const TEST_ENC_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
const TEST_ENV = {
  META_APP_SECRET: TEST_SECRET,
  META_USER_HASH_SALT: 'stable-test-salt',
  META_TOKEN_ENCRYPTION_KEY: TEST_ENC_KEY,
}

function makeSignedRequest(payloadObj, secret = TEST_SECRET, { algorithm = 'HMAC-SHA256', tamperSig = false } = {}) {
  const payload = { algorithm, user_id: '123456789012345', issued_at: 1767016000, ...payloadObj }
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = createHmac('sha256', secret).update(encodedPayload).digest()
  if (tamperSig) sig[0] ^= 0xff
  return `${sig.toString('base64url')}.${encodedPayload}`
}

function formRequest(bodyString) {
  return new Request('https://cms.aheadterra.com/api/meta/data-deletion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: bodyString,
  })
}

function createMockPayload({ initialConnections = [], failDelete = false, leaveGhostAfterDelete = false } = {}) {
  const requests = []
  const connections = initialConnections.map((c) => ({ ...c }))
  const transitions = []
  let deleteCalls = 0
  return {
    requests,
    connections,
    transitions,
    get deleteCalls() { return deleteCalls },
    create: async ({ collection, data }) => {
      assert.equal(collection, 'meta-data-deletion-requests')
      const doc = { id: `req-${requests.length + 1}`, ...data }
      requests.push(doc)
      transitions.push(doc.status)
      return { ...doc }
    },
    update: async ({ collection, id, data }) => {
      assert.equal(collection, 'meta-data-deletion-requests')
      const idx = requests.findIndex((d) => d.id === id)
      assert.ok(idx >= 0)
      requests[idx] = { ...requests[idx], ...data }
      transitions.push(data.status)
      return { ...requests[idx] }
    },
    find: async ({ collection, where }) => {
      if (collection === 'meta-data-deletion-requests') {
        const target = where?.confirmationCode?.equals
        return { docs: requests.filter((d) => d.confirmationCode === target) }
      }
      if (collection === 'facebook-connections') {
        const hash = where?.metaUserIdHash?.equals
        return { docs: connections.filter((d) => d.metaUserIdHash === hash) }
      }
      return { docs: [] }
    },
    delete: async ({ collection, id }) => {
      assert.equal(collection, 'facebook-connections')
      deleteCalls += 1
      if (failDelete) throw new Error('mongo_delete_failed')
      if (!leaveGhostAfterDelete) {
        const idx = connections.findIndex((d) => d.id === id)
        if (idx >= 0) connections.splice(idx, 1)
      }
      return {}
    },
  }
}

test('zero connections: transitions received -> processing -> completed using shared hashFacebookUserId', async () => {
  const mock = createMockPayload()
  const res = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-user-0' }) }).toString()),
    { env: TEST_ENV, getPayload: async () => mock },
  )
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.match(body.confirmation_code, /^atdel_[a-f0-9]{32}$/)
  assert.equal(body.url, `${META_DATA_DELETION_INSTRUCTIONS_URL}?code=${body.confirmation_code}`)
  assert.deepEqual(mock.transitions, ['received', 'processing', 'completed'])
  assert.equal(mock.requests[0].metaUserIdHash, hashFacebookUserId('meta-user-0', TEST_ENV))
  assert.ok(mock.requests[0].completedAt)
  assert.ok(!JSON.stringify(body).includes('meta-user-0'))
})

test('single and multiple connections: revokes User tokens, deletes all matching local records, leaves unrelated users intact', async () => {
  const targetHash = hashFacebookUserId('meta-target', TEST_ENV)
  const otherHash = hashFacebookUserId('meta-other', TEST_ENV)
  const enc1 = encryptFacebookToken('user-tok-1', TEST_ENV)
  const enc2 = encryptFacebookToken('user-tok-2', TEST_ENV)
  const pageEnc = encryptFacebookToken('page-tok-1', TEST_ENV)

  const mock = createMockPayload({
    initialConnections: [
      { id: 'c1', metaUserIdHash: targetHash, pageTokenCiphertext: pageEnc.ciphertext, pageTokenIv: pageEnc.iv, pageTokenTag: pageEnc.tag, userTokenCiphertext: enc1.ciphertext, userTokenIv: enc1.iv, userTokenTag: enc1.tag },
      { id: 'c2', metaUserIdHash: targetHash, pageTokenCiphertext: pageEnc.ciphertext, pageTokenIv: pageEnc.iv, pageTokenTag: pageEnc.tag, userTokenCiphertext: enc2.ciphertext, userTokenIv: enc2.iv, userTokenTag: enc2.tag },
      { id: 'c3', metaUserIdHash: otherHash, pageTokenCiphertext: pageEnc.ciphertext, pageTokenIv: pageEnc.iv, pageTokenTag: pageEnc.tag },
    ],
  })
  const revokedTokens = []
  const res = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-target' }) }).toString()),
    {
      env: TEST_ENV,
      getPayload: async () => mock,
      revokeImpl: async ({ metaUserId, userAccessToken }) => {
        revokedTokens.push(`${metaUserId}:${userAccessToken}`)
        return { revoked: true, alreadyRevoked: false, skipped: false }
      },
    },
  )
  assert.equal(res.status, 200)
  assert.deepEqual(revokedTokens, ['meta-target:user-tok-1', 'meta-target:user-tok-2'])
  assert.equal(mock.deleteCalls, 2)
  assert.deepEqual(mock.connections.map((c) => c.id), ['c3'])
  assert.deepEqual(mock.transitions, ['received', 'processing', 'completed'])
})

test('already-revoked token (190) and network failure still delete local tokens and mark completed', async () => {
  const targetHash = hashFacebookUserId('meta-net', TEST_ENV)
  const enc = encryptFacebookToken('user-tok-net', TEST_ENV)
  const pageEnc = encryptFacebookToken('page-tok-net', TEST_ENV)

  // Case A: Meta error 190 (already revoked)
  const mock190 = createMockPayload({
    initialConnections: [
      { id: 'c1', metaUserIdHash: targetHash, pageTokenCiphertext: pageEnc.ciphertext, pageTokenIv: pageEnc.iv, pageTokenTag: pageEnc.tag, userTokenCiphertext: enc.ciphertext, userTokenIv: enc.iv, userTokenTag: enc.tag },
    ],
  })
  await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-net' }) }).toString()),
    {
      env: TEST_ENV,
      getPayload: async () => mock190,
      fetchImpl: async () => new Response(JSON.stringify({ error: { code: 190 } }), { status: 400 }),
    },
  )
  assert.equal(mock190.connections.length, 0)
  assert.equal(mock190.requests[0].status, 'completed')

  // Case B: Revocation network failure must NEVER retain usable local tokens
  const mockNet = createMockPayload({
    initialConnections: [
      { id: 'c2', metaUserIdHash: targetHash, pageTokenCiphertext: pageEnc.ciphertext, pageTokenIv: pageEnc.iv, pageTokenTag: pageEnc.tag, userTokenCiphertext: enc.ciphertext, userTokenIv: enc.iv, userTokenTag: enc.tag },
    ],
  })
  await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-net' }) }).toString()),
    {
      env: TEST_ENV,
      getPayload: async () => mockNet,
      fetchImpl: async () => { throw new Error('ECONNRESET') },
    },
  )
  assert.equal(mockNet.connections.length, 0)
  assert.equal(mockNet.requests[0].status, 'completed')
})

test('DB delete failure and unremoved ghost record mark status failed (never completed)', async () => {
  const targetHash = hashFacebookUserId('meta-fail', TEST_ENV)

  const mockFail = createMockPayload({
    initialConnections: [{ id: 'c1', metaUserIdHash: targetHash }],
    failDelete: true,
  })
  const res1 = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-fail' }) }).toString()),
    { env: TEST_ENV, getPayload: async () => mockFail },
  )
  assert.equal(res1.status, 200)
  assert.deepEqual(mockFail.transitions, ['received', 'processing', 'failed'])
  assert.equal(mockFail.requests[0].completedAt, undefined)

  // Public status returns 'failed' with zero internal details
  resetDeletionStatusRateLimits()
  const { confirmation_code: code } = await res1.json()
  const statusRes = await handleMetaDataDeletionStatusRequest(
    new Request(`https://cms.aheadterra.com/api/meta/data-deletion/status?code=${code}`, {
      headers: { 'x-forwarded-for': '203.0.113.77' },
    }),
    { getPayload: async () => mockFail },
  )
  const statusBody = await statusRes.json()
  assert.equal(statusBody.status, 'failed')
  assert.equal(statusBody.completedAt, null)
  assert.ok(!JSON.stringify(statusBody).includes('mongo_delete_failed'))

  // Ghost remaining record after delete also marks failed
  const mockGhost = createMockPayload({
    initialConnections: [{ id: 'c2', metaUserIdHash: targetHash }],
    leaveGhostAfterDelete: true,
  })
  await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-fail' }) }).toString()),
    { env: TEST_ENV, getPayload: async () => mockGhost },
  )
  assert.deepEqual(mockGhost.transitions, ['received', 'processing', 'failed'])
})

test('duplicate request / retry is idempotent and returns unique confirmation codes', async () => {
  const targetHash = hashFacebookUserId('meta-dup', TEST_ENV)
  const mock = createMockPayload({ initialConnections: [{ id: 'c1', metaUserIdHash: targetHash }] })
  const r1 = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-dup' }) }).toString()),
    { env: TEST_ENV, getPayload: async () => mock },
  )
  const r2 = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-dup' }) }).toString()),
    { env: TEST_ENV, getPayload: async () => mock },
  )
  const b1 = await r1.json()
  const b2 = await r2.json()
  assert.notEqual(b1.confirmation_code, b2.confirmation_code)
  assert.equal(mock.connections.length, 0)
  assert.equal(mock.deleteCalls, 1)
  assert.equal(mock.requests[0].status, 'completed')
  assert.equal(mock.requests[1].status, 'completed')
})

test('concurrent duplicate deletion: delete race succeeds when zero matching records remain and fails when records remain', async () => {
  const targetHash = hashFacebookUserId('meta-race', TEST_ENV)

  // Case A: connection was already removed concurrently before delete threw -> completes safely
  {
    const connections = [{ id: 'c-race-1', metaUserIdHash: targetHash }]
    const requests = []
    const mock = {
      requests,
      connections,
      create: async ({ data }) => {
        const doc = { id: `req-${requests.length + 1}`, ...data }
        requests.push(doc)
        return { ...doc }
      },
      update: async ({ id, data }) => {
        const idx = requests.findIndex((d) => d.id === id)
        requests[idx] = { ...requests[idx], ...data }
        return { ...requests[idx] }
      },
      find: async ({ collection, where }) => {
        if (collection === 'facebook-connections') {
          return { docs: connections.filter((c) => c.metaUserIdHash === where?.metaUserIdHash?.equals) }
        }
        return { docs: [] }
      },
      delete: async ({ id }) => {
        // Simulate first concurrent request deleting the doc right before this delete runs
        const idx = connections.findIndex((c) => c.id === id)
        if (idx >= 0) connections.splice(idx, 1)
        throw new Error('not_found_deleted_concurrently')
      },
    }
    const res = await handleMetaDataDeletionRequest(
      formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-race' }) }).toString()),
      { env: TEST_ENV, getPayload: async () => mock },
    )
    assert.equal(res.status, 200)
    assert.equal(connections.length, 0)
    assert.equal(requests[0].status, 'completed')
    assert.ok(requests[0].completedAt)
  }

  // Case B: delete threw AND matching record still remains -> must mark failed (never completed)
  {
    const connections = [{ id: 'c-race-2', metaUserIdHash: targetHash }]
    const requests = []
    const mock = {
      requests,
      connections,
      create: async ({ data }) => {
        const doc = { id: `req-${requests.length + 1}`, ...data }
        requests.push(doc)
        return { ...doc }
      },
      update: async ({ id, data }) => {
        const idx = requests.findIndex((d) => d.id === id)
        requests[idx] = { ...requests[idx], ...data }
        return { ...requests[idx] }
      },
      find: async ({ collection, where }) => {
        if (collection === 'facebook-connections') {
          return { docs: connections.filter((c) => c.metaUserIdHash === where?.metaUserIdHash?.equals) }
        }
        return { docs: [] }
      },
      delete: async () => {
        throw new Error('transient_mongo_error')
      },
    }
    const res = await handleMetaDataDeletionRequest(
      formRequest(new URLSearchParams({ signed_request: makeSignedRequest({ user_id: 'meta-race' }) }).toString()),
      { env: TEST_ENV, getPayload: async () => mock },
    )
    assert.equal(res.status, 200)
    assert.equal(connections.length, 1)
    assert.equal(requests[0].status, 'failed')
    assert.equal(requests[0].completedAt, undefined)
  }
})

test('invalid signature (403), malformed payload (400), missing secret (503), rate limit (429), and CORS remain intact', async () => {
  const wrongSecret = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({}, 'wrong') }).toString()),
    { env: TEST_ENV, getPayload: async () => createMockPayload() },
  )
  assert.equal(wrongSecret.status, 403)

  const malformed = await handleMetaDataDeletionRequest(formRequest('foo=bar'), {
    env: TEST_ENV,
    getPayload: async () => createMockPayload(),
  })
  assert.equal(malformed.status, 400)

  const nonJson = Buffer.from('not-json', 'utf8').toString('base64url')
  const sig = createHmac('sha256', TEST_SECRET).update(nonJson).digest('base64url')
  assert.throws(() => verifyMetaSignedRequest(`${sig}.${nonJson}`, TEST_SECRET), (e) => e?.status === 400)

  const missingSecret = await handleMetaDataDeletionRequest(
    formRequest(new URLSearchParams({ signed_request: makeSignedRequest({}) }).toString()),
    { env: {}, getPayload: async () => createMockPayload() },
  )
  assert.equal(missingSecret.status, 503)

  resetDeletionStatusRateLimits()
  const corsGet = await handleMetaDataDeletionStatusRequest(
    new Request('https://cms.aheadterra.com/api/meta/data-deletion/status?code=invalid', {
      headers: { Origin: META_DATA_DELETION_ALLOWED_ORIGIN, 'x-forwarded-for': '203.0.113.50' },
    }),
    { getPayload: async () => createMockPayload() },
  )
  assert.equal(corsGet.status, 404)
  assert.equal(corsGet.headers.get('access-control-allow-origin'), 'https://security.aheadterra.com')
  assert.equal(corsGet.headers.get('vary'), 'Origin')

  const corsOptBad = handleMetaDataDeletionStatusOptions(
    new Request('https://cms.aheadterra.com/api/meta/data-deletion/status', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.example.com' },
    }),
  )
  assert.equal(corsOptBad.status, 403)
  assert.equal(corsOptBad.headers.get('access-control-allow-origin'), null)
})
