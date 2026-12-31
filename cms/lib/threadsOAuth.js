import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'

export const THREADS_OAUTH_COOKIE = 'aheadterra_threads_oauth_state'
export const THREADS_OAUTH_STATE_TTL_SECONDS = 600
export const THREADS_AUTH_URL = 'https://threads.net/oauth/authorize'
export const THREADS_GRAPH_DEFAULT_BASE = 'https://graph.threads.net'
export const THREADS_GRAPH_API_VERSION = 'v1.0'
export const THREADS_REQUIRED_SCOPES = Object.freeze([
  'threads_basic',
  'threads_content_publish',
])

const DEFAULT_UI_REDIRECT_URL = 'https://aheadterra.com/admin/blog/ai-video-studio'
const TRUSTED_DISCONNECT_ORIGINS = new Set([
  'https://aheadterra.com',
  'https://www.aheadterra.com',
])
const MIN_REFRESH_AGE_MS = 24 * 60 * 60 * 1000
const REFRESH_BEFORE_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000

function cookieValue(cookieHeader, name) {
  const prefix = `${name}=`
  const raw = String(cookieHeader || '')
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix))
  return raw ? decodeURIComponent(raw.slice(prefix.length)) : ''
}

function apiBase(env = process.env) {
  const custom = String(env.THREADS_GRAPH_API_BASE_URL || '').trim().replace(/\/+$/, '')
  return custom || THREADS_GRAPH_DEFAULT_BASE
}

export function isTrustedThreadsDisconnectOrigin(origin) {
  return TRUSTED_DISCONNECT_ORIGINS.has(String(origin || '').trim())
}

export function hasThreadsScope(rawScopes, targetScope) {
  const needle = String(targetScope || '').trim()
  if (!needle) return false
  return String(rawScopes || '')
    .split(/[\s,+]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .includes(needle)
}

export function threadsEncryptionKey(env = process.env) {
  const encoded = String(env.THREADS_TOKEN_ENCRYPTION_KEY || '').trim()
  if (!encoded) {
    throw Object.assign(new Error('Threads token encryption key is not configured.'), {
      code: 'threads_encryption_not_configured',
    })
  }
  const key = /^[a-f0-9]{64}$/i.test(encoded)
    ? Buffer.from(encoded, 'hex')
    : Buffer.from(encoded, 'base64')
  if (key.length !== 32) {
    throw Object.assign(new Error('THREADS_TOKEN_ENCRYPTION_KEY must contain exactly 32 bytes.'), {
      code: 'threads_encryption_invalid',
    })
  }
  return key
}

export function encryptThreadsToken(value, env = process.env) {
  const plaintext = String(value || '')
  if (!plaintext) {
    throw Object.assign(new Error('Cannot encrypt an empty Threads token.'), {
      code: 'threads_token_empty',
    })
  }
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', threadsEncryptionKey(env), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  }
}

export function decryptThreadsToken({ ciphertext, iv, tag } = {}, env = process.env) {
  const ivBuf = Buffer.from(String(iv || ''), 'base64')
  const tagBuf = Buffer.from(String(tag || ''), 'base64')
  const cipherBuf = Buffer.from(String(ciphertext || ''), 'base64')
  if (ivBuf.length !== 12 || tagBuf.length !== 16 || !cipherBuf.length) {
    throw Object.assign(new Error('Stored Threads token payload is incomplete.'), {
      code: 'threads_token_invalid',
    })
  }
  try {
    const decipher = createDecipheriv('aes-256-gcm', threadsEncryptionKey(env), ivBuf)
    decipher.setAuthTag(tagBuf)
    return Buffer.concat([decipher.update(cipherBuf), decipher.final()]).toString('utf8')
  } catch {
    throw Object.assign(new Error('Stored Threads token could not be decrypted.'), {
      code: 'threads_token_decrypt_failed',
    })
  }
}

export function signThreadsOAuthState(
  state,
  env = process.env,
  { nowMs = Date.now(), ttlSeconds = THREADS_OAUTH_STATE_TTL_SECONDS } = {},
) {
  const secret = String(env.THREADS_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) {
    throw Object.assign(new Error('Threads OAuth state signing is not configured.'), {
      code: 'threads_oauth_state_not_configured',
    })
  }
  const rawState = String(state || '').trim()
  if (!rawState || rawState.includes('.')) {
    throw Object.assign(new Error('OAuth state value is required.'), { code: 'threads_oauth_state_invalid' })
  }
  const ttl = Math.max(1, Math.floor(Number(ttlSeconds) || THREADS_OAUTH_STATE_TTL_SECONDS))
  const exp = Math.floor(nowMs / 1000) + ttl
  const payload = `${rawState}.${exp}`
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyThreadsOAuthState(signedState, env = process.env, { nowMs = Date.now() } = {}) {
  const raw = String(signedState || '')
  const parts = raw.split('.')
  if (parts.length !== 3) return false
  const [rawState, expStr, providedSig] = parts
  if (!rawState || !/^\d+$/.test(expStr) || !providedSig) return false
  const secret = String(env.THREADS_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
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

export function threadsOAuthConfig(env = process.env) {
  const appId = String(env.THREADS_APP_ID || '').trim()
  const appSecret = String(env.THREADS_APP_SECRET || '').trim()
  const redirectUri = String(env.THREADS_OAUTH_REDIRECT_URI || '').trim()
  if (!appId || !appSecret || !redirectUri) {
    throw Object.assign(new Error('Threads OAuth is not configured.'), {
      code: 'threads_oauth_not_configured',
    })
  }
  return { appId, appSecret, redirectUri }
}

export function buildThreadsAuthUrl(state, env = process.env) {
  const { appId, redirectUri } = threadsOAuthConfig(env)
  const url = new URL(THREADS_AUTH_URL)
  url.searchParams.set('client_id', appId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('scope', THREADS_REQUIRED_SCOPES.join(','))
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('state', String(state || ''))
  return url.toString()
}

export async function threadsAdminUser(request, env = process.env, authImpl = authenticateAheadTerraJwt) {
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

function futureIso(seconds, nowMs = Date.now()) {
  const secs = Number(seconds || 0)
  return Number.isFinite(secs) && secs > 0
    ? new Date(nowMs + secs * 1000).toISOString()
    : ''
}

export async function exchangeThreadsCodeForToken(code, { env = process.env, fetchImpl = fetch } = {}) {
  const { appId, appSecret, redirectUri } = threadsOAuthConfig(env)
  const cleanCode = String(code || '').trim().replace(/#_$/, '')
  if (!cleanCode) {
    throw Object.assign(new Error('OAuth authorization code is missing.'), { code: 'oauth_code_missing' })
  }
  const body = new URLSearchParams({
    client_id: appId,
    client_secret: appSecret,
    grant_type: 'authorization_code',
    redirect_uri: redirectUri,
    code: cleanCode,
  })
  const { response, json } = await fetchJsonWithTimeout(
    fetchImpl,
    `${apiBase(env)}/oauth/access_token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
  )
  const shortLivedToken = String(json?.access_token || '').trim()
  if (!response.ok || !shortLivedToken) {
    throw Object.assign(new Error('Threads authorization code exchange failed.'), {
      code: 'threads_token_exchange_failed',
    })
  }
  return {
    accessToken: shortLivedToken,
    threadsUserId: String(json?.user_id || '').trim(),
  }
}

export async function exchangeThreadsLongLivedToken(shortLivedToken, { env = process.env, fetchImpl = fetch } = {}) {
  const { appSecret } = threadsOAuthConfig(env)
  const cleanToken = String(shortLivedToken || '').trim()
  if (!cleanToken) {
    throw Object.assign(new Error('Short-lived Threads access token is missing.'), { code: 'threads_token_missing' })
  }
  const url = new URL(`${apiBase(env)}/access_token`)
  url.searchParams.set('grant_type', 'th_exchange_token')
  url.searchParams.set('client_secret', appSecret)
  url.searchParams.set('access_token', cleanToken)
  const { response, json } = await fetchJsonWithTimeout(fetchImpl, url.toString(), { method: 'GET' })
  const accessToken = String(json?.access_token || '').trim()
  if (!response.ok || !accessToken) {
    throw Object.assign(new Error('Threads long-lived token exchange failed.'), {
      code: 'threads_long_token_exchange_failed',
    })
  }
  const nowMs = Date.now()
  return {
    accessToken,
    tokenIssuedAt: new Date(nowMs).toISOString(),
    tokenExpiresAt: futureIso(json?.expires_in || 60 * 60 * 24 * 60, nowMs),
  }
}

export async function refreshThreadsLongLivedToken(accessToken, { env = process.env, fetchImpl = fetch } = {}) {
  const cleanToken = String(accessToken || '').trim()
  if (!cleanToken) {
    throw Object.assign(new Error('Threads access token is missing.'), { code: 'threads_token_missing' })
  }
  const url = new URL(`${apiBase(env)}/refresh_access_token`)
  url.searchParams.set('grant_type', 'th_refresh_token')
  url.searchParams.set('access_token', cleanToken)
  const { response, json } = await fetchJsonWithTimeout(fetchImpl, url.toString(), { method: 'GET' })
  const refreshedToken = String(json?.access_token || '').trim()
  if (!response.ok || !refreshedToken) {
    throw Object.assign(new Error('Threads token refresh failed. Reconnect your Threads account.'), {
      code: 'threads_token_refresh_failed',
    })
  }
  const nowMs = Date.now()
  return {
    accessToken: refreshedToken,
    tokenIssuedAt: new Date(nowMs).toISOString(),
    tokenExpiresAt: futureIso(json?.expires_in || 60 * 60 * 24 * 60, nowMs),
  }
}

export async function fetchThreadsProfile(accessToken, { env = process.env, fetchImpl = fetch } = {}) {
  const token = String(accessToken || '').trim()
  if (!token) {
    throw Object.assign(new Error('Threads access token is missing.'), { code: 'threads_token_missing' })
  }
  const url = new URL(`${apiBase(env)}/${THREADS_GRAPH_API_VERSION}/me`)
  url.searchParams.set('fields', 'id,username,name')
  const { response, json } = await fetchJsonWithTimeout(fetchImpl, url.toString(), {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })
  const threadsUserId = String(json?.id || '').trim()
  const username = String(json?.username || '').trim()
  if (!response.ok || !threadsUserId || !username) {
    throw Object.assign(new Error('Could not verify Threads profile.'), {
      code: 'threads_profile_lookup_failed',
    })
  }
  return {
    threadsUserId: threadsUserId.slice(0, 100),
    username: username.slice(0, 120),
    displayName: String(json?.name || username).trim().slice(0, 160),
  }
}

export async function fetchThreadsUserPosts(
  accessToken,
  threadsUserId,
  { env = process.env, fetchImpl = fetch, limit = 20 } = {},
) {
  const token = String(accessToken || '').trim()
  const userId = String(threadsUserId || '').trim()
  if (!token || !userId) {
    throw Object.assign(new Error('Threads connection credentials are required.'), { code: 'threads_not_connected' })
  }
  const safeLimit = Math.min(Math.max(1, Number(limit) || 20), 50)
  const url = new URL(`${apiBase(env)}/${THREADS_GRAPH_API_VERSION}/${encodeURIComponent(userId)}/threads`)
  url.searchParams.set('fields', 'id,media_type,text,permalink,timestamp,thumbnail_url')
  url.searchParams.set('limit', String(safeLimit))
  const { response, json } = await fetchJsonWithTimeout(fetchImpl, url.toString(), {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!response.ok || !Array.isArray(json?.data)) {
    throw Object.assign(new Error('Could not retrieve Threads post history.'), {
      code: 'threads_posts_lookup_failed',
    })
  }
  return json.data
    .filter((item) => item?.id)
    .map((item) => ({
      id: String(item.id),
      mediaType: String(item.media_type || ''),
      text: String(item.text || '').slice(0, 500),
      permalink: String(item.permalink || ''),
      timestamp: String(item.timestamp || ''),
      thumbnailUrl: String(item.thumbnail_url || ''),
    }))
}

export function shouldRefreshThreadsToken(connection, { nowMs = Date.now() } = {}) {
  const expiresAt = connection?.tokenExpiresAt ? Date.parse(connection.tokenExpiresAt) : NaN
  const issuedAt = connection?.tokenIssuedAt ? Date.parse(connection.tokenIssuedAt) : NaN
  if (!Number.isFinite(expiresAt)) return false
  if (expiresAt <= nowMs) return false
  const nearExpiry = expiresAt - nowMs <= REFRESH_BEFORE_EXPIRY_MS
  if (!nearExpiry) return false
  if (Number.isFinite(issuedAt) && nowMs - issuedAt < MIN_REFRESH_AGE_MS) return false
  return true
}

const threadsRefreshInFlight = new Map()

export async function getValidThreadsAccessToken(
  payload,
  connection,
  { env = process.env, fetchImpl = fetch, nowMs = Date.now() } = {},
) {
  if (!connection) {
    throw Object.assign(new Error('Threads account is not connected.'), { code: 'threads_not_connected' })
  }
  const expiresAt = connection?.tokenExpiresAt ? Date.parse(connection.tokenExpiresAt) : NaN
  if (Number.isFinite(expiresAt) && expiresAt <= nowMs) {
    throw Object.assign(new Error('Threads access token expired. Reconnect your Threads account.'), {
      code: 'threads_token_expired',
    })
  }
  const currentToken = decryptThreadsToken({
    ciphertext: connection.accessTokenCiphertext,
    iv: connection.accessTokenIv,
    tag: connection.accessTokenTag,
  }, env)
  if (!shouldRefreshThreadsToken(connection, { nowMs })) {
    return currentToken
  }
  const lockKey = String(connection.id || connection.ownerId || '').trim()
  if (lockKey && threadsRefreshInFlight.has(lockKey)) {
    return threadsRefreshInFlight.get(lockKey)
  }
  const refreshTask = (async () => {
    const refreshed = await refreshThreadsLongLivedToken(currentToken, { env, fetchImpl })
    const encAccess = encryptThreadsToken(refreshed.accessToken, env)
    await payload.update({
      collection: 'threads-connections',
      id: String(connection.id),
      data: {
        accessTokenCiphertext: encAccess.ciphertext,
        accessTokenIv: encAccess.iv,
        accessTokenTag: encAccess.tag,
        tokenIssuedAt: refreshed.tokenIssuedAt,
        tokenExpiresAt: refreshed.tokenExpiresAt,
        verifiedAt: new Date(nowMs).toISOString(),
        status: 'connected',
        lastError: '',
      },
      overrideAccess: true,
    })
    return refreshed.accessToken
  })()

  if (lockKey) {
    threadsRefreshInFlight.set(lockKey, refreshTask)
  }
  try {
    return await refreshTask
  } finally {
    if (lockKey && threadsRefreshInFlight.get(lockKey) === refreshTask) {
      threadsRefreshInFlight.delete(lockKey)
    }
  }
}

export async function findThreadsConnection(payload, ownerId) {
  const result = await payload.find({
    collection: 'threads-connections',
    depth: 0,
    limit: 1,
    where: { ownerId: { equals: String(ownerId) } },
    overrideAccess: true,
  })
  return result.docs?.[0] || null
}

export function publicThreadsStatus(connection, env = process.env) {
  const oauthConfigured = Boolean(
    String(env.THREADS_APP_ID || '').trim()
    && String(env.THREADS_APP_SECRET || '').trim()
    && String(env.THREADS_OAUTH_REDIRECT_URI || '').trim()
    && String(env.THREADS_TOKEN_ENCRYPTION_KEY || '').trim(),
  )
  const expectedUsername = String(env.THREADS_EXPECTED_USERNAME || '').trim().replace(/^@/, '').toLowerCase()
  if (!connection) {
    return {
      hasConnection: false,
      connected: false,
      verified: false,
      canPublish: false,
      oauthConfigured,
      username: '',
      displayName: '',
      scopes: '',
      expectedUsername,
    }
  }
  const username = String(connection.username || '')
  const scopes = String(connection.scopes || '')
  const hasPublishScopes = hasThreadsScope(scopes, 'threads_basic') && hasThreadsScope(scopes, 'threads_content_publish')
  const verified = connection.status === 'connected'
    && Boolean(connection.threadsUserId && username && connection.verifiedAt)
    && (!expectedUsername || username.toLowerCase() === expectedUsername)
  return {
    hasConnection: true,
    connected: connection.status === 'connected',
    verified,
    canPublish: verified && hasPublishScopes,
    oauthConfigured,
    username,
    displayName: String(connection.displayName || ''),
    scopes,
    tokenExpiresAt: connection.tokenExpiresAt || '',
    connectedAt: connection.connectedAt || '',
    verifiedAt: connection.verifiedAt || '',
    lastError: String(connection.lastError || ''),
    expectedUsername,
  }
}

export async function handleThreadsConnect(request, { env = process.env, adminUserImpl = threadsAdminUser } = {}) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  try {
    threadsEncryptionKey(env)
    const state = signThreadsOAuthState(randomBytes(24).toString('base64url'), env)
    const authUrl = buildThreadsAuthUrl(state, env)
    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl,
        'Set-Cookie': `${THREADS_OAUTH_COOKIE}=${encodeURIComponent(state)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    return Response.json(
      { ok: false, reason: error?.code || 'threads_oauth_not_configured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export async function handleThreadsCallback(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    adminUserImpl = threadsAdminUser,
  } = {},
) {
  const redirectBase = String(env.THREADS_OAUTH_UI_REDIRECT_URL || DEFAULT_UI_REDIRECT_URL).trim()
  const redirect = (result, reason = '') => {
    const url = new URL(redirectBase)
    url.searchParams.set('threads', result)
    if (reason) url.searchParams.set('reason', reason)
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.toString(),
        'Set-Cookie': `${THREADS_OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
        'Cache-Control': 'no-store',
      },
    })
  }

  const user = await adminUserImpl(request, env)
  if (!user) return redirect('error', 'useradmin_required')

  const url = new URL(request.url)
  const queryState = String(url.searchParams.get('state') || '')
  const cookieState = cookieValue(request.headers?.get?.('cookie'), THREADS_OAUTH_COOKIE)
  if (!queryState || !cookieState || queryState !== cookieState || !verifyThreadsOAuthState(queryState, env)) {
    return redirect('error', 'oauth_state_invalid')
  }
  if (url.searchParams.get('error')) {
    return redirect('error', 'oauth_denied')
  }
  const code = String(url.searchParams.get('code') || '').trim()
  if (!code) return redirect('error', 'oauth_code_missing')
  if (typeof getPayload !== 'function') return redirect('error', 'storage_unavailable')

  try {
    const shortToken = await exchangeThreadsCodeForToken(code, { env, fetchImpl })
    const longToken = await exchangeThreadsLongLivedToken(shortToken.accessToken, { env, fetchImpl })
    const profile = await fetchThreadsProfile(longToken.accessToken, { env, fetchImpl })

    const expectedUsername = String(env.THREADS_EXPECTED_USERNAME || '').trim().replace(/^@/, '').toLowerCase()
    if (expectedUsername && profile.username.toLowerCase() !== expectedUsername) {
      return redirect('error', 'threads_account_mismatch')
    }

    const payload = await getPayload()
    const existing = await findThreadsConnection(payload, user.id)
    if (existing && existing.threadsUserId && existing.threadsUserId !== profile.threadsUserId) {
      return redirect('error', 'threads_account_mismatch')
    }

    const encAccess = encryptThreadsToken(longToken.accessToken, env)
    const nowIso = new Date().toISOString()
    const data = {
      ownerId: String(user.id),
      ownerEmail: String(user.email || ''),
      threadsUserId: profile.threadsUserId,
      username: profile.username,
      displayName: profile.displayName,
      scopes: THREADS_REQUIRED_SCOPES.join(','),
      accessTokenCiphertext: encAccess.ciphertext,
      accessTokenIv: encAccess.iv,
      accessTokenTag: encAccess.tag,
      tokenIssuedAt: longToken.tokenIssuedAt,
      tokenExpiresAt: longToken.tokenExpiresAt,
      connectedAt: nowIso,
      verifiedAt: nowIso,
      status: 'connected',
      lastError: '',
    }
    if (existing) {
      await payload.update({
        collection: 'threads-connections',
        id: existing.id,
        data,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'threads-connections',
        data,
        overrideAccess: true,
      })
    }
    return redirect('connected')
  } catch (error) {
    return redirect('error', error?.code || 'oauth_callback_failed')
  }
}

export async function handleThreadsStatus(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = threadsAdminUser,
  } = {},
) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }
  const payload = await getPayload()
  const connection = await findThreadsConnection(payload, user.id)
  return Response.json({
    ok: true,
    connection: publicThreadsStatus(connection, env),
  }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}

export async function handleThreadsPosts(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    adminUserImpl = threadsAdminUser,
  } = {},
) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }
  try {
    const payload = await getPayload()
    const connection = await findThreadsConnection(payload, user.id)
    if (!connection || connection.status !== 'connected' || !connection.threadsUserId) {
      return Response.json(
        { ok: false, reason: 'threads_not_connected' },
        { status: 409, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    const accessToken = await getValidThreadsAccessToken(payload, connection, { env, fetchImpl })
    const posts = await fetchThreadsUserPosts(accessToken, connection.threadsUserId, { env, fetchImpl })
    return Response.json({ ok: true, posts }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return Response.json(
      { ok: false, reason: error?.code || 'threads_posts_lookup_failed' },
      { status: error?.code === 'threads_token_expired' || error?.code === 'threads_token_refresh_failed' ? 409 : 502, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export async function handleThreadsDisconnect(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = threadsAdminUser,
  } = {},
) {
  const origin = String(request?.headers?.get?.('origin') || '').trim()
  if (!isTrustedThreadsDisconnectOrigin(origin)) {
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
  const existing = await findThreadsConnection(payload, user.id)
  if (!existing) {
    return Response.json(
      { ok: true, disconnected: true, alreadyDisconnected: true },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  await payload.delete({
    collection: 'threads-connections',
    id: String(existing.id),
    overrideAccess: true,
  })
  return Response.json(
    { ok: true, disconnected: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  )
}
