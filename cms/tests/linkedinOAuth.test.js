import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import {
  LINKEDIN_OAUTH_COOKIE,
  LINKEDIN_REQUIRED_SCOPES,
  buildLinkedInAuthUrl,
  decryptLinkedInToken,
  encryptLinkedInToken,
  getValidLinkedInAccessToken,
  handleLinkedInCallback,
  handleLinkedInConnect,
  handleLinkedInDisconnect,
  handleLinkedInStatus,
  publicLinkedInStatus,
  signLinkedInOAuthState,
  verifyLinkedInOAuthState,
} from '../lib/linkedinOAuth.js'

const TEST_KEY = randomBytes(32).toString('hex')
const BASE_ENV = {
  LINKEDIN_CLIENT_ID: 'li-client-123',
  LINKEDIN_CLIENT_SECRET: 'li-secret-super-sensitive',
  LINKEDIN_OAUTH_REDIRECT_URI: 'https://cms.aheadterra.com/api/cms-auth/linkedin/callback',
  LINKEDIN_TOKEN_ENCRYPTION_KEY: TEST_KEY,
  LINKEDIN_OAUTH_STATE_SECRET: 'state-signing-secret-xyz',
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
      doc = { id: 'li-conn-1', ...data }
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

test('LinkedIn encryption/decryption round-trips and enforces 32-byte key', () => {
  const enc = encryptLinkedInToken('tok_secret_value', BASE_ENV)
  assert.notEqual(enc.ciphertext, 'tok_secret_value')
  assert.equal(decryptLinkedInToken(enc, BASE_ENV), 'tok_secret_value')

  assert.throws(
    () => encryptLinkedInToken('tok_secret_value', { ...BASE_ENV, LINKEDIN_TOKEN_ENCRYPTION_KEY: 'short' }),
    (err) => err?.code === 'linkedin_encryption_invalid',
  )
  assert.throws(
    () => encryptLinkedInToken('tok_secret_value', { ...BASE_ENV, LINKEDIN_TOKEN_ENCRYPTION_KEY: '' }),
    (err) => err?.code === 'linkedin_encryption_not_configured',
  )
})

test('LinkedIn OAuth state signs, verifies, rejects tampering and expiry', () => {
  const now = 1_700_000_000_000
  const signed = signLinkedInOAuthState('nonce123', BASE_ENV, { nowMs: now, ttlSeconds: 600 })
  assert.equal(verifyLinkedInOAuthState(signed, BASE_ENV, { nowMs: now + 599_000 }), true)
  assert.equal(verifyLinkedInOAuthState(signed, BASE_ENV, { nowMs: now + 601_000 }), false)
  assert.equal(verifyLinkedInOAuthState(`${signed}x`, BASE_ENV, { nowMs: now }), false)
})

test('buildLinkedInAuthUrl requests exact personal-profile scopes without org scopes', () => {
  assert.deepEqual(LINKEDIN_REQUIRED_SCOPES, ['openid', 'profile', 'w_member_social', 'email'])
  const authUrl = new URL(buildLinkedInAuthUrl('state-abc', BASE_ENV))
  assert.equal(authUrl.origin + authUrl.pathname, 'https://www.linkedin.com/oauth/v2/authorization')
  assert.equal(authUrl.searchParams.get('client_id'), 'li-client-123')
  assert.equal(authUrl.searchParams.get('redirect_uri'), 'https://cms.aheadterra.com/api/cms-auth/linkedin/callback')
  assert.equal(authUrl.searchParams.get('scope'), 'openid profile w_member_social email')
  assert.equal(authUrl.searchParams.get('scope').includes('organization'), false)
})

test('handleLinkedInConnect requires useradmin and sets HttpOnly Secure cookie', async () => {
  const denied = await handleLinkedInConnect(new Request('https://cms.aheadterra.com/api/cms-auth/linkedin/connect'), {
    env: BASE_ENV,
    adminUserImpl: async () => null,
  })
  assert.equal(denied.status, 403)

  const ok = await handleLinkedInConnect(new Request('https://cms.aheadterra.com/api/cms-auth/linkedin/connect'), {
    env: BASE_ENV,
    adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
  })
  assert.equal(ok.status, 302)
  const setCookie = ok.headers.get('set-cookie') || ''
  assert.match(setCookie, new RegExp(`${LINKEDIN_OAUTH_COOKIE}=`))
  assert.match(setCookie, /HttpOnly/i)
  assert.match(setCookie, /Secure/i)
  assert.match(setCookie, /SameSite=Lax/i)
})

test('handleLinkedInCallback validates state, exchanges token, encrypts storage, and hides secrets', async () => {
  const payload = makeFakePayload()
  const state = signLinkedInOAuthState('nonce-ok', BASE_ENV)
  const callbackReq = new Request(
    `https://cms.aheadterra.com/api/cms-auth/linkedin/callback?code=auth-code-1&state=${encodeURIComponent(state)}`,
    { headers: { Cookie: `${LINKEDIN_OAUTH_COOKIE}=${encodeURIComponent(state)}` } },
  )
  const fetchImpl = async (url) => {
    if (String(url).includes('/oauth/v2/accessToken')) {
      return new Response(JSON.stringify({
        access_token: 'li-access-secret',
        expires_in: 5184000,
        refresh_token: 'li-refresh-secret',
        refresh_token_expires_in: 31536000,
        scope: 'openid,profile,w_member_social,email',
      }), { status: 200 })
    }
    if (String(url).includes('/v2/userinfo')) {
      return new Response(JSON.stringify({
        sub: 'member42',
        name: 'Himanshu Tiwari',
        email: 'member@example.com',
      }), { status: 200 })
    }
    throw new Error(`Unexpected URL: ${url}`)
  }

  const res = await handleLinkedInCallback(callbackReq, {
    env: BASE_ENV,
    getPayload: async () => payload,
    fetchImpl,
    adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
  })
  assert.equal(res.status, 302)
  assert.match(res.headers.get('location') || '', /linkedin=connected/)
  assert.match(res.headers.get('set-cookie') || '', /Max-Age=0/i)
  assert.equal(payload.doc.authorUrn, 'urn:li:person:member42')
  assert.notEqual(payload.doc.accessTokenCiphertext, 'li-access-secret')

  const statusRes = await handleLinkedInStatus(
    new Request('https://cms.aheadterra.com/api/cms-auth/linkedin/status'),
    {
      env: BASE_ENV,
      getPayload: async () => payload,
      adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
    },
  )
  const statusJson = await statusRes.json()
  assert.equal(statusRes.status, 200)
  assert.equal(statusJson.connection.connected, true)
  assert.equal(statusJson.connection.verified, true)
  assert.equal(statusJson.connection.canPublish, true)
  assert.equal(statusJson.connection.displayName, 'Himanshu Tiwari')
  assert.equal(JSON.stringify(statusJson).includes('li-access-secret'), false)
  assert.equal(JSON.stringify(statusJson).includes('Ciphertext'), false)
})

test('handleLinkedInDisconnect enforces strict Origin CSRF validation', async () => {
  const payload = makeFakePayload({ id: 'li-conn-1', ownerId: 'admin-1' })
  const missingOrigin = await handleLinkedInDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/linkedin/disconnect', { method: 'POST' }),
    {
      env: BASE_ENV,
      getPayload: async () => payload,
      adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
    },
  )
  assert.equal(missingOrigin.status, 403)
  assert.ok(payload.doc)

  const evilOrigin = await handleLinkedInDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/linkedin/disconnect', {
      method: 'POST',
      headers: { Origin: 'https://evil.example.com' },
    }),
    {
      env: BASE_ENV,
      getPayload: async () => payload,
      adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
    },
  )
  assert.equal(evilOrigin.status, 403)
  assert.ok(payload.doc)

  const trusted = await handleLinkedInDisconnect(
    new Request('https://cms.aheadterra.com/api/cms-auth/linkedin/disconnect', {
      method: 'POST',
      headers: { Origin: 'https://aheadterra.com' },
    }),
    {
      env: BASE_ENV,
      getPayload: async () => payload,
      adminUserImpl: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
    },
  )
  assert.equal(trusted.status, 200)
  assert.equal(payload.doc, null)
})

test('getValidLinkedInAccessToken single-flights concurrent refreshes', async () => {
  const encAccess = encryptLinkedInToken('old-access', BASE_ENV)
  const encRefresh = encryptLinkedInToken('old-refresh', BASE_ENV)
  const payload = makeFakePayload({
    id: 'li-conn-1',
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
  let refreshCalls = 0
  const fetchImpl = async () => {
    refreshCalls += 1
    await new Promise((r) => setTimeout(r, 15))
    return new Response(JSON.stringify({
      access_token: 'new-access-tok',
      refresh_token: 'new-refresh-tok',
      expires_in: 3600,
    }), { status: 200 })
  }
  const [t1, t2] = await Promise.all([
    getValidLinkedInAccessToken(payload, payload.doc, { env: BASE_ENV, fetchImpl }),
    getValidLinkedInAccessToken(payload, payload.doc, { env: BASE_ENV, fetchImpl }),
  ])
  assert.equal(refreshCalls, 1)
  assert.equal(t1, 'new-access-tok')
  assert.equal(t2, 'new-access-tok')
  assert.equal(publicLinkedInStatus(null, BASE_ENV).oauthConfigured, true)
})
