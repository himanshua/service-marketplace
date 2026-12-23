import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { DeleteObjectCommand, GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const APPROVAL_VERSION = 'voice-audition-v1'
const DEFAULT_APPROVAL_MS = 5 * 60 * 1000
const DEFAULT_AUDITION_TTL_MS = 7 * 24 * 60 * 60 * 1000
const DEFAULT_AUDITION_WINDOW_MS = 24 * 60 * 60 * 1000
const DEFAULT_AUDITION_MAX_CALLS = 2
const DEFAULT_MAX_AUDITION_COST_USD = 0.05
const DEFAULT_MAX_AUDITION_COST_INR = 10
const DEFAULT_SCENE_TTS_WINDOW_MS = 24 * 60 * 60 * 1000
const DEFAULT_SCENE_TTS_MAX_CALLS = 10
const DEFAULT_MAX_SCENE_TTS_COST_USD = 0.25
const DEFAULT_MAX_SCENE_TTS_COST_INR = 50

function normalizedJson(value) {
  return JSON.stringify(value, Object.keys(value).sort())
}

function sign(encoded, secret) {
  return createHmac('sha256', secret).update(encoded).digest('base64url')
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left))
  const b = Buffer.from(String(right))
  return a.length === b.length && timingSafeEqual(a, b)
}

export function voiceAuditionScriptHash(script) {
  return createHash('sha256').update(String(script || '').trim()).digest('hex')
}

export function voiceAuditionCacheKey(input) {
  const contract = {
    provider: String(input?.provider || ''),
    model: String(input?.model || ''),
    voiceId: String(input?.voiceId || ''),
    languageCode: String(input?.languageCode || ''),
    languageKind: String(input?.languageKind || ''),
    gender: String(input?.gender || ''),
    scriptHash: String(input?.scriptHash || ''),
    style: String(input?.style || ''),
    pace: Number(input?.pace || 1),
    pitch: Number(input?.pitch || 0),
    temperature: input?.temperature == null ? null : Number(input.temperature),
    outputFormat: String(input?.outputFormat || 'mp3'),
  }
  return createHash('sha256').update(normalizedJson(contract)).digest('hex')
}

export function voiceAuditionR2Key(input) {
  const provider = String(input?.provider || '').replace(/[^a-z0-9_-]/gi, '')
  const model = String(input?.model || '').replace(/[^a-z0-9_.:-]/gi, '_')
  const language = String(input?.languageCode || '').replace(/[^a-z0-9_-]/gi, '')
  const key = voiceAuditionCacheKey(input)
  return `aheadterra/video/private/voice-auditions/${provider}/${model}/${language}/${key}.mp3`
}

export function createVoiceAuditionApproval(input, env = process.env, now = Date.now()) {
  const secret = String(env.TTS_AUDITION_APPROVAL_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) {
    throw Object.assign(new Error('Voice audition approval signing is not configured.'), {
      code: 'voice_audition_approval_not_configured',
    })
  }
  const expiresAt = now + DEFAULT_APPROVAL_MS
  const payload = {
    version: APPROVAL_VERSION,
    approvalId: randomUUID(),
    userId: String(input?.userId || ''),
    provider: String(input?.provider || ''),
    model: String(input?.model || ''),
    voiceId: String(input?.voiceId || ''),
    languageCode: String(input?.languageCode || ''),
    languageKind: String(input?.languageKind || ''),
    gender: String(input?.gender || ''),
    scriptHash: String(input?.scriptHash || ''),
    estimatedCostUsd: Number(input?.estimatedCostUsd || 0),
    estimatedCostInr: Number(input?.estimatedCostInr || 0),
    expiresAt,
  }
  if (!payload.userId || !payload.provider || !payload.model || !payload.voiceId || !payload.scriptHash) {
    throw Object.assign(new Error('Voice audition approval is incomplete.'), {
      code: 'voice_audition_approval_invalid',
    })
  }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return {
    token: `${encoded}.${sign(encoded, secret)}`,
    expiresAt: new Date(expiresAt).toISOString(),
  }
}

export function voiceAuditionRequestHash(input) {
  const contract = {
    userId: String(input?.userId || ''),
    provider: String(input?.provider || ''),
    model: String(input?.model || ''),
    voiceId: String(input?.voiceId || ''),
    languageCode: String(input?.languageCode || ''),
    languageKind: String(input?.languageKind || ''),
    gender: String(input?.gender || ''),
    scriptHash: String(input?.scriptHash || ''),
    estimatedCostUsd: Number(input?.estimatedCostUsd || 0),
    estimatedCostInr: Number(input?.estimatedCostInr || 0),
  }
  return createHash('sha256').update(normalizedJson(contract)).digest('hex')
}

export function decodeAndVerifyVoiceAuditionApproval(token, expected, env = process.env, now = Date.now()) {
  const secret = String(env.TTS_AUDITION_APPROVAL_SECRET || env.PAYLOAD_SECRET || '').trim()
  if (!secret) return { ok: false, reason: 'voice_audition_approval_not_configured' }
  const [encoded, signature] = String(token || '').split('.')
  if (!encoded || !signature || !safeEqual(signature, sign(encoded, secret))) {
    return { ok: false, reason: 'invalid_approval_signature' }
  }
  let payload
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
  } catch {
    return { ok: false, reason: 'invalid_approval_payload' }
  }
  const matches = payload.version === APPROVAL_VERSION
    && Boolean(payload.approvalId)
    && payload.expiresAt > now
    && payload.userId === String(expected?.userId || '')
    && payload.provider === String(expected?.provider || '')
    && payload.model === String(expected?.model || '')
    && payload.voiceId === String(expected?.voiceId || '')
    && payload.languageCode === String(expected?.languageCode || '')
    && payload.languageKind === String(expected?.languageKind || '')
    && payload.gender === String(expected?.gender || '')
    && payload.scriptHash === String(expected?.scriptHash || '')
    && Number(payload.estimatedCostUsd) === Number(expected?.estimatedCostUsd || 0)
    && Number(payload.estimatedCostInr) === Number(expected?.estimatedCostInr || 0)
  if (!matches) return { ok: false, reason: 'approval_mismatch_or_expired' }
  return {
    ok: true,
    payload,
    requestHash: voiceAuditionRequestHash(expected),
  }
}

export function verifyVoiceAuditionApproval(token, expected, env = process.env, now = Date.now()) {
  return decodeAndVerifyVoiceAuditionApproval(token, expected, env, now).ok
}

function isUniqueConstraintError(error) {
  if (!error) return false
  if (error.code === 11000 || error?.cause?.code === 11000) return true
  if (error.name === 'ValidationError' && Array.isArray(error?.data?.errors)) {
    if (error.data.errors.some((entry) => entry?.field === 'approvalId' || /unique/i.test(String(entry?.message || '')))) {
      return true
    }
  }
  return /duplicate key|e11000|unique/i.test(String(error.message || ''))
}

export async function consumeVoiceAuditionApproval({
  payload,
  token,
  expected,
  env = process.env,
  now = Date.now(),
}) {
  if (!payload || typeof payload.create !== 'function') {
    throw Object.assign(new Error('Audition receipt storage is unavailable.'), {
      code: 'audition_storage_unavailable',
      status: 503,
    })
  }
  const verified = decodeAndVerifyVoiceAuditionApproval(token, expected, env, now)
  if (!verified.ok) {
    throw Object.assign(new Error('A valid one-time audition approval token is required.'), {
      code: verified.reason || 'invalid_approval_token',
      status: 403,
    })
  }
  const model = payload?.db?.collections?.['ai-voice-audition-receipts']
  if (model && typeof model.createIndexes === 'function') {
    await model.createIndexes()
  }
  try {
    const receipt = await payload.create({
      collection: 'ai-voice-audition-receipts',
      overrideAccess: true,
      data: {
        approvalId: verified.payload.approvalId,
        ownerId: String(expected.userId),
        requestHash: verified.requestHash,
        provider: String(expected.provider),
        model: String(expected.model),
        voiceId: String(expected.voiceId),
        consumedAt: new Date(now).toISOString(),
        expiresAt: new Date(verified.payload.expiresAt).toISOString(),
      },
    })
    return {
      approvalId: verified.payload.approvalId,
      requestHash: verified.requestHash,
      receipt,
    }
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw Object.assign(new Error('This audition approval token has already been consumed.'), {
        code: 'approval_already_consumed',
        status: 409,
      })
    }
    throw error
  }
}

function assertTtsSpendCeiling(estimate, { maxUsdRaw, maxInrRaw, invalidCode, exceededCode, label }) {
  const maxUsd = Number(maxUsdRaw)
  const maxInr = Number(maxInrRaw)
  if (!Number.isFinite(maxUsd) || maxUsd <= 0 || !Number.isFinite(maxInr) || maxInr <= 0) {
    throw Object.assign(new Error(`${label} spend ceiling configuration is invalid.`), {
      code: invalidCode,
      status: 500,
    })
  }
  const chargeUsd = Number(estimate?.estimatedChargeUsd || 0)
  const chargeInr = Number(estimate?.estimatedChargeInr || 0)
  if ((chargeUsd > 0 && chargeUsd > maxUsd) || (chargeInr > 0 && chargeInr > maxInr)) {
    throw Object.assign(new Error(`Estimated ${label.toLowerCase()} cost exceeds the configured safety spend ceiling.`), {
      code: exceededCode,
      status: 400,
    })
  }
}

export function assertAuditionWithinSpendCeiling(estimate, env = process.env) {
  assertTtsSpendCeiling(estimate, {
    maxUsdRaw: env.AI_VOICE_AUDITION_MAX_COST_USD ?? DEFAULT_MAX_AUDITION_COST_USD,
    maxInrRaw: env.AI_VOICE_AUDITION_MAX_COST_INR ?? DEFAULT_MAX_AUDITION_COST_INR,
    invalidCode: 'audition_spend_ceiling_invalid',
    exceededCode: 'audition_spend_ceiling_exceeded',
    label: 'Audition',
  })
}

export function assertSceneTtsWithinSpendCeiling(estimate, env = process.env) {
  assertTtsSpendCeiling(estimate, {
    maxUsdRaw: env.AI_VIDEO_SCENE_TTS_MAX_COST_USD ?? DEFAULT_MAX_SCENE_TTS_COST_USD,
    maxInrRaw: env.AI_VIDEO_SCENE_TTS_MAX_COST_INR ?? DEFAULT_MAX_SCENE_TTS_COST_INR,
    invalidCode: 'scene_tts_spend_ceiling_invalid',
    exceededCode: 'scene_tts_spend_ceiling_exceeded',
    label: 'Scene TTS',
  })
}

async function reserveTtsWindowSlot({
  payload,
  userId,
  prefix,
  maxCallsRaw,
  windowMsRaw,
  invalidCode,
  exceededCode,
  label,
  now = Date.now(),
}) {
  if (!payload || typeof payload.create !== 'function') {
    throw Object.assign(new Error(`${label} limit storage is unavailable.`), {
      code: 'audition_storage_unavailable',
      status: 503,
    })
  }
  const maxCalls = Math.floor(Number(maxCallsRaw))
  const windowMs = Math.floor(Number(windowMsRaw))
  if (!Number.isFinite(maxCalls) || maxCalls < 1 || !Number.isFinite(windowMs) || windowMs < 1000) {
    throw Object.assign(new Error(`${label} rate-limit configuration is invalid.`), {
      code: invalidCode,
      status: 500,
    })
  }
  const lockModel = payload?.db?.collections?.['media-reconciliation-locks']
  if (lockModel && typeof lockModel.createIndexes === 'function') {
    await lockModel.createIndexes()
  }
  const windowBucket = Math.floor(now / windowMs)
  const windowExpiresAt = new Date((windowBucket + 1) * windowMs).toISOString()
  for (let slotIndex = 0; slotIndex < maxCalls; slotIndex += 1) {
    const slotKey = `${prefix}:${windowBucket}:${slotIndex}`
    try {
      const doc = await payload.create({
        collection: 'media-reconciliation-locks',
        overrideAccess: true,
        data: {
          lockKey: slotKey,
          ownerId: String(userId || 'system'),
          expiresAt: windowExpiresAt,
        },
      })
      return { id: doc.id, slotKey, slotIndex, windowBucket, maxCalls }
    } catch (error) {
      if (isUniqueConstraintError(error)) continue
      throw error
    }
  }
  throw Object.assign(
    new Error(`Controlled ${label.toLowerCase()} limit reached (${maxCalls} successful calls per test window).`),
    { code: exceededCode, status: 429 },
  )
}

export async function reserveVoiceAuditionWindowSlot({
  payload,
  userId,
  env = process.env,
  now = Date.now(),
}) {
  return reserveTtsWindowSlot({
    payload,
    userId,
    prefix: 'ai-voice-audition-slot',
    maxCallsRaw: env.AI_VOICE_AUDITION_MAX_CALLS ?? DEFAULT_AUDITION_MAX_CALLS,
    windowMsRaw: env.AI_VOICE_AUDITION_WINDOW_MS ?? DEFAULT_AUDITION_WINDOW_MS,
    invalidCode: 'audition_rate_limit_invalid',
    exceededCode: 'audition_rate_limit_exceeded',
    label: 'Audition',
    now,
  })
}

export async function reserveSceneTtsWindowSlot({
  payload,
  userId,
  env = process.env,
  now = Date.now(),
}) {
  return reserveTtsWindowSlot({
    payload,
    userId,
    prefix: 'ai-video-scene-tts-slot',
    maxCallsRaw: env.AI_VIDEO_SCENE_TTS_MAX_CALLS ?? DEFAULT_SCENE_TTS_MAX_CALLS,
    windowMsRaw: env.AI_VIDEO_SCENE_TTS_WINDOW_MS ?? DEFAULT_SCENE_TTS_WINDOW_MS,
    invalidCode: 'scene_tts_rate_limit_invalid',
    exceededCode: 'scene_tts_rate_limit_exceeded',
    label: 'Scene TTS',
    now,
  })
}

export async function releaseVoiceAuditionWindowSlot({ payload, slot }) {
  if (!payload || typeof payload.delete !== 'function' || !slot?.id) return false
  try {
    await payload.delete({
      collection: 'media-reconciliation-locks',
      id: slot.id,
      overrideAccess: true,
    })
    return true
  } catch {
    return false
  }
}

export const releaseSceneTtsWindowSlot = releaseVoiceAuditionWindowSlot

export function privateAuditionR2(env = process.env) {
  const bucket = String(env.R2_PRIVATE_BUCKET || '').trim()
  const publicBucket = String(env.R2_BUCKET || '').trim()
  if (!bucket) {
    throw Object.assign(new Error('Private audition R2 bucket (R2_PRIVATE_BUCKET) is not configured.'), {
      code: 'private_audition_bucket_not_configured',
      status: 503,
    })
  }
  if (publicBucket && bucket === publicBucket) {
    throw Object.assign(new Error('R2_PRIVATE_BUCKET must be distinct from the public R2_BUCKET.'), {
      code: 'private_audition_bucket_not_distinct',
      status: 503,
    })
  }
  if (!env.R2_ENDPOINT || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY) {
    throw Object.assign(new Error('R2 credentials are not configured for private audition storage.'), {
      code: 'private_audition_r2_not_configured',
      status: 503,
    })
  }
  return {
    bucket,
    client: new S3Client({
      region: env.R2_REGION || 'auto',
      endpoint: env.R2_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    }),
  }
}

export async function uploadPrivateAuditionAudio({ key, body, contentType, env = process.env, storage }) {
  const target = storage || privateAuditionR2(env)
  await target.client.send(new PutObjectCommand({
    Bucket: target.bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
  }))
  return { bucket: target.bucket, key }
}

export async function getPrivateAuditionAudio({ key, bucket, env = process.env, storage }) {
  const target = storage || privateAuditionR2(env)
  const effectiveBucket = bucket || target.bucket
  if (env.R2_BUCKET && effectiveBucket === String(env.R2_BUCKET).trim()) {
    throw Object.assign(new Error('Refusing to serve audition audio from public R2_BUCKET.'), {
      code: 'private_audition_bucket_violation',
      status: 500,
    })
  }
  const object = await target.client.send(new GetObjectCommand({
    Bucket: effectiveBucket,
    Key: key,
  }))
  if (!object?.Body || typeof object.Body.transformToByteArray !== 'function') {
    throw Object.assign(new Error('Private audition audio object is unreadable.'), {
      code: 'audition_audio_unreadable',
      status: 404,
    })
  }
  return Buffer.from(await object.Body.transformToByteArray())
}

export async function deletePrivateAuditionAudio({ key, bucket, env = process.env, storage }) {
  const target = storage || privateAuditionR2(env)
  await target.client.send(new DeleteObjectCommand({
    Bucket: bucket || target.bucket,
    Key: key,
  }))
}

function classifyHeadBucketError(error) {
  const status = Number(error?.$metadata?.httpStatusCode || error?.statusCode || 0)
  const name = String(error?.name || error?.Code || error?.code || '')
  if (status === 403 || /AccessDenied|Forbidden/i.test(name)) {
    return { status: 502, reason: 'private_bucket_access_denied_or_not_found' }
  }
  if (status === 404 || /NotFound|NoSuchBucket/i.test(name)) {
    return { status: 502, reason: 'private_bucket_not_found' }
  }
  return { status: 502, reason: 'private_bucket_unreachable' }
}

export async function checkPrivateAuditionStorageHealth({ env = process.env, storage } = {}) {
  let target
  try {
    target = storage || privateAuditionR2(env)
  } catch (error) {
    return {
      httpStatus: error?.status || 503,
      body: {
        ok: false,
        status: 'failed',
        reason: error?.code || 'private_audition_r2_not_configured',
      },
    }
  }
  try {
    await target.client.send(new HeadBucketCommand({ Bucket: target.bucket }))
    return {
      httpStatus: 200,
      body: { ok: true, status: 'connected' },
    }
  } catch (error) {
    const mapped = classifyHeadBucketError(error)
    return {
      httpStatus: mapped.status,
      body: {
        ok: false,
        status: 'failed',
        reason: mapped.reason,
      },
    }
  }
}

export function auditionExpiryIso(now = Date.now(), env = process.env) {
  const ttlMs = Number(env.AI_VOICE_AUDITION_TTL_MS || DEFAULT_AUDITION_TTL_MS)
  return new Date(now + (Number.isFinite(ttlMs) && ttlMs > 0 ? ttlMs : DEFAULT_AUDITION_TTL_MS)).toISOString()
}

export async function cleanupExpiredVoiceAuditions({
  payload,
  ownerId,
  env = process.env,
  storage,
  now = Date.now(),
}) {
  if (!payload || typeof payload.find !== 'function') {
    throw Object.assign(new Error('Audition storage is unavailable.'), {
      code: 'audition_storage_unavailable',
      status: 503,
    })
  }
  const owner = String(ownerId || '').trim()
  if (!owner) {
    throw Object.assign(new Error('Owner ID is required for cleanup.'), {
      code: 'owner_required',
      status: 400,
    })
  }
  const cutoff = new Date(now).toISOString()
  const expiredAuditions = await payload.find({
    collection: 'ai-voice-auditions',
    overrideAccess: true,
    limit: 100,
    where: {
      and: [
        { ownerId: { equals: owner } },
        { expiresAt: { less_than_equal: cutoff } },
      ],
    },
  })
  let deletedAuditions = 0
  for (const doc of expiredAuditions?.docs || []) {
    if (String(doc.ownerId) !== owner) continue
    if (doc.audioKey) {
      await deletePrivateAuditionAudio({
        key: doc.audioKey,
        bucket: doc.bucket,
        env,
        storage,
      })
    }
    await payload.delete({
      collection: 'ai-voice-auditions',
      id: doc.id,
      overrideAccess: true,
    })
    deletedAuditions += 1
  }

  const expiredReceipts = await payload.find({
    collection: 'ai-voice-audition-receipts',
    overrideAccess: true,
    limit: 100,
    where: {
      and: [
        { ownerId: { equals: owner } },
        { expiresAt: { less_than_equal: cutoff } },
      ],
    },
  })
  let deletedReceipts = 0
  for (const receipt of expiredReceipts?.docs || []) {
    if (String(receipt.ownerId) !== owner) continue
    await payload.delete({
      collection: 'ai-voice-audition-receipts',
      id: receipt.id,
      overrideAccess: true,
    })
    deletedReceipts += 1
  }

  const expiredWindowSlots = await payload.find({
    collection: 'media-reconciliation-locks',
    overrideAccess: true,
    limit: 100,
    where: {
      and: [
        { ownerId: { equals: owner } },
        { lockKey: { like: 'ai-voice-audition-slot:' } },
        { expiresAt: { less_than_equal: cutoff } },
      ],
    },
  })
  let deletedWindowSlots = 0
  for (const slotDoc of expiredWindowSlots?.docs || []) {
    if (String(slotDoc.ownerId) !== owner) continue
    if (!String(slotDoc.lockKey || '').startsWith('ai-voice-audition-slot:')) continue
    const expiresAtMs = Date.parse(slotDoc.expiresAt || '')
    if (!Number.isFinite(expiresAtMs) || expiresAtMs > now) continue
    await payload.delete({
      collection: 'media-reconciliation-locks',
      id: slotDoc.id,
      overrideAccess: true,
    })
    deletedWindowSlots += 1
  }

  const expiredSceneTtsSlots = await payload.find({
    collection: 'media-reconciliation-locks',
    overrideAccess: true,
    limit: 100,
    where: {
      and: [
        { ownerId: { equals: owner } },
        { lockKey: { like: 'ai-video-scene-tts-slot:' } },
        { expiresAt: { less_than_equal: cutoff } },
      ],
    },
  })
  let deletedSceneTtsSlots = 0
  for (const slotDoc of expiredSceneTtsSlots?.docs || []) {
    if (String(slotDoc.ownerId) !== owner) continue
    if (!String(slotDoc.lockKey || '').startsWith('ai-video-scene-tts-slot:')) continue
    const expiresAtMs = Date.parse(slotDoc.expiresAt || '')
    if (!Number.isFinite(expiresAtMs) || expiresAtMs > now) continue
    await payload.delete({
      collection: 'media-reconciliation-locks',
      id: slotDoc.id,
      overrideAccess: true,
    })
    deletedSceneTtsSlots += 1
  }

  return { deletedAuditions, deletedReceipts, deletedWindowSlots, deletedSceneTtsSlots }
}

export function voiceAuditionStorageContract() {
  return Object.freeze({
    private: true,
    providerCalls: false,
    createAudio: false,
    approval: Object.freeze({
      oneTime: true,
      tokenBoundToUserAndRequest: true,
      replayProtection: 'future-consumption-receipt-required',
      receiptFields: ['approvalId', 'ownerId', 'consumedAt', 'expiresAt', 'requestHash'],
    }),
    keyPrefix: 'aheadterra/video/private/voice-auditions/',
    retrieval: 'authenticated-cms-only',
    fields: [
      'ownerId',
      'contentHash',
      'provider',
      'model',
      'voiceId',
      'languageCode',
      'languageKind',
      'gender',
      'scriptHash',
      'characterCount',
      'estimatedCost',
      'paidApproval',
      'audioKey',
      'audioMimeType',
      'audioDuration',
      'status',
    ],
  })
}
