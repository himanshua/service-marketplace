import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import {
  decryptFacebookToken,
  hashFacebookUserId,
  revokeFacebookUserPermissions,
} from './facebookOAuth.js'

export const META_DATA_DELETION_INSTRUCTIONS_URL = 'https://security.aheadterra.com/data-deletion'
export const META_DATA_DELETION_ALLOWED_ORIGIN = 'https://security.aheadterra.com'
export const DELETION_CONFIRMATION_CODE_RE = /^atdel_[a-f0-9]{32}$/

const STATUS_RATE_LIMIT_WINDOW_MS = 60_000
const STATUS_RATE_LIMIT_MAX_REQUESTS = 30
const statusRateBuckets = new Map()
const ALLOWED_PUBLIC_STATUSES = ['received', 'processing', 'completed', 'failed']

function statusCorsHeaders(request) {
  const origin = String(request?.headers?.get?.('origin') || '').trim()
  const headers = {
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  }
  if (origin === META_DATA_DELETION_ALLOWED_ORIGIN) {
    headers['Access-Control-Allow-Origin'] = META_DATA_DELETION_ALLOWED_ORIGIN
    headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS'
    headers['Access-Control-Allow-Headers'] = 'Content-Type'
  }
  return headers
}

export function handleMetaDataDeletionStatusOptions(request) {
  const origin = String(request?.headers?.get?.('origin') || '').trim()
  if (origin && origin !== META_DATA_DELETION_ALLOWED_ORIGIN) {
    return new Response(null, { status: 403, headers: { Vary: 'Origin' } })
  }
  return new Response(null, { status: 204, headers: statusCorsHeaders(request) })
}

function decodeBase64Url(input) {
  const normalized = String(input || '').replace(/-/g, '+').replace(/_/g, '/')
  if (!normalized || !/^[A-Za-z0-9+/]+={0,2}$/.test(normalized)) {
    throw Object.assign(new Error('Invalid base64url encoding.'), { code: 'invalid_signed_request', status: 400 })
  }
  const padLen = (4 - (normalized.length % 4)) % 4
  return Buffer.from(`${normalized}${'='.repeat(padLen)}`, 'base64')
}

export function hashMetaUserId(userId, env = process.env) {
  return hashFacebookUserId(userId, env)
}

export function verifyMetaSignedRequest(signedRequest, appSecret) {
  const secret = String(appSecret || '').trim()
  if (!secret) {
    throw Object.assign(new Error('Meta app secret is not configured.'), { code: 'meta_secret_missing', status: 503 })
  }
  const raw = String(signedRequest || '').trim()
  const parts = raw.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw Object.assign(new Error('Malformed signed_request.'), { code: 'invalid_signed_request', status: 400 })
  }
  const [encodedSig, encodedPayload] = parts
  const providedSig = decodeBase64Url(encodedSig)
  const payloadBytes = decodeBase64Url(encodedPayload)
  const expectedSig = createHmac('sha256', secret).update(encodedPayload).digest()
  if (providedSig.length !== expectedSig.length || !timingSafeEqual(providedSig, expectedSig)) {
    throw Object.assign(new Error('Invalid signed_request signature.'), { code: 'invalid_signature', status: 403 })
  }

  let data
  try {
    data = JSON.parse(payloadBytes.toString('utf8'))
  } catch {
    throw Object.assign(new Error('Malformed signed_request payload.'), { code: 'invalid_signed_request', status: 400 })
  }
  if (!data || typeof data !== 'object' || String(data.algorithm || '').toUpperCase() !== 'HMAC-SHA256') {
    throw Object.assign(new Error('Unsupported signed_request algorithm.'), { code: 'invalid_signed_request', status: 400 })
  }
  const userId = String(data.user_id || '').trim()
  if (!userId) {
    throw Object.assign(new Error('signed_request is missing user_id.'), { code: 'invalid_signed_request', status: 400 })
  }
  return { userId, issuedAt: Number(data.issued_at || 0) || null }
}

export function generateDeletionConfirmationCode() {
  return `atdel_${randomBytes(16).toString('hex')}`
}

function getClientKey(request) {
  const fwd = String(request.headers?.get?.('x-forwarded-for') || '').split(',')[0].trim()
  const realIp = String(request.headers?.get?.('x-real-ip') || '').trim()
  return fwd || realIp || 'unknown'
}

export function checkDeletionStatusRateLimit(clientKey, { now = Date.now(), max = STATUS_RATE_LIMIT_MAX_REQUESTS, windowMs = STATUS_RATE_LIMIT_WINDOW_MS } = {}) {
  const key = String(clientKey || 'unknown')
  const cutoff = now - windowMs
  const existing = (statusRateBuckets.get(key) || []).filter((ts) => ts > cutoff)
  if (existing.length >= max) {
    statusRateBuckets.set(key, existing)
    return false
  }
  existing.push(now)
  statusRateBuckets.set(key, existing)
  if (statusRateBuckets.size > 5000) {
    for (const [bucketKey, timestamps] of statusRateBuckets.entries()) {
      if (!timestamps.some((ts) => ts > cutoff)) statusRateBuckets.delete(bucketKey)
    }
  }
  return true
}

export function resetDeletionStatusRateLimits() {
  statusRateBuckets.clear()
}

async function executeFacebookDeletion({
  payload,
  requestDoc,
  metaUserId,
  metaUserIdHash,
  env,
  fetchImpl,
  revokeImpl,
}) {
  // Transition received -> processing before touching any connection records.
  await payload.update({
    collection: 'meta-data-deletion-requests',
    id: requestDoc.id,
    overrideAccess: true,
    data: { status: 'processing' },
  })

  try {
    const found = await payload.find({
      collection: 'facebook-connections',
      depth: 0,
      limit: 100,
      where: { metaUserIdHash: { equals: metaUserIdHash } },
      overrideAccess: true,
    })
    const connections = Array.isArray(found?.docs) ? found.docs : []

    // Best-effort remote permission revocation for each connection with a User token.
    // Network failures or already-revoked tokens (code 190) must NEVER stop local deletion.
    for (const conn of connections) {
      if (conn?.userTokenCiphertext && conn?.userTokenIv && conn?.userTokenTag) {
        let userAccessToken = ''
        try {
          userAccessToken = decryptFacebookToken({
            ciphertext: conn.userTokenCiphertext,
            iv: conn.userTokenIv,
            tag: conn.userTokenTag,
          }, env)
        } catch {
          userAccessToken = ''
        }
        if (userAccessToken) {
          await revokeImpl({
            metaUserId,
            userAccessToken,
            env,
            fetchImpl,
          }).catch(() => null)
        }
      }
    }

    // Delete every matching local Facebook connection and its encrypted tokens.
    for (const conn of connections) {
      const connId = conn?.id || conn?._id
      if (!connId) {
        throw new Error('connection_id_missing')
      }
      try {
        await payload.delete({
          collection: 'facebook-connections',
          id: String(connId),
          overrideAccess: true,
        })
      } catch (deleteError) {
        // Handle concurrent deletion: if another verified request already removed
        // every matching record, allow completion; otherwise fail closed.
        const afterDeleteError = await payload.find({
          collection: 'facebook-connections',
          depth: 0,
          limit: 1,
          where: { metaUserIdHash: { equals: metaUserIdHash } },
          overrideAccess: true,
        })
        if ((afterDeleteError?.docs || []).length > 0) {
          throw deleteError
        }
        break
      }
    }

    // Verify zero matching records remain before marking completed.
    const remaining = await payload.find({
      collection: 'facebook-connections',
      depth: 0,
      limit: 1,
      where: { metaUserIdHash: { equals: metaUserIdHash } },
      overrideAccess: true,
    })
    if ((remaining?.docs || []).length > 0) {
      throw new Error('deletion_verification_remaining')
    }

    const completedAt = new Date().toISOString()
    await payload.update({
      collection: 'meta-data-deletion-requests',
      id: requestDoc.id,
      overrideAccess: true,
      data: {
        status: 'completed',
        completedAt,
      },
    })
    return { status: 'completed', completedAt }
  } catch {
    await payload.update({
      collection: 'meta-data-deletion-requests',
      id: requestDoc.id,
      overrideAccess: true,
      data: { status: 'failed' },
    }).catch(() => null)
    return { status: 'failed', completedAt: null }
  }
}

export async function handleMetaDataDeletionRequest(
  request,
  {
    env = process.env,
    getPayload = null,
    fetchImpl = fetch,
    revokeImpl = revokeFacebookUserPermissions,
  } = {},
) {
  const appSecret = String(env.META_APP_SECRET || '').trim()
  if (!appSecret) {
    return Response.json(
      { ok: false, reason: 'meta_not_configured' },
      { status: 503 },
    )
  }

  let signedRequest = ''
  const contentType = String(request.headers?.get?.('content-type') || '').toLowerCase()
  try {
    if (contentType.includes('application/x-www-form-urlencoded') || contentType.includes('multipart/form-data')) {
      const formData = await request.formData()
      signedRequest = String(formData.get('signed_request') || '')
    } else {
      const rawText = await request.text()
      const params = new URLSearchParams(rawText)
      signedRequest = String(params.get('signed_request') || '')
    }
  } catch {
    return Response.json(
      { ok: false, reason: 'invalid_request_body' },
      { status: 400 },
    )
  }

  if (!signedRequest.trim()) {
    return Response.json(
      { ok: false, reason: 'missing_signed_request' },
      { status: 400 },
    )
  }

  let verified
  try {
    verified = verifyMetaSignedRequest(signedRequest, appSecret)
  } catch (error) {
    const status = Number(error?.status) || 400
    const reason = String(error?.code || 'invalid_signed_request')
    return Response.json({ ok: false, reason }, { status })
  }

  if (typeof getPayload !== 'function') {
    return Response.json({ ok: false, reason: 'storage_unavailable' }, { status: 503 })
  }

  let metaUserIdHash
  try {
    metaUserIdHash = hashFacebookUserId(verified.userId, env)
  } catch {
    return Response.json({ ok: false, reason: 'meta_hash_not_configured' }, { status: 503 })
  }

  const confirmationCode = generateDeletionConfirmationCode()
  const receivedAt = new Date().toISOString()

  let payload
  let requestDoc
  try {
    payload = await getPayload()
    requestDoc = await payload.create({
      collection: 'meta-data-deletion-requests',
      overrideAccess: true,
      data: {
        confirmationCode,
        metaUserIdHash,
        status: 'received',
        receivedAt,
      },
    })
  } catch {
    return Response.json(
      { ok: false, reason: 'deletion_request_persistence_failed' },
      { status: 503 },
    )
  }

  await executeFacebookDeletion({
    payload,
    requestDoc,
    metaUserId: verified.userId,
    metaUserIdHash,
    env,
    fetchImpl,
    revokeImpl,
  })

  const statusUrl = `${META_DATA_DELETION_INSTRUCTIONS_URL}?code=${encodeURIComponent(confirmationCode)}`
  return Response.json({
    url: statusUrl,
    confirmation_code: confirmationCode,
  }, { status: 200 })
}

export async function handleMetaDataDeletionStatusRequest(request, { getPayload = null, now = Date.now(), maxRequests = STATUS_RATE_LIMIT_MAX_REQUESTS } = {}) {
  const headers = statusCorsHeaders(request)
  const clientKey = getClientKey(request)
  if (!checkDeletionStatusRateLimit(clientKey, { now, max: maxRequests })) {
    return Response.json(
      { ok: false, reason: 'rate_limited' },
      { status: 429, headers },
    )
  }

  let code = ''
  try {
    const url = new URL(request.url)
    code = String(url.searchParams.get('code') || '').trim()
  } catch {
    return Response.json(
      { ok: false, reason: 'not_found' },
      { status: 404, headers },
    )
  }

  // Return identical 404 for malformed and unknown codes to prevent enumeration.
  if (!DELETION_CONFIRMATION_CODE_RE.test(code)) {
    return Response.json(
      { ok: false, reason: 'not_found' },
      { status: 404, headers },
    )
  }

  if (typeof getPayload !== 'function') {
    return Response.json(
      { ok: false, reason: 'storage_unavailable' },
      { status: 503, headers },
    )
  }

  try {
    const payload = await getPayload()
    const found = await payload.find({
      collection: 'meta-data-deletion-requests',
      depth: 0,
      limit: 1,
      where: { confirmationCode: { equals: code } },
      overrideAccess: true,
    })
    const doc = found?.docs?.[0] || null
    if (!doc) {
      return Response.json(
        { ok: false, reason: 'not_found' },
        { status: 404, headers },
      )
    }
    const allowedStatus = ALLOWED_PUBLIC_STATUSES.includes(doc.status) ? doc.status : 'received'
    return Response.json({
      ok: true,
      status: allowedStatus,
      receivedAt: doc.receivedAt || null,
      completedAt: allowedStatus === 'completed' ? (doc.completedAt || null) : null,
    }, { status: 200, headers })
  } catch {
    return Response.json(
      { ok: false, reason: 'status_lookup_failed' },
      { status: 503, headers },
    )
  }
}
