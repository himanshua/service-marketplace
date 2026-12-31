import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import {
  THREADS_OAUTH_COOKIE,
  THREADS_REQUIRED_SCOPES,
  decryptThreadsToken,
  encryptThreadsToken,
  getValidThreadsAccessToken,
  handleThreadsCallback,
  handleThreadsConnect,
  handleThreadsDisconnect,
  handleThreadsPosts,
  handleThreadsStatus,
  signThreadsOAuthState,
  threadsEncryptionKey,
  verifyThreadsOAuthState,
} from '../lib/threadsOAuth.js'

const HEX_KEY_32 = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
const B64_KEY_32 = randomBytes(32).toString('base64')
const TEST_ENV = {
  THREADS_APP_ID: 'threads-app-id-test',
  THREADS_APP_SECRET: 'threads-app-secret-test',
  THREADS_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/threads/callback',
  THREADS_TOKEN_ENCRYPTION_KEY: HEX_KEY_32,
  PAYLOAD_SECRET: 'payload-secret-test',
}
const ADMIN_A = { id: 'admin-a', email: 'a@aheadterra.com', role: 'useradmin' }
const ADMIN_B = { id: 'admin-b', email: 'b@aheadterra.com', role: 'useradmin' }

function createStore(initialDocs = []) {
  const docs = initialDocs.map((d) => ({ ...d }))
  return {
    docs,
    find: async ({ where }) => ({
      docs: docs.filter((d) => (!where?.ownerId?.equals || d.ownerId === where.ownerId.equals)),
    }),
    create: async ({ data }) => {
      const created = { id: `th-${docs.length + 1}`, ...data }
      docs.push(created)
      return created
    },
    update: async ({ id, data }) => {
      const idx = docs.findIndex((d) => String(d.id) === String(id))
      if (idx < 0) throw new Error('Not found')
      docs[idx] = { ...docs[idx], ...data }
      return docs[idx]
    },
    delete: async ({ id }) => {
      const idx = docs.findIndex((d) => String(d.id) === String(id))
      if (idx >= 0) docs.splice(idx, 1)
      return { id }
    },
  }
}

test('threadsEncryptionKey requires dedicated 32-byte key and never falls back to META_TOKEN_ENCRYPTION_KEY', () => {
  assert.throws(
    () => threadsEncryptionKey({ META_TOKEN_ENCRYPTION_KEY: HEX_KEY_32 }),
    (err) => err?.code === 'threads_encryption_not_configured',
  )
  assert.throws(
    () => threadsEncryptionKey({ THREADS_TOKEN_ENCRYPTION_KEY: 'too-short' }),
    (err) => err?.code === 'threads_encryption_invalid',
  )
  assert.equal(threadsEncryptionKey({ THREADS_TOKEN_ENCRYPTION_KEY: HEX_KEY_32 }).length, 32)
  assert.equal(threadsEncryptionKey({ THREADS_TOKEN_ENCRYPTION_KEY: B64_KEY_32 }).length, 32)
})

test('AES-256-GCM encryptThreadsToken/decryptThreadsToken round-trips and detects tampering', () => {
  const enc = encryptThreadsToken('th-secret-token-xyz', TEST_ENV)
  assert.notEqual(enc.ciphertext, 'th-secret-token-xyz')
  assert.equal(decryptThreadsToken(enc, TEST_ENV), 'th-secret-token-xyz')
  assert.throws(
    () => decryptThreadsToken({ ...enc, tag: Buffer.alloc(16, 2).toString('base64') }, TEST_ENV),
    (err) => err?.code === 'threads_token_decrypt_failed',
  )
})

test('Threads OAuth state embeds exp, validates signature+expiry, and rejects tampered/expired values', () => {
  const nowMs = 1_700_000_000_000
  const signed = signThreadsOAuthState('nonce-1', TEST_ENV, { nowMs, ttlSeconds: 600 })
  assert.equal(signed.split('.').length, 3)
  assert.equal(verifyThreadsOAuthState(signed, TEST_ENV, { nowMs: nowMs + 599_000 }), true)
  assert.equal(verifyThreadsOAuthState(signed, TEST_ENV, { nowMs: nowMs + 601_000 }), false)
  assert.equal(verifyThreadsOAuthState(`${signed}z`, TEST_ENV, { nowMs }), false)
})

test('handleThreadsConnect enforces useradmin, fails closed when unconfigured, and sets HttpOnly Secure SameSite=Lax cookie', async () => {
  const denied = await handleThreadsConnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/threads/connect'),
    { env: TEST_ENV, adminUserImpl: async () => null },
  )
  assert.equal(denied.status, 403)

  const unconfigured = await handleThreadsConnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/threads/connect'),
    { env: { THREADS_TOKEN_ENCRYPTION_KEY: HEX_KEY_32, PAYLOAD_SECRET: 's' }, adminUserImpl: async () => ADMIN_A },
  )
  assert.equal(unconfigured.status, 503)

  const ok = await handleThreadsConnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/threads/connect'),
    { env: TEST_ENV, adminUserImpl: async () => ADMIN_A },
  )
  assert.equal(ok.status, 302)
  const location = ok.headers.get('location') || ''
  assert.match(location, /^https:\/\/threads\.net\/oauth\/authorize\?/)
  assert.deepEqual(THREADS_REQUIRED_SCOPES, ['threads_basic', 'threads_content_publish'])
  assert.equal(new URL(location).searchParams.get('scope'), 'threads_basic,threads_content_publish')
  const cookie = ok.headers.get('set-cookie') || ''
  assert.match(cookie, new RegExp(`${THREADS_OAUTH_COOKIE}=`))
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /Secure/i)
  assert.match(cookie, /SameSite=Lax/i)
})

test('handleThreadsCallback exchanges short->long token, encrypts storage, blocks CSRF and account mismatch', async () => {
  const state = signThreadsOAuthState('csrf-th-1', TEST_ENV)
  const store = createStore()
  const mockFetch = async (url) => {
    const u = String(url)
    if (u.endsWith('/oauth/access_token')) {
      return new Response(JSON.stringify({ access_token: 'short-tok-secret', user_id: 'th-user-1' }), { status: 200 })
    }
    if (u.includes('/access_token?grant_type=th_exchange_token')) {
      return new Response(JSON.stringify({ access_token: 'long-tok-secret', expires_in: 5184000 }), { status: 200 })
    }
    if (u.includes('/v1.0/me')) {
      return new Response(JSON.stringify({ id: 'th-user-1', username: 'aheadterra', name: 'AheadTerra' }), { status: 200 })
    }
    throw new Error(`Unexpected URL: ${u}`)
  }

  const badState = await handleThreadsCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/threads/callback?code=c1&state=${encodeURIComponent(state)}`, {
      headers: { Cookie: `${THREADS_OAUTH_COOKIE}=wrong` },
    }),
    { env: TEST_ENV, adminUserImpl: async () => ADMIN_A, getPayload: async () => store, fetchImpl: mockFetch },
  )
  assert.equal(badState.status, 302)
  assert.match(badState.headers.get('location') || '', /reason=oauth_state_invalid/)
  assert.equal(store.docs.length, 0)

  const ok = await handleThreadsCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/threads/callback?state=${encodeURIComponent(state)}&code=c1#_`, {
      headers: { Cookie: `${THREADS_OAUTH_COOKIE}=${encodeURIComponent(state)}` },
    }),
    { env: TEST_ENV, adminUserImpl: async () => ADMIN_A, getPayload: async () => store, fetchImpl: mockFetch },
  )
  assert.equal(ok.status, 302)
  assert.match(ok.headers.get('location') || '', /threads=connected/)
  assert.equal(store.docs.length, 1)
  assert.equal(store.docs[0].username, 'aheadterra')
  assert.doesNotMatch(JSON.stringify(store.docs[0]), /short-tok-secret|long-tok-secret/)

  // Cross-account silent overwrite rejected
  const mismatch = await handleThreadsCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/threads/callback?code=c2&state=${encodeURIComponent(state)}`, {
      headers: { Cookie: `${THREADS_OAUTH_COOKIE}=${encodeURIComponent(state)}` },
    }),
    {
      env: TEST_ENV,
      adminUserImpl: async () => ADMIN_A,
      getPayload: async () => store,
      fetchImpl: async (url) => {
        const u = String(url)
        if (u.endsWith('/oauth/access_token')) return new Response(JSON.stringify({ access_token: 's2', user_id: 'other' }), { status: 200 })
        if (u.includes('/access_token?')) return new Response(JSON.stringify({ access_token: 'l2', expires_in: 5184000 }), { status: 200 })
        return new Response(JSON.stringify({ id: 'th-user-999', username: 'other' }), { status: 200 })
      },
    },
  )
  assert.match(mismatch.headers.get('location') || '', /reason=threads_account_mismatch/)
  assert.equal(store.docs[0].threadsUserId, 'th-user-1')
})

test('getValidThreadsAccessToken single-flights refresh near expiry; handleThreadsPosts isolates owner history; disconnect checks Origin', async () => {
  const nowMs = Date.now()
  const encA = encryptThreadsToken('owner-a-token-secret', TEST_ENV)
  const store = createStore([{
    id: 'th-1',
    ownerId: ADMIN_A.id,
    ownerEmail: ADMIN_A.email,
    threadsUserId: 'th-user-a',
    username: 'aheadterra',
    displayName: 'AheadTerra',
    scopes: 'threads_basic,threads_content_publish',
    accessTokenCiphertext: encA.ciphertext,
    accessTokenIv: encA.iv,
    accessTokenTag: encA.tag,
    tokenIssuedAt: new Date(nowMs - 55 * 86_400_000).toISOString(),
    tokenExpiresAt: new Date(nowMs + 2 * 86_400_000).toISOString(),
    connectedAt: new Date(nowMs - 55 * 86_400_000).toISOString(),
    verifiedAt: new Date(nowMs - 55 * 86_400_000).toISOString(),
    status: 'connected',
    lastError: '',
  }])

  // Status never exposes tokens
  const statusRes = await handleThreadsStatus(
    new Request('https://cms.aheadterra.com/api/cms-auth/threads/status'),
    { env: TEST_ENV, adminUserImpl: async () => ADMIN_A, getPayload: async () => store },
  )
  const statusText = await statusRes.text()
  assert.doesNotMatch(statusText, /owner-a-token-secret|accessTokenCiphertext/)
  assert.equal(JSON.parse(statusText).connection.canPublish, true)

  // Concurrent refresh shares exactly 1 HTTP refresh call
  let refreshCount = 0
  const results = await Promise.all([
    getValidThreadsAccessToken(store, store.docs[0], {
      env: TEST_ENV,
      nowMs,
      fetchImpl: async () => {
        refreshCount += 1
        await new Promise((r) => setTimeout(r, 20))
        return new Response(JSON.stringify({ access_token: 'refreshed-tok-1', expires_in: 5184000 }), { status: 200 })
      },
    }),
    getValidThreadsAccessToken(store, store.docs[0], {
      env: TEST_ENV,
      nowMs,
      fetchImpl: async () => {
        refreshCount += 1
        return new Response(JSON.stringify({ access_token: 'refreshed-tok-2', expires_in: 5184000 }), { status: 200 })
      },
    }),
  ])
  assert.equal(refreshCount, 1)
  assert.deepEqual(results, ['refreshed-tok-1', 'refreshed-tok-1'])

  // Private post history: ADMIN_A sees own posts, ADMIN_B gets 409 threads_not_connected
  const postsA = await handleThreadsPosts(
    new Request('https://cms.aheadterra.com/api/cms-auth/threads/posts'),
    {
      env: TEST_ENV,
      adminUserImpl: async () => ADMIN_A,
      getPayload: async () => store,
      fetchImpl: async (url) => {
        assert.match(String(url), /\/v1\.0\/th-user-a\/threads/)
        return new Response(JSON.stringify({
          data: [{ id: 'p-1', media_type: 'VIDEO', text: 'My private post', permalink: 'https://www.threads.net/@aheadterra/post/1' }],
        }), { status: 200 })
      },
    },
  )
  assert.equal(postsA.status, 200)
  assert.equal((await postsA.json()).posts.length, 1)

  const postsB = await handleThreadsPosts(
    new Request('https://cms.aheadterra.com/api/cms-auth/threads/posts'),
    { env: TEST_ENV, adminUserImpl: async () => ADMIN_B, getPayload: async () => store },
  )
  assert.equal(postsB.status, 409)
  assert.equal((await postsB.json()).reason, 'threads_not_connected')

  // Disconnect CSRF check
  const badOrigin = await handleThreadsDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/threads/disconnect', {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
    }),
    { env: TEST_ENV, adminUserImpl: async () => ADMIN_A, getPayload: async () => store },
  )
  assert.equal(badOrigin.status, 403)
  assert.equal(store.docs.length, 1)

  const okDisc = await handleThreadsDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/threads/disconnect', {
      method: 'POST',
      headers: { Origin: 'https://aheadterra.com' },
    }),
    { env: TEST_ENV, adminUserImpl: async () => ADMIN_A, getPayload: async () => store },
  )
  assert.equal(okDisc.status, 200)
  assert.equal(store.docs.length, 0)
})
