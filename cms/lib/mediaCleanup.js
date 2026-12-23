import { randomUUID } from 'node:crypto'
import { DeleteObjectCommand, HeadObjectCommand, ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3'

export const APPROVED_MEDIA_PREFIXES = ['aheadterra/media/public/', 'aheadterra/media/private/']

export function isApprovedMediaKey(storageKey) {
  if (typeof storageKey !== 'string' || storageKey.includes('\\') || storageKey.includes('//')) return false
  return APPROVED_MEDIA_PREFIXES.some((prefix) => storageKey.startsWith(prefix))
}

export function canDeleteMediaObject({ storageKey, validKeys }) {
  if (typeof storageKey !== 'string' || !validKeys?.has) return false
  if (validKeys.has(storageKey)) return false
  return isApprovedMediaKey(storageKey)
}

function joinStorageKey(...parts) {
  return parts.filter((part) => typeof part === 'string' && part.length > 0)
    .join('/')
    .replace(/\/+/g, '/')
}

export async function beginMediaUploadReceipt({ payload, req, data = undefined, collectionSlug }) {
  if (!payload || !req?.file) return null
  const uploadedById = String(req?.user?.id || data?.uploadedById || '').trim()
  const uploadedByEmail = String(req?.user?.email || data?.uploadedByEmail || '').trim()
  if (!uploadedById || !uploadedByEmail) {
    throw Object.assign(
      new Error('Authenticated uploader identity is required for media upload receipt.'),
      { code: 'uploader_identity_required', status: 403 },
    )
  }
  const uploadId = randomUUID()
  req.context = req.context || {}
  req.context.mediaUploadId = uploadId
  const collectionPrefix = collectionSlug === 'public-media'
    ? 'aheadterra/media/public'
    : 'aheadterra/media/private'
  const safeName = String(req.file.name || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_')
  req.context.pendingMediaKey = joinStorageKey(collectionPrefix, safeName)

  await payload.create({
    collection: 'media-upload-receipts',
    data: {
      uploadId,
      collectionSlug,
      status: 'pending',
      storageKeys: [req.context.pendingMediaKey].filter((key) => isApprovedMediaKey(key)),
      uploadedById,
      uploadedByEmail,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    },
    depth: 0,
    overrideAccess: true,
  })

  return uploadId
}

export function getExpectedMediaUploadKeys({ collectionSlug, data }) {
  if (!data || typeof data.filename !== 'string') return []

  const collectionPrefix = collectionSlug === 'public-media'
    ? 'aheadterra/media/public'
    : 'aheadterra/media/private'
  const objectKey = typeof data._objectKey === 'string' && data._objectKey
    ? data._objectKey
    : null
  const semanticPrefix = typeof data.prefix === 'string' && data.prefix
    ? (data.prefix.startsWith('aheadterra/media/') ? data.prefix : joinStorageKey(collectionPrefix, data.prefix))
    : collectionPrefix
  const folder = objectKey ? joinStorageKey(semanticPrefix, objectKey) : semanticPrefix

  const storageKeys = new Set([joinStorageKey(folder, data.filename)])
  for (const size of Object.values(data.sizes || {})) {
    if (typeof size?.filename === 'string') storageKeys.add(joinStorageKey(folder, size.filename))
  }
  return [...storageKeys].filter((key) => isApprovedMediaKey(key))
}

export async function recordExpectedMediaUploadKeys({ payload, req, collectionSlug, data }) {
  const uploadId = req?.context?.mediaUploadId
  if (!uploadId || !payload) return

  const storageKeys = getExpectedMediaUploadKeys({ collectionSlug, data })
  if (storageKeys.length === 0) return

  const receipt = await payload.find({
    collection: 'media-upload-receipts',
    where: { uploadId: { equals: uploadId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (!receipt.docs[0]) return

  await payload.update({
    collection: 'media-upload-receipts',
    id: receipt.docs[0].id,
    data: { storageKeys },
    depth: 0,
    overrideAccess: true,
    req,
  })
}

export async function recordMediaUploadKeys({ payload, req, collectionSlug, doc }) {
  const uploadId = req?.context?.mediaUploadId
  if (!uploadId || !payload || !doc?.filename) return

  const collectionPrefix = collectionSlug === 'public-media'
    ? 'aheadterra/media/public'
    : 'aheadterra/media/private'
  const docPrefix = typeof doc.prefix === 'string' && doc.prefix
    ? (doc.prefix.startsWith('aheadterra/media/') ? doc.prefix : joinStorageKey(collectionPrefix, doc.prefix))
    : collectionPrefix
  const folder = typeof doc._objectKey === 'string' && doc._objectKey
    ? joinStorageKey(docPrefix, doc._objectKey)
    : docPrefix

  const storageKeys = new Set([joinStorageKey(folder, doc.filename)])
  for (const size of Object.values(doc.sizes || {})) {
    if (typeof size?.filename === 'string') storageKeys.add(joinStorageKey(folder, size.filename))
  }

  const receipt = await payload.find({
    collection: 'media-upload-receipts',
    where: { uploadId: { equals: uploadId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (receipt.docs[0]) {
    await payload.update({
      collection: 'media-upload-receipts',
      id: receipt.docs[0].id,
      data: { storageKeys: [...storageKeys] },
      depth: 0,
      overrideAccess: true,
      req,
    })
  }
}

export async function verifyMediaUploadStorage({ r2Client, bucket, storageKeys }) {
  if (!r2Client || !bucket || !Array.isArray(storageKeys) || storageKeys.length === 0) return false
  for (const key of storageKeys) {
    if (!isApprovedMediaKey(key)) continue
    try {
      await r2Client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
    } catch (_error) {
      return false
    }
  }
  return true
}

export async function confirmMediaUploadReceipt({ payload, req, doc }) {
  const uploadId = req?.context?.mediaUploadId
  if (!uploadId || !payload) return

  const receipt = await payload.find({
    collection: 'media-upload-receipts',
    where: { uploadId: { equals: uploadId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  if (!receipt.docs[0]) return

  const bucket = process.env.R2_BUCKET
  const endpoint = process.env.R2_ENDPOINT
  const accessKeyId = process.env.R2_ACCESS_KEY_ID
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
  if (bucket && endpoint && accessKeyId && secretAccessKey) {
    const r2Client = new S3Client({
      region: process.env.R2_REGION || 'auto',
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    })
    const verified = await verifyMediaUploadStorage({
      r2Client,
      bucket,
      storageKeys: receipt.docs[0].storageKeys,
    })
    if (!verified) {
      await payload.update({
        collection: 'media-upload-receipts',
        id: receipt.docs[0].id,
        data: { status: 'failed' },
        depth: 0,
        overrideAccess: true,
        req,
      })
      throw new Error('Uploaded media could not be verified in R2.')
    }
  }

  await payload.update({
    collection: 'media-upload-receipts',
    id: receipt.docs[0].id,
    data: {
      status: 'confirmed',
      documentId: String(doc?.id || ''),
      confirmedAt: new Date().toISOString(),
    },
    depth: 0,
    overrideAccess: true,
    req,
  })
}

export function getValidMediaKeys(docsByCollection) {
  const validKeys = new Set()
  for (const [collectionSlug, docs] of Object.entries(docsByCollection)) {
    const collectionPrefix = collectionSlug === 'public-media'
      ? 'aheadterra/media/public'
      : 'aheadterra/media/private'
    for (const doc of docs || []) {
      if (typeof doc.filename !== 'string') continue
      const docPrefix = typeof doc.prefix === 'string' && doc.prefix
        ? (doc.prefix.startsWith('aheadterra/media/') ? doc.prefix : joinStorageKey(collectionPrefix, doc.prefix))
        : collectionPrefix
      const folder = typeof doc._objectKey === 'string' && doc._objectKey
        ? joinStorageKey(docPrefix, doc._objectKey)
        : docPrefix
      validKeys.add(joinStorageKey(folder, doc.filename))
      for (const size of Object.values(doc.sizes || {})) {
        if (typeof size?.filename === 'string') validKeys.add(joinStorageKey(folder, size.filename))
      }
    }
  }
  return validKeys
}

async function listApprovedR2Objects({ r2Client, bucket }) {
  const objects = new Set()
  for (const prefix of APPROVED_MEDIA_PREFIXES) {
    let continuationToken
    do {
      const response = await r2Client.send(new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      }))
      for (const item of response.Contents || []) {
        if (typeof item.Key === 'string' && isApprovedMediaKey(item.Key)) objects.add(item.Key)
      }
      continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined
    } while (continuationToken)
  }
  return objects
}

export async function reconcileOrphanMedia({ payload, r2Client, bucket, dryRun = true, now = new Date() }) {
  if (!payload || !r2Client || !bucket) throw new Error('Payload, R2 client and bucket are required.')

  let lease = null
  if (!dryRun) {
    lease = await acquireReconciliationLock({ payload, now })
    if (!lease) return { dryRun, lockDenied: true, validKeys: 0, orphanCandidates: [], abandonedPendingKeys: [], deleted: 0 }
  }

  try {
    const loadState = async () => {
      const docsByCollection = {}
      for (const collectionSlug of ['public-media', 'private-media']) {
        const result = await payload.find({ collection: collectionSlug, depth: 0, limit: 0, pagination: false, overrideAccess: true })
        docsByCollection[collectionSlug] = result.docs || []
      }
      const validKeys = getValidMediaKeys(docsByCollection)
      const receiptsResult = await payload.find({
        collection: 'media-upload-receipts',
        where: { status: { in: ['pending', 'failed'] } },
        depth: 0,
        limit: 0,
        pagination: false,
        overrideAccess: true,
      })
      const receipts = receiptsResult.docs || []
      return { validKeys, receipts }
    }

    let state = await loadState()
    const r2Keys = await listApprovedR2Objects({ r2Client, bucket })
    const activePendingKeys = getActivePendingUploadKeys(state.receipts, now)

    const abandonedKeys = new Set()
    for (const receipt of state.receipts) {
      const expiresAt = receipt.expiresAt ? new Date(receipt.expiresAt) : null
      const isFailed = receipt.status === 'failed'
      const isExpiredPending = receipt.status === 'pending' && expiresAt && expiresAt <= now
      if (!isFailed && !isExpiredPending) continue
      for (const storageKey of Array.isArray(receipt.storageKeys) ? receipt.storageKeys : []) {
        if (!activePendingKeys.has(storageKey) && canDeleteMediaObject({ storageKey, validKeys: state.validKeys })) {
          abandonedKeys.add(storageKey)
        }
      }
    }

    const orphanCandidates = [...r2Keys]
      .filter((key) => !state.validKeys.has(key) && !activePendingKeys.has(key))
      .sort()

    let deleted = 0
    if (!dryRun) {
      for (const storageKey of [...abandonedKeys].sort()) {
        if (!r2Keys.has(storageKey)) continue

        const renewed = await renewReconciliationLock({ payload, ownerId: lease.ownerId, now: new Date() })
        if (!renewed) throw new Error('Reconciliation lock expired during execution.')

        state = await loadState()
        const activeNow = getActivePendingUploadKeys(state.receipts, new Date())
        if (activeNow.has(storageKey) || !canDeleteMediaObject({ storageKey, validKeys: state.validKeys })) continue

        await r2Client.send(new DeleteObjectCommand({ Bucket: bucket, Key: storageKey }))
        deleted += 1
      }
    }

    return {
      dryRun,
      validKeys: state.validKeys.size,
      orphanCandidates,
      abandonedPendingKeys: [...abandonedKeys].sort(),
      deleted,
    }
  } finally {
    if (lease) await releaseReconciliationLock({ payload, ownerId: lease.ownerId })
  }
}

export function getFailedUploadCandidateKeys({ receipt, pendingKey, validKeys }) {
  // Cleanup must remain bound to the exact keys recorded for this upload.
  // The pending key is only a pre-upload sentinel and is never a verified upload key.
  const candidates = new Set(Array.isArray(receipt?.storageKeys) ? receipt.storageKeys : [])
  if (candidates.size === 0 && typeof pendingKey === 'string') candidates.add(pendingKey)
  return [...candidates].filter((storageKey) => canDeleteMediaObject({ storageKey, validKeys }))
}

export async function failMediaUploadReceipt({ payload, req }) {
  const uploadId = req?.context?.mediaUploadId
  if (!uploadId || !payload) return

  const receiptResult = await payload.find({
    collection: 'media-upload-receipts',
    where: { uploadId: { equals: uploadId } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const receipt = receiptResult.docs[0]
  if (!receipt) return

  await payload.update({
    collection: 'media-upload-receipts',
    id: receipt.id,
    data: { status: 'failed' },
    depth: 0,
    overrideAccess: true,
    req,
  }).catch(() => undefined)

  const bucket = process.env.R2_BUCKET
  if (!bucket || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY) return

  const docsByCollection = {}
  for (const collectionSlug of ['public-media', 'private-media']) {
    const result = await payload.find({ collection: collectionSlug, depth: 0, limit: 0, pagination: false, overrideAccess: true })
    docsByCollection[collectionSlug] = result.docs || []
  }
  const validKeys = getValidMediaKeys(docsByCollection)

  const candidateKeys = getFailedUploadCandidateKeys({
    receipt,
    pendingKey: req.context?.pendingMediaKey,
    validKeys,
  })
  const client = new S3Client({
    region: process.env.R2_REGION || 'auto',
    endpoint: process.env.R2_ENDPOINT,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
  })

  for (const storageKey of candidateKeys) {
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: storageKey })).catch((error) => {
      payload.logger?.error({ err: error, msg: 'Failed to clean abandoned media object' })
    })
  }
}

const RECONCILIATION_LOCK_KEY = 'media-r2-reconciliation'
const RECONCILIATION_LOCK_MS = 5 * 60 * 1000

export async function acquireReconciliationLock({ payload, leaseMs = RECONCILIATION_LOCK_MS, now = new Date() }) {
  if (!payload) throw new Error('Payload is required for reconciliation locking.')
  const model = payload.db?.collections?.['media-reconciliation-locks']
  if (!model) throw new Error('Reconciliation lock collection is unavailable.')

  const ownerId = randomUUID()
  const expiresAt = new Date(now.getTime() + leaseMs)

  try {
    await payload.create({
      collection: 'media-reconciliation-locks',
      data: { lockKey: RECONCILIATION_LOCK_KEY, ownerId, expiresAt: expiresAt.toISOString() },
      depth: 0,
      overrideAccess: true,
    })
    return { ownerId, expiresAt }
  } catch (_error) {
    const recovered = await model.findOneAndUpdate(
      { lockKey: RECONCILIATION_LOCK_KEY, expiresAt: { $lte: now } },
      { $set: { ownerId, expiresAt } },
      { new: true },
    )
    if (recovered) return { ownerId, expiresAt }
    return null
  }
}

export async function renewReconciliationLock({ payload, ownerId, leaseMs = RECONCILIATION_LOCK_MS, now = new Date() }) {
  const model = payload?.db?.collections?.['media-reconciliation-locks']
  if (!model || !ownerId) return false
  const renewed = await model.findOneAndUpdate(
    { lockKey: RECONCILIATION_LOCK_KEY, ownerId },
    { $set: { expiresAt: new Date(now.getTime() + leaseMs) } },
    { new: true },
  )
  return Boolean(renewed)
}

export async function releaseReconciliationLock({ payload, ownerId }) {
  const model = payload?.db?.collections?.['media-reconciliation-locks']
  if (!model || !ownerId) return false
  const released = await model.findOneAndUpdate(
    { lockKey: RECONCILIATION_LOCK_KEY, ownerId },
    { $set: { expiresAt: new Date(0) } },
    { new: true },
  )
  return Boolean(released)
}

export function getActivePendingUploadKeys(receipts, now = new Date()) {
  const active = new Set()
  for (const receipt of receipts || []) {
    if (receipt.status !== 'pending') continue
    const expiresAt = receipt.expiresAt ? new Date(receipt.expiresAt) : null
    if (expiresAt && expiresAt <= now) continue
    for (const key of Array.isArray(receipt.storageKeys) ? receipt.storageKeys : []) {
      if (isApprovedMediaKey(key)) active.add(key)
    }
  }
  return active
}
