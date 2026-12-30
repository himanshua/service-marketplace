import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import test from 'node:test'
import {
  X_OAUTH_STATE_COOKIE,
  X_OAUTH_VERIFIER_COOKIE,
  X_REQUIRED_SCOPES,
  buildXAuthUrl,
  decryptXToken,
  encryptXToken,
  generatePkcePair,
  getValidXAccessToken,
  handleXCallback,
  handleXConnect,
  handleXDisconnect,
  handleXStatus,
  hasXPublishScopes,
  hasXScope,
  publicXStatus,
  signXOAuthState,
  verifyXOAuthState,
} from '../lib/xOAuth.js'

const TEST_KEY = randomBytes(32).toString('hex')
const BASE_ENV = {
  X_CLIENT_ID: 'x-client-123',
  X_CLIENT_SECRET: 'x-secret-super-sensitive',
  X_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/x/callback',
  X_TOKEN_ENCRYPTION_KEY: TEST_KEY,
  X_OAUTH_STATE_SECRET: 'x-state-signing-secret',
}

function makeFakePayload(initialDoc = null) {
  let doc = initialDoc ? { ...initialDoc } : null
  return {
    get doc() {
      return doc
    },
    async find() {
      return { docs: doc ? [{ ...doc }] : [] }
    },
    async create({ data }) {
      doc = { id: 'x-conn-1', ...data }
      return { ...doc }
    },
    async update({ id, data }) {
      assert.equal(id, doc.id)
      doc = { ...doc, ...data }
      return { ...doc }
    },
    async delete({ id }) {
      assert.equal(id, doc.id)
      doc = null
      return { deleted: true }
    },
  }
}

test('X encryption/decryption round-trips and enforces strict 32-byte key', () => {
  const enc = encryptXToken('x_secret_tok', BASE_ENV)
  assert.notEqual(enc.ciphertext, 'x_secret_tok')
  assert.equal(decryptXToken(enc, BASE_ENV), 'x_secret_tok')
  assert.throws(
    () => encryptXToken('x_secret_tok', { ...BASE_ENV, X_TOKEN_ENCRYPTION_KEY: 'too-short' }),
    (err) => err?.code === 'x_encryption_invalid',
  )
  assert.throws(
    () => encryptXToken('x_secret_tok', { ...BASE_ENV, X_TOKEN_ENCRYPTION_KEY: '' }),
    (err) => err?.code === 'x_encryption_not_configured',
  )
})

test('PKCE pair uses S256 SHA-256 base64url challenge and state checks expiry + tampering', () => {
  const { codeVerifier, codeChallenge, codeChallengeMethod } = generatePkcePair()
  assert.equal(codeChallengeMethod, 'S256')
  const expected = createHash('sha256').update(codeVerifier).digest('base64url')
  assert.equal(codeChallenge, expected)

  const now = 1_700_000_000_000
  const state = signXOAuthState('nonce-x', BASE_ENV, { nowMs: now, ttlSeconds: 600 })
  assert.equal(verifyXOAuthState(state, BASE_ENV, { nowMs: now + 599_000 }), true)
  assert.equal(verifyXOAuthState(state, BASE_ENV, { nowMs: now + 601_000 }), false)
  assert.equal(verifyXOAuthState(`${state}z`, BASE_ENV, { nowMs: now }), false)
})

test('buildXAuthUrl requests exact PKCE params and %20-encoded required scopes', () => {
  assert.deepEqual(X_REQUIRED_SCOPES, ['users.read', 'tweet.read', 'tweet.write', 'media', 'offline.access'])
  const rawUrl = buildXAuthUrl('state-1', 'challenge-1', BASE_ENV)
  assert.match(rawUrl, /scope=users\.read%20tweet\.read%20tweet\.write%20media%20offline\.access/)
  assert.doesNotMatch(rawUrl, /scope=[^&]*\+/)
  const url = new URL(rawUrl)
  assert.equal(url.origin + url.pathname, 'https://x.com/i/oauth2/authorize')
  assert.equal(url.searchParams.get('client_id'), 'x-client-123')
  assert.equal(url.searchParams.get('redirect_uri'), 'https://cms.aheadterra.com/api/cms-auth/x/callback')
  assert.equal(url.searchParams.get('scope'), 'users.read tweet.read tweet.write media offline.access')
  assert.equal(url.searchParams.get('code_challenge'), 'challenge-1')
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256')
})

test('hasXScope supports whitespace, comma, and plus delimiters and callback logs safe diagnostics only', async () => {
  assert.equal(hasXScope('users.read tweet.write media', 'media'), true)
  assert.equal(hasXScope('users.read,tweet.write,media', 'tweet.write'), true)
  assert.equal(hasXScope('users.read+tweet.write+media', 'media'), true)
  assert.equal(hasXPublishScopes('users.read+tweet.write+media'), true)
  assert.equal(hasXPublishScopes('users.read+tweet.write'), false)
  assert.equal(hasXPublishScopes('users.read+tweet.write+media.write'), false)
  assert.equal(hasXPublishScopes('users.read+media'), false)

  const state = signXOAuthState('nonce-scope', BASE_ENV)
  const warnCalls = []
  const origWarn = console.warn
  console.warn = (...args) => warnCalls.push(args.join(' '))
  try {
    const res = await handleXCallback(
      new Request(`https://cms.aheadterra.com/api/cms-auth/x/callback?code=secret-code-99&state=${encodeURIComponent(state)}`, {
        headers: {
          Cookie: `${X_OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; ${X_OAUTH_VERIFIER_COOKIE}=secret-verifier-99`,
        },
      }),
      {
        env: BASE_ENV,
        getPayload: async () => makeFakePayload(),
        adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
        fetchImpl: async () => new Response(JSON.stringify({
          access_token: 'secret-access-99',
          scope: 'users.read tweet.read tweet.write',
        }), { status: 200 }),
      },
    )
    assert.equal(res.status, 302)
    assert.match(res.headers.get('location') || '', /reason=x_publish_scope_missing/)
  } finally {
    console.warn = origWarn
  }

  assert.equal(warnCalls.length, 1)
  assert.match(warnCalls[0], /"hasTweetWrite":true/)
  assert.match(warnCalls[0], /"hasMedia":false/)
  assert.match(warnCalls[0], /"scopeCount":3/)
  assert.equal(warnCalls[0].includes('secret-access-99'), false)
  assert.equal(warnCalls[0].includes('secret-code-99'), false)
  assert.equal(warnCalls[0].includes('users.read'), false)
})

test('handleXConnect sets both HttpOnly Secure state and PKCE verifier cookies', async () => {
  const denied = await handleXConnect(new Request('https://cms.aheadterra.com/api/cms-auth/x/connect'), {
    env: BASE_ENV,
    adminUserImpl: async () => null,
  })
  assert.equal(denied.status, 403)

  const ok = await handleXConnect(new Request('https://cms.aheadterra.com/api/cms-auth/x/connect'), {
    env: BASE_ENV,
    adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
  })
  assert.equal(ok.status, 302)
  const setCookies = ok.headers.getSetCookie ? ok.headers.getSetCookie() : [ok.headers.get('set-cookie') || '']
  const joined = setCookies.join('\n')
  assert.match(joined, new RegExp(`${X_OAUTH_STATE_COOKIE}=`))
  assert.match(joined, new RegExp(`${X_OAUTH_VERIFIER_COOKIE}=`))
  assert.match(joined, /HttpOnly/i)
  assert.match(joined, /Secure/i)
  assert.match(joined, /SameSite=Lax/i)
})

test('handleXCallback enforces state + PKCE verifier, clears cookies, encrypts tokens, and hides secrets', async () => {
  const payload = makeFakePayload()
  const state = signXOAuthState('nonce-ok', BASE_ENV)
  const verifier = 'pkce-verifier-value-123456'

  // Missing verifier cookie rejected safely
  const noVerifierRes = await handleXCallback(
    new Request(`https://cms.aheadterra.com/api/cms-auth/x/callback?code=c1&state=${encodeURIComponent(state)}`, {
      headers: { Cookie: `${X_OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}` },
    }),
    {
      env: BASE_ENV,
      getPayload: async () => payload,
      adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
    },
  )
  assert.equal(noVerifierRes.status, 302)
  assert.match(noVerifierRes.headers.get('location') || '', /reason=oauth_pkce_missing/)

  const okReq = new Request(
    `https://cms.aheadterra.com/api/cms-auth/x/callback?code=auth-code-x&state=${encodeURIComponent(state)}`,
    {
      headers: {
        Cookie: `${X_OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; ${X_OAUTH_VERIFIER_COOKIE}=${encodeURIComponent(verifier)}`,
      },
    },
  )
  const fetchImpl = async (url, init = {}) => {
    if (String(url).includes('/2/oauth2/token')) {
      assert.match(String(init.body || ''), /code_verifier=pkce-verifier-value-123456/)
      return new Response(JSON.stringify({
        access_token: 'x-access-secret',
        refresh_token: 'x-refresh-secret',
        expires_in: 7200,
        scope: 'users.read tweet.read tweet.write media offline.access',
      }), { status: 200 })
    }
    if (String(url).includes('/2/users/me')) {
      return new Response(JSON.stringify({
        data: { id: '998877', username: 'aheadterra', name: 'AheadTerra' },
      }), { status: 200 })
    }
    throw new Error(`Unexpected URL: ${url}`)
  }

  const okRes = await handleXCallback(okReq, {
    env: BASE_ENV,
    getPayload: async () => payload,
    fetchImpl,
    adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
  })
  assert.equal(okRes.status, 302)
  assert.match(okRes.headers.get('location') || '', /x=connected/)
  assert.equal(payload.doc.username, 'aheadterra')
  assert.notEqual(payload.doc.accessTokenCiphertext, 'x-access-secret')

  const cleared = (okRes.headers.getSetCookie ? okRes.headers.getSetCookie() : [okRes.headers.get('set-cookie') || '']).join('\n')
  assert.match(cleared, new RegExp(`${X_OAUTH_STATE_COOKIE}=;.*Max-Age=0`, 'i'))
  assert.match(cleared, new RegExp(`${X_OAUTH_VERIFIER_COOKIE}=;.*Max-Age=0`, 'i'))

  const statusRes = await handleXStatus(new Request('https://cms.aheadterra.com/api/cms-auth/x/status'), {
    env: BASE_ENV,
    getPayload: async () => payload,
    adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
  })
  const statusJson = await statusRes.json()
  assert.equal(statusJson.connection.connected, true)
  assert.equal(statusJson.connection.verified, true)
  assert.equal(statusJson.connection.canPublish, true)
  assert.equal(JSON.stringify(statusJson).includes('x-access-secret'), false)
  assert.equal(JSON.stringify(statusJson).includes('Ciphertext'), false)
})

test('handleXDisconnect enforces strict Origin CSRF check', async () => {
  const payload = makeFakePayload({ id: 'x-conn-1', ownerId: 'admin-1' })
  const missing = await handleXDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/x/disconnect', { method: 'POST' }),
    { env: BASE_ENV, getPayload: async () => payload, adminUserImpl: async () => ({ id: 'admin-1', role: 'useradmin' }) },
  )
  assert.equal(missing.status, 403)
  assert.ok(payload.doc)

  const evil = await handleXDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/x/disconnect', {
      method: 'POST',
      headers: { Origin: 'https://evil.example' },
    }),
    { env: BASE_ENV, getPayload: async () => payload, adminUserImpl: async () => ({ id: 'admin-1', role: 'useradmin' }) },
  )
  assert.equal(evil.status, 403)
  assert.ok(payload.doc)

  const ok = await handleXDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/x/disconnect', {
      method: 'POST',
      headers: { Origin: 'https://aheadterra.com' },
    }),
    { env: BASE_ENV, getPayload: async () => payload, adminUserImpl: async () => ({ id: 'admin-1', role: 'useradmin' }) },
  )
  assert.equal(ok.status, 200)
  assert.equal(payload.doc, null)
})

test('getValidXAccessToken single-flights concurrent rotating refreshes', async () => {
  const encAccess = encryptXToken('old-x-access', BASE_ENV)
  const encRefresh = encryptXToken('old-x-refresh', BASE_ENV)
  const payload = makeFakePayload({
    id: 'x-conn-1',
    ownerId: 'admin-1',
    accessTokenCiphertext: encAccess.ciphertext,
    accessTokenIv: encAccess.iv,
    accessTokenTag: encAccess.tag,
    refreshTokenCiphertext: encRefresh.ciphertext,
    refreshTokenIv: encRefresh.iv,
    refreshTokenTag: encRefresh.tag,
    tokenExpiresAt: new Date(Date.now() - 1000).toISOString(),
    status: 'connected',
  })
  let calls = 0
  const fetchImpl = async () => {
    calls += 1
    await new Promise((r) => setTimeout(r, 15))
    return new Response(JSON.stringify({
      access_token: 'new-x-access',
      refresh_token: 'new-x-refresh',
      expires_in: 7200,
    }), { status: 200 })
  }
  const [t1, t2] = await Promise.all([
    getValidXAccessToken(payload, payload.doc, { env: BASE_ENV, fetchImpl }),
    getValidXAccessToken(payload, payload.doc, { env: BASE_ENV, fetchImpl }),
  ])
  assert.equal(calls, 1)
  assert.equal(t1, 'new-x-access')
  assert.equal(t2, 'new-x-access')
  assert.equal(publicXStatus(null, BASE_ENV).oauthConfigured, true)
})
