import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export const FACEBOOK_OAUTH_COOKIE = 'aheadterra_facebook_oauth_state'
export const FACEBOOK_GRAPH_DEFAULT_VERSION = 'v21.0'
export const FACEBOOK_REQUIRED_SCOPES = Object.freeze([
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
])

export function facebookEncryptionKey(env = process.env) {
  const encoded = String(env.META_TOKEN_ENCRYPTION_KEY || '').trim()
  if (!encoded) {
    throw Object.assign(new Error('Meta token encryption key is not configured.'), {
      code: 'meta_encryption_not_configured',
    })
  }
  const key = /^[a-f0-9]{64}$/i.test(encoded)
    ? Buffer.from(encoded, 'hex')
    : Buffer.from(encoded, 'base64')
  if (key.length !== 32) {
    throw Object.assign(new Error('META_TOKEN_ENCRYPTION_KEY must contain exactly 32 bytes.'), {
      code: 'meta_encryption_invalid',
    })
  }
  return key
}

export function encryptFacebookToken(value, env = process.env) {
  const plaintext = String(value || '')
  if (!plaintext) {
    throw Object.assign(new Error('Cannot encrypt an empty Facebook token.'), {
      code: 'meta_token_empty',
    })
  }
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', facebookEncryptionKey(env), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  }
}

export function decryptFacebookToken({ ciphertext, iv, tag } = {}, env = process.env) {
  const ivBuf = Buffer.from(String(iv || ''), 'base64')
  const tagBuf = Buffer.from(String(tag || ''), 'base64')
  const cipherBuf = Buffer.from(String(ciphertext || ''), 'base64')
  if (ivBuf.length !== 12 || tagBuf.length !== 16 || !cipherBuf.length) {
    throw Object.assign(new Error('Stored Facebook token payload is incomplete.'), {
      code: 'meta_token_invalid',
    })
  }
  try {
    const decipher = createDecipheriv('aes-256-gcm', facebookEncryptionKey(env), ivBuf)
    decipher.setAuthTag(tagBuf)
    return Buffer.concat([decipher.update(cipherBuf), decipher.final()]).toString('utf8')
  } catch {
    throw Object.assign(new Error('Stored Facebook token could not be decrypted.'), {
      code: 'meta_token_decrypt_failed',
    })
  }
}

export function hashFacebookUserId(metaUserId, env = process.env) {
  const userId = String(metaUserId || '').trim()
  if (!userId) {
    throw Object.assign(new Error('Meta user ID is required.'), { code: 'meta_user_id_missing' })
  }
  const salt = String(env.META_USER_HASH_SALT || env.PAYLOAD_SECRET || '').trim()
  if (!salt) {
    throw Object.assign(new Error('Meta user hash salt is not configured.'), { code: 'meta_hash_salt_missing' })
  }
  return createHash('sha256').update(`${salt}:${userId}`).digest('hex')
}

export function signFacebookOAuthState(state, env = process.env) {
  const secret = String(env.META_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) {
    throw Object.assign(new Error('Facebook OAuth state signing is not configured.'), {
      code: 'meta_oauth_state_not_configured',
    })
  }
  const rawState = String(state || '').trim()
  if (!rawState) {
    throw Object.assign(new Error('OAuth state value is required.'), { code: 'meta_oauth_state_invalid' })
  }
  const signature = createHmac('sha256', secret).update(rawState).digest('base64url')
  return `${rawState}.${signature}`
}

export function verifyFacebookOAuthState(signedState, env = process.env) {
  const raw = String(signedState || '')
  const sep = raw.lastIndexOf('.')
  if (sep <= 0) return false
  const state = raw.slice(0, sep)
  const expected = signFacebookOAuthState(state, env)
  const a = Buffer.from(raw, 'utf8')
  const b = Buffer.from(expected, 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}

export async function revokeFacebookUserPermissions({
  metaUserId,
  userAccessToken,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = 15_000,
} = {}) {
  const userId = String(metaUserId || '').trim()
  const token = String(userAccessToken || '').trim()
  if (!userId || !token) {
    return { revoked: false, alreadyRevoked: false, skipped: true, reason: 'missing_credentials' }
  }
  const version = String(env.META_GRAPH_API_VERSION || FACEBOOK_GRAPH_DEFAULT_VERSION).trim()
  const url = `https://graph.facebook.com/${encodeURIComponent(version)}/${encodeURIComponent(userId)}/permissions`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  try {
    const response = await fetchImpl(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    })
    if (response.ok) {
      return { revoked: true, alreadyRevoked: false, skipped: false, httpStatus: response.status }
    }
    const json = await response.json().catch(() => ({}))
    const fbCode = Number(json?.error?.code || 0)
    // Meta error code 190 indicates the token is already expired or revoked by the user.
    if (fbCode === 190) {
      return { revoked: false, alreadyRevoked: true, skipped: false, httpStatus: response.status }
    }
    return {
      revoked: false,
      alreadyRevoked: false,
      skipped: false,
      httpStatus: response.status,
      reason: `graph_http_${response.status}`,
    }
  } catch (error) {
    return {
      revoked: false,
      alreadyRevoked: false,
      skipped: false,
      reason: error?.name === 'AbortError' ? 'revocation_timeout' : 'revocation_network_error',
    }
  } finally {
    clearTimeout(timer)
  }
}
