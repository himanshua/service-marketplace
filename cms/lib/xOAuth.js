import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'

export const X_OAUTH_STATE_COOKIE = 'aheadterra_x_oauth_state'
export const X_OAUTH_VERIFIER_COOKIE = 'aheadterra_x_oauth_verifier'
export const X_OAUTH_STATE_TTL_SECONDS = 600
export const X_AUTH_URL = 'https://x.com/i/oauth2/authorize'
export const X_TOKEN_URL = 'https://api.x.com/2/oauth2/token'
export const X_USER_ME_URL = 'https://api.x.com/2/users/me'
export const X_REQUIRED_SCOPES = Object.freeze([
  'users.read',
  'tweet.read',
  'tweet.write',
  'media.write',
  'offline.access',
])

const DEFAULT_UI_REDIRECT_URL = 'https://aheadterra.com/admin/blog/ai-video-studio'
const TRUSTED_DISCONNECT_ORIGINS = new Set([
  'https://aheadterra.com',
  'https://www.aheadterra.com',
])

function cookieValue(cookieHeader, name) {
  const prefix = `${name}=`
  const raw = String(cookieHeader || '')
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix))
  return raw ? decodeURIComponent(raw.slice(prefix.length)) : ''
}

export function isTrustedXDisconnectOrigin(origin) {
  return TRUSTED_DISCONNECT_ORIGINS.has(String(origin || '').trim())
}

export function sanitizeXErrorMessage(rawMessage, secrets = []) {
  let msg = String(rawMessage || '').replace(/\s+/g, ' ').trim()
  for (const secret of secrets) {
    const clean = String(secret || '').trim()
    if (clean) msg = msg.split(clean).join('[redacted]')
  }
  msg = msg.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
  msg = msg.replace(/Basic\s+\S+/gi, 'Basic [redacted]')
  return msg.slice(0, 300)
}

export function hasXScope(scopesValue, requiredScope) {
  const list = String(scopesValue || '')
    .split(/[\s,+]+/)
    .map((item) => item.trim())
    .filter(Boolean)
  return list.includes(requiredScope)
}

function countXScopes(scopesValue) {
  return String(scopesValue || '')
    .split(/[\s,+]+/)
    .map((item) => item.trim())
    .filter(Boolean).length
}

export function hasXPublishScopes(scopesValue) {
  return hasXScope(scopesValue, 'tweet.write') && hasXScope(scopesValue, 'media.write')
}

export function generatePkcePair() {
  const codeVerifier = randomBytes(32).toString('base64url')
  const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url')
  return { codeVerifier, codeChallenge, codeChallengeMethod: 'S256' }
}

export function xEncryptionKey(env = process.env) {
  const encoded = String(env.X_TOKEN_ENCRYPTION_KEY || '').trim()
  if (!encoded) {
    throw Object.assign(new Error('X token encryption key is not configured.'), {
      code: 'x_encryption_not_configured',
    })
  }
  const key = /^[a-f0-9]{64}$/i.test(encoded)
    ? Buffer.from(encoded, 'hex')
    : Buffer.from(encoded, 'base64')
  if (key.length !== 32) {
    throw Object.assign(new Error('X_TOKEN_ENCRYPTION_KEY must contain exactly 32 bytes.'), {
      code: 'x_encryption_invalid',
    })
  }
  return key
}

export function encryptXToken(value, env = process.env) {
  const plaintext = String(value || '')
  if (!plaintext) {
    throw Object.assign(new Error('Cannot encrypt an empty X token.'), {
      code: 'x_token_empty',
    })
  }
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', xEncryptionKey(env), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  }
}

export function decryptXToken({ ciphertext, iv, tag } = {}, env = process.env) {
  const ivBuf = Buffer.from(String(iv || ''), 'base64')
  const tagBuf = Buffer.from(String(tag || ''), 'base64')
  const cipherBuf = Buffer.from(String(ciphertext || ''), 'base64')
  if (ivBuf.length !== 12 || tagBuf.length !== 16 || !cipherBuf.length) {
    throw Object.assign(new Error('Stored X token payload is incomplete.'), {
      code: 'x_token_invalid',
    })
  }
  try {
    const decipher = createDecipheriv('aes-256-gcm', xEncryptionKey(env), ivBuf)
    decipher.setAuthTag(tagBuf)
    return Buffer.concat([decipher.update(cipherBuf), decipher.final()]).toString('utf8')
  } catch {
    throw Object.assign(new Error('Stored X token could not be decrypted.'), {
      code: 'x_token_decrypt_failed',
    })
  }
}

export function signXOAuthState(
  state,
  env = process.env,
  { nowMs = Date.now(), ttlSeconds = X_OAUTH_STATE_TTL_SECONDS } = {},
) {
  const secret = String(env.X_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) {
    throw Object.assign(new Error('X OAuth state signing is not configured.'), {
      code: 'x_oauth_state_not_configured',
    })
  }
  const rawState = String(state || '').trim()
  if (!rawState || rawState.includes('.')) {
    throw Object.assign(new Error('OAuth state value is required.'), { code: 'x_oauth_state_invalid' })
  }
  const ttl = Math.max(1, Math.floor(Number(ttlSeconds) || X_OAUTH_STATE_TTL_SECONDS))
  const exp = Math.floor(nowMs / 1000) + ttl
  const payload = `${rawState}.${exp}`
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyXOAuthState(signedState, env = process.env, { nowMs = Date.now() } = {}) {
  const raw = String(signedState || '')
  const parts = raw.split('.')
  if (parts.length !== 3) return false
  const [rawState, expStr, providedSig] = parts
  if (!rawState || !/^\d+$/.test(expStr) || !providedSig) return false
  const secret = String(env.X_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) return false
  try {
    const expectedSig = createHmac('sha256', secret).update(`${rawState}.${expStr}`).digest('base64url')
    const a = Buffer.from(providedSig, 'utf8')
    const b = Buffer.from(expectedSig, 'utf8')
    if (a.length !== b.length || !timingSafeEqual(a, b)) return false
    const exp = Number(expStr)
    const nowSec = Math.floor(nowMs / 1000)
    return Number.isFinite(exp) && exp >= nowSec
  } catch {
    return false
  }
}

export function xOAuthConfig(env = process.env) {
  const clientId = String(env.X_CLIENT_ID || '').trim()
  const clientSecret = String(env.X_CLIENT_SECRET || '').trim()
  const redirectUri = String(env.X_OAUTH_REDIRECT_URI || '').trim()
  if (!clientId || !redirectUri) {
    throw Object.assign(new Error('X OAuth is not configured.'), {
      code: 'x_oauth_not_configured',
    })
  }
  return { clientId, clientSecret, redirectUri }
}

export function buildXAuthUrl(state, codeChallenge, env = process.env) {
  const { clientId, redirectUri } = xOAuthConfig(env)
  const params = [
    ['response_type', 'code'],
    ['client_id', clientId],
    ['redirect_uri', redirectUri],
    ['scope', X_REQUIRED_SCOPES.join(' ')],
    ['state', String(state || '')],
    ['code_challenge', String(codeChallenge || '')],
    ['code_challenge_method', 'S256'],
  ]
  const query = params
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    .join('&')
  return `${X_AUTH_URL}?${query}`
}

export async function xAdminUser(request, env = process.env, authImpl = authenticateAheadTerraJwt) {
  const token = getAheadTerraToken(request.headers)
  const auth = await authImpl({
    token,
    apiUrl: env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  return auth.ok && auth.user?.role === 'useradmin' ? auth.user : null
}

async function fetchJsonWithTimeout(fetchImpl, url, init = {}, timeoutMs = 15_000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1, timeoutMs))
  try {
    const response = await fetchImpl(url, { ...init, signal: controller.signal })
    const json = await response.json().catch(() => ({}))
    return { response, json }
  } finally {
    clearTimeout(timer)
  }
}

function tokenHeaders(clientId, clientSecret) {
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' }
  if (clientSecret) {
    headers.Authorization = `Basic ${Buffer.from(`${clientId}:${clientSecret}`, 'utf8').toString('base64')}`
  }
  return headers
}

function futureIso(seconds) {
  const secs = Number(seconds || 0)
  return Number.isFinite(secs) && secs > 0
    ? new Date(Date.now() + secs * 1000).toISOString()
    : ''
}

export async function exchangeXCodeForTokens(code, codeVerifier, { env = process.env, fetchImpl = fetch } = {}) {
  const { clientId, clientSecret, redirectUri } = xOAuthConfig(env)
  const cleanCode = String(code || '').trim()
  const cleanVerifier = String(codeVerifier || '').trim()
  if (!cleanCode) {
    throw Object.assign(new Error('OAuth authorization code is missing.'), { code: 'oauth_code_missing' })
  }
  if (!cleanVerifier) {
    throw Object.assign(new Error('PKCE code verifier is missing.'), { code: 'oauth_pkce_missing' })
  }
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code: cleanCode,
    redirect_uri: redirectUri,
    code_verifier: cleanVerifier,
    client_id: clientId,
  })
  const { response, json } = await fetchJsonWithTimeout(fetchImpl, X_TOKEN_URL, {
    method: 'POST',
    headers: tokenHeaders(clientId, clientSecret),
    body: params.toString(),
  })
  const accessToken = String(json?.access_token || '').trim()
  if (!response.ok || !accessToken) {
    throw Object.assign(new Error('X authorization code exchange failed.'), {
      code: 'x_token_exchange_failed',
    })
  }
  return {
    accessToken,
    refreshToken: String(json?.refresh_token || '').trim(),
    scope: String(json?.scope || X_REQUIRED_SCOPES.join(' ')).trim(),
    tokenExpiresAt: futureIso(json?.expires_in),
  }
}

export async function refreshXAccessToken(refreshToken, { env = process.env, fetchImpl = fetch } = {}) {
  const { clientId, clientSecret } = xOAuthConfig(env)
  const cleanRefresh = String(refreshToken || '').trim()
  if (!cleanRefresh) {
    throw Object.assign(new Error('X refresh token is missing.'), {
      code: 'x_refresh_token_missing',
    })
  }
  const params = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: cleanRefresh,
    client_id: clientId,
  })
  const { response, json } = await fetchJsonWithTimeout(fetchImpl, X_TOKEN_URL, {
    method: 'POST',
    headers: tokenHeaders(clientId, clientSecret),
    body: params.toString(),
  })
  const accessToken = String(json?.access_token || '').trim()
  if (!response.ok || !accessToken) {
    throw Object.assign(new Error('X token refresh failed. Reconnect your X account.'), {
      code: 'x_token_refresh_failed',
    })
  }
  return {
    accessToken,
    refreshToken: String(json?.refresh_token || cleanRefresh).trim(),
    scope: String(json?.scope || '').trim(),
    tokenExpiresAt: futureIso(json?.expires_in),
  }
}

export async function fetchXAuthenticatedUser(accessToken, { fetchImpl = fetch } = {}) {
  const token = String(accessToken || '').trim()
  if (!token) {
    throw Object.assign(new Error('X access token is missing.'), { code: 'x_token_missing' })
  }
  const { response, json } = await fetchJsonWithTimeout(fetchImpl, X_USER_ME_URL, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })
  const data = json?.data || {}
  const xUserId = String(data.id || '').trim()
  const username = String(data.username || '').trim().replace(/^@/, '')
  if (!response.ok || !xUserId || !username) {
    throw Object.assign(new Error('Could not verify X account profile.'), {
      code: 'x_profile_lookup_failed',
    })
  }
  return {
    xUserId: xUserId.slice(0, 100),
    username: username.slice(0, 100),
    displayName: String(data.name || username).trim().slice(0, 160),
  }
}

export function isXTokenExpiringSoon(connection, skewMs = 5 * 60_000) {
  const expiresAt = connection?.tokenExpiresAt ? Date.parse(connection.tokenExpiresAt) : NaN
  if (!Number.isFinite(expiresAt)) return false
  return expiresAt - Date.now() <= skewMs
}

const xRefreshInFlight = new Map()

export async function getValidXAccessToken(payload, connection, { env = process.env, fetchImpl = fetch } = {}) {
  if (!connection) {
    throw Object.assign(new Error('X account is not connected.'), { code: 'x_not_connected' })
  }
  if (!isXTokenExpiringSoon(connection)) {
    return decryptXToken({
      ciphertext: connection.accessTokenCiphertext,
      iv: connection.accessTokenIv,
      tag: connection.accessTokenTag,
    }, env)
  }
  if (!connection.refreshTokenCiphertext || !connection.refreshTokenIv || !connection.refreshTokenTag) {
    throw Object.assign(new Error('X access token expired. Please reconnect your X account.'), {
      code: 'x_token_expired',
    })
  }
  const lockKey = String(connection.id || connection.ownerId || '').trim()
  if (lockKey && xRefreshInFlight.has(lockKey)) {
    return xRefreshInFlight.get(lockKey)
  }
  const refreshTask = (async () => {
    const currentRefresh = decryptXToken({
      ciphertext: connection.refreshTokenCiphertext,
      iv: connection.refreshTokenIv,
      tag: connection.refreshTokenTag,
    }, env)
    const refreshed = await refreshXAccessToken(currentRefresh, { env, fetchImpl })
    const encAccess = encryptXToken(refreshed.accessToken, env)
    const encRefresh = encryptXToken(refreshed.refreshToken, env)
    const updateData = {
      accessTokenCiphertext: encAccess.ciphertext,
      accessTokenIv: encAccess.iv,
      accessTokenTag: encAccess.tag,
      refreshTokenCiphertext: encRefresh.ciphertext,
      refreshTokenIv: encRefresh.iv,
      refreshTokenTag: encRefresh.tag,
      tokenExpiresAt: refreshed.tokenExpiresAt || connection.tokenExpiresAt || '',
      verifiedAt: new Date().toISOString(),
      status: 'connected',
      lastError: '',
    }
    if (refreshed.scope) updateData.scopes = refreshed.scope
    await payload.update({
      collection: 'x-connections',
      id: String(connection.id),
      data: updateData,
      overrideAccess: true,
    })
    return refreshed.accessToken
  })()

  if (lockKey) xRefreshInFlight.set(lockKey, refreshTask)
  try {
    return await refreshTask
  } finally {
    if (lockKey && xRefreshInFlight.get(lockKey) === refreshTask) {
      xRefreshInFlight.delete(lockKey)
    }
  }
}

export async function findXConnection(payload, ownerId) {
  const result = await payload.find({
    collection: 'x-connections',
    depth: 0,
    limit: 1,
    where: { ownerId: { equals: String(ownerId) } },
    overrideAccess: true,
  })
  return result.docs?.[0] || null
}

export function publicXStatus(connection, env = process.env) {
  const oauthConfigured = Boolean(
    String(env.X_CLIENT_ID || '').trim()
    && String(env.X_OAUTH_REDIRECT_URI || '').trim()
    && String(env.X_TOKEN_ENCRYPTION_KEY || '').trim(),
  )
  const expectedUsername = String(env.X_EXPECTED_USERNAME || '').trim().replace(/^@/, '').toLowerCase()
  if (!connection) {
    return {
      hasConnection: false,
      connected: false,
      verified: false,
      oauthConfigured,
      username: '',
      displayName: '',
      scopes: '',
      canPublish: false,
      expectedUsername,
    }
  }
  const scopes = String(connection.scopes || '')
  const username = String(connection.username || '')
  const canPublish = hasXPublishScopes(scopes)
  const verified = connection.status === 'connected'
    && Boolean(username && connection.verifiedAt)
    && canPublish
    && (!expectedUsername || username.toLowerCase() === expectedUsername)
  return {
    hasConnection: true,
    connected: connection.status === 'connected',
    verified,
    oauthConfigured,
    username,
    displayName: String(connection.displayName || ''),
    scopes,
    canPublish,
    tokenExpiresAt: connection.tokenExpiresAt || '',
    connectedAt: connection.connectedAt || '',
    verifiedAt: connection.verifiedAt || '',
    lastError: String(connection.lastError || ''),
    expectedUsername,
  }
}

export async function handleXConnect(request, { env = process.env, adminUserImpl = xAdminUser } = {}) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  try {
    xEncryptionKey(env)
    const state = signXOAuthState(randomBytes(24).toString('base64url'), env)
    const { codeVerifier, codeChallenge } = generatePkcePair()
    const authUrl = buildXAuthUrl(state, codeChallenge, env)
    const headers = new Headers({
      Location: authUrl,
      'Cache-Control': 'no-store',
    })
    headers.append('Set-Cookie', `${X_OAUTH_STATE_COOKIE}=${encodeURIComponent(state)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`)
    headers.append('Set-Cookie', `${X_OAUTH_VERIFIER_COOKIE}=${encodeURIComponent(codeVerifier)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`)
    return new Response(null, { status: 302, headers })
  } catch (error) {
    return Response.json(
      { ok: false, reason: error?.code || 'x_oauth_not_configured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export async function handleXCallback(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    adminUserImpl = xAdminUser,
  } = {},
) {
  const redirectBase = String(env.X_OAUTH_UI_REDIRECT_URL || DEFAULT_UI_REDIRECT_URL).trim()
  const redirect = (result, reason = '') => {
    const url = new URL(redirectBase)
    url.searchParams.set('x', result)
    if (reason) url.searchParams.set('reason', reason)
    const headers = new Headers({
      Location: url.toString(),
      'Cache-Control': 'no-store',
    })
    headers.append('Set-Cookie', `${X_OAUTH_STATE_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`)
    headers.append('Set-Cookie', `${X_OAUTH_VERIFIER_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`)
    return new Response(null, { status: 302, headers })
  }

  const user = await adminUserImpl(request, env)
  if (!user) return redirect('error', 'useradmin_required')

  const url = new URL(request.url)
  const cookieHeader = request.headers?.get?.('cookie')
  const queryState = String(url.searchParams.get('state') || '')
  const cookieState = cookieValue(cookieHeader, X_OAUTH_STATE_COOKIE)
  const codeVerifier = cookieValue(cookieHeader, X_OAUTH_VERIFIER_COOKIE)
  if (!queryState || !cookieState || queryState !== cookieState || !verifyXOAuthState(queryState, env)) {
    return redirect('error', 'oauth_state_invalid')
  }
  if (!codeVerifier) {
    return redirect('error', 'oauth_pkce_missing')
  }
  if (url.searchParams.get('error')) {
    return redirect('error', 'oauth_denied')
  }
  const code = String(url.searchParams.get('code') || '').trim()
  if (!code) return redirect('error', 'oauth_code_missing')
  if (typeof getPayload !== 'function') return redirect('error', 'storage_unavailable')

  try {
    const tokens = await exchangeXCodeForTokens(code, codeVerifier, { env, fetchImpl })
    if (!hasXPublishScopes(tokens.scope)) {
      console.warn('[x-oauth] publish scope missing', JSON.stringify({
        hasTweetWrite: hasXScope(tokens.scope, 'tweet.write'),
        hasMediaWrite: hasXScope(tokens.scope, 'media.write'),
        scopeCount: countXScopes(tokens.scope),
      }))
      return redirect('error', 'x_publish_scope_missing')
    }
    const profile = await fetchXAuthenticatedUser(tokens.accessToken, { fetchImpl })
    const expectedUsername = String(env.X_EXPECTED_USERNAME || '').trim().replace(/^@/, '').toLowerCase()
    if (expectedUsername && profile.username.toLowerCase() !== expectedUsername) {
      return redirect('error', 'x_account_mismatch')
    }

    const payload = await getPayload()
    const existing = await findXConnection(payload, user.id)
    if (existing && existing.xUserId && existing.xUserId !== profile.xUserId) {
      return redirect('error', 'x_account_mismatch')
    }

    const encAccess = encryptXToken(tokens.accessToken, env)
    const encRefresh = tokens.refreshToken ? encryptXToken(tokens.refreshToken, env) : null
    const nowIso = new Date().toISOString()
    const data = {
      ownerId: String(user.id),
      ownerEmail: String(user.email || ''),
      xUserId: profile.xUserId,
      username: profile.username,
      displayName: profile.displayName,
      scopes: tokens.scope || X_REQUIRED_SCOPES.join(' '),
      accessTokenCiphertext: encAccess.ciphertext,
      accessTokenIv: encAccess.iv,
      accessTokenTag: encAccess.tag,
      ...(encRefresh
        ? {
            refreshTokenCiphertext: encRefresh.ciphertext,
            refreshTokenIv: encRefresh.iv,
            refreshTokenTag: encRefresh.tag,
          }
        : {}),
      tokenExpiresAt: tokens.tokenExpiresAt || '',
      connectedAt: nowIso,
      verifiedAt: nowIso,
      status: 'connected',
      lastError: '',
    }

    if (existing) {
      await payload.update({
        collection: 'x-connections',
        id: existing.id,
        data,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'x-connections',
        data,
        overrideAccess: true,
      })
    }
    return redirect('connected')
  } catch (error) {
    return redirect('error', error?.code || 'oauth_callback_failed')
  }
}

export async function handleXStatus(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = xAdminUser,
  } = {},
) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }
  const payload = await getPayload()
  const connection = await findXConnection(payload, user.id)
  return Response.json({
    ok: true,
    connection: publicXStatus(connection, env),
  }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}

export async function handleXDisconnect(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = xAdminUser,
  } = {},
) {
  const origin = String(request?.headers?.get?.('origin') || '').trim()
  if (!isTrustedXDisconnectOrigin(origin)) {
    return Response.json(
      { ok: false, reason: 'invalid_origin' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }
  const payload = await getPayload()
  const existing = await findXConnection(payload, user.id)
  if (!existing) {
    return Response.json(
      { ok: true, disconnected: true, alreadyDisconnected: true },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  await payload.delete({
    collection: 'x-connections',
    id: String(existing.id),
    overrideAccess: true,
  })
  return Response.json(
    { ok: true, disconnected: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  )
}
