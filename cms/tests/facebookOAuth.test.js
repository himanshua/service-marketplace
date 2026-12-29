import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import {
  decryptFacebookToken,
  encryptFacebookToken,
  facebookEncryptionKey,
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
