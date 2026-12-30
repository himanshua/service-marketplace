import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'

export const FACEBOOK_OAUTH_COOKIE = 'aheadterra_facebook_oauth_state'
export const FACEBOOK_GRAPH_DEFAULT_VERSION = 'v21.0'
export const FACEBOOK_REQUIRED_SCOPES = Object.freeze([
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
  'business_management',
  'instagram_basic',
  'instagram_content_publish',
])

const DEFAULT_UI_REDIRECT_URL = 'https://aheadterra.com/admin/blog/ai-video-studio'

function cookieValue(cookieHeader, name) {
  const prefix = `${name}=`
  const raw = String(cookieHeader || '')
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix))
  return raw ? decodeURIComponent(raw.slice(prefix.length)) : ''
}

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
  try {
    const expected = signFacebookOAuthState(state, env)
    const a = Buffer.from(raw, 'utf8')
    const b = Buffer.from(expected, 'utf8')
    return a.length === b.length && timingSafeEqual(a, b)
  } catch {
    return false
  }
}

export function facebookOAuthConfig(env = process.env) {
  const appId = String(env.META_APP_ID || '').trim()
  const appSecret = String(env.META_APP_SECRET || '').trim()
  const redirectUri = String(env.META_OAUTH_REDIRECT_URI || '').trim()
  const graphVersion = String(env.META_GRAPH_API_VERSION || FACEBOOK_GRAPH_DEFAULT_VERSION).trim()
  if (!appId || !appSecret || !redirectUri) {
    throw Object.assign(new Error('Facebook OAuth is not configured.'), {
      code: 'facebook_oauth_not_configured',
    })
  }
  return { appId, appSecret, redirectUri, graphVersion }
}

export function buildFacebookAuthUrl(state, env = process.env) {
  const { appId, redirectUri, graphVersion } = facebookOAuthConfig(env)
  const url = new URL(`https://www.facebook.com/${encodeURIComponent(graphVersion)}/dialog/oauth`)
  url.searchParams.set('client_id', appId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('scope', FACEBOOK_REQUIRED_SCOPES.join(','))
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('state', String(state || ''))
  return url.toString()
}

export async function facebookAdminUser(request, env = process.env, authImpl = authenticateAheadTerraJwt) {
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

export async function exchangeFacebookCodeForUserToken(code, { env = process.env, fetchImpl = fetch } = {}) {
  const { appId, appSecret, redirectUri, graphVersion } = facebookOAuthConfig(env)
  const cleanCode = String(code || '').trim()
  if (!cleanCode) {
    throw Object.assign(new Error('OAuth authorization code is missing.'), { code: 'oauth_code_missing' })
  }

  // Step 1: Exchange authorization code for short-lived User access token.
  const tokenUrl = new URL(`https://graph.facebook.com/${encodeURIComponent(graphVersion)}/oauth/access_token`)
  tokenUrl.searchParams.set('client_id', appId)
  tokenUrl.searchParams.set('client_secret', appSecret)
  tokenUrl.searchParams.set('redirect_uri', redirectUri)
  tokenUrl.searchParams.set('code', cleanCode)
  const shortRes = await fetchJsonWithTimeout(fetchImpl, tokenUrl.toString())
  const shortToken = String(shortRes.json?.access_token || '').trim()
  if (!shortRes.response.ok || !shortToken) {
    throw Object.assign(new Error('Facebook authorization code exchange failed.'), {
      code: 'facebook_token_exchange_failed',
    })
  }

  // Step 2: Exchange short-lived User token for long-lived User token (~60 days).
  const longUrl = new URL(`https://graph.facebook.com/${encodeURIComponent(graphVersion)}/oauth/access_token`)
  longUrl.searchParams.set('grant_type', 'fb_exchange_token')
  longUrl.searchParams.set('client_id', appId)
  longUrl.searchParams.set('client_secret', appSecret)
  longUrl.searchParams.set('fb_exchange_token', shortToken)
  const longRes = await fetchJsonWithTimeout(fetchImpl, longUrl.toString())
  const longToken = String(longRes.json?.access_token || '').trim()
  if (!longRes.response.ok || !longToken) {
    throw Object.assign(new Error('Facebook long-lived token exchange failed.'), {
      code: 'facebook_long_token_exchange_failed',
    })
  }
  return { userAccessToken: longToken }
}

export async function fetchFacebookUserAndPages(userAccessToken, { env = process.env, fetchImpl = fetch, logImpl = console.warn } = {}) {
  const token = String(userAccessToken || '').trim()
  if (!token) {
    throw Object.assign(new Error('User access token is missing.'), { code: 'facebook_user_token_missing' })
  }
  const graphVersion = String(env.META_GRAPH_API_VERSION || FACEBOOK_GRAPH_DEFAULT_VERSION).trim()
  const authHeaders = { Authorization: `Bearer ${token}` }

  const meRes = await fetchJsonWithTimeout(
    fetchImpl,
    `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/me?fields=id`,
    { headers: authHeaders },
  )
  const metaUserId = String(meRes.json?.id || '').trim()
  if (!meRes.response.ok || !metaUserId) {
    throw Object.assign(new Error('Could not verify authenticated Meta user.'), { code: 'facebook_user_lookup_failed' })
  }

  const pagesRes = await fetchJsonWithTimeout(
    fetchImpl,
    `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/me/accounts?fields=id,name,access_token,tasks`,
    { headers: authHeaders },
  )
  if (!pagesRes.response.ok || !Array.isArray(pagesRes.json?.data)) {
    throw Object.assign(new Error('Could not retrieve managed Facebook Pages.'), { code: 'facebook_pages_lookup_failed' })
  }

  const expectedPageId = String(env.META_EXPECTED_PAGE_ID || '').trim()
  const rawPages = pagesRes.json.data
  const pagesWithToken = rawPages.filter((page) => page?.id && page?.access_token)
  const eligiblePages = pagesWithToken
    .filter((page) => Array.isArray(page?.tasks) && page.tasks.includes('CREATE_CONTENT'))
    .map((page) => ({
      pageId: String(page.id),
      pageName: String(page.name || page.id).slice(0, 180),
      pageAccessToken: String(page.access_token),
    }))

  if (!eligiblePages.length) {
    const reason = !rawPages.length
      ? 'facebook_no_pages_returned'
      : !pagesWithToken.length
        ? 'facebook_page_token_missing'
        : 'facebook_create_content_required'
    const diagnostics = {
      reason,
      pageCount: rawPages.length,
      expectedPageConfigured: Boolean(expectedPageId),
      pages: rawPages.map((page) => ({
        hasAccessToken: Boolean(page?.access_token),
        tasks: Array.isArray(page?.tasks) ? page.tasks.map((task) => String(task)) : [],
        matchesExpectedPage: Boolean(expectedPageId && String(page?.id || '') === expectedPageId),
      })),
    }
    if (typeof logImpl === 'function') {
      logImpl('[facebook-oauth] /me/accounts page check failed', JSON.stringify(diagnostics))
    }
    const message = reason === 'facebook_no_pages_returned'
      ? 'No managed Facebook Pages were returned by Meta.'
      : reason === 'facebook_page_token_missing'
        ? 'Returned Facebook Pages are missing page access tokens.'
        : 'No managed Facebook Page with CREATE_CONTENT task was found.'
    throw Object.assign(new Error(message), { code: reason, diagnostics })
  }

  let selectedPage = eligiblePages[0]
  if (expectedPageId) {
    const matched = eligiblePages.find((page) => page.pageId === expectedPageId)
    if (!matched) {
      throw Object.assign(
        new Error('The configured META_EXPECTED_PAGE_ID was not found among eligible Pages.'),
        { code: 'facebook_expected_page_mismatch' },
      )
    }
    selectedPage = matched
  } else if (eligiblePages.length > 1) {
    throw Object.assign(
      new Error('Multiple eligible Facebook Pages found; configure META_EXPECTED_PAGE_ID to select one.'),
      { code: 'facebook_page_selection_required' },
    )
  }

  // Non-fatal lookup for a linked Instagram Professional (Business/Creator) account.
  let instagramAccountId = ''
  let instagramUsername = ''
  try {
    const igRes = await fetchJsonWithTimeout(
      fetchImpl,
      `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/${encodeURIComponent(selectedPage.pageId)}?fields=instagram_business_account{id,username}`,
      { headers: { Authorization: `Bearer ${selectedPage.pageAccessToken}` } },
    )
    if (igRes.response.ok && igRes.json?.instagram_business_account?.id) {
      instagramAccountId = String(igRes.json.instagram_business_account.id).trim().slice(0, 100)
      instagramUsername = String(igRes.json.instagram_business_account.username || '').trim().replace(/^@/, '').slice(0, 120)
    }
  } catch {
    instagramAccountId = ''
    instagramUsername = ''
  }

  return {
    metaUserId,
    selectedPage: {
      ...selectedPage,
      instagramAccountId,
      instagramUsername,
    },
  }
}

export async function findFacebookConnection(payload, ownerId) {
  const result = await payload.find({
    collection: 'facebook-connections',
    depth: 0,
    limit: 1,
    where: { ownerId: { equals: String(ownerId) } },
    overrideAccess: true,
  })
  return result.docs?.[0] || null
}

export function publicFacebookStatus(connection, env = process.env) {
  const expectedPageId = String(env.META_EXPECTED_PAGE_ID || '').trim()
  const oauthConfigured = Boolean(
    String(env.META_APP_ID || '').trim()
    && String(env.META_APP_SECRET || '').trim()
    && String(env.META_OAUTH_REDIRECT_URI || '').trim()
    && String(env.META_TOKEN_ENCRYPTION_KEY || '').trim(),
  )
  if (!connection) {
    return {
      hasConnection: false,
      connected: false,
      verified: false,
      oauthConfigured,
      expectedPageId,
      instagramConnected: false,
      instagramAccountId: '',
      instagramUsername: '',
    }
  }
  const pageId = String(connection.pageId || '')
  const scopesStr = String(connection.scopes || '')
  const scopeSet = new Set(scopesStr.split(',').map((item) => item.trim()).filter(Boolean))
  const instagramAccountId = String(connection.instagramAccountId || '')
  const instagramUsername = String(connection.instagramUsername || '')
  const verified = connection.status === 'connected'
    && Boolean(pageId && connection.verifiedAt)
    && (!expectedPageId || pageId === expectedPageId)
  const instagramConnected = verified
    && Boolean(instagramAccountId)
    && scopeSet.has('instagram_basic')
    && scopeSet.has('instagram_content_publish')
  return {
    hasConnection: true,
    connected: connection.status === 'connected',
    verified,
    oauthConfigured,
    pageId,
    pageName: String(connection.pageName || ''),
    instagramConnected,
    instagramAccountId,
    instagramUsername,
    scopes: scopesStr,
    connectedAt: connection.connectedAt || '',
    verifiedAt: connection.verifiedAt || '',
    lastError: String(connection.lastError || ''),
    expectedPageId,
  }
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

export async function handleFacebookConnect(request, { env = process.env, adminUserImpl = facebookAdminUser } = {}) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  try {
    // Fail closed if encryption or state signing is not configured before redirecting.
    facebookEncryptionKey(env)
    const state = signFacebookOAuthState(randomBytes(24).toString('base64url'), env)
    const authUrl = buildFacebookAuthUrl(state, env)
    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl,
        'Set-Cookie': `${FACEBOOK_OAUTH_COOKIE}=${encodeURIComponent(state)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    return Response.json(
      { ok: false, reason: error?.code || 'facebook_oauth_not_configured' },
      { status: 503 },
    )
  }
}

export async function handleFacebookCallback(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    adminUserImpl = facebookAdminUser,
  } = {},
) {
  const redirectBase = String(env.META_OAUTH_UI_REDIRECT_URL || DEFAULT_UI_REDIRECT_URL).trim()
  const redirect = (result, reason = '') => {
    const url = new URL(redirectBase)
    url.searchParams.set('facebook', result)
    if (reason) url.searchParams.set('reason', reason)
    return new Response(null, {
      status: 302,
      headers: {
        Location: url.toString(),
        'Set-Cookie': `${FACEBOOK_OAUTH_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`,
        'Cache-Control': 'no-store',
      },
    })
  }

  const user = await adminUserImpl(request, env)
  if (!user) return redirect('error', 'useradmin_required')

  const url = new URL(request.url)
  const queryState = String(url.searchParams.get('state') || '')
  const cookieState = cookieValue(request.headers?.get?.('cookie'), FACEBOOK_OAUTH_COOKIE)
  if (!queryState || !cookieState || queryState !== cookieState || !verifyFacebookOAuthState(queryState, env)) {
    return redirect('error', 'oauth_state_invalid')
  }

  if (url.searchParams.get('error')) {
    return redirect('error', 'oauth_denied')
  }
  const code = String(url.searchParams.get('code') || '').trim()
  if (!code) return redirect('error', 'oauth_code_missing')

  if (typeof getPayload !== 'function') {
    return redirect('error', 'storage_unavailable')
  }

  try {
    const { userAccessToken } = await exchangeFacebookCodeForUserToken(code, { env, fetchImpl })
    const { metaUserId, selectedPage } = await fetchFacebookUserAndPages(userAccessToken, { env, fetchImpl })
    const metaUserIdHash = hashFacebookUserId(metaUserId, env)
    const encryptedPage = encryptFacebookToken(selectedPage.pageAccessToken, env)
    const encryptedUser = encryptFacebookToken(userAccessToken, env)
    const nowIso = new Date().toISOString()

    const payload = await getPayload()
    const existing = await findFacebookConnection(payload, user.id)
    const data = {
      ownerId: String(user.id),
      ownerEmail: String(user.email || ''),
      metaUserIdHash,
      pageId: selectedPage.pageId,
      pageName: selectedPage.pageName,
      instagramAccountId: String(selectedPage.instagramAccountId || ''),
      instagramUsername: String(selectedPage.instagramUsername || ''),
      scopes: FACEBOOK_REQUIRED_SCOPES.join(','),
      pageTokenCiphertext: encryptedPage.ciphertext,
      pageTokenIv: encryptedPage.iv,
      pageTokenTag: encryptedPage.tag,
      userTokenCiphertext: encryptedUser.ciphertext,
      userTokenIv: encryptedUser.iv,
      userTokenTag: encryptedUser.tag,
      connectedAt: nowIso,
      verifiedAt: nowIso,
      status: 'connected',
      lastError: '',
    }
    if (existing) {
      await payload.update({
        collection: 'facebook-connections',
        id: existing.id,
        data,
        overrideAccess: true,
      })
    } else {
      await payload.create({
        collection: 'facebook-connections',
        data,
        overrideAccess: true,
      })
    }
    return redirect('connected')
  } catch (error) {
    return redirect('error', error?.code || 'oauth_callback_failed')
  }
}

export async function handleFacebookStatus(
  request,
  {
    env = process.env,
    getPayload = null,
    adminUserImpl = facebookAdminUser,
  } = {},
) {
  const user = await adminUserImpl(request, env)
  if (!user) return Response.json({ ok: false, reason: 'useradmin_required' }, { status: 403 })
  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }
  const payload = await getPayload()
  const connection = await findFacebookConnection(payload, user.id)
  return Response.json({
    ok: true,
    connection: publicFacebookStatus(connection, env),
  }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}

const TRUSTED_DISCONNECT_ORIGINS = new Set([
  'https://aheadterra.com',
  'https://www.aheadterra.com',
])

export function isTrustedFacebookDisconnectOrigin(origin) {
  return TRUSTED_DISCONNECT_ORIGINS.has(String(origin || '').trim())
}

export async function handleFacebookDisconnect(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    adminUserImpl = facebookAdminUser,
    revokeImpl = revokeFacebookUserPermissions,
  } = {},
) {
  const origin = String(request?.headers?.get?.('origin') || '').trim()
  if (!isTrustedFacebookDisconnectOrigin(origin)) {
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
  const existing = await findFacebookConnection(payload, user.id)
  if (!existing) {
    return Response.json({ ok: true, disconnected: true, remoteRevoked: false, alreadyDisconnected: true }, { status: 200 })
  }

  let remoteRevoked = false
  let alreadyRevoked = false
  const body = await request.json().catch(() => ({}))
  const optionalMetaUserId = String(body?.metaUserId || '').trim()

  if (existing.userTokenCiphertext && existing.userTokenIv && existing.userTokenTag) {
    let userAccessToken = ''
    try {
      userAccessToken = decryptFacebookToken({
        ciphertext: existing.userTokenCiphertext,
        iv: existing.userTokenIv,
        tag: existing.userTokenTag,
      }, env)
    } catch {
      userAccessToken = ''
    }
    if (userAccessToken) {
      let targetMetaUserId = optionalMetaUserId
      if (!targetMetaUserId) {
        const graphVersion = String(env.META_GRAPH_API_VERSION || FACEBOOK_GRAPH_DEFAULT_VERSION).trim()
        const meRes = await fetchJsonWithTimeout(
          fetchImpl,
          `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/me?fields=id`,
          { headers: { Authorization: `Bearer ${userAccessToken}` } },
        ).catch(() => null)
        if (meRes?.response?.ok && meRes.json?.id) {
          targetMetaUserId = String(meRes.json.id)
        }
      }
      if (targetMetaUserId) {
        const revoked = await revokeImpl({ metaUserId: targetMetaUserId, userAccessToken, env, fetchImpl }).catch(() => null)
        remoteRevoked = Boolean(revoked?.revoked)
        alreadyRevoked = Boolean(revoked?.alreadyRevoked)
      }
    }
  }

  await payload.delete({
    collection: 'facebook-connections',
    id: String(existing.id),
    overrideAccess: true,
  })
  return Response.json({
    ok: true,
    disconnected: true,
    remoteRevoked,
    alreadyRevoked,
  }, { status: 200, headers: { 'Cache-Control': 'no-store' } })
}
