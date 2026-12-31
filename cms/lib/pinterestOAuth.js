import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'

export const PINTEREST_OAUTH_COOKIE = 'aheadterra_pinterest_oauth_state'
export const PINTEREST_OAUTH_STATE_TTL_SECONDS = 600
export const PINTEREST_API_DEFAULT_BASE = 'https://api.pinterest.com/v5'
export const PINTEREST_AUTH_URL = 'https://www.pinterest.com/oauth/'
export const PINTEREST_REQUIRED_SCOPES = Object.freeze([
  'user_accounts:read',
  'boards:read',
  'boards:write',
  'pins:read',
  'pins:write',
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

function apiBase(env = process.env) {
  const custom = String(env.PINTEREST_API_BASE_URL || '').trim().replace(/\/+$/, '')
  return custom || PINTEREST_API_DEFAULT_BASE
}

export function isTrustedPinterestDisconnectOrigin(origin) {
  return TRUSTED_DISCONNECT_ORIGINS.has(String(origin || '').trim())
}

export function pinterestEncryptionKey(env = process.env) {
  const encoded = String(env.PINTEREST_TOKEN_ENCRYPTION_KEY || '').trim()
  if (!encoded) {
    throw Object.assign(new Error('Pinterest token encryption key is not configured.'), {
      code: 'pinterest_encryption_not_configured',
    })
  }
  const key = /^[a-f0-9]{64}$/i.test(encoded)
    ? Buffer.from(encoded, 'hex')
    : Buffer.from(encoded, 'base64')
  if (key.length !== 32) {
    throw Object.assign(new Error('PINTEREST_TOKEN_ENCRYPTION_KEY must contain exactly 32 bytes.'), {
      code: 'pinterest_encryption_invalid',
    })
  }
  return key
}

export function encryptPinterestToken(value, env = process.env) {
  const plaintext = String(value || '')
  if (!plaintext) {
    throw Object.assign(new Error('Cannot encrypt an empty Pinterest token.'), {
      code: 'pinterest_token_empty',
    })
  }
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', pinterestEncryptionKey(env), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  }
}

export function decryptPinterestToken({ ciphertext, iv, tag } = {}, env = process.env) {
  const ivBuf = Buffer.from(String(iv || ''), 'base64')
  const tagBuf = Buffer.from(String(tag || ''), 'base64')
  const cipherBuf = Buffer.from(String(ciphertext || ''), 'base64')
  if (ivBuf.length !== 12 || tagBuf.length !== 16 || !cipherBuf.length) {
    throw Object.assign(new Error('Stored Pinterest token payload is incomplete.'), {
      code: 'pinterest_token_invalid',
    })
  }
  try {
    const decipher = createDecipheriv('aes-256-gcm', pinterestEncryptionKey(env), ivBuf)
    decipher.setAuthTag(tagBuf)
    return Buffer.concat([decipher.update(cipherBuf), decipher.final()]).toString('utf8')
  } catch {
    throw Object.assign(new Error('Stored Pinterest token could not be decrypted.'), {
      code: 'pinterest_token_decrypt_failed',
    })
  }
}

export function signPinterestOAuthState(
  state,
  env = process.env,
  { nowMs = Date.now(), ttlSeconds = PINTEREST_OAUTH_STATE_TTL_SECONDS } = {},
) {
  const secret = String(env.PINTEREST_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) {
    throw Object.assign(new Error('Pinterest OAuth state signing is not configured.'), {
      code: 'pinterest_oauth_state_not_configured',
    })
  }
  const rawState = String(state || '').trim()
  if (!rawState || rawState.includes('.')) {
    throw Object.assign(new Error('OAuth state value is required.'), { code: 'pinterest_oauth_state_invalid' })
  }
  const ttl = Math.max(1, Math.floor(Number(ttlSeconds) || PINTEREST_OAUTH_STATE_TTL_SECONDS))
  const exp = Math.floor(nowMs / 1000) + ttl
  const payload = `${rawState}.${exp}`
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyPinterestOAuthState(signedState, env = process.env, { nowMs = Date.now() } = {}) {
  const raw = String(signedState || '')
  const parts = raw.split('.')
  if (parts.length !== 3) return false
  const [rawState, expStr, providedSig] = parts
  if (!rawState || !/^\d+$/.test(expStr) || !providedSig) return false
  const secret = String(env.PINTEREST_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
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

export function pinterestOAuthConfig(env = process.env) {
  const appId = String(env.PINTEREST_APP_ID || '').trim()
  const appSecret = String(env.PINTEREST_APP_SECRET || '').trim()
  const redirectUri = String(env.PINTEREST_OAUTH_REDIRECT_URI || '').trim()
  if (!appId || !appSecret || !redirectUri) {
    throw Object.assign(new Error('Pinterest OAuth is not configured.'), {
      code: 'pinterest_oauth_not_configured',
    })
  }
  return { appId, appSecret, redirectUri }
}

export function buildPinterestAuthUrl(state, env = process.env) {
  const { appId, redirectUri } = pinterestOAuthConfig(env)
  const url = new URL(PINTEREST_AUTH_URL)
  url.searchParams.set('client_id', appId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', PINTEREST_REQUIRED_SCOPES.join(','))
  url.searchParams.set('state', String(state || ''))
  return url.toString()
}

export async function pinterestAdminUser(request, env = process.env, authImpl = authenticateAheadTerraJwt) {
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

function basicAuthHeader(appId, appSecret) {
  return `Basic ${Buffer.from(`${appId}:${appSecret}`, 'utf8').toString('base64')}`
}

function futureIso(seconds) {
  const secs = Number(seconds || 0)
  return Number.isFinite(secs) && secs > 0
    ? new Date(Date.now() + secs * 1000).toISOString()
    : ''
}

export async function exchangePinterestCodeForTokens(code, { env = process.env, fetchImpl = fetch } = {}) {
  const { appId, appSecret, redirectUri } = pinterestOAuthConfig(env)
  const cleanCode = String(code || '').trim()
  if (!cleanCode) {
    throw Object.assign(new Error('OAuth authorization code is missing.'), { code: 'oauth_code_missing' })
  }
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: cleanCode,
    redirect_uri: redirectUri,
  })
  const { response, json } = await fetchJsonWithTimeout(
    fetchImpl,
    `${apiBase(env)}/oauth/token`,
    {
      method: 'POST',
      headers: {
        Authorization: basicAuthHeader(appId, appSecret),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    },
  )
  const accessToken = String(json?.access_token || '').trim()
  if (!response.ok || !accessToken) {
    throw Object.assign(new Error('Pinterest authorization code exchange failed.'), {
      code: 'pinterest_token_exchange_failed',
    })
  }
  return {
    accessToken,
    refreshToken: String(json?.refresh_token || '').trim(),
    scope: String(json?.scope || PINTEREST_REQUIRED_SCOPES.join(',')).trim(),
    tokenExpiresAt: futureIso(json?.expires_in),
    refreshTokenExpiresAt: futureIso(json?.refresh_token_expires_in),
  }
}

export async function refreshPinterestAccessToken(refreshToken, { env = process.env, fetchImpl = fetch } = {}) {
  const { appId, appSecret } = pinterestOAuthConfig(env)
  const cleanRefresh = String(refreshToken || '').trim()
  if (!cleanRefresh) {
    throw Object.assign(new Error('Pinterest refresh token is missing.'), {
      code: 'pinterest_refresh_token_missing',
    })
  }
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: cleanRefresh,
  })
  const { response, json } = await fetchJsonWithTimeout(
    fetchImpl,
    `${apiBase(env)}/oauth/token`,
    {
      method: 'POST',
      headers: {
        Authorization: basicAuthHeader(appId, appSecret),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    },
  )
  const accessToken = String(json?.access_token || '').trim()
  if (!response.ok || !accessToken) {
    throw Object.assign(new Error('Pinterest token refresh failed. Reconnect your Pinterest account.'), {
      code: 'pinterest_token_refresh_failed',
    })
  }
  return {
    accessToken,
    refreshToken: String(json?.refresh_token || cleanRefresh).trim(),
    scope: String(json?.scope || '').trim(),
    tokenExpiresAt: futureIso(json?.expires_in),
    refreshTokenExpiresAt: futureIso(json?.refresh_token_expires_in),
  }
}

export async function fetchPinterestUserAccount(accessToken, { env = process.env, fetchImpl = fetch } = {}) {
  const token = String(accessToken || '').trim()
  if (!token) {
    throw Object.assign(new Error('Pinterest access token is missing.'), { code: 'pinterest_token_missing' })
  }
  const { response, json } = await fetchJsonWithTimeout(
    fetchImpl,
    `${apiBase(env)}/user_account`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  const username = String(json?.username || '').trim()
  if (!response.ok || !username) {
    throw Object.assign(new Error('Could not verify Pinterest account.'), {
      code: 'pinterest_account_lookup_failed',
    })
  }
  return {
    pinterestUserId: String(json?.id || username).trim().slice(0, 100),
    username: username.slice(0, 120),
    accountType: String(json?.account_type || '').trim().slice(0, 60),
  }
}

export async function listPinterestBoards(accessToken, { env = process.env, fetchImpl = fetch, pageSize = 50 } = {}) {
  const token = String(accessToken || '').trim()
  if (!token) {
    throw Object.assign(new Error('Pinterest access token is missing.'), { code: 'pinterest_token_missing' })
  }
  const safePageSize = Math.min(Math.max(1, Number(pageSize) || 50), 100)
  const { response, json } = await fetchJsonWithTimeout(
    fetchImpl,
    `${apiBase(env)}/boards?page_size=${safePageSize}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  if (!response.ok || !Array.isArray(json?.items)) {
    throw Object.assign(new Error('Could not list Pinterest boards.'), {
      code: 'pinterest_boards_lookup_failed',
    })
  }
  return json.items
    .filter((item) => item?.id && item?.name)
    .map((item) => ({
      id: String(item.id),
      name: String(item.name).slice(0, 180),
      description: String(item.description || '').slice(0, 300),
      privacy: String(item.privacy || 'PUBLIC').toUpperCase(),
    }))
}

export function isPinterestTokenExpiringSoon(connection, skewMs = 5 * 60_000) {
  const expiresAt = connection?.tokenExpiresAt ? Date.parse(connection.tokenExpiresAt) : NaN
  if (!Number.isFinite(expiresAt)) return false
  return expiresAt - Date.now() <= skewMs
}

const pinterestRefreshInFlight = new Map()

export async function getValidPinterestAccessToken(payload, connection, { env = process.env, fetchImpl = fetch } = {}) {
  if (!connection) {
    throw Object.assign(new Error('Pinterest account is not connected.'), { code: 'pinterest_not_connected' })
  }
  if (!isPinterestTokenExpiringSoon(connection)) {
    return decryptPinterestToken({
      ciphertext: connection.accessTokenCiphertext,
      iv: connection.accessTokenIv,
      tag: connection.accessTokenTag,
    }, env)
  }
  if (!connection.refreshTokenCiphertext || !connection.refreshTokenIv || !connection.refreshTokenTag) {
    throw Object.assign(new Error('Pinterest access token expired and no refresh token is stored.'), {
      code: 'pinterest_refresh_token_missing',
    })
  }
  const lockKey = String(connection.id || connection.ownerId || '').trim()
  if (lockKey && pinterestRefreshInFlight.has(lockKey)) {
    return pinterestRefreshInFlight.get(lockKey)
  }

  const refreshTask = (async () => {
    const currentRefresh = decryptPinterestToken({
      ciphertext: connection.refreshTokenCiphertext,
      iv: connection.refreshTokenIv,
      tag: connection.refreshTokenTag,
    }, env)
    const refreshed = await refreshPinterestAccessToken(currentRefresh, { env, fetchImpl })
    const encAccess = encryptPinterestToken(refreshed.accessToken, env)
    const encRefresh = encryptPinterestToken(refreshed.refreshToken, env)
    const updateData = {
      accessTokenCiphertext: encAccess.ciphertext,
      accessTokenIv: encAccess.iv,
      accessTokenTag: encAccess.tag,
      refreshTokenCiphertext: encRefresh.ciphertext,
      refreshTokenIv: encRefresh.iv,
      refreshTokenTag: encRefresh.tag,
      tokenExpiresAt: refreshed.tokenExpiresAt || connection.tokenExpiresAt || '',
      refreshTokenExpiresAt: refreshed.refreshTokenExpiresAt || connection.refreshTokenExpiresAt || '',
      verifiedAt: new Date().toISOString(),
      status: 'connected',
      lastError: '',
    }
    if (refreshed.scope) updateData.scopes = refreshed.scope
    await payload.update({
      collection: 'pinterest-connections',
      id: String(connection.id),
      data: updateData,
      overrideAccess: true,
    })
    return refreshed.accessToken
  })()

  if (lockKey) {
    pinterestRefreshInFlight.set(lockKey, refreshTask)
  }
  try {
    return await refreshTask
  } finally {
    if (lockKey && pinterestRefreshInFlight.get(lockKey) === refreshTask) {
      pinterestRefreshInFlight.delete(lockKey)
    }
  }
}

export async function findPinterestConnection(payload, ownerId) {
  const result = await payload.find({
    collection: 'pinterest-connections',
    depth: 0,
    limit: 1,
    where: { ownerId: { equals: String(ownerId) } },
    overrideAccess: true,
  })
  return result.docs?.[0] || null
}

export function publicPinterestStatus(connection, env = process.env) {
  const oauthConfigured = Boolean(
    String(env.PINTEREST_APP_ID || '').trim()
    && String(env.PINTEREST_APP_SECRET || '').trim()
    && String(env.PINTEREST_OAUTH_REDIRECT_URI || '').trim()
    && String(env.PINTEREST_TOKEN_ENCRYPTION_KEY || '').trim(),
  )
  const expectedUsername = String(env.PINTEREST_EXPECTED_USERNAME || '').trim().replace(/^@/, '').toLowerCase()
  if (!connection) {
    return {
      hasConnection: false,
      connected: false,
      verified: false,
      oauthConfigured,
      username: '',
      accountType: '',
      scopes: '',
      expectedUsername,
    }
  }
  const username = String(connection.username || '')
  const verified = connection.status === 'connected'
    && Boolean(username && connection.verifiedAt)
    && (!expectedUsername || username.toLowerCase() === expectedUsername)
  return {
    hasConnection: true,
    connected: connection.status === 'connected',
    verified,
    oauthConfigured,
    username,
    accountType: String(connection.accountType || ''),
    scopes: String(connection.scopes || ''),
    tokenExpiresAt: connection.tokenExpiresAt || '',
    connectedAt: connection.connectedAt || '',
    verifiedAt: connection.verifiedAt || '',
    lastError: String(connection.lastError || ''),
    expectedUsername,
  }
}

export async function handlePinterestConnect(request, { env = process.env, adminUserImpl = pinterestAdminUser } = {}) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  try {
    // Fail closed before redirecting if encryption key or OAuth config is missing.
    pinterestEncryptionKey(env)
    const state = signPinterestOAuthState(randomBytes(24).toString('base64url'), env)
    const authUrl = buildPinterestAuthUrl(state, env)
    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl,
        'Set-Cookie': `${PINTEREST_OAUTH_COOKIE}=${encodeURIComponent(state)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    return Response.json(
      { ok: false, reason: error?.code || 'pinterest_oauth_not_configured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export async function handlePinterestCallback(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    adminUserImpl = pinterestAdminUser,
  } = {},
) {
  const redirectBase = String(env.PINTEREST_OAUTH_UI_REDIRECT_URL || DEFAULT_UI_REDIRECT_URL).trim()
  const redirect = (result, reason = '') => {
    const url = new URL(redirectBase)
    url.searchParams.set('pinterest', result)
    if (reason) url.searchParams.set('reason', reason)
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.toString(),
        'Set-Cookie': `${PINTEREST_OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
        'Cache-Control': 'no-store',
      },
    })
  }

  const user = await adminUserImpl(request, env)
  if (!user) return redirect('error', 'useradmin_required')

  const url = new URL(request.url)
  const queryState = String(url.searchParams.get('state') || '')
  const cookieState = cookieValue(request.headers?.get?.('cookie'), PINTEREST_OAUTH_COOKIE)
  if (!queryState || !cookieState || queryState !== cookieState || !verifyPinterestOAuthState(queryState, env)) {
    return redirect('error', 'oauth_state_invalid')
  }
  if (url.searchParams.get('error')) {
    return redirect('error', 'oauth_denied')
  }
  const code = String(url.searchParams.get('code') || '').trim()
  if (!code) return redirect('error', 'oauth_code_missing')
  if (typeof getPayload !== 'function') return redirect('error', 'storage_unavailable')

  try {
    const tokens = await exchangePinterestCodeForTokens(code, { env, fetchImpl })
    const account = await fetchPinterestUserAccount(tokens.accessToken, { env, fetchImpl })
    const expectedUsername = String(env.PINTEREST_EXPECTED_USERNAME || '').trim().replace(/^@/, '').toLowerCase()
    if (expectedUsername && account.username.toLowerCase() !== expectedUsername) {
      return redirect('error', 'pinterest_account_mismatch')
    }

    const payload = await getPayload()
    const existing = await findPinterestConnection(payload, user.id)
    // Prevent unsafe silent replacement of a connected account with a different Pinterest user.
    if (existing && existing.pinterestUserId && existing.pinterestUserId !== account.pinterestUserId) {
      return redirect('error', 'pinterest_account_mismatch')
    }

    const encAccess = encryptPinterestToken(tokens.accessToken, env)
    const encRefresh = tokens.refreshToken ? encryptPinterestToken(tokens.refreshToken, env) : null
    const nowIso = new Date().toISOString()
    const data = {
      ownerId: String(user.id),
      ownerEmail: String(user.email || ''),
      pinterestUserId: account.pinterestUserId,
      username: account.username,
      accountType: account.accountType,
      scopes: tokens.scope || PINTEREST_REQUIRED_SCOPES.join(','),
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
      refreshTokenExpiresAt: tokens.refreshTokenExpiresAt || '',
      connectedAt: nowIso,
      verifiedAt: nowIso,
      status: 'connected',
      lastError: '',
    }

    if (existing) {
      await payload.update({
        collection: 'pinterest-connections',
        id: existing.id,
        data,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'pinterest-connections',
        data,
        overrideAccess: true,
      })
    }
    return redirect('connected')
  } catch (error) {
    return redirect('error', error?.code || 'oauth_callback_failed')
  }
}

export async function handlePinterestStatus(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = pinterestAdminUser,
  } = {},
) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }
  const payload = await getPayload()
  const connection = await findPinterestConnection(payload, user.id)
  return Response.json({
    ok: true,
    connection: publicPinterestStatus(connection, env),
  }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}

export async function handlePinterestBoards(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    adminUserImpl = pinterestAdminUser,
  } = {},
) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }
  try {
    const payload = await getPayload()
    const connection = await findPinterestConnection(payload, user.id)
    if (!connection || connection.status !== 'connected') {
      return Response.json({ ok: false, reason: 'pinterest_not_connected' }, { status: 409, headers: { 'Cache-Control': 'no-store' } })
    }
    const accessToken = await getValidPinterestAccessToken(payload, connection, { env, fetchImpl })
    const boards = await listPinterestBoards(accessToken, { env, fetchImpl })
    return Response.json({ ok: true, boards }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    return Response.json(
      { ok: false, reason: error?.code || 'pinterest_boards_lookup_failed' },
      { status: error?.code === 'pinterest_token_refresh_failed' ? 409 : 502, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export async function handlePinterestDisconnect(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = pinterestAdminUser,
  } = {},
) {
  const origin = String(request?.headers?.get?.('origin') || '').trim()
  if (!isTrustedPinterestDisconnectOrigin(origin)) {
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
  const existing = await findPinterestConnection(payload, user.id)
  if (!existing) {
    return Response.json(
      { ok: true, disconnected: true, alreadyDisconnected: true },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  await payload.delete({
    collection: 'pinterest-connections',
    id: String(existing.id),
    overrideAccess: true,
  })
  return Response.json(
    { ok: true, disconnected: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  )
}
