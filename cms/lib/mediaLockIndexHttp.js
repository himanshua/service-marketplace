import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { ObjectId } from 'mongodb'
import { authenticateAheadTerraJwt, getAheadTerraToken } from './aheadterraAuth.js'
import { ensureMediaReconciliationLockIndex } from './mediaReconciliationLockIndex.js'

const OPERATION = 'media-reconciliation-lock-index'
const COLLECTION = 'media-reconciliation-locks'
const CONFIRMATION_TEXT = 'CREATE UNIQUE lockKey_1'
const APPROVAL_TTL_MS = 5 * 60 * 1000
const EXECUTION_LEASE_MS = 10 * 60 * 1000

function safeEqual(left, right) {
  const a = Buffer.from(String(left || ''))
  const b = Buffer.from(String(right || ''))
  return a.length === b.length && timingSafeEqual(a, b)
}

function hash(value) {
  return createHash('sha256').update(String(value)).digest('hex')
}

function objectIdFor(value) {
  return new ObjectId(hash(value).slice(0, 24))
}

function sign(encoded, secret) {
  return createHmac('sha256', secret).update(encoded).digest('base64url')
}

function normalizeIndex(index) {
  const key = Object.fromEntries(
    Object.entries(index?.key || {}).sort(([left], [right]) => left.localeCompare(right)),
  )
  return {
    name: String(index?.name || ''),
    key,
    unique: index?.unique === true,
  }
}

export async function inspectMediaLockIndex(collection) {
  if (!collection || typeof collection.aggregate !== 'function' || typeof collection.indexes !== 'function') {
    throw Object.assign(new Error('MongoDB lock collection index APIs are unavailable.'), {
      code: 'media_lock_collection_unavailable',
      status: 503,
    })
  }
  const duplicateRows = await collection.aggregate([
    { $match: { lockKey: { $type: 'string' } } },
    { $group: { _id: '$lockKey', count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $count: 'count' },
  ]).toArray()
  const duplicateCount = Number(duplicateRows?.[0]?.count || 0)
  const indexes = await collection.indexes().catch((error) => {
    if (error?.codeName === 'NamespaceNotFound' || /namespace not found/i.test(String(error?.message))) return []
    throw error
  })
  const observed = indexes.map(normalizeIndex).sort((left, right) => left.name.localeCompare(right.name))
  const lockIndex = observed.find((index) => index.name === 'lockKey_1') || null
  const fingerprint = hash(JSON.stringify({
    collection: COLLECTION,
    duplicateCount,
    lockIndex,
  }))
  return {
    collection: COLLECTION,
    duplicateCount,
    lockIndex,
    indexReady: lockIndex?.unique === true,
    fingerprint,
  }
}

function sanitizedPreview(state) {
  return {
    operation: OPERATION,
    collection: state.collection,
    duplicateGroupCount: state.duplicateCount,
    index: state.lockIndex
      ? {
          name: state.lockIndex.name,
          unique: state.lockIndex.unique,
        }
      : null,
    indexReady: state.indexReady,
    canExecute: state.duplicateCount === 0,
  }
}

function createApproval(user, preview, env = process.env, now = Date.now()) {
  const secret = String(env.PAYLOAD_SECRET || '').trim()
  if (!secret) {
    throw Object.assign(new Error('Media lock index approval signing is not configured.'), {
      code: 'media_lock_approval_not_configured',
      status: 503,
    })
  }
  const payload = {
    version: 'media-lock-index-v1',
    approvalId: randomUUID(),
    operation: OPERATION,
    userId: String(user.id),
    fingerprint: preview.fingerprint,
    collection: COLLECTION,
    expiresAt: now + APPROVAL_TTL_MS,
  }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return {
    token: `${encoded}.${sign(encoded, secret)}`,
    approvalId: payload.approvalId,
    expiresAt: new Date(payload.expiresAt).toISOString(),
  }
}

function verifyApproval(token, expected, env = process.env, now = Date.now()) {
  const secret = String(env.PAYLOAD_SECRET || '').trim()
  if (!secret) return { ok: false, reason: 'media_lock_approval_not_configured', status: 503 }
  const [encoded, signature] = String(token || '').split('.')
  if (!encoded || !signature || !safeEqual(signature, sign(encoded, secret))) {
    return { ok: false, reason: 'invalid_approval_signature', status: 403 }
  }
  let payload
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
  } catch {
    return { ok: false, reason: 'invalid_approval_payload', status: 403 }
  }
  if (
    payload.version !== 'media-lock-index-v1'
    || payload.operation !== OPERATION
    || payload.collection !== COLLECTION
    || String(payload.userId || '') !== String(expected.userId || '')
  ) {
    return { ok: false, reason: 'approval_mismatch', status: 409, payload }
  }
  if (!Number.isFinite(payload.expiresAt) || payload.expiresAt <= now) {
    return { ok: false, reason: 'approval_expired', status: 409, payload }
  }
  if (String(payload.fingerprint || '') !== String(expected.fingerprint || '')) {
    return { ok: false, reason: 'approval_mismatch', status: 409, payload }
  }
  return { ok: true, payload }
}

function receiptIdFor(approvalId) {
  return objectIdFor(`receipt:${approvalId}`)
}

function globalLockId() {
  return objectIdFor(`lock:${OPERATION}`)
}

async function acquireExecutionLock(collection, ownerId, now) {
  const _id = globalLockId()
  const expiresAt = new Date(now + EXECUTION_LEASE_MS)
  try {
    await collection.insertOne({
      _id,
      lockKey: `maintenance:${OPERATION}`,
      ownerId,
      state: 'running',
      expiresAt,
      createdAt: new Date(now),
    })
    return { acquired: true, _id, ownerId }
  } catch (error) {
    if (error?.code !== 11000) throw error
  }
  const reclaimed = await collection.findOneAndUpdate(
    { _id, expiresAt: { $lte: new Date(now) } },
    {
      $set: {
        ownerId,
        state: 'running',
        expiresAt,
        startedAt: new Date(now),
      },
    },
    { returnDocument: 'after' },
  )
  if (reclaimed) return { acquired: true, _id, ownerId }
  return { acquired: false, _id, ownerId }
}

async function releaseExecutionLock(collection, lock) {
  if (!lock?.acquired) return
  await collection.deleteOne({ _id: lock._id, ownerId: lock.ownerId }).catch(() => null)
}

async function reserveReceipt(collection, approval, fingerprint, ownerId, now) {
  const receiptId = receiptIdFor(approval.approvalId)
  const existing = await collection.findOne({ _id: receiptId })
  if (existing?.state === 'completed') {
    return { consumed: true, receipt: existing, reason: 'already_completed' }
  }
  if (existing?.state === 'failed') {
    return { consumed: true, receipt: existing, reason: 'approval_consumed' }
  }
  if (existing?.state === 'running' && new Date(existing.expiresAt).getTime() > now) {
    return { consumed: true, receipt: existing, reason: 'operation_in_progress' }
  }
  if (existing) {
    const reclaimed = await collection.findOneAndUpdate(
      { _id: receiptId, state: 'running', expiresAt: { $lte: new Date(now) } },
      {
        $set: {
          ownerId,
          fingerprint,
          expiresAt: new Date(now + EXECUTION_LEASE_MS),
          resumedAt: new Date(now),
        },
      },
      { returnDocument: 'after' },
    )
    return reclaimed
      ? { consumed: false, receipt: reclaimed, reclaimed: true }
      : { consumed: true, receipt: await collection.findOne({ _id: receiptId }), reason: 'operation_in_progress' }
  }
  try {
    await collection.insertOne({
      _id: receiptId,
      lockKey: `approval-receipt:${OPERATION}:${approval.approvalId}`,
      ownerId,
      adminId: String(approval.userId),
      state: 'running',
      operation: OPERATION,
      fingerprint,
      expiresAt: new Date(now + EXECUTION_LEASE_MS),
      createdAt: new Date(now),
    })
    return {
      consumed: false,
      receipt: await collection.findOne({ _id: receiptId }),
      reclaimed: false,
    }
  } catch (error) {
    if (error?.code !== 11000) throw error
    return {
      consumed: true,
      receipt: await collection.findOne({ _id: receiptId }),
      reason: 'approval_consumed',
    }
  }
}

async function completeReceipt(collection, receiptId, update) {
  await collection.updateOne(
    { _id: receiptId, state: 'running' },
    { $set: { ...update, updatedAt: new Date() } },
  )
}

async function adminUser(request, env) {
  const result = await authenticateAheadTerraJwt({
    token: getAheadTerraToken(request.headers),
    apiUrl: env.AHEADTERRA_API_URL || 'https://service-marketplace-backend.onrender.com',
  })
  return result.ok && result.user?.role === 'useradmin' ? result.user : null
}

export async function handleMediaLockIndexRequest(
  request,
  { getPayload, env = process.env, now = Date.now() } = {},
) {
  const user = await adminUser(request, env)
  if (!user) {
    return Response.json(
      { ok: false, reason: 'useradmin_required' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  const body = await request.json().catch(() => ({}))
  const payload = await getPayload()
  const model = payload?.db?.collections?.[COLLECTION]
  const collection = model?.collection
  if (!collection) {
    return Response.json(
      { ok: false, reason: 'media_lock_storage_unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    )
  }

  try {
    const observed = await inspectMediaLockIndex(collection)
    const preview = sanitizedPreview(observed)
    if (body.action === 'preview') {
      if (observed.duplicateCount > 0) {
        return Response.json(
          { ok: false, reason: 'duplicate_lock_keys_detected', preview },
          { status: 409, headers: { 'Cache-Control': 'no-store' } },
        )
      }
      const approval = createApproval(user, observed, env, now)
      return Response.json(
        { ok: true, preview, approval },
        { headers: { 'Cache-Control': 'no-store' } },
      )
    }
    if (body.action !== 'execute') {
      return Response.json(
        { ok: false, reason: 'invalid_action' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    if (body.confirmed !== true || body.confirmationText !== CONFIRMATION_TEXT) {
      return Response.json(
        { ok: false, reason: 'execution_confirmation_required' },
        { status: 409, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    const verified = verifyApproval(body.approvalToken, {
      userId: user.id,
      fingerprint: observed.fingerprint,
    }, env, now)
    if (!verified.ok && verified.reason === 'approval_mismatch' && verified.payload) {
      const completedReceipt = await collection.findOne({ _id: receiptIdFor(verified.payload.approvalId) })
      if (completedReceipt?.state === 'completed') {
        return Response.json(
          { ok: true, reconciled: true, reason: 'already_completed', preview },
          { headers: { 'Cache-Control': 'no-store' } },
        )
      }
    }
    if (!verified.ok) {
      return Response.json(
        { ok: false, reason: verified.reason },
        { status: verified.status, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    if (observed.duplicateCount > 0) {
      return Response.json(
        { ok: false, reason: 'duplicate_lock_keys_detected', preview },
        { status: 409, headers: { 'Cache-Control': 'no-store' } },
      )
    }

    const ownerId = randomUUID()
    const lock = await acquireExecutionLock(collection, ownerId, now)
    if (!lock.acquired) {
      return Response.json(
        { ok: false, reason: 'media_lock_operation_in_progress' },
        { status: 409, headers: { 'Cache-Control': 'no-store' } },
      )
    }
    try {
      const reserved = await reserveReceipt(
        collection,
        verified.payload,
        observed.fingerprint,
        ownerId,
        now,
      )
      if (reserved.consumed) {
        if (
          reserved.reason === 'operation_in_progress'
          && observed.indexReady
        ) {
          await completeReceipt(collection, receiptIdFor(verified.payload.approvalId), {
            state: 'completed',
            created: false,
            reconciled: true,
            completedAt: new Date(now),
          })
          return Response.json(
            { ok: true, reconciled: true, reason: 'already_applied', preview },
            { headers: { 'Cache-Control': 'no-store' } },
          )
        }
        return Response.json(
          { ok: false, reason: reserved.reason },
          { status: 409, headers: { 'Cache-Control': 'no-store' } },
        )
      }

      const receiptId = reserved.receipt._id
      const immediatelyBeforeExecution = await inspectMediaLockIndex(collection)
      if (immediatelyBeforeExecution.fingerprint !== observed.fingerprint) {
        await completeReceipt(collection, receiptId, {
          state: 'failed',
          errorCode: 'preview_state_changed',
          completedAt: new Date(now),
        })
        return Response.json(
          { ok: false, reason: 'preview_state_changed' },
          { status: 409, headers: { 'Cache-Control': 'no-store' } },
        )
      }

      let result
      if (immediatelyBeforeExecution.indexReady) {
        result = { created: false, name: 'lockKey_1' }
      } else {
        result = await ensureMediaReconciliationLockIndex(collection)
      }
      const verifiedAfter = await inspectMediaLockIndex(collection)
      if (!verifiedAfter.indexReady || verifiedAfter.lockIndex?.name !== 'lockKey_1') {
        throw Object.assign(new Error('Index verification failed after migration.'), {
          code: 'media_lock_index_verification_failed',
          status: 503,
        })
      }
      await completeReceipt(collection, receiptId, {
        state: 'completed',
        created: result.created,
        completedAt: new Date(now),
      })
      return Response.json(
        {
          ok: true,
          created: result.created,
          verified: true,
          preview: sanitizedPreview(verifiedAfter),
        },
        { headers: { 'Cache-Control': 'no-store' } },
      )
    } catch (error) {
      const verification = await inspectMediaLockIndex(collection).catch(() => null)
      const receiptId = receiptIdFor(verified.payload.approvalId)
      if (verification?.indexReady) {
        await completeReceipt(collection, receiptId, {
          state: 'completed',
          reconciled: true,
          created: false,
          completedAt: new Date(now),
        })
        return Response.json(
          { ok: true, reconciled: true, verified: true, preview: sanitizedPreview(verification) },
          { headers: { 'Cache-Control': 'no-store' } },
        )
      }
      if (error?.code === 'media_lock_duplicate_records'
        || error?.code === 'media_lock_index_not_unique'
        || error?.code === 'preview_state_changed') {
        await completeReceipt(collection, receiptId, {
          state: 'failed',
          errorCode: error.code,
          completedAt: new Date(now),
        })
      }
      return Response.json(
        { ok: false, reason: error?.code || 'media_lock_migration_failed' },
        { status: error?.status || 500, headers: { 'Cache-Control': 'no-store' } },
      )
    } finally {
      await releaseExecutionLock(collection, lock)
    }
  } catch (error) {
    const safeCode = [
      'media_lock_duplicate_records',
      'media_lock_collection_unavailable',
      'media_lock_index_not_unique',
      'media_lock_index_missing_after_prepare',
      'media_lock_index_verification_failed',
    ].includes(error?.code)
      ? error.code
      : 'media_lock_migration_failed'
    return Response.json(
      { ok: false, reason: safeCode },
      { status: error?.status || 500, headers: { 'Cache-Control': 'no-store' } },
    )
  }
}
