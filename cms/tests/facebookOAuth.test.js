import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import {
  FACEBOOK_OAUTH_COOKIE,
  decryptFacebookToken,
  encryptFacebookToken,
  facebookEncryptionKey,
  fetchFacebookUserAndPages,
  handleFacebookCallback,
  handleFacebookConnect,
  handleFacebookDisconnect,
  handleFacebookStatus,
  hashFacebookUserId,
  revokeFacebookUserPermissions,
  signFacebookOAuthState,
  verifyFacebookOAuthState,
} from '../lib/facebookOAuth.js'

const HEX_KEY_32 = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
const B64_KEY_32 = randomBytes(32).toString('base64')

test('facebookEncryptionKey requires strict 32-byte META_TOKEN_ENCRYPTION_KEY and never falls back to YouTube key', () => {
  assert.throws(
    () => facebookEncryptionKey({ YOUTUBE_TOKEN_ENCRYPTION_KEY: HEX_KEY_32 }),
    (err) => err?.code === 'meta_encryption_not_configured',
  )
  assert.throws(
    () => facebookEncryptionKey({ META_TOKEN_ENCRYPTION_KEY: 'too-short' }),
    (err) => err?.code === 'meta_encryption_invalid',
  )
  assert.equal(facebookEncryptionKey({ META_TOKEN_ENCRYPTION_KEY: HEX_KEY_32 }).length, 32)
  assert.equal(facebookEncryptionKey({ META_TOKEN_ENCRYPTION_KEY: B64_KEY_32 }).length, 32)
})

test('AES-256-GCM encryptFacebookToken/decryptFacebookToken round-trips and detects tampering', () => {
  const env = { META_TOKEN_ENCRYPTION_KEY: HEX_KEY_32 }
  const encrypted = encryptFacebookToken('EAAB-secret-page-token', env)
  assert.ok(encrypted.ciphertext && encrypted.iv && encrypted.tag)
  assert.ok(!encrypted.ciphertext.includes('EAAB-secret-page-token'))

  const decrypted = decryptFacebookToken(encrypted, env)
  assert.equal(decrypted, 'EAAB-secret-page-token')

  // Wrong key fails
  assert.throws(
    () => decryptFacebookToken(encrypted, { META_TOKEN_ENCRYPTION_KEY: B64_KEY_32 }),
    (err) => err?.code === 'meta_token_decrypt_failed',
  )

  // Tampered auth tag fails
  const badTag = Buffer.from(encrypted.tag, 'base64')
  badTag[0] ^= 0xff
  assert.throws(
    () => decryptFacebookToken({ ...encrypted, tag: badTag.toString('base64') }, env),
    (err) => err?.code === 'meta_token_decrypt_failed',
  )
})

test('hashFacebookUserId hashes deterministically and requires configured salt', () => {
  assert.throws(
    () => hashFacebookUserId('12345', {}),
    (err) => err?.code === 'meta_hash_salt_missing',
  )
  const h1 = hashFacebookUserId('12345', { META_USER_HASH_SALT: 'salt-a' })
  const h2 = hashFacebookUserId('12345', { META_USER_HASH_SALT: 'salt-a' })
  const h3 = hashFacebookUserId('12345', { META_USER_HASH_SALT: 'salt-b' })
  assert.match(h1, /^[a-f0-9]{64}$/)
  assert.equal(h1, h2)
  assert.notEqual(h1, h3)
  assert.ok(!h1.includes('12345'))
})

test('OAuth state signing uses HMAC-SHA256 and rejects tampered values', () => {
  const env = { META_OAUTH_STATE_SECRET: 'state-secret-123' }
  const signed = signFacebookOAuthState('nonce-abc', env)
  assert.equal(verifyFacebookOAuthState(signed, env), true)
  assert.equal(verifyFacebookOAuthState(`${signed}x`, env), false)
  assert.equal(verifyFacebookOAuthState('invalid', env), false)
})

test('revokeFacebookUserPermissions calls Graph DELETE safely, handles already-revoked 190, and never throws/leaks token', async () => {
  // Missing credentials skips safely
  const skipped = await revokeFacebookUserPermissions({ metaUserId: '', userAccessToken: '' })
  assert.equal(skipped.skipped, true)

  // Success path sends Bearer header (not query param)
  const okRes = await revokeFacebookUserPermissions({
    metaUserId: 'fb-user-1',
    userAccessToken: 'tok-secret-1',
    env: { META_GRAPH_API_VERSION: 'v21.0' },
    fetchImpl: async (url, init) => {
      assert.equal(String(url), 'https://graph.facebook.com/v21.0/fb-user-1/permissions')
      assert.equal(init.method, 'DELETE')
      assert.equal(init.headers.Authorization, 'Bearer tok-secret-1')
      return new Response('{"success":true}', { status: 200 })
    },
  })
  assert.equal(okRes.revoked, true)
  assert.ok(!JSON.stringify(okRes).includes('tok-secret-1'))

  // Already revoked (Meta error 190)
  const alreadyRevoked = await revokeFacebookUserPermissions({
    metaUserId: 'fb-user-1',
    userAccessToken: 'tok-secret-2',
    fetchImpl: async () => new Response(JSON.stringify({ error: { code: 190, message: 'Invalid token' } }), { status: 400 }),
  })
  assert.equal(alreadyRevoked.revoked, false)
  assert.equal(alreadyRevoked.alreadyRevoked, true)
  assert.ok(!JSON.stringify(alreadyRevoked).includes('tok-secret-2'))

  // Non-190 error returns redacted reason without throwing
  const failed = await revokeFacebookUserPermissions({
    metaUserId: 'fb-user-1',
    userAccessToken: 'tok-secret-3',
    fetchImpl: async () => new Response(JSON.stringify({ error: { code: 2, message: 'Service down' } }), { status: 500 }),
  })
  assert.equal(failed.revoked, false)
  assert.equal(failed.alreadyRevoked, false)
  assert.equal(failed.reason, 'graph_http_500')
})

const OAUTH_TEST_ENV = {
  META_APP_ID: '1234567890',
  META_APP_SECRET: 'meta-secret-xyz',
  META_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/facebook/callback',
  META_TOKEN_ENCRYPTION_KEY: HEX_KEY_32,
  META_USER_HASH_SALT: 'stable-salt',
  META_OAUTH_STATE_SECRET: 'state-secret',
  META_GRAPH_API_VERSION: 'v21.0',
}
const MOCK_ADMIN = { id: 'admin-1', email: 'admin@example.com', role: 'useradmin' }

function createConnPayload(initialDocs = []) {
  const docs = initialDocs.map((d) => ({ ...d }))
  return {
    docs,
    find: async ({ where }) => ({ docs: docs.filter((d) => d.ownerId === where?.ownerId?.equals) }),
    create: async ({ data }) => {
      const doc = { id: `fb-${docs.length + 1}`, ...data }
      docs.push(doc)
      return doc
    },
    update: async ({ id, data }) => {
      const idx = docs.findIndex((d) => d.id === id)
      docs[idx] = { ...docs[idx], ...data }
      return docs[idx]
    },
    delete: async ({ id }) => {
      const idx = docs.findIndex((d) => d.id === id)
      if (idx >= 0) docs.splice(idx, 1)
      return {}
    },
  }
}

test('handleFacebookConnect requires useradmin and sets HttpOnly Secure SameSite=Lax state cookie', async () => {
  const denied = await handleFacebookConnect(new Request('https://cms.aheadterra.com/api/cms-auth/facebook/connect'), {
    env: OAUTH_TEST_ENV,
    adminUserImpl: async () => null,
  })
  assert.equal(denied.status, 403)

  const ok = await handleFacebookConnect(new Request('https://cms.aheadterra.com/api/cms-auth/facebook/connect'), {
    env: OAUTH_TEST_ENV,
    adminUserImpl: async () => MOCK_ADMIN,
  })
  assert.equal(ok.status, 302)
  const location = ok.headers.get('location') || ''
  assert.match(location, /^https:\/\/www\.facebook\.com\/v21\.0\/dialog\/oauth\?/)
  assert.equal(
    new URL(location).searchParams.get('scope'),
    'pages_show_list,pages_read_engagement,pages_manage_posts,business_management,instagram_basic,instagram_content_publish',
  )
  const cookie = ok.headers.get('set-cookie') || ''
  assert.match(cookie, new RegExp(`${FACEBOOK_OAUTH_COOKIE}=`))
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /Secure/i)
  assert.match(cookie, /SameSite=Lax/i)
})

test('handleFacebookCallback validates state, enforces CREATE_CONTENT, handles multiple Pages, and stores only encrypted tokens', async () => {
  const state = signFacebookOAuthState('nonce-123', OAUTH_TEST_ENV)

  // Mismatched cookie state fails cleanly
  const badState = await handleFacebookCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/facebook/callback?code=c1&state=${encodeURIComponent(state)}`, {
      headers: { cookie: `${FACEBOOK_OAUTH_COOKIE}=wrong-state` },
    }),
    { env: OAUTH_TEST_ENV, adminUserImpl: async () => MOCK_ADMIN, getPayload: async () => createConnPayload() },
  )
  assert.equal(badState.status, 302)
  assert.match(badState.headers.get('location') || '', /reason=oauth_state_invalid/)

  const makeMockFetch = (pages) => async (url) => {
    const u = String(url)
    if (u.includes('grant_type=fb_exchange_token')) return new Response(JSON.stringify({ access_token: 'long-user-tok' }), { status: 200 })
    if (u.includes('/oauth/access_token')) return new Response(JSON.stringify({ access_token: 'short-user-tok' }), { status: 200 })
    if (u.includes('/me?fields=id')) return new Response(JSON.stringify({ id: 'fb-user-99' }), { status: 200 })
    if (u.includes('/me/accounts')) return new Response(JSON.stringify({ data: pages }), { status: 200 })
    throw new Error(`Unexpected URL: ${u}`)
  }

  // Page without CREATE_CONTENT fails
  const noTask = await handleFacebookCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/facebook/callback?code=c1&state=${encodeURIComponent(state)}`, {
      headers: { cookie: `${FACEBOOK_OAUTH_COOKIE}=${encodeURIComponent(state)}` },
    }),
    {
      env: OAUTH_TEST_ENV,
      adminUserImpl: async () => MOCK_ADMIN,
      getPayload: async () => createConnPayload(),
      fetchImpl: makeMockFetch([{ id: 'p1', name: 'Read Only Page', access_token: 'pt1', tasks: ['ANALYZE'] }]),
    },
  )
  assert.match(noTask.headers.get('location') || '', /reason=facebook_create_content_required/)

  // Multiple eligible Pages without META_EXPECTED_PAGE_ID fail with selection required
  const twoPages = [
    { id: 'p1', name: 'Page One', access_token: 'pt1', tasks: ['CREATE_CONTENT'] },
    { id: 'p2', name: 'Page Two', access_token: 'pt2', tasks: ['CREATE_CONTENT'] },
  ]
  const multi = await handleFacebookCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/facebook/callback?code=c1&state=${encodeURIComponent(state)}`, {
      headers: { cookie: `${FACEBOOK_OAUTH_COOKIE}=${encodeURIComponent(state)}` },
    }),
    {
      env: OAUTH_TEST_ENV,
      adminUserImpl: async () => MOCK_ADMIN,
      getPayload: async () => createConnPayload(),
      fetchImpl: makeMockFetch(twoPages),
    },
  )
  assert.match(multi.headers.get('location') || '', /reason=facebook_page_selection_required/)

  // Pinned META_EXPECTED_PAGE_ID succeeds and stores encrypted tokens only
  const store = createConnPayload()
  const ok = await handleFacebookCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/facebook/callback?code=c1&state=${encodeURIComponent(state)}`, {
      headers: { cookie: `${FACEBOOK_OAUTH_COOKIE}=${encodeURIComponent(state)}` },
    }),
    {
      env: { ...OAUTH_TEST_ENV, META_EXPECTED_PAGE_ID: 'p2' },
      adminUserImpl: async () => MOCK_ADMIN,
      getPayload: async () => store,
      fetchImpl: makeMockFetch(twoPages),
    },
  )
  assert.equal(ok.status, 302)
  assert.match(ok.headers.get('location') || '', /facebook=connected/)
  assert.equal(store.docs.length, 1)
  assert.equal(store.docs[0].pageId, 'p2')
  assert.equal(store.docs[0].pageName, 'Page Two')
  assert.equal(store.docs[0].metaUserIdHash, hashFacebookUserId('fb-user-99', OAUTH_TEST_ENV))
  assert.ok(!JSON.stringify(store.docs[0]).includes('pt2'))
  assert.ok(!JSON.stringify(store.docs[0]).includes('long-user-tok'))
  assert.equal(
    decryptFacebookToken({
      ciphertext: store.docs[0].pageTokenCiphertext,
      iv: store.docs[0].pageTokenIv,
      tag: store.docs[0].pageTokenTag,
    }, OAUTH_TEST_ENV),
    'pt2',
  )
})

test('handleFacebookStatus never exposes tokens or hashes, and handleFacebookDisconnect revokes and deletes locally', async () => {
  const pageEnc = encryptFacebookToken('page-secret-tok', OAUTH_TEST_ENV)
  const userEnc = encryptFacebookToken('user-secret-tok', OAUTH_TEST_ENV)
  const store = createConnPayload([{
    id: 'fb-1',
    ownerId: MOCK_ADMIN.id,
    ownerEmail: MOCK_ADMIN.email,
    metaUserIdHash: hashFacebookUserId('fb-user-99', OAUTH_TEST_ENV),
    pageId: 'p2',
    pageName: 'AheadTerra Page',
    scopes: 'pages_show_list,pages_read_engagement,pages_manage_posts',
    pageTokenCiphertext: pageEnc.ciphertext,
    pageTokenIv: pageEnc.iv,
    pageTokenTag: pageEnc.tag,
    userTokenCiphertext: userEnc.ciphertext,
    userTokenIv: userEnc.iv,
    userTokenTag: userEnc.tag,
    connectedAt: '2026-12-29T14:00:00.000Z',
    verifiedAt: '2026-12-29T14:00:00.000Z',
    status: 'connected',
    lastError: '',
  }])

  // Status leaks zero sensitive fields
  const statusRes = await handleFacebookStatus(
    new Request('https://cms.aheadterra.com/api/cms-auth/facebook/status'),
    { env: OAUTH_TEST_ENV, adminUserImpl: async () => MOCK_ADMIN, getPayload: async () => store },
  )
  assert.equal(statusRes.status, 200)
  const statusText = await statusRes.text()
  const statusJson = JSON.parse(statusText)
  assert.equal(statusJson.connection.connected, true)
  assert.equal(statusJson.connection.pageId, 'p2')
  assert.ok(!statusText.includes('page-secret-tok'))
  assert.ok(!statusText.includes('user-secret-tok'))
  assert.ok(!statusText.includes(pageEnc.ciphertext))
  assert.ok(!statusText.includes(store.docs[0].metaUserIdHash))

  // Disconnect looks up /me, revokes permissions, and deletes local doc
  let revoked = false
  const discRes = await handleFacebookDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/facebook/disconnect', {
      method: 'POST',
      headers: { Origin: 'https://aheadterra.com' },
    }),
    {
      env: OAUTH_TEST_ENV,
      adminUserImpl: async () => MOCK_ADMIN,
      getPayload: async () => store,
      fetchImpl: async (url) => {
        if (String(url).includes('/me?fields=id')) return new Response(JSON.stringify({ id: 'fb-user-99' }), { status: 200 })
        throw new Error(`Unexpected URL: ${url}`)
      },
      revokeImpl: async ({ metaUserId, userAccessToken }) => {
        assert.equal(metaUserId, 'fb-user-99')
        assert.equal(userAccessToken, 'user-secret-tok')
        revoked = true
        return { revoked: true, alreadyRevoked: false, skipped: false }
      },
    },
  )
  assert.equal(discRes.status, 200)
  const discJson = await discRes.json()
  assert.equal(discJson.disconnected, true)
  assert.equal(discJson.remoteRevoked, true)
  assert.equal(revoked, true)
  assert.equal(store.docs.length, 0)
})

test('handleFacebookDisconnect enforces strict trusted Origin allowlist for CSRF hardening', async () => {
  const runWithOrigin = async (origin) => {
    const headers = origin === null ? {} : { Origin: origin }
    const store = createConnPayload([])
    let authCalled = false
    const res = await handleFacebookDisconnect(
      new Request('https://cms.aheadterra.com/api/cms-auth/facebook/disconnect', {
        method: 'POST',
        headers,
      }),
      {
        env: OAUTH_TEST_ENV,
        adminUserImpl: async () => {
          authCalled = true
          return MOCK_ADMIN
        },
        getPayload: async () => store,
      },
    )
    return { status: res.status, json: await res.json(), authCalled, cacheControl: res.headers.get('cache-control') }
  }

  for (const trusted of ['https://aheadterra.com', 'https://www.aheadterra.com']) {
    const out = await runWithOrigin(trusted)
    assert.equal(out.status, 200, `Expected 200 for ${trusted}`)
    assert.equal(out.json.ok, true)
    assert.equal(out.authCalled, true)
  }

  for (const bad of [
    null,
    '',
    'https://evil.example',
    'https://aheadterra.com.evil.example',
    'http://aheadterra.com',
    'https://sub.aheadterra.com',
    'null',
  ]) {
    const out = await runWithOrigin(bad)
    assert.equal(out.status, 403, `Expected 403 for ${String(bad)}`)
    assert.equal(out.json.ok, false)
    assert.equal(out.json.reason, 'invalid_origin')
    assert.equal(out.authCalled, false)
    assert.equal(out.cacheControl, 'no-store')
  }
})

test('fetchFacebookUserAndPages distinguishes empty pages, missing token, and missing CREATE_CONTENT with safe diagnostics', async () => {
  const runCase = async (pagesData, expectedPageId = '') => {
    const logs = []
    const env = { ...OAUTH_TEST_ENV, META_EXPECTED_PAGE_ID: expectedPageId }
    let caught = null
    try {
      await fetchFacebookUserAndPages('secret-user-token-xyz', {
        env,
        logImpl: (msg, payload) => logs.push(`${msg} ${payload}`),
        fetchImpl: async (url) => {
          const u = String(url)
          if (u.includes('/me?fields=id')) {
            return new Response(JSON.stringify({ id: 'fb-user-secret-id' }), { status: 200 })
          }
          if (u.includes('/me/accounts')) {
            return new Response(JSON.stringify({ data: pagesData }), { status: 200 })
          }
          throw new Error(`Unexpected URL: ${u}`)
        },
      })
    } catch (err) {
      caught = err
    }
    assert.ok(caught, 'Expected fetchFacebookUserAndPages to throw')
    assert.equal(logs.length, 1)
    const logged = logs[0]
    assert.doesNotMatch(logged, /secret-user-token-xyz/)
    assert.doesNotMatch(logged, /page-secret-token-abc/)
    assert.doesNotMatch(logged, /fb-user-secret-id/)
    assert.doesNotMatch(logged, /Private Page Name/)
    return { err: caught, logged }
  }

  // 1. Empty /me/accounts response
  const emptyRes = await runCase([], '656580901136471')
  assert.equal(emptyRes.err.code, 'facebook_no_pages_returned')
  assert.equal(emptyRes.err.diagnostics.pageCount, 0)
  assert.equal(emptyRes.err.diagnostics.expectedPageConfigured, true)
  assert.deepEqual(emptyRes.err.diagnostics.pages, [])

  // 2. Page returned without access_token
  const noTokenRes = await runCase([
    { id: '656580901136471', name: 'Private Page Name', tasks: ['CREATE_CONTENT'] },
  ], '656580901136471')
  assert.equal(noTokenRes.err.code, 'facebook_page_token_missing')
  assert.equal(noTokenRes.err.diagnostics.pageCount, 1)
  assert.deepEqual(noTokenRes.err.diagnostics.pages, [
    { hasAccessToken: false, tasks: ['CREATE_CONTENT'], matchesExpectedPage: true },
  ])

  // 3. Page returned with access_token but without CREATE_CONTENT task
  const noTaskRes = await runCase([
    { id: '999999999999999', name: 'Private Page Name', access_token: 'page-secret-token-abc', tasks: ['ANALYZE', 'ADVERTISE'] },
  ], '656580901136471')
  assert.equal(noTaskRes.err.code, 'facebook_create_content_required')
  assert.equal(noTaskRes.err.diagnostics.pageCount, 1)
  assert.deepEqual(noTaskRes.err.diagnostics.pages, [
    { hasAccessToken: true, tasks: ['ANALYZE', 'ADVERTISE'], matchesExpectedPage: false },
  ])
})
