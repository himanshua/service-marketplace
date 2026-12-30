import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'

export const LINKEDIN_OAUTH_COOKIE = 'aheadterra_linkedin_oauth_state'
export const LINKEDIN_OAUTH_STATE_TTL_SECONDS = 600
export const LINKEDIN_AUTH_URL = 'https://www.linkedin.com/oauth/v2/authorization'
export const LINKEDIN_TOKEN_URL = 'https://www.linkedin.com/oauth/v2/accessToken'
export const LINKEDIN_USERINFO_URL = 'https://api.linkedin.com/v2/userinfo'
export const LINKEDIN_REQUIRED_SCOPES = Object.freeze([
  'openid',
  'profile',
  'w_member_social',
  'email',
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

export function isTrustedLinkedInDisconnectOrigin(origin) {
  return TRUSTED_DISCONNECT_ORIGINS.has(String(origin || '').trim())
}

export function sanitizeLinkedInErrorMessage(rawMessage, secrets = []) {
  let msg = String(rawMessage || '').replace(/\s+/g, ' ').trim()
  for (const secret of secrets) {
    const clean = String(secret || '').trim()
    if (clean) msg = msg.split(clean).join('[redacted]')
  }
  msg = msg.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
  return msg.slice(0, 300)
}

export function hasLinkedInScope(scopesValue, requiredScope) {
  const list = String(scopesValue || '')
    .split(/[\s,]+/)
    .map((item) => item.trim())
    .filter(Boolean)
  return list.includes(requiredScope)
}

export function linkedinEncryptionKey(env = process.env) {
  const encoded = String(env.LINKEDIN_TOKEN_ENCRYPTION_KEY || '').trim()
  if (!encoded) {
    throw Object.assign(new Error('LinkedIn token encryption key is not configured.'), {
      code: 'linkedin_encryption_not_configured',
    })
  }
  const key = /^[a-f0-9]{64}$/i.test(encoded)
    ? Buffer.from(encoded, 'hex')
    : Buffer.from(encoded, 'base64')
  if (key.length !== 32) {
    throw Object.assign(new Error('LINKEDIN_TOKEN_ENCRYPTION_KEY must contain exactly 32 bytes.'), {
      code: 'linkedin_encryption_invalid',
    })
  }
  return key
}

export function encryptLinkedInToken(value, env = process.env) {
  const plaintext = String(value || '')
  if (!plaintext) {
    throw Object.assign(new Error('Cannot encrypt an empty LinkedIn token.'), {
      code: 'linkedin_token_empty',
    })
  }
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', linkedinEncryptionKey(env), iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  return {
    ciphertext: ciphertext.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
  }
}

export function decryptLinkedInToken({ ciphertext, iv, tag } = {}, env = process.env) {
  const ivBuf = Buffer.from(String(iv || ''), 'base64')
  const tagBuf = Buffer.from(String(tag || ''), 'base64')
  const cipherBuf = Buffer.from(String(ciphertext || ''), 'base64')
  if (ivBuf.length !== 12 || tagBuf.length !== 16 || !cipherBuf.length) {
    throw Object.assign(new Error('Stored LinkedIn token payload is incomplete.'), {
      code: 'linkedin_token_invalid',
    })
  }
  try {
    const decipher = createDecipheriv('aes-256-gcm', linkedinEncryptionKey(env), ivBuf)
    decipher.setAuthTag(tagBuf)
    return Buffer.concat([decipher.update(cipherBuf), decipher.final()]).toString('utf8')
  } catch {
    throw Object.assign(new Error('Stored LinkedIn token could not be decrypted.'), {
      code: 'linkedin_token_decrypt_failed',
    })
  }
}

export function signLinkedInOAuthState(
  state,
  env = process.env,
  { nowMs = Date.now(), ttlSeconds = LINKEDIN_OAUTH_STATE_TTL_SECONDS } = {},
) {
  const secret = String(env.LINKEDIN_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) {
    throw Object.assign(new Error('LinkedIn OAuth state signing is not configured.'), {
      code: 'linkedin_oauth_state_not_configured',
    })
  }
  const rawState = String(state || '').trim()
  if (!rawState || rawState.includes('.')) {
    throw Object.assign(new Error('OAuth state value is required.'), { code: 'linkedin_oauth_state_invalid' })
  }
  const ttl = Math.max(1, Math.floor(Number(ttlSeconds) || LINKEDIN_OAUTH_STATE_TTL_SECONDS))
  const exp = Math.floor(nowMs / 1000) + ttl
  const payload = `${rawState}.${exp}`
  const signature = createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${signature}`
}

export function verifyLinkedInOAuthState(signedState, env = process.env, { nowMs = Date.now() } = {}) {
  const raw = String(signedState || '')
  const parts = raw.split('.')
  if (parts.length !== 3) return false
  const [rawState, expStr, providedSig] = parts
  if (!rawState || !/^\d+$/.test(expStr) || !providedSig) return false
  const secret = String(env.LINKEDIN_OAUTH_STATE_SECRET || env.PAYLOAD_SECRET || '').trim()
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

export function linkedinOAuthConfig(env = process.env) {
  const clientId = String(env.LINKEDIN_CLIENT_ID || '').trim()
  const clientSecret = String(env.LINKEDIN_CLIENT_SECRET || '').trim()
  const redirectUri = String(env.LINKEDIN_OAUTH_REDIRECT_URI || '').trim()
  if (!clientId || !clientSecret || !redirectUri) {
    throw Object.assign(new Error('LinkedIn OAuth is not configured.'), {
      code: 'linkedin_oauth_not_configured',
    })
  }
  return { clientId, clientSecret, redirectUri }
}

export function buildLinkedInAuthUrl(state, env = process.env) {
  const { clientId, redirectUri } = linkedinOAuthConfig(env)
  const url = new URL(LINKEDIN_AUTH_URL)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('client_id', clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('scope', LINKEDIN_REQUIRED_SCOPES.join(' '))
  url.searchParams.set('state', String(state || ''))
  return url.toString()
}

export async function linkedinAdminUser(request, env = process.env, authImpl = authenticateAheadTerraJwt) {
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

function futureIso(seconds) {
  const secs = Number(seconds || 0)
  return Number.isFinite(secs) && secs > 0
    ? new Date(Date.now() + secs * 1000).toISOString()
    : ''
}

export async function exchangeLinkedInCodeForTokens(code, { env = process.env, fetchImpl = fetch } = {}) {
  const { clientId, clientSecret, redirectUri } = linkedinOAuthConfig(env)
  const cleanCode = String(code || '').trim()
  if (!cleanCode) {
    throw Object.assign(new Error('OAuth authorization code is missing.'), { code: 'oauth_code_missing' })
  }
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: cleanCode,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
  })
  const { response, json } = await fetchJsonWithTimeout(
    fetchImpl,
    LINKEDIN_TOKEN_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
  )
  const accessToken = String(json?.access_token || '').trim()
  if (!response.ok || !accessToken) {
    throw Object.assign(new Error('LinkedIn authorization code exchange failed.'), {
      code: 'linkedin_token_exchange_failed',
    })
  }
  return {
    accessToken,
    refreshToken: String(json?.refresh_token || '').trim(),
    scope: String(json?.scope || LINKEDIN_REQUIRED_SCOPES.join(' ')).trim(),
    tokenExpiresAt: futureIso(json?.expires_in),
    refreshTokenExpiresAt: futureIso(json?.refresh_token_expires_in),
  }
}

export async function refreshLinkedInAccessToken(refreshToken, { env = process.env, fetchImpl = fetch } = {}) {
  const { clientId, clientSecret } = linkedinOAuthConfig(env)
  const cleanRefresh = String(refreshToken || '').trim()
  if (!cleanRefresh) {
    throw Object.assign(new Error('LinkedIn refresh token is missing.'), {
      code: 'linkedin_refresh_token_missing',
    })
  }
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: cleanRefresh,
    client_id: clientId,
    client_secret: clientSecret,
  })
  const { response, json } = await fetchJsonWithTimeout(
    fetchImpl,
    LINKEDIN_TOKEN_URL,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    },
  )
  const accessToken = String(json?.access_token || '').trim()
  if (!response.ok || !accessToken) {
    throw Object.assign(new Error('LinkedIn token refresh failed. Reconnect your LinkedIn account.'), {
      code: 'linkedin_token_refresh_failed',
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

export async function fetchLinkedInMemberProfile(accessToken, { fetchImpl = fetch } = {}) {
  const token = String(accessToken || '').trim()
  if (!token) {
    throw Object.assign(new Error('LinkedIn access token is missing.'), { code: 'linkedin_token_missing' })
  }
  const { response, json } = await fetchJsonWithTimeout(
    fetchImpl,
    LINKEDIN_USERINFO_URL,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  const memberId = String(json?.sub || '').trim()
  if (!response.ok || !memberId) {
    throw Object.assign(new Error('Could not verify LinkedIn member profile.'), {
      code: 'linkedin_profile_lookup_failed',
    })
  }
  const givenName = String(json?.given_name || '').trim()
  const familyName = String(json?.family_name || '').trim()
  const displayName = String(json?.name || `${givenName} ${familyName}`.trim() || 'LinkedIn Member').trim().slice(0, 180)
  const memberEmail = String(json?.email || '').trim().slice(0, 200)
  return {
    linkedinMemberId: memberId.slice(0, 120),
    authorUrn: `urn:li:person:${memberId}`.slice(0, 180),
    displayName,
    memberEmail,
  }
}

export function isLinkedInTokenExpiringSoon(connection, skewMs = 5 * 60_000) {
  const expiresAt = connection?.tokenExpiresAt ? Date.parse(connection.tokenExpiresAt) : NaN
  if (!Number.isFinite(expiresAt)) return false
  return expiresAt - Date.now() <= skewMs
}

const linkedinRefreshInFlight = new Map()

export async function getValidLinkedInAccessToken(payload, connection, { env = process.env, fetchImpl = fetch } = {}) {
  if (!connection) {
    throw Object.assign(new Error('LinkedIn account is not connected.'), { code: 'linkedin_not_connected' })
  }
  if (!isLinkedInTokenExpiringSoon(connection)) {
    return decryptLinkedInToken({
      ciphertext: connection.accessTokenCiphertext,
      iv: connection.accessTokenIv,
      tag: connection.accessTokenTag,
    }, env)
  }
  if (!connection.refreshTokenCiphertext || !connection.refreshTokenIv || !connection.refreshTokenTag) {
    throw Object.assign(new Error('LinkedIn access token expired. Please reconnect your LinkedIn profile.'), {
      code: 'linkedin_token_expired',
    })
  }
  const lockKey = String(connection.id || connection.ownerId || '').trim()
  if (lockKey && linkedinRefreshInFlight.has(lockKey)) {
    return linkedinRefreshInFlight.get(lockKey)
  }

  const refreshTask = (async () => {
    const currentRefresh = decryptLinkedInToken({
      ciphertext: connection.refreshTokenCiphertext,
      iv: connection.refreshTokenIv,
      tag: connection.refreshTokenTag,
    }, env)
    const refreshed = await refreshLinkedInAccessToken(currentRefresh, { env, fetchImpl })
    const encAccess = encryptLinkedInToken(refreshed.accessToken, env)
    const encRefresh = encryptLinkedInToken(refreshed.refreshToken, env)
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
      collection: 'linkedin-connections',
      id: String(connection.id),
      data: updateData,
      overrideAccess: true,
    })
    return refreshed.accessToken
  })()

  if (lockKey) linkedinRefreshInFlight.set(lockKey, refreshTask)
  try {
    return await refreshTask
  } finally {
    if (lockKey && linkedinRefreshInFlight.get(lockKey) === refreshTask) {
      linkedinRefreshInFlight.delete(lockKey)
    }
  }
}

export async function findLinkedInConnection(payload, ownerId) {
  const result = await payload.find({
    collection: 'linkedin-connections',
    depth: 0,
    limit: 1,
    where: { ownerId: { equals: String(ownerId) } },
    overrideAccess: true,
  })
  return result.docs?.[0] || null
}

export function publicLinkedInStatus(connection, env = process.env) {
  const oauthConfigured = Boolean(
    String(env.LINKEDIN_CLIENT_ID || '').trim()
    && String(env.LINKEDIN_CLIENT_SECRET || '').trim()
    && String(env.LINKEDIN_OAUTH_REDIRECT_URI || '').trim()
    && String(env.LINKEDIN_TOKEN_ENCRYPTION_KEY || '').trim(),
  )
  if (!connection) {
    return {
      hasConnection: false,
      connected: false,
      verified: false,
      oauthConfigured,
      displayName: '',
      authorUrn: '',
      scopes: '',
      canPublish: false,
    }
  }
  const scopes = String(connection.scopes || '')
  const canPublish = hasLinkedInScope(scopes, 'w_member_social')
  const verified = connection.status === 'connected'
    && Boolean(connection.authorUrn && connection.verifiedAt)
    && canPublish
  return {
    hasConnection: true,
    connected: connection.status === 'connected',
    verified,
    oauthConfigured,
    displayName: String(connection.displayName || ''),
    authorUrn: String(connection.authorUrn || ''),
    scopes,
    canPublish,
    tokenExpiresAt: connection.tokenExpiresAt || '',
    connectedAt: connection.connectedAt || '',
    verifiedAt: connection.verifiedAt || '',
    lastError: String(connection.lastError || ''),
  }
}

export async function handleLinkedInConnect(request, { env = process.env, adminUserImpl = linkedinAdminUser } = {}) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  try {
    linkedinEncryptionKey(env)
    const state = signLinkedInOAuthState(randomBytes(24).toString('base64url'), env)
    const authUrl = buildLinkedInAuthUrl(state, env)
    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl,
        'Set-Cookie': `${LINKEDIN_OAUTH_COOKIE}=${encodeURIComponent(state)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    return Response.json(
      { ok: false, reason: error?.code || 'linkedin_oauth_not_configured' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}

export async function handleLinkedInCallback(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    adminUserImpl = linkedinAdminUser,
  } = {},
) {
  const redirectBase = String(env.LINKEDIN_OAUTH_UI_REDIRECT_URL || DEFAULT_UI_REDIRECT_URL).trim()
  const redirect = (result, reason = '') => {
    const url = new URL(redirectBase)
    url.searchParams.set('linkedin', result)
    if (reason) url.searchParams.set('reason', reason)
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.toString(),
        'Set-Cookie': `${LINKEDIN_OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
        'Cache-Control': 'no-store',
      },
    })
  }

  const user = await adminUserImpl(request, env)
  if (!user) return redirect('error', 'useradmin_required')

  const url = new URL(request.url)
  const queryState = String(url.searchParams.get('state') || '')
  const cookieState = cookieValue(request.headers?.get?.('cookie'), LINKEDIN_OAUTH_COOKIE)
  if (!queryState || !cookieState || queryState !== cookieState || !verifyLinkedInOAuthState(queryState, env)) {
    return redirect('error', 'oauth_state_invalid')
  }
  if (url.searchParams.get('error')) {
    return redirect('error', 'oauth_denied')
  }
  const code = String(url.searchParams.get('code') || '').trim()
  if (!code) return redirect('error', 'oauth_code_missing')
  if (typeof getPayload !== 'function') return redirect('error', 'storage_unavailable')

  try {
    const tokens = await exchangeLinkedInCodeForTokens(code, { env, fetchImpl })
    if (!hasLinkedInScope(tokens.scope, 'w_member_social')) {
      return redirect('error', 'linkedin_publish_scope_missing')
    }
    const profile = await fetchLinkedInMemberProfile(tokens.accessToken, { fetchImpl })

    const payload = await getPayload()
    const existing = await findLinkedInConnection(payload, user.id)
    if (existing && existing.linkedinMemberId && existing.linkedinMemberId !== profile.linkedinMemberId) {
      return redirect('error', 'linkedin_account_mismatch')
    }

    const encAccess = encryptLinkedInToken(tokens.accessToken, env)
    const encRefresh = tokens.refreshToken ? encryptLinkedInToken(tokens.refreshToken, env) : null
    const nowIso = new Date().toISOString()
    const data = {
      ownerId: String(user.id),
      ownerEmail: String(user.email || ''),
      linkedinMemberId: profile.linkedinMemberId,
      authorUrn: profile.authorUrn,
      displayName: profile.displayName,
      ...(profile.memberEmail ? { memberEmail: profile.memberEmail } : {}),
      scopes: tokens.scope || LINKEDIN_REQUIRED_SCOPES.join(' '),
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
        collection: 'linkedin-connections',
        id: existing.id,
        data,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'linkedin-connections',
        data,
        overrideAccess: true,
      })
    }
    return redirect('connected')
  } catch (error) {
    return redirect('error', error?.code || 'oauth_callback_failed')
  }
}

export async function handleLinkedInStatus(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = linkedinAdminUser,
  } = {},
) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }
  const payload = await getPayload()
  const connection = await findLinkedInConnection(payload, user.id)
  return Response.json({
    ok: true,
    connection: publicLinkedInStatus(connection, env),
  }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}

export async function handleLinkedInDisconnect(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = linkedinAdminUser,
  } = {},
) {
  const origin = String(request?.headers?.get?.('origin') || '').trim()
  if (!isTrustedLinkedInDisconnectOrigin(origin)) {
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
  const existing = await findLinkedInConnection(payload, user.id)
  if (!existing) {
    return Response.json(
      { ok: true, disconnected: true, alreadyDisconnected: true },
      { status: 200, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  await payload.delete({
    collection: 'linkedin-connections',
    id: String(existing.id),
    overrideAccess: true,
  })
  return Response.json(
    { ok: true, disconnected: true },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  )
}
