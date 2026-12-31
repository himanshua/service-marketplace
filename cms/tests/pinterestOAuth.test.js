import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import {
  PINTEREST_OAUTH_COOKIE,
  PINTEREST_REQUIRED_SCOPES,
  decryptPinterestToken,
  encryptPinterestToken,
  getValidPinterestAccessToken,
  handlePinterestBoards,
  handlePinterestCallback,
  handlePinterestConnect,
  handlePinterestDisconnect,
  handlePinterestStatus,
  pinterestEncryptionKey,
  signPinterestOAuthState,
  verifyPinterestOAuthState,
} from '../lib/pinterestOAuth.js'

const HEX_KEY_32 = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789'
const B64_KEY_32 = randomBytes(32).toString('base64')
const TEST_ENV = {
  PINTEREST_APP_ID: 'pin-app-id-test',
  PINTEREST_APP_SECRET: 'pin-app-secret-test',
  PINTEREST_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/pinterest/callback',
  PINTEREST_TOKEN_ENCRYPTION_KEY: HEX_KEY_32,
  PAYLOAD_SECRET: 'payload-secret-test',
}
const MOCK_ADMIN = { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }

function createStore(initialDocs = []) {
  const docs = initialDocs.map((d) => ({ ...d }))
  return {
    docs,
    find: async ({ where }) => ({
      docs: docs.filter((d) => (!where?.ownerId?.equals || d.ownerId === where.ownerId.equals)),
    }),
    create: async ({ data }) => {
      const created = { id: `pin-${docs.length + 1}`, ...data }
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

test('pinterestEncryptionKey requires strict 32-byte PINTEREST_TOKEN_ENCRYPTION_KEY and never falls back to YouTube/Meta keys', () => {
  assert.throws(
    () => pinterestEncryptionKey({ YOUTUBE_TOKEN_ENCRYPTION_KEY: HEX_KEY_32, META_TOKEN_ENCRYPTION_KEY: HEX_KEY_32 }),
    (err) => err?.code === 'pinterest_encryption_not_configured',
  )
  assert.throws(
    () => pinterestEncryptionKey({ PINTEREST_TOKEN_ENCRYPTION_KEY: 'short' }),
    (err) => err?.code === 'pinterest_encryption_invalid',
  )
  assert.equal(pinterestEncryptionKey({ PINTEREST_TOKEN_ENCRYPTION_KEY: HEX_KEY_32 }).length, 32)
  assert.equal(pinterestEncryptionKey({ PINTEREST_TOKEN_ENCRYPTION_KEY: B64_KEY_32 }).length, 32)
})

test('AES-256-GCM encryptPinterestToken/decryptPinterestToken round-trips and detects tampering', () => {
  const enc = encryptPinterestToken('pin-access-secret-123', TEST_ENV)
  assert.notEqual(enc.ciphertext, 'pin-access-secret-123')
  assert.equal(decryptPinterestToken(enc, TEST_ENV), 'pin-access-secret-123')
  assert.throws(
    () => decryptPinterestToken({ ...enc, tag: Buffer.alloc(16, 1).toString('base64') }, TEST_ENV),
    (err) => err?.code === 'pinterest_token_decrypt_failed',
  )
})

test('OAuth state signing embeds expiration timestamp, validates signature+expiry, and rejects tampered/expired values', async () => {
  const baseMs = 1_700_000_000_000
  const signed = signPinterestOAuthState('nonce-abc', TEST_ENV, { nowMs: baseMs, ttlSeconds: 600 })
  assert.equal(signed.split('.').length, 3)
  assert.equal(verifyPinterestOAuthState(signed, TEST_ENV, { nowMs: baseMs + 599_000 }), true)
  assert.equal(verifyPinterestOAuthState(signed, TEST_ENV, { nowMs: baseMs + 601_000 }), false)
  assert.equal(verifyPinterestOAuthState(`${signed}x`, TEST_ENV, { nowMs: baseMs }), false)
  assert.equal(verifyPinterestOAuthState('bad-state', TEST_ENV, { nowMs: baseMs }), false)

  // Tampered exp timestamp fails signature check
  const [nonce, exp, sig] = signed.split('.')
  assert.equal(verifyPinterestOAuthState(`${nonce}.${Number(exp) + 9999}.${sig}`, TEST_ENV, { nowMs: baseMs }), false)

  // Callback rejects expired state and clears cookie
  const expiredState = signPinterestOAuthState('expired-nonce', TEST_ENV, { nowMs: Date.now() - 700_000, ttlSeconds: 600 })
  const store = createStore()
  const cbRes = await handlePinterestCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/pinterest/callback?code=c1&state=${encodeURIComponent(expiredState)}`, {
      headers: { Cookie: `${PINTEREST_OAUTH_COOKIE}=${encodeURIComponent(expiredState)}` },
    }),
    { env: TEST_ENV, adminUserImpl: async () => MOCK_ADMIN, getPayload: async () => store },
  )
  assert.equal(cbRes.status, 302)
  assert.match(cbRes.headers.get('location') || '', /reason=oauth_state_invalid/)
  assert.match(cbRes.headers.get('set-cookie') || '', /Max-Age=0/i)
  assert.equal(store.docs.length, 0)
})

test('getValidPinterestAccessToken shares a single refresh across concurrent callers and recovers after refresh failure', async () => {
  const oldAccess = encryptPinterestToken('old-access', TEST_ENV)
  const oldRefresh = encryptPinterestToken('old-refresh', TEST_ENV)
  const connection = {
    id: 'pin-race-1',
    ownerId: MOCK_ADMIN.id,
    accessTokenCiphertext: oldAccess.ciphertext,
    accessTokenIv: oldAccess.iv,
    accessTokenTag: oldAccess.tag,
    refreshTokenCiphertext: oldRefresh.ciphertext,
    refreshTokenIv: oldRefresh.iv,
    refreshTokenTag: oldRefresh.tag,
    tokenExpiresAt: new Date(Date.now() - 60_000).toISOString(),
  }
  const store = createStore([connection])
  let refreshCalls = 0
  let updateCalls = 0
  const origUpdate = store.update
  store.update = async (args) => {
    updateCalls += 1
    return origUpdate(args)
  }

  // Concurrent refresh: 3 simultaneous callers share exactly 1 HTTP refresh and 1 DB update
  const slowRefreshFetch = async () => {
    refreshCalls += 1
    await new Promise((resolve) => setTimeout(resolve, 25))
    return new Response(JSON.stringify({
      access_token: 'rotated-access-1',
      refresh_token: 'rotated-refresh-1',
      expires_in: 3600,
    }), { status: 200 })
  }

  const results = await Promise.all([
    getValidPinterestAccessToken(store, connection, { env: TEST_ENV, fetchImpl: slowRefreshFetch }),
    getValidPinterestAccessToken(store, connection, { env: TEST_ENV, fetchImpl: slowRefreshFetch }),
    getValidPinterestAccessToken(store, connection, { env: TEST_ENV, fetchImpl: slowRefreshFetch }),
  ])
  assert.deepEqual(results, ['rotated-access-1', 'rotated-access-1', 'rotated-access-1'])
  assert.equal(refreshCalls, 1)
  assert.equal(updateCalls, 1)
  assert.equal(decryptPinterestToken({
    ciphertext: store.docs[0].refreshTokenCiphertext,
    iv: store.docs[0].refreshTokenIv,
    tag: store.docs[0].refreshTokenTag,
  }, TEST_ENV), 'rotated-refresh-1')

  // Refresh failure rejects cleanly and clears the single-flight lock so a later retry works
  await assert.rejects(
    () => Promise.all([
      getValidPinterestAccessToken(store, connection, {
        env: TEST_ENV,
        fetchImpl: async () => {
          await new Promise((resolve) => setTimeout(resolve, 15))
          return new Response(JSON.stringify({ message: 'invalid_grant' }), { status: 401 })
        },
      }),
      getValidPinterestAccessToken(store, connection, {
        env: TEST_ENV,
        fetchImpl: async () => new Response(JSON.stringify({ message: 'invalid_grant' }), { status: 401 }),
      }),
    ]),
    (err) => err?.code === 'pinterest_token_refresh_failed',
  )

  const recovered = await getValidPinterestAccessToken(store, connection, {
    env: TEST_ENV,
    fetchImpl: async () => new Response(JSON.stringify({
      access_token: 'recovered-access-2',
      refresh_token: 'recovered-refresh-2',
      expires_in: 3600,
    }), { status: 200 }),
  })
  assert.equal(recovered, 'recovered-access-2')
})

test('handlePinterestConnect requires useradmin, fails closed when unconfigured, and sets HttpOnly Secure SameSite=Lax cookie', async () => {
  const denied = await handlePinterestConnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/pinterest/connect'),
    { env: TEST_ENV, adminUserImpl: async () => null },
  )
  assert.equal(denied.status, 403)

  const unconfigured = await handlePinterestConnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/pinterest/connect'),
    { env: { PINTEREST_TOKEN_ENCRYPTION_KEY: HEX_KEY_32, PAYLOAD_SECRET: 's' }, adminUserImpl: async () => MOCK_ADMIN },
  )
  assert.equal(unconfigured.status, 503)

  const ok = await handlePinterestConnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/pinterest/connect'),
    { env: TEST_ENV, adminUserImpl: async () => MOCK_ADMIN },
  )
  assert.equal(ok.status, 302)
  const location = ok.headers.get('location') || ''
  assert.match(location, /^https:\/\/www\.pinterest\.com\/oauth\/\?/)
  assert.deepEqual(PINTEREST_REQUIRED_SCOPES, [
    'user_accounts:read',
    'boards:read',
    'boards:write',
    'pins:read',
    'pins:write',
  ])
  assert.equal(
    new URL(location).searchParams.get('scope'),
    'user_accounts:read,boards:read,boards:write,pins:read,pins:write',
  )
  const cookie = ok.headers.get('set-cookie') || ''
  assert.match(cookie, new RegExp(`${PINTEREST_OAUTH_COOKIE}=`))
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /Secure/i)
  assert.match(cookie, /SameSite=Lax/i)
})

test('handlePinterestCallback validates state, encrypts access+refresh tokens, and prevents unsafe cross-account replacement', async () => {
  const state = signPinterestOAuthState('csrf-nonce-1', TEST_ENV)
  const store = createStore()
  const mockFetch = async (url, init) => {
    const u = String(url)
    if (u.endsWith('/oauth/token')) {
      assert.match(init.headers.Authorization, /^Basic /)
      return new Response(JSON.stringify({
        access_token: 'pin-access-tok-secret',
        refresh_token: 'pin-refresh-tok-secret',
        scope: 'user_accounts:read,boards:read,boards:write,pins:read,pins:write',
        expires_in: 2592000,
        refresh_token_expires_in: 31536000,
      }), { status: 200 })
    }
    if (u.endsWith('/user_account')) {
      return new Response(JSON.stringify({
        id: 'pin-user-101',
        username: 'aheadterra',
        account_type: 'BUSINESS',
      }), { status: 200 })
    }
    throw new Error(`Unexpected URL: ${u}`)
  }

  // Bad state rejected
  const badState = await handlePinterestCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/pinterest/callback?code=c1&state=${encodeURIComponent(state)}`, {
      headers: { Cookie: `${PINTEREST_OAUTH_COOKIE}=wrong` },
    }),
    { env: TEST_ENV, adminUserImpl: async () => MOCK_ADMIN, getPayload: async () => store, fetchImpl: mockFetch },
  )
  assert.equal(badState.status, 302)
  assert.match(badState.headers.get('location') || '', /reason=oauth_state_invalid/)
  assert.equal(store.docs.length, 0)

  // Valid callback stores encrypted tokens only
  const ok = await handlePinterestCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/pinterest/callback?code=c1&state=${encodeURIComponent(state)}`, {
      headers: { Cookie: `${PINTEREST_OAUTH_COOKIE}=${encodeURIComponent(state)}` },
    }),
    { env: TEST_ENV, adminUserImpl: async () => MOCK_ADMIN, getPayload: async () => store, fetchImpl: mockFetch },
  )
  assert.equal(ok.status, 302)
  assert.match(ok.headers.get('location') || '', /pinterest=connected/)
  assert.equal(store.docs.length, 1)
  assert.equal(store.docs[0].username, 'aheadterra')
  assert.equal(store.docs[0].accountType, 'BUSINESS')
  assert.doesNotMatch(JSON.stringify(store.docs[0]), /pin-access-tok-secret|pin-refresh-tok-secret/)

  // Different Pinterest account must NOT silently overwrite existing connection
  const mismatch = await handlePinterestCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/pinterest/callback?code=c2&state=${encodeURIComponent(state)}`, {
      headers: { Cookie: `${PINTEREST_OAUTH_COOKIE}=${encodeURIComponent(state)}` },
    }),
    {
      env: TEST_ENV,
      adminUserImpl: async () => MOCK_ADMIN,
      getPayload: async () => store,
      fetchImpl: async (url) => {
        if (String(url).endsWith('/oauth/token')) {
          return new Response(JSON.stringify({ access_token: 'other-tok', refresh_token: 'other-ref', expires_in: 3600 }), { status: 200 })
        }
        return new Response(JSON.stringify({ id: 'pin-user-999', username: 'otheraccount', account_type: 'BUSINESS' }), { status: 200 })
      },
    },
  )
  assert.equal(mismatch.status, 302)
  assert.match(mismatch.headers.get('location') || '', /reason=pinterest_account_mismatch/)
  assert.equal(store.docs[0].pinterestUserId, 'pin-user-101')
})

test('handlePinterestStatus never exposes tokens; handlePinterestBoards refreshes expiring token and lists boards; handlePinterestDisconnect enforces Origin CSRF check', async () => {
  const expiredAccess = encryptPinterestToken('old-access-secret', TEST_ENV)
  const validRefresh = encryptPinterestToken('valid-refresh-secret', TEST_ENV)
  const store = createStore([{
    id: 'pin-1',
    ownerId: MOCK_ADMIN.id,
    ownerEmail: MOCK_ADMIN.email,
    pinterestUserId: 'pin-user-101',
    username: 'aheadterra',
    accountType: 'BUSINESS',
    scopes: 'user_accounts:read,boards:read,boards:write,pins:read,pins:write',
    accessTokenCiphertext: expiredAccess.ciphertext,
    accessTokenIv: expiredAccess.iv,
    accessTokenTag: expiredAccess.tag,
    refreshTokenCiphertext: validRefresh.ciphertext,
    refreshTokenIv: validRefresh.iv,
    refreshTokenTag: validRefresh.tag,
    tokenExpiresAt: new Date(Date.now() - 60_000).toISOString(),
    connectedAt: '2026-12-30T10:00:00.000Z',
    verifiedAt: '2026-12-30T10:00:00.000Z',
    status: 'connected',
    lastError: '',
  }])

  // Status never leaks tokens or ciphertexts
  const statusRes = await handlePinterestStatus(
    new Request('https://cms.aheadterra.com/api/cms-auth/pinterest/status'),
    { env: TEST_ENV, adminUserImpl: async () => MOCK_ADMIN, getPayload: async () => store },
  )
  assert.equal(statusRes.status, 200)
  const statusText = await statusRes.text()
  assert.doesNotMatch(statusText, /old-access-secret|valid-refresh-secret|accessTokenCiphertext|refreshTokenCiphertext/)
  const statusJson = JSON.parse(statusText)
  assert.equal(statusJson.connection.connected, true)
  assert.equal(statusJson.connection.verified, true)
  assert.equal(statusJson.connection.username, 'aheadterra')

  // Boards auto-refreshes expiring token and returns sanitized board list
  let refreshedCalled = false
  const boardsRes = await handlePinterestBoards(
    new Request('https://cms.aheadterra.com/api/cms-auth/pinterest/boards'),
    {
      env: TEST_ENV,
      adminUserImpl: async () => MOCK_ADMIN,
      getPayload: async () => store,
      fetchImpl: async (url, init) => {
        const u = String(url)
        if (u.endsWith('/oauth/token')) {
          refreshedCalled = true
          assert.match(init.body, /grant_type=refresh_token/)
          assert.match(init.headers.Authorization, /^Basic /)
          return new Response(JSON.stringify({
            access_token: 'new-access-secret',
            refresh_token: 'new-refresh-secret',
            expires_in: 2592000,
          }), { status: 200 })
        }
        if (u.includes('/boards?page_size=')) {
          assert.equal(init.headers.Authorization, 'Bearer new-access-secret')
          return new Response(JSON.stringify({
            items: [
              { id: 'b-1', name: 'Vedic Astrology 2027', description: 'Rashifal videos', privacy: 'PUBLIC' },
            ],
          }), { status: 200 })
        }
        throw new Error(`Unexpected URL: ${u}`)
      },
    },
  )
  assert.equal(refreshedCalled, true)
  assert.equal(boardsRes.status, 200)
  const boardsJson = await boardsRes.json()
  assert.deepEqual(boardsJson.boards, [
    { id: 'b-1', name: 'Vedic Astrology 2027', description: 'Rashifal videos', privacy: 'PUBLIC' },
  ])
  assert.equal(decryptPinterestToken({
    ciphertext: store.docs[0].accessTokenCiphertext,
    iv: store.docs[0].accessTokenIv,
    tag: store.docs[0].accessTokenTag,
  }, TEST_ENV), 'new-access-secret')

  // Disconnect rejects missing/untrusted Origin with 403
  for (const badOrigin of [null, 'https://evil.example', 'http://aheadterra.com']) {
    const res = await handlePinterestDisconnect(
      new Request('https://cms.aheadterra.com/api/cms-auth/pinterest/disconnect', {
        method: 'POST',
        headers: badOrigin ? { Origin: badOrigin } : {},
      }),
      { env: TEST_ENV, adminUserImpl: async () => MOCK_ADMIN, getPayload: async () => store },
    )
    assert.equal(res.status, 403)
    assert.equal((await res.json()).reason, 'invalid_origin')
  }
  assert.equal(store.docs.length, 1)

  // Disconnect succeeds with trusted Origin
  const okDisc = await handlePinterestDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/pinterest/disconnect', {
      method: 'POST',
      headers: { Origin: 'https://aheadterra.com' },
    }),
    { env: TEST_ENV, adminUserImpl: async () => MOCK_ADMIN, getPayload: async () => store },
  )
  assert.equal(okDisc.status, 200)
  assert.equal((await okDisc.json()).disconnected, true)
  assert.equal(store.docs.length, 0)
})
