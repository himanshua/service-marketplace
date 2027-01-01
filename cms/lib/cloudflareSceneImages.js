import { validateIncomingMedia } from './mediaValidation.js'
import { createHash } from 'node:crypto'

export const CLOUDFLARE_FLUX_KLEIN_4B_MODEL = '@cf/black-forest-labs/flux-2-klein-4b'
const NEURONS_PER_OUTPUT_MP = 104.2
const MINIMUM_OUTPUT_MP = 1
const MAX_SAFE_FREE_DAILY_NEURONS = 9000
const DEFAULT_SAFE_FREE_DAILY_NEURONS = 9000
const DEFAULT_TIMEOUT_MS = 45_000
const PRE_SUBMISSION_CLAIM_TTL_MS = 120_000
const DURABLE_CLAIM_EXPIRY = '9999-12-31T23:59:59.999Z'
export const STALE_THUMBNAIL_LOCK_MIN_AGE_MS = 10 * 60 * 1000

export function isCloudflareSceneImagesEnabled(env = process.env) {
  return String(env.CLOUDFLARE_SCENE_IMAGES_ENABLED || '').trim().toLowerCase() === 'true'
}

export function cloudflareAccountId(env = process.env) {
  return String(env.CLOUDFLARE_ACCOUNT_ID || env.R2_ACCOUNT_ID || '').trim()
}

export function cloudflareDailyNeuronLimit(env = process.env) {
  const configured = Number(env.CLOUDFLARE_DAILY_NEURON_LIMIT)
  if (!Number.isFinite(configured) || configured <= 0) return DEFAULT_SAFE_FREE_DAILY_NEURONS
  return Math.min(MAX_SAFE_FREE_DAILY_NEURONS, Math.floor(configured))
}

export function cloudflareImageDimensions(videoFormat) {
  return videoFormat === 'long'
    ? { width: 1024, height: 576 }
    : { width: 576, height: 1024 }
}

export function estimateFluxKlein4bNeurons(videoFormat, requestedWidth, requestedHeight) {
  const dimensions = cloudflareImageDimensions(videoFormat)
  const width = Number(requestedWidth) || dimensions.width
  const height = Number(requestedHeight) || dimensions.height
  const megapixels = Math.max(MINIMUM_OUTPUT_MP, (width * height) / (1024 * 1024))
  return Math.round(megapixels * NEURONS_PER_OUTPUT_MP * 100) / 100
}

export function buildSceneVisualPrompt({ heading = '', narration = '', videoFormat = 'short', existingPrompt = '', stylePreset = '', jobZodiac = '' } = {}) {
  const isGeminiJob = jobZodiac === 'gemini'
    || /\b(gemini|mithun)\b|मिथुन/i.test(`${heading} ${narration}`)
  const stripTaurusTerms = (text) => String(text || '')
    .replace(/\b(taurus|vrishabh|vrishabha|bull)\b/gi, ' ')
    .replace(/वृषभ|वृष|सांड/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  const rawExisting = isGeminiJob ? stripTaurusTerms(existingPrompt) : String(existingPrompt || '')
  const cleanExisting = rawExisting.replace(/\s+/g, ' ').trim().slice(0, 1000)
  const isDaylightShort = stylePreset === 'youtube-short-daylight'
  const zodiacGuard = isGeminiJob
    ? ', two elegant adult human figures side by side symbolizing Gemini twins, serene confident expressions'
    : ''
  const framing = isDaylightShort
    ? `vertical 9:16 premium photorealistic lifestyle photography, attractive adult people with expressive faces and genuine interactions, stylish modern clothing, appealing real-world locations, natural poses, bright natural daylight, soft sunlight, vibrant realistic colors, well-exposed faces, bright open skies, business/finance: modern homes, cars, banks, offices, shops, people (no romantic couples); family/relationship: warm human connection; no dark gloomy dull night or yellow artificial lighting, no empty buildings, random landscapes, lifeless poses, generic stock or zodiac images${zodiacGuard}, no baked text, no watermark`
    : (videoFormat === 'long'
      ? `cinematic widescreen 16:9 composition, professional lighting${zodiacGuard}, no text, no watermark`
      : `vertical 9:16 portrait composition, professional lighting${zodiacGuard}, no text, no watermark`)
  const rawNarration = isGeminiJob ? stripTaurusTerms(narration) : String(narration || '')
  const narrationSubject = rawNarration
    .replace(/[^\p{L}\p{M}\p{N}\s,.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 520)
  const rawHeading = isGeminiJob ? stripTaurusTerms(heading) : String(heading || '')
  const headingSubject = rawHeading.replace(/\s+/g, ' ').trim().slice(0, 180)
  if (cleanExisting) {
    const manualFraming = videoFormat === 'long'
      ? `cinematic widescreen 16:9 composition${zodiacGuard}, no text, no watermark`
      : `vertical 9:16 portrait composition${zodiacGuard}, no text, no watermark`
    const secondary = [
      headingSubject ? `scene "${headingSubject}"` : '',
      narrationSubject ? `narration "${narrationSubject.slice(0, 260)}"` : '',
    ].filter(Boolean).join('; ')
    return [
      `Primary visual instruction (follow strictly): ${cleanExisting}`,
      secondary ? `Secondary context only (do not override primary visual instruction): ${secondary}` : '',
      manualFraming,
    ].filter(Boolean).join('. ').slice(0, 1400)
  }
  if (narrationSubject || headingSubject) {
    return [
      headingSubject ? `Scene subject: ${headingSubject}` : '',
      narrationSubject ? `Narration to depict: ${narrationSubject}` : '',
      'Prioritize the actual action, people, objects, environment and outcome in the narration; use astrology or celestial imagery only when explicitly required by the scene.',
      framing,
    ].filter(Boolean).join('. ').slice(0, 1100)
  }
  const topic = String(heading || narration || 'a relevant documentary subject and environment')
    .replace(/[^\p{L}\p{M}\p{N}\s,.-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 240)
  return `Scene-specific documentary illustration representing: ${topic}, ${framing}`.slice(0, 1100)
}

function utcDayKey(now = Date.now()) {
  return new Date(now).toISOString().slice(0, 10)
}

const verifiedCloudflareIndexModels = new WeakSet()

export async function assertCloudflareRequestIndex(payload) {
  const model = payload?.db?.collections?.['media-reconciliation-locks']
  if (!model || !model.collection || typeof model.collection.indexes !== 'function') {
    throw Object.assign(
      new Error('Cloudflare request claims are unavailable because MongoDB unique-index enforcement cannot be verified.'),
      { code: 'cloudflare_unique_index_unavailable', status: 503 },
    )
  }
  if (verifiedCloudflareIndexModels.has(model)) return true
  const indexes = await model.collection.indexes()
  const lockKeyIndex = indexes.find((index) => (
    index?.unique === true
    && index?.key?.lockKey === 1
  ))
  if (!lockKeyIndex) {
    throw Object.assign(
      new Error('Cloudflare request claims require the unique MongoDB lockKey_1 index. Run cms db:index:cloudflare-locks first.'),
      { code: 'cloudflare_unique_index_missing', status: 503 },
    )
  }
  verifiedCloudflareIndexModels.add(model)
  return true
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableJson(value[key])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

export function cloudflareImageRequestHash(value) {
  return createHash('sha256').update(stableJson(value)).digest('hex')
}

function isDuplicateLockError(error) {
  const message = String(error?.message || '')
  return error?.code === 11000
    || /duplicate key|E11000|unique/i.test(message)
    || (error?.name === 'ValidationError' && /lockKey/i.test(message))
    || (Array.isArray(error?.data?.errors) && error.data.errors.some((item) => item?.path === 'lockKey'))
}

async function findCloudflareLock(payload, lockKey) {
  const result = await payload.find({
    collection: 'media-reconciliation-locks',
    limit: 1,
    where: { lockKey: { equals: lockKey } },
    overrideAccess: true,
  })
  return result?.docs?.[0] || null
}

async function deleteCloudflareLock(payload, record) {
  if (!record?.id) return false
  await payload.delete({
    collection: 'media-reconciliation-locks',
    id: record.id,
    overrideAccess: true,
  }).catch(() => false)
  return true
}

function cloudflareClaimExpiry(state, now) {
  return state === 'claimed_not_submitted'
    ? new Date(now + PRE_SUBMISSION_CLAIM_TTL_MS).toISOString()
    : DURABLE_CLAIM_EXPIRY
}

async function deleteExpiredUnsubmittedClaim(payload, record, activeLockKey, now) {
  const state = requestState(record)
  const expiresAt = new Date(record?.expiresAt || '').getTime()
  const collection = payload?.db?.collections?.['media-reconciliation-locks']?.collection
  if (
    state.state !== 'claimed_not_submitted'
    || !Number.isFinite(expiresAt)
    || expiresAt > now
    || typeof collection?.deleteOne !== 'function'
  ) {
    return false
  }
  const result = await collection.deleteOne({
    lockKey: record.lockKey,
    payloadJson: record.payloadJson,
  })
  if (Number(result?.deletedCount || 0) !== 1) return false
  await releaseCloudflareActiveClaim(payload, { record, activeLockKey })
  return true
}

export async function claimCloudflareImageRequest(
  payload,
  { jobId, entityType, entityId, requestHash, logicalHash = '', requestDetails = {}, now = Date.now(), indexVerified = false },
) {
  if (!indexVerified) await assertCloudflareRequestIndex(payload)
  const normalizedHash = String(requestHash || '').trim()
  if (!normalizedHash || !/^[a-f0-9]{64}$/i.test(normalizedHash)) {
    throw Object.assign(new Error('A valid Cloudflare request hash is required.'), { code: 'cloudflare_request_hash_invalid' })
  }
  const lockKey = `cf-ai-request:${normalizedHash}`
  const ownerId = `cloudflare:${String(jobId || '')}:${String(entityType || '')}:${String(entityId || '')}`
  const stableLogicalHash = String(logicalHash || normalizedHash).trim()
  const activeEntityId = entityType === 'primary-thumbnail-batch'
    ? 'all'
    : String(entityId || '')
  const activeLockKey = `cf-ai-active:${cloudflareImageRequestHash({
    jobId: String(jobId || ''),
    entityType: String(entityType || ''),
    entityId: activeEntityId,
  })}`
  let record = await findCloudflareLock(payload, lockKey)
  let createdRequest = false

  if (record && await deleteExpiredUnsubmittedClaim(payload, record, activeLockKey, now)) {
    record = null
  }

  if (!record) {
    const ownedClaims = await payload.find({
      collection: 'media-reconciliation-locks',
      limit: 1000,
      where: { ownerId: { equals: ownerId } },
      overrideAccess: true,
    })
    const remainingOwnedClaims = []
    for (const ownedClaim of ownedClaims?.docs || []) {
      const deleted = await deleteExpiredUnsubmittedClaim(payload, ownedClaim, activeLockKey, now)
      if (!deleted) remainingOwnedClaims.push(ownedClaim)
    }
    const previousPending = remainingOwnedClaims.find((item) => {
      const state = requestState(item)
      return item.lockKey !== lockKey
        && String(item.lockKey || '').startsWith('cf-ai-request:')
        && state.logicalHash === stableLogicalHash
        && state.state !== 'completed'
    })
    if (previousPending) {
      const previousState = requestState(previousPending)
      const previousRequestHash = String(previousState.requestHash || '')
      const previousActiveLockKey = activeLockKey
      const previousActive = await findCloudflareLock(payload, previousActiveLockKey)
      if (!previousActive) {
        try {
          await payload.create({
            collection: 'media-reconciliation-locks',
            overrideAccess: true,
            data: {
              lockKey: previousActiveLockKey,
              ownerId: `cloudflare-active:${String(jobId || '')}:${String(entityType || '')}:${activeEntityId}`,
              expiresAt: cloudflareClaimExpiry(previousState.state, now),
              payloadJson: JSON.stringify({
                state: 'active_request',
                requestHash: previousRequestHash,
                requestLockKey: previousPending.lockKey,
                logicalHash: stableLogicalHash,
                submittedAt: new Date(now).toISOString(),
              }),
            },
          })
        } catch (error) {
          if (!isDuplicateLockError(error)) throw error
          const racedActive = await findCloudflareLock(payload, previousActiveLockKey)
          if (requestState(racedActive).requestHash !== previousRequestHash) {
            throw Object.assign(new Error('Another Cloudflare image request for this job and workflow is still in progress.'), {
              code: 'cloudflare_request_duplicate',
              status: 409,
              lockKey: previousActiveLockKey,
            })
          }
        }
      }
      return {
        record: previousPending,
        lockKey: previousPending.lockKey,
        activeLockKey: previousActiveLockKey,
        duplicate: true,
      }
    }

    try {
      record = await payload.create({
        collection: 'media-reconciliation-locks',
        overrideAccess: true,
        data: {
          lockKey,
          ownerId,
          expiresAt: cloudflareClaimExpiry('claimed_not_submitted', now),
          payloadJson: JSON.stringify({
            state: 'claimed_not_submitted',
            jobId: String(jobId || ''),
            entityType: String(entityType || ''),
            entityId: String(entityId || ''),
            requestHash: normalizedHash,
            logicalHash: stableLogicalHash,
            activeLockKey,
            claimedAt: new Date(now).toISOString(),
            ...requestDetails,
          }),
        },
      })
      createdRequest = true
    } catch (error) {
      if (!isDuplicateLockError(error)) throw error
      record = await findCloudflareLock(payload, lockKey)
      if (!record) {
        throw Object.assign(new Error('The Cloudflare request claim exists but its durable state cannot be read.'), {
          code: 'cloudflare_request_state_unavailable',
          status: 503,
          lockKey,
        })
      }
    }
  }

  if (requestState(record).state === 'completed') {
    return { record, lockKey, activeLockKey, duplicate: true }
  }

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      await payload.create({
        collection: 'media-reconciliation-locks',
        overrideAccess: true,
        data: {
          lockKey: activeLockKey,
          ownerId: `cloudflare-active:${String(jobId || '')}:${String(entityType || '')}:${activeEntityId}`,
          expiresAt: cloudflareClaimExpiry(requestState(record).state, now),
          payloadJson: JSON.stringify({
            state: 'active_request',
            requestHash: normalizedHash,
            requestLockKey: lockKey,
            logicalHash: stableLogicalHash,
            submittedAt: new Date(now).toISOString(),
          }),
        },
      })
      return { record, lockKey, activeLockKey, duplicate: !createdRequest }
    } catch (error) {
      if (!isDuplicateLockError(error)) {
        if (createdRequest) await deleteCloudflareLock(payload, record)
        throw error
      }
      const activeRecord = await findCloudflareLock(payload, activeLockKey)
      if (!activeRecord) {
        throw Object.assign(new Error('The active Cloudflare request claim cannot be read safely.'), {
          code: 'cloudflare_request_state_unavailable',
          status: 503,
          lockKey: activeLockKey,
        })
      }
      const activeState = requestState(activeRecord)
      if (activeState.requestHash === normalizedHash) {
        return { record, lockKey, activeLockKey, duplicate: !createdRequest }
      }
      const activeRequest = await findCloudflareLock(payload, String(activeState.requestLockKey || ''))
      if (!activeRequest || requestState(activeRequest).state === 'completed') {
        await deleteCloudflareLock(payload, activeRecord)
        continue
      }
      if (createdRequest) await deleteCloudflareLock(payload, record)
      throw Object.assign(new Error('Another Cloudflare image request for this job and workflow is still in progress.'), {
        code: 'cloudflare_request_duplicate',
        status: 409,
        lockKey: activeLockKey,
      })
    }
  }

  if (createdRequest) await deleteCloudflareLock(payload, record)
  throw Object.assign(new Error('The active Cloudflare request claim could not be acquired safely.'), {
    code: 'cloudflare_request_state_unavailable',
    status: 503,
    lockKey: activeLockKey,
  })
}

function requestState(record) {
  try {
    return JSON.parse(String(record?.payloadJson || '{}'))
  } catch {
    return {}
  }
}

export function cloudflareImageRequestState(claim) {
  return requestState(claim?.record)
}

export async function updateCloudflareImageRequest(payload, claim, state, details = {}, now = Date.now()) {
  if (!claim?.record?.id) return claim
  const existing = requestState(claim.record)
  const expiresAt = cloudflareClaimExpiry(state, now)
  if (state !== 'claimed_not_submitted' && claim.activeLockKey) {
    const activeRecord = await findCloudflareLock(payload, claim.activeLockKey)
    if (
      activeRecord?.id
      && requestState(activeRecord).requestHash === String(requestState(claim.record).requestHash || '')
    ) {
      await payload.update({
        collection: 'media-reconciliation-locks',
        id: activeRecord.id,
        overrideAccess: true,
        data: { expiresAt },
      })
    }
  }
  const updated = await payload.update({
    collection: 'media-reconciliation-locks',
    id: claim.record.id,
    overrideAccess: true,
    data: {
      expiresAt,
      payloadJson: JSON.stringify({
        ...existing,
        ...details,
        state,
        updatedAt: new Date(now).toISOString(),
        ...(state === 'completed' ? { completedAt: new Date(now).toISOString() } : {}),
      }),
    },
  })
  claim.record = { ...claim.record, ...updated, id: claim.record.id }
  return claim
}

export async function persistCloudflareImageResult(payload, claim, generated, details = {}, now = Date.now()) {
  const buffer = Buffer.from(generated?.buffer || [])
  if (!buffer.length || buffer.length > 8 * 1024 * 1024) {
    throw Object.assign(
      new Error('Cloudflare image result cannot be durably recovered because it is empty or exceeds 8 MiB.'),
      { code: 'cloudflare_result_recovery_unavailable', status: 503 },
    )
  }
  return updateCloudflareImageRequest(payload, claim, 'provider_succeeded_pending_persistence', {
    ...details,
    recoveredResult: {
      base64: buffer.toString('base64'),
      mimeType: String(generated.mimeType || 'image/jpeg'),
      filename: String(generated.filename || ''),
      width: Number(generated.width || 0),
      height: Number(generated.height || 0),
      model: String(generated.model || CLOUDFLARE_FLUX_KLEIN_4B_MODEL),
      estimatedNeurons: Number(generated.estimatedNeurons || 0),
    },
  }, now)
}

export function recoverCloudflareImageResult(claim) {
  const recovered = requestState(claim?.record)?.recoveredResult
  if (!recovered?.base64) return null
  return {
    buffer: Buffer.from(String(recovered.base64), 'base64'),
    mimeType: String(recovered.mimeType || 'image/jpeg'),
    filename: String(recovered.filename || ''),
    width: Number(recovered.width || 0),
    height: Number(recovered.height || 0),
    model: String(recovered.model || CLOUDFLARE_FLUX_KLEIN_4B_MODEL),
    estimatedNeurons: Number(recovered.estimatedNeurons || 0),
  }
}

export function primaryThumbnailRecoveryR2Key(requestHash, candidateIndex = 0) {
  const normalizedHash = String(requestHash || '').trim().toLowerCase()
  if (!/^[a-f0-9]{64}$/.test(normalizedHash)) return ''
  const idx = Number.isInteger(candidateIndex) && candidateIndex >= 0 ? candidateIndex : 0
  return `aheadterra/media/recovery/primary-thumbnail/${normalizedHash}/candidate-${idx}.json`
}

export async function persistCloudflareImageResultWithR2Backup(
  payload,
  claim,
  generated,
  details = {},
  { putRecoveryObject = null, now = Date.now() } = {},
) {
  try {
    return await persistCloudflareImageResult(payload, claim, generated, details, now)
  } catch (mongoError) {
    const buffer = Buffer.from(generated?.buffer || [])
    const state = requestState(claim?.record)
    const candidateIndex = Number.isInteger(details?.candidateIndex) ? details.candidateIndex : 0
    const recoveryR2Key = primaryThumbnailRecoveryR2Key(state?.requestHash, candidateIndex)
    if (!buffer.length || buffer.length > 8 * 1024 * 1024 || !recoveryR2Key || typeof putRecoveryObject !== 'function') {
      throw mongoError
    }
    const envelope = {
      base64: buffer.toString('base64'),
      mimeType: String(generated.mimeType || 'image/jpeg'),
      filename: String(generated.filename || ''),
      width: Number(generated.width || 0),
      height: Number(generated.height || 0),
      model: String(generated.model || CLOUDFLARE_FLUX_KLEIN_4B_MODEL),
      estimatedNeurons: Number(generated.estimatedNeurons || 0),
      candidateIndex,
      savedAt: new Date(now).toISOString(),
    }
    await putRecoveryObject(recoveryR2Key, envelope)
    await updateCloudflareImageRequest(payload, claim, 'provider_succeeded_pending_persistence', {
      ...details,
      recoveryR2Key,
      recoveredResult: null,
    }, now).catch(() => null)
    throw Object.assign(
      new Error('Cloudflare returned the thumbnail image, but saving to MongoDB failed. The image was saved durably to R2 for retry without calling Cloudflare again.'),
      {
        code: 'cloudflare_persistence_failed_recovered_to_r2',
        status: 503,
        recoveryR2Key,
        cause: mongoError,
      },
    )
  }
}

export async function recoverCloudflareImageFromR2(claim, candidateIndex = 0, { getRecoveryObject = null } = {}) {
  if (typeof getRecoveryObject !== 'function') return null
  const state = requestState(claim?.record)
  const recoveryR2Key = String(state?.recoveryR2Key || '').trim()
    || primaryThumbnailRecoveryR2Key(state?.requestHash, candidateIndex)
  if (!recoveryR2Key) return null
  const recovered = await getRecoveryObject(recoveryR2Key).catch(() => null)
  if (!recovered?.base64) return null
  return {
    buffer: Buffer.from(String(recovered.base64), 'base64'),
    mimeType: String(recovered.mimeType || 'image/jpeg'),
    filename: String(recovered.filename || ''),
    width: Number(recovered.width || 0),
    height: Number(recovered.height || 0),
    model: String(recovered.model || CLOUDFLARE_FLUX_KLEIN_4B_MODEL),
    estimatedNeurons: Number(recovered.estimatedNeurons || 0),
  }
}

export async function completeCloudflareImageRequest(payload, claim, now = Date.now()) {
  await updateCloudflareImageRequest(payload, claim, 'completed', {}, now)
  await releaseCloudflareActiveClaim(payload, claim)
  return claim
}

export async function releaseCloudflareImageRequest(payload, claim) {
  if (!claim?.record?.id) return false
  await deleteCloudflareLock(payload, claim.record)
  await releaseCloudflareActiveClaim(payload, claim)
  return true
}

async function releaseCloudflareActiveClaim(payload, claim) {
  if (!claim?.activeLockKey) return false
  const activeRecord = await findCloudflareLock(payload, claim.activeLockKey)
  if (!activeRecord) return false
  const activeState = requestState(activeRecord)
  const requestHash = String(requestState(claim.record).requestHash || '')
  if (activeState.requestHash !== requestHash) return false
  return deleteCloudflareLock(payload, activeRecord)
}

function lockTimestampMs(record, parsedState) {
  const candidates = [
    parsedState?.updatedAt,
    parsedState?.submittedAt,
    parsedState?.claimedAt,
    record?.updatedAt,
    record?.createdAt,
  ]
  for (const value of candidates) {
    const ms = new Date(value || '').getTime()
    if (Number.isFinite(ms)) return ms
  }
  return NaN
}

async function deleteVerifiedLockRecord(payload, record) {
  if (!record) return false
  const collection = payload?.db?.collections?.['media-reconciliation-locks']?.collection
  if (typeof collection?.deleteOne === 'function') {
    const res = await collection.deleteOne({
      lockKey: record.lockKey,
      payloadJson: record.payloadJson,
    })
    return Number(res?.deletedCount || 0) === 1
  }
  if (!record.id) return false
  await payload.delete({
    collection: 'media-reconciliation-locks',
    id: record.id,
    overrideAccess: true,
  })
  return true
}

export function primaryThumbnailActiveLockIdentity(jobId) {
  const normalizedJobId = String(jobId || '').trim()
  const entityType = 'primary-thumbnail-batch'
  const activeEntityId = 'all'
  return {
    jobId: normalizedJobId,
    entityType,
    activeEntityId,
    activeOwnerId: `cloudflare-active:${normalizedJobId}:${entityType}:${activeEntityId}`,
    requestOwnerId: `cloudflare:${normalizedJobId}:${entityType}:${activeEntityId}`,
    activeLockKey: `cf-ai-active:${cloudflareImageRequestHash({
      jobId: normalizedJobId,
      entityType,
      entityId: activeEntityId,
    })}`,
  }
}

export async function inspectPrimaryThumbnailLock(
  payload,
  { jobId, now = Date.now(), minStaleAgeMs = STALE_THUMBNAIL_LOCK_MIN_AGE_MS } = {},
) {
  const identity = primaryThumbnailActiveLockIdentity(jobId)
  if (!identity.jobId) {
    return {
      hasActiveLock: false,
      eligible: false,
      reason: 'invalid_job_id',
      message: 'A valid video job ID is required.',
      activeLockKey: '',
      requestLockKey: '',
      requestState: '',
      ageMs: null,
      minStaleAgeMs,
      hasRecoveredResult: false,
      _activeRecord: null,
      _requestRecord: null,
    }
  }
  const activeRecord = await findCloudflareLock(payload, identity.activeLockKey)
  if (!activeRecord) {
    return {
      hasActiveLock: false,
      eligible: false,
      reason: 'no_active_lock',
      message: 'No active primary thumbnail lock exists for this job.',
      activeLockKey: identity.activeLockKey,
      requestLockKey: '',
      requestState: '',
      ageMs: null,
      minStaleAgeMs,
      hasRecoveredResult: false,
      _activeRecord: null,
      _requestRecord: null,
    }
  }
  if (String(activeRecord.ownerId || '') !== identity.activeOwnerId) {
    return {
      hasActiveLock: true,
      eligible: false,
      reason: 'lock_owner_mismatch',
      message: 'The active lock owner does not match this job primary-thumbnail workflow and cannot be cleared.',
      activeLockKey: identity.activeLockKey,
      requestLockKey: '',
      requestState: '',
      ageMs: null,
      minStaleAgeMs,
      hasRecoveredResult: false,
      _activeRecord: activeRecord,
      _requestRecord: null,
    }
  }
  const activeState = requestState(activeRecord)
  const requestLockKey = String(activeState.requestLockKey || '')
  const requestRecord = requestLockKey ? await findCloudflareLock(payload, requestLockKey) : null
  const reqState = requestRecord ? requestState(requestRecord) : {}
  const stateName = String(reqState.state || '')
  const hasRecoveredResult = Boolean(reqState?.recoveredResult?.base64)
  const refTimestampMs = Math.max(
    Number.isFinite(lockTimestampMs(activeRecord, activeState)) ? lockTimestampMs(activeRecord, activeState) : -Infinity,
    Number.isFinite(lockTimestampMs(requestRecord, reqState)) ? lockTimestampMs(requestRecord, reqState) : -Infinity,
  )
  const ageMs = Number.isFinite(refTimestampMs) && refTimestampMs > 0 ? Math.max(0, now - refTimestampMs) : NaN
  const base = {
    hasActiveLock: true,
    activeLockKey: identity.activeLockKey,
    requestLockKey,
    requestState: stateName,
    ageMs: Number.isFinite(ageMs) ? ageMs : null,
    minStaleAgeMs,
    hasRecoveredResult,
    _activeRecord: activeRecord,
    _requestRecord: requestRecord,
  }

  if (requestRecord && String(requestRecord.ownerId || '') !== identity.requestOwnerId) {
    return {
      ...base,
      eligible: false,
      reason: 'lock_owner_mismatch',
      message: 'The referenced request lock owner does not match this job primary-thumbnail workflow and cannot be cleared.',
    }
  }
  if (hasRecoveredResult) {
    return {
      ...base,
      eligible: false,
      reason: 'result_present_reconciliation_required',
      message: 'This request already has a recovered image result and must be reconciled instead of clearing the lock.',
    }
  }
  if (['provider_succeeded_pending_persistence', 'media_persisted_pending_job_update'].includes(stateName)) {
    return {
      ...base,
      eligible: false,
      reason: 'reconciliation_required',
      message: 'The Cloudflare request may have succeeded and is awaiting reconciliation. Do not clear this lock.',
    }
  }
  if (requestRecord && stateName === 'completed') {
    return {
      ...base,
      eligible: true,
      reason: 'completed_active_lock_orphan',
      message: 'The earlier thumbnail request completed, but its active lock remained. It can be safely released.',
    }
  }
  if (!requestRecord) {
    return {
      ...base,
      eligible: false,
      reason: 'outcome_unknown',
      message: 'The referenced request record is missing, so the provider outcome is unknown. The lock is kept for safe reconciliation.',
    }
  }
  if (stateName === 'claimed_not_submitted') {
    if (!Number.isFinite(ageMs) || ageMs < minStaleAgeMs) {
      return {
        ...base,
        eligible: false,
        reason: 'lock_not_stale_yet',
        message: 'The unsubmitted thumbnail claim is still recent and cannot be cleared yet.',
      }
    }
    return {
      ...base,
      eligible: true,
      reason: 'stale_unsubmitted_claim',
      message: 'The claim was never submitted to Cloudflare and has expired. It can be safely released.',
    }
  }
  if (stateName === 'provider_failed_definitive' || reqState?.definitiveFailure === true) {
    return {
      ...base,
      eligible: true,
      reason: 'definitive_provider_failure',
      message: 'The earlier thumbnail request recorded a definitive provider failure. It can be safely released.',
    }
  }
  if (stateName === 'provider_submission_pending') {
    return {
      ...base,
      eligible: false,
      reason: 'outcome_unknown',
      message: 'The Cloudflare request outcome is unknown (provider_submission_pending with no recovered result or definitive failure). Lock age alone does not prove failure; reconciliation is required.',
    }
  }
  return {
    ...base,
    eligible: false,
    reason: 'unsupported_lock_state',
    message: `The lock state "${stateName || 'unknown'}" cannot be cleared automatically.`,
  }
}

export function publicLockRecoverySummary(inspection) {
  if (!inspection) return null
  return {
    hasActiveLock: Boolean(inspection.hasActiveLock),
    eligible: Boolean(inspection.eligible),
    reason: String(inspection.reason || ''),
    message: String(inspection.message || ''),
    activeLockKey: String(inspection.activeLockKey || ''),
    requestLockKey: String(inspection.requestLockKey || ''),
    requestState: String(inspection.requestState || ''),
    ageMs: Number.isFinite(inspection.ageMs) ? inspection.ageMs : null,
    minStaleAgeMs: Number(inspection.minStaleAgeMs || STALE_THUMBNAIL_LOCK_MIN_AGE_MS),
    hasRecoveredResult: Boolean(inspection.hasRecoveredResult),
  }
}

export async function releaseStalePrimaryThumbnailLock(
  payload,
  { jobId, now = Date.now(), minStaleAgeMs = STALE_THUMBNAIL_LOCK_MIN_AGE_MS } = {},
) {
  const inspection = await inspectPrimaryThumbnailLock(payload, { jobId, now, minStaleAgeMs })
  if (!inspection.eligible) {
    throw Object.assign(
      new Error(inspection.message || 'This primary thumbnail lock cannot be cleared safely.'),
      {
        code: inspection.reason || 'stale_thumbnail_lock_not_eligible',
        status: 409,
        lockRecovery: publicLockRecoverySummary(inspection),
      },
    )
  }
  const activeDeleted = await deleteVerifiedLockRecord(payload, inspection._activeRecord)
  if (!activeDeleted) {
    throw Object.assign(
      new Error('The active thumbnail lock changed while attempting recovery. Refresh and try again.'),
      { code: 'stale_thumbnail_lock_conflict', status: 409 },
    )
  }
  let requestDeleted = false
  if (
    inspection._requestRecord
    && inspection.reason !== 'completed_active_lock_orphan'
    && !inspection.hasRecoveredResult
    && (inspection.reason === 'stale_unsubmitted_claim' || inspection.reason === 'definitive_provider_failure')
  ) {
    requestDeleted = await deleteVerifiedLockRecord(payload, inspection._requestRecord)
  }
  return {
    released: true,
    reason: inspection.reason,
    activeLockKey: inspection.activeLockKey,
    requestLockKey: inspection.requestLockKey,
    activeDeleted,
    requestDeleted,
  }
}

export async function cleanupExpiredCloudflareImageSlots(payload, now = Date.now()) {
  const model = payload?.db?.collections?.['media-reconciliation-locks']
  const cutoff = new Date(now)
  if (typeof model?.deleteMany === 'function') {
    const res = await model.deleteMany({
      lockKey: { $regex: '^cf-ai-img-slot:' },
      expiresAt: { $lte: cutoff },
    }).catch(() => null)
    return Number(res?.deletedCount || 0)
  }
  return 0
}

export async function reserveCloudflareImageSlot(
  payload,
  videoFormat,
  env = process.env,
  now = Date.now(),
  requestedWidth,
  requestedHeight,
) {
  const neuronsPerImage = Math.ceil(estimateFluxKlein4bNeurons(videoFormat, requestedWidth, requestedHeight))
  const dailyLimit = cloudflareDailyNeuronLimit(env)
  const maxSlots = Math.floor(dailyLimit / neuronsPerImage)
  if (maxSlots < 1) {
    throw Object.assign(new Error('Cloudflare daily Free-tier Neuron cap is too low for image generation.'), {
      code: 'cloudflare_daily_quota_exceeded',
      status: 429,
    })
  }
  await cleanupExpiredCloudflareImageSlots(payload, now)
  const day = utcDayKey(now)
  const expiresAt = new Date(Date.UTC(
    new Date(now).getUTCFullYear(),
    new Date(now).getUTCMonth(),
    new Date(now).getUTCDate() + 1,
    0, 5, 0,
  )).toISOString()

  for (let slot = 0; slot < maxSlots; slot += 1) {
    const lockKey = `cf-ai-img-slot:${day}:${slot}`
    try {
      const created = await payload.create({
        collection: 'media-reconciliation-locks',
        overrideAccess: true,
        data: {
          lockKey,
          ownerId: 'cloudflare-workers-ai',
          expiresAt,
        },
      })
      let released = false
      return {
        slot,
        neuronsReserved: neuronsPerImage,
        dailyLimit,
        async release() {
          if (released || !created?.id) return
          released = true
          await payload.delete({
            collection: 'media-reconciliation-locks',
            id: created.id,
            overrideAccess: true,
          }).catch(() => {})
        },
      }
    } catch (error) {
      const msg = String(error?.message || '')
      const isDuplicateLockKey = error?.code === 11000
        || /duplicate key|E11000|unique/i.test(msg)
        || (error?.name === 'ValidationError' && /lockKey/i.test(msg))
        || (Array.isArray(error?.data?.errors) && error.data.errors.some((e) => e?.path === 'lockKey'))
      if (isDuplicateLockKey) continue
      throw error
    }
  }

  throw Object.assign(
    new Error(`Cloudflare Free-tier daily image quota (${dailyLimit} Neurons) reached. Wait until 00:00 UTC; paid billing is never used.`),
    { code: 'cloudflare_daily_quota_exceeded', status: 429 },
  )
}

export function cloudflareImageReadiness(env = process.env) {
  const primaryCandidateNeurons = estimateFluxKlein4bNeurons('long', 1280, 720)
  return {
    enabled: isCloudflareSceneImagesEnabled(env),
    accountConfigured: Boolean(cloudflareAccountId(env)),
    tokenConfigured: Boolean(String(env.CLOUDFLARE_AI_API_TOKEN || env.CLOUDFLARE_API_TOKEN || '').trim()),
    model: CLOUDFLARE_FLUX_KLEIN_4B_MODEL,
    dailyNeuronCap: cloudflareDailyNeuronLimit(env),
    primaryCandidateNeurons,
    primaryThreeCandidateNeurons: primaryCandidateNeurons * 3,
  }
}

export async function generateCloudflareSceneImage({
  prompt,
  videoFormat = 'short',
  width: requestedWidth,
  height: requestedHeight,
  env = process.env,
  fetchImpl = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}) {
  if (!isCloudflareSceneImagesEnabled(env)) {
    throw Object.assign(new Error('Cloudflare automatic scene image generation is disabled by server configuration.'), {
      code: 'cloudflare_images_disabled',
      status: 503,
    })
  }
  const accountId = cloudflareAccountId(env)
  const apiToken = String(env.CLOUDFLARE_AI_API_TOKEN || env.CLOUDFLARE_API_TOKEN || '').trim()
  if (!accountId || !apiToken) {
    throw Object.assign(new Error('Cloudflare Workers AI credentials are not configured.'), {
      code: 'cloudflare_ai_not_configured',
      status: 503,
    })
  }
  const dimensions = cloudflareImageDimensions(videoFormat)
  const width = Number(requestedWidth) || dimensions.width
  const height = Number(requestedHeight) || dimensions.height
  const cleanPrompt = String(prompt || '').trim().slice(0, 500)
  if (!cleanPrompt) {
    throw Object.assign(new Error('A visual prompt is required for scene image generation.'), {
      code: 'invalid_visual_prompt',
      status: 400,
    })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  const form = new FormData()
  form.append('prompt', cleanPrompt)
  form.append('width', String(width))
  form.append('height', String(height))
  let response
  try {
    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${CLOUDFLARE_FLUX_KLEIN_4B_MODEL}`
    const providerRequest = new Request(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiToken}` },
      body: form,
      signal: controller.signal,
    })
    response = await fetchImpl(providerRequest)
  } catch (error) {
    throw Object.assign(new Error('Cloudflare Workers AI image request failed.'), {
      code: error?.name === 'AbortError' ? 'cloudflare_ai_timeout' : 'cloudflare_ai_network_error',
      status: 502,
    })
  } finally {
    clearTimeout(timer)
  }

  if (!response.ok) {
    const status = response.status === 429 ? 429 : 502
    const responseText = await response.text().catch(() => '')
    let errBody = null
    try {
      errBody = responseText ? JSON.parse(responseText) : null
    } catch {
      errBody = null
    }
    const firstErr = Array.isArray(errBody?.errors) ? errBody.errors[0] : null
    const cfCode = firstErr?.code !== undefined ? ` [${firstErr.code}]` : ''
    const providerMessage = Array.isArray(errBody?.errors)
      ? errBody.errors
        .slice(0, 3)
        .map((item) => String(item?.message || '').trim())
        .filter(Boolean)
        .join('; ')
      : String(errBody?.message || responseText || '').trim()
    const cfMsg = providerMessage
      ? `: ${providerMessage
        .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
        .replace(/((?:api[_-]?token|access[_-]?token|authorization)\s*[:=]\s*)["']?[^"'\s,}]+/gi, '$1[redacted]')
        .slice(0, 360)}`
      : ''
    throw Object.assign(new Error(`Cloudflare Workers AI returned HTTP ${response.status}${cfCode}${cfMsg}`), {
      code: response.status === 429 ? 'cloudflare_daily_quota_exceeded' : 'cloudflare_ai_failed',
      status,
      cloudflareStatus: response.status,
      cloudflareCode: firstErr?.code ?? null,
    })
  }

  const contentType = String(response.headers?.get?.('content-type') || '').toLowerCase()
  let buffer
  let mimeType = 'image/png'
  if (contentType.includes('application/json')) {
    const json = await response.json().catch(() => null)
    const b64 = json?.result?.image || json?.image || ''
    buffer = Buffer.from(String(b64), 'base64')
    if (buffer[0] === 0xff && buffer[1] === 0xd8) mimeType = 'image/jpeg'
  } else {
    buffer = Buffer.from(await response.arrayBuffer())
    if (contentType.includes('image/jpeg')) mimeType = 'image/jpeg'
    else if (contentType.includes('image/webp')) mimeType = 'image/webp'
  }

  const ext = mimeType === 'image/jpeg' ? 'jpg' : mimeType === 'image/webp' ? 'webp' : 'png'
  const filename = `scene-${Date.now()}.${ext}`
  await validateIncomingMedia({ filename, mimeType, buffer, size: buffer.length })

  return {
    buffer,
    mimeType,
    filename,
    width,
    height,
    model: CLOUDFLARE_FLUX_KLEIN_4B_MODEL,
    estimatedNeurons: estimateFluxKlein4bNeurons(videoFormat, width, height),
  }
}
