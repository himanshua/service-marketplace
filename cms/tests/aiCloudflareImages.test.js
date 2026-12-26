import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildSceneVisualPrompt,
  claimCloudflareImageRequest,
  cloudflareImageRequestHash,
  cloudflareDailyNeuronLimit,
  cloudflareImageDimensions,
  estimateFluxKlein4bNeurons,
  completeCloudflareImageRequest,
  generateCloudflareSceneImage,
  isCloudflareSceneImagesEnabled,
  reserveCloudflareImageSlot,
  updateCloudflareImageRequest,
} from '../lib/cloudflareSceneImages.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import { ensureMediaReconciliationLockIndex } from '../lib/mediaReconciliationLockIndex.js'
import { AiVideoJobs } from '../collections/AiVideoJobs.ts'

const verifiedLockIndexModel = () => ({
  collection: {
    indexes: async () => [{ name: 'lockKey_1', key: { lockKey: 1 }, unique: true }],
  },
})

function createCloudflareClaimPayload() {
  const records = new Map()
  let sequence = 1
  const collection = {
    indexes: async () => [{ name: 'lockKey_1', key: { lockKey: 1 }, unique: true }],
    async deleteOne({ lockKey, payloadJson }) {
      const current = records.get(lockKey)
      if (!current || current.payloadJson !== payloadJson) return { deletedCount: 0 }
      records.delete(lockKey)
      return { deletedCount: 1 }
    },
  }
  return {
    records,
    db: { collections: { 'media-reconciliation-locks': { collection } } },
    async create({ data }) {
      if (records.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
      const record = { id: `claim-${sequence++}`, ...data }
      records.set(data.lockKey, record)
      return record
    },
    async find({ where }) {
      const docs = where?.lockKey?.equals
        ? [records.get(where.lockKey.equals)].filter(Boolean)
        : [...records.values()].filter((record) => record.ownerId === where?.ownerId?.equals)
      return { docs }
    },
    async update({ id, data }) {
      const record = [...records.values()].find((item) => item.id === id)
      if (!record) throw new Error('Cloudflare lock not found')
      Object.assign(record, data)
      return record
    },
    async delete({ id }) {
      for (const [key, record] of records) {
        if (record.id === id) return records.delete(key)
      }
      return false
    },
  }
}

// Valid 1x1 PNG buffer (sharp-valid)
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test('Cloudflare scene image generation is disabled by default and clamps daily Free-tier Neuron limit', async () => {
  assert.equal(isCloudflareSceneImagesEnabled({}), false)
  assert.equal(isCloudflareSceneImagesEnabled({ CLOUDFLARE_SCENE_IMAGES_ENABLED: 'false' }), false)
  assert.equal(cloudflareDailyNeuronLimit({}), 9000)
  assert.equal(cloudflareDailyNeuronLimit({ CLOUDFLARE_DAILY_NEURON_LIMIT: '999999' }), 9000)
  assert.deepEqual(cloudflareImageDimensions('short'), { width: 576, height: 1024 })
  assert.deepEqual(cloudflareImageDimensions('long'), { width: 1024, height: 576 })
  assert.equal(estimateFluxKlein4bNeurons('short'), 104.2)
  assert.equal(estimateFluxKlein4bNeurons('long', 1280, 720), 104.2)
  assert.equal(estimateFluxKlein4bNeurons('long', 1280, 720) * 3, 312.6)

  let called = false
  await assert.rejects(
    () => generateCloudflareSceneImage({
      prompt: 'Aries ram constellation',
      videoFormat: 'short',
      env: {},
      fetchImpl: async () => { called = true; return new Response() },
    }),
    (err) => err?.code === 'cloudflare_images_disabled' && err?.status === 503,
  )
  assert.equal(called, false)
})

test('Cloudflare request claims fail closed when the MongoDB unique lockKey index is missing', async () => {
  const payload = {
    db: {
      collections: {
        'media-reconciliation-locks': {
          collection: { indexes: async () => [{ name: '_id_', key: { _id: 1 }, unique: true }] },
        },
      },
    },
    async create() { throw new Error('create must not run') },
  }
  await assert.rejects(
    () => claimCloudflareImageRequest(payload, {
      jobId: 'job-index',
      entityType: 'primary-thumbnail-batch',
      entityId: 'all',
      requestHash: 'a'.repeat(64),
    }),
    (error) => error?.code === 'cloudflare_unique_index_missing',
  )
})

test('scene image request visualPrompt fits the Payload Scenes field limit', () => {
  const scenesField = AiVideoJobs.fields.find((field) => field.name === 'scenes')
  assert.ok(scenesField && 'fields' in scenesField)
  const visualPromptField = scenesField.fields.find((field) => field.name === 'visualPrompt')
  assert.ok(visualPromptField && 'maxLength' in visualPromptField)

  const visualPrompt = buildSceneVisualPrompt({
    heading: 'Career growth and financial stability '.repeat(8),
    narration: 'A practical scene illustrates the situation and its outcome. '.repeat(20),
    existingPrompt: 'Use a clear, detailed editorial composition. '.repeat(12),
    videoFormat: 'short',
  })
  const payload = {
    scenes: [{
      order: 0,
      heading: 'Career',
      narration: 'A practical scene illustrates the situation and its outcome.',
      visualPrompt,
    }],
  }

  assert.ok(payload.scenes[0].visualPrompt.length > 500)
  assert.ok(payload.scenes[0].visualPrompt.length <= visualPromptField.maxLength)
})

test('lock index migration creates and verifies an exact unique lockKey_1 index idempotently', async () => {
  let indexList = [{ name: '_id_', key: { _id: 1 } }]
  let creates = 0
  const createCollection = (duplicates = []) => ({
    aggregate: () => ({ toArray: async () => duplicates }),
    indexes: async () => indexList,
    createIndex: async (key, options) => {
      creates += 1
      assert.deepEqual(key, { lockKey: 1 })
      assert.equal(options.unique, true)
      indexList = [{ name: options.name, key, unique: true }]
      return options.name
    },
  })
  assert.deepEqual(await ensureMediaReconciliationLockIndex(createCollection()), {
    created: true,
    name: 'lockKey_1',
  })
  assert.deepEqual(await ensureMediaReconciliationLockIndex(createCollection()), {
    created: false,
    name: 'lockKey_1',
  })
  assert.equal(creates, 1)
  await assert.rejects(
    () => ensureMediaReconciliationLockIndex(createCollection([{ _id: 'duplicate', count: 2 }])),
    (error) => error?.code === 'media_lock_duplicate_records',
  )
  assert.equal(creates, 1)
})

test('lock index migration fails when lockKey_1 is missing after createIndex', async () => {
  let reads = 0
  const collection = {
    aggregate: () => ({ toArray: async () => [] }),
    indexes: async () => (++reads === 1 ? [] : []),
    createIndex: async () => 'lockKey_1',
  }
  await assert.rejects(
    () => ensureMediaReconciliationLockIndex(collection),
    (error) => error?.code === 'media_lock_index_missing_after_prepare'
      && /lockKey_1 is missing/.test(error.message),
  )
})

test('lock index migration fails when lockKey_1 is not unique after creation', async () => {
  let reads = 0
  const collection = {
    aggregate: () => ({ toArray: async () => [] }),
    indexes: async () => (++reads === 1
      ? []
      : [{ name: 'lockKey_1', key: { lockKey: 1 }, unique: false }]),
    createIndex: async () => 'lockKey_1',
  }
  await assert.rejects(
    () => ensureMediaReconciliationLockIndex(collection),
    (error) => error?.code === 'media_lock_index_not_unique'
      && /exists but is not unique/.test(error.message),
  )
})

test('lock index migration verifies existing lockKey_1 uniqueness', async () => {
  let creates = 0
  const collection = {
    aggregate: () => ({ toArray: async () => [] }),
    indexes: async () => [{ name: 'lockKey_1', key: { lockKey: 1 }, unique: true }],
    createIndex: async () => { creates += 1; return 'lockKey_1' },
  }
  assert.deepEqual(await ensureMediaReconciliationLockIndex(collection), {
    created: false,
    name: 'lockKey_1',
  })
  assert.equal(creates, 0)
})

test('lock index migration rejects an existing non-unique lockKey_1 without recreating it', async () => {
  let creates = 0
  const collection = {
    aggregate: () => ({ toArray: async () => [] }),
    indexes: async () => [{ name: 'lockKey_1', key: { lockKey: 1 }, unique: false }],
    createIndex: async () => { creates += 1; return 'lockKey_1' },
  }
  await assert.rejects(
    () => ensureMediaReconciliationLockIndex(collection),
    (error) => error?.code === 'media_lock_index_not_unique',
  )
  assert.equal(creates, 0)
})

test('reserveCloudflareImageSlot enforces hard daily Free-tier Neuron cap and keeps successful usage reserved', async () => {
  const locks = new Map()
  let seq = 1
  const payload = {
    db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
    async create({ collection, data }) {
      assert.equal(collection, 'media-reconciliation-locks')
      if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
      const doc = { id: `lock-${seq++}`, ...data }
      locks.set(data.lockKey, doc)
      return doc
    },
    async delete({ collection, id }) {
      assert.equal(collection, 'media-reconciliation-locks')
      for (const [k, v] of locks.entries()) {
        if (v.id === id) return locks.delete(k)
      }
      return false
    },
  }

  // FLUX.2 Klein 4B bills a 1 MP minimum at 104.2 Neurons; 105 conservative rounded.
  // A 220-Neuron safety limit therefore allows only two reservations.
  const env = { CLOUDFLARE_DAILY_NEURON_LIMIT: '220' }
  const s1 = await reserveCloudflareImageSlot(payload, 'short', env)
  const s2 = await reserveCloudflareImageSlot(payload, 'short', env)
  await assert.rejects(
    () => reserveCloudflareImageSlot(payload, 'short', env),
    (err) => err?.code === 'cloudflare_daily_quota_exceeded' && err?.status === 429,
  )
  await assert.rejects(
    () => reserveCloudflareImageSlot(payload, 'short', env),
    (err) => err?.code === 'cloudflare_daily_quota_exceeded' && err?.status === 429,
  )
  await s2.release()
  const s2Reclaimed = await reserveCloudflareImageSlot(payload, 'short', env)
  assert.equal(s2Reclaimed.slot, 1)
  await s1.release()
  await s2Reclaimed.release()
})

test('concurrent Cloudflare reservations cannot exceed the daily Neuron cap', async () => {
  const locks = new Map()
  let seq = 1
  const payload = {
    db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
    async create({ data }) {
      if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
      const doc = { id: `lock-${seq++}`, ...data }
      locks.set(data.lockKey, doc)
      return doc
    },
    async delete() {},
  }
  const results = await Promise.allSettled(Array.from({ length: 6 }, () => (
    reserveCloudflareImageSlot(payload, 'short', { CLOUDFLARE_DAILY_NEURON_LIMIT: '220' })
  )))
  assert.equal(results.filter((result) => result.status === 'fulfilled').length, 2)
  assert.equal(results.filter((result) => (
    result.status === 'rejected' && result.reason?.code === 'cloudflare_daily_quota_exceeded'
  )).length, 4)
  assert.equal(locks.size, 2)
})

test('Cloudflare request ledger survives process recreation and blocks submitted and completed duplicates', async () => {
  const records = new Map()
  let seq = 1
  const createPayload = () => ({
    db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
    async create({ data }) {
      if (records.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
      const record = { id: `request-${seq++}`, ...data }
      records.set(data.lockKey, record)
      return record
    },
    async find({ collection, where }) {
      if (collection !== 'media-reconciliation-locks') return { docs: [] }
      const record = [...records.values()].find((item) => item.lockKey === where?.lockKey?.equals)
      return { docs: record ? [record] : [] }
    },
    async update({ id, data }) {
      const entry = [...records.values()].find((record) => record.id === id)
      Object.assign(entry, data)
      return entry
    },
    async delete({ id }) {
      for (const [key, record] of records) {
        if (record.id === id) return records.delete(key)
      }
      return false
    },
  })
  const requestHash = cloudflareImageRequestHash({
    jobId: 'job-1',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    prompt: 'career progress visual',
    width: 1280,
    height: 720,
  })
  const firstProcess = createPayload()
  const claim = await claimCloudflareImageRequest(firstProcess, {
    jobId: 'job-1',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    requestHash,
  })
  await updateCloudflareImageRequest(firstProcess, claim, 'provider_submission_pending')
  const restartedProcess = createPayload()
  const uncertainDuplicate = await claimCloudflareImageRequest(restartedProcess, {
    jobId: 'job-1',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    requestHash,
  })
  assert.equal(uncertainDuplicate.duplicate, true)
  assert.equal(JSON.parse(uncertainDuplicate.record.payloadJson).state, 'provider_submission_pending')
  await completeCloudflareImageRequest(restartedProcess, claim)
  const completedDuplicate = await claimCloudflareImageRequest(createPayload(), {
    jobId: 'job-1',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    requestHash,
  })
  assert.equal(completedDuplicate.duplicate, true)
  assert.equal(JSON.parse(completedDuplicate.record.payloadJson).state, 'completed')
  assert.equal(records.size, 1)
  assert.equal(JSON.parse([...records.values()][0].payloadJson).state, 'completed')
  const changedClaim = await claimCloudflareImageRequest(createPayload(), {
    jobId: 'job-1',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    requestHash: cloudflareImageRequestHash({
      jobId: 'job-1',
      entityType: 'primary-thumbnail-batch',
      entityId: 'all',
      prompt: 'career promotion with a real office team',
      width: 1280,
      height: 720,
    }),
  })
  assert.ok(changedClaim.record.id)
  assert.equal(records.size, 3)
})

test('expired pre-submission Cloudflare claims recover atomically while uncertain submissions stay blocked', async () => {
  const payload = createCloudflareClaimPayload()
  const start = Date.parse('2026-12-26T12:00:00.000Z')
  const logicalHash = cloudflareImageRequestHash({ jobId: 'job-stale', prompt: 'Taurus career image' })
  const claimFor = (generation, now) => claimCloudflareImageRequest(payload, {
    jobId: 'job-stale',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    logicalHash,
    requestHash: cloudflareImageRequestHash({ logicalHash, generation }),
    now,
    indexVerified: true,
  })

  const staleClaim = await claimFor('first-click', start)
  assert.equal(JSON.parse(staleClaim.record.payloadJson).state, 'claimed_not_submitted')
  assert.equal(new Date(staleClaim.record.expiresAt).getTime(), start + 120_000)

  const recoveredClaim = await claimFor('retry-click', start + 120_001)
  assert.equal(recoveredClaim.duplicate, false)
  assert.notEqual(recoveredClaim.record.lockKey, staleClaim.record.lockKey)
  assert.equal([...payload.records.keys()].filter((key) => key.startsWith('cf-ai-request:')).length, 1)
  assert.equal([...payload.records.keys()].filter((key) => key.startsWith('cf-ai-active:')).length, 1)

  await updateCloudflareImageRequest(
    payload,
    recoveredClaim,
    'provider_submission_pending',
    {},
    start + 120_002,
  )
  const uncertainRetry = await claimFor('third-click', start + 600_000)
  assert.equal(uncertainRetry.duplicate, true)
  assert.equal(JSON.parse(uncertainRetry.record.payloadJson).state, 'provider_submission_pending')
  assert.equal([...payload.records.keys()].filter((key) => key.startsWith('cf-ai-request:')).length, 1)

  const legacyPayload = createCloudflareClaimPayload()
  const legacyClaim = await claimCloudflareImageRequest(legacyPayload, {
    jobId: 'job-stale',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    logicalHash,
    requestHash: cloudflareImageRequestHash({ logicalHash, generation: 'legacy-click' }),
    now: start,
    indexVerified: true,
  })
  legacyClaim.record.payloadJson = JSON.stringify({
    ...JSON.parse(legacyClaim.record.payloadJson),
    state: 'submitted_pending_provider',
  })
  legacyClaim.record.expiresAt = '9999-12-31T23:59:59.999Z'
  const legacyRetry = await claimCloudflareImageRequest(legacyPayload, {
    jobId: 'job-stale',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    logicalHash,
    requestHash: cloudflareImageRequestHash({ logicalHash, generation: 'legacy-retry' }),
    now: start + 10 * 24 * 60 * 60 * 1000,
    indexVerified: true,
  })
  assert.equal(legacyRetry.duplicate, true)
  assert.equal(JSON.parse(legacyRetry.record.payloadJson).state, 'submitted_pending_provider')
  assert.equal([...legacyPayload.records.keys()].filter((key) => key.startsWith('cf-ai-request:')).length, 1)
})

test('Cloudflare request claims atomically serialize distinct request IDs but allow a new completed generation', async () => {
  const records = new Map()
  let seq = 1
  let ownerLookups = 0
  let releaseOwnerLookups
  const ownerLookupBarrier = new Promise((resolve) => { releaseOwnerLookups = resolve })
  const payload = {
    db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
    async create({ data }) {
      if (records.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
      const record = { id: `lock-${seq++}`, ...data }
      records.set(data.lockKey, record)
      return record
    },
    async find({ collection, where }) {
      if (collection !== 'media-reconciliation-locks') return { docs: [] }
      if (where?.ownerId?.equals) {
        ownerLookups += 1
        if (ownerLookups === 2) releaseOwnerLookups()
        await ownerLookupBarrier
      }
      const docs = [...records.values()].filter((item) => (
        where?.lockKey?.equals
          ? item.lockKey === where.lockKey.equals
          : item.ownerId === where?.ownerId?.equals
      ))
      return { docs }
    },
    async update({ id, data }) {
      const record = [...records.values()].find((item) => item.id === id)
      Object.assign(record, data)
      return record
    },
    async delete({ id }) {
      for (const [key, record] of records) {
        if (record.id === id) return records.delete(key)
      }
      return false
    },
  }
  const logicalHash = cloudflareImageRequestHash({ jobId: 'job-race', script: 'stable script' })
  const claimFor = (generation) => claimCloudflareImageRequest(payload, {
    jobId: 'job-race',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    requestHash: cloudflareImageRequestHash({ logicalHash, generation }),
    logicalHash,
    indexVerified: true,
  })

  const simultaneous = await Promise.allSettled([claimFor('click-a'), claimFor('click-b')])
  const accepted = simultaneous.filter((result) => (
    result.status === 'fulfilled' && !result.value.duplicate
  ))
  assert.equal(accepted.length, 1)
  assert.equal([...records.keys()].filter((key) => key.startsWith('cf-ai-active:')).length, 1)
  assert.equal([...records.keys()].filter((key) => key.startsWith('cf-ai-request:')).length, 1)

  await completeCloudflareImageRequest(payload, accepted[0].value)
  const nextGeneration = await claimFor('click-c')
  assert.equal(nextGeneration.duplicate, false)
  assert.equal([...records.keys()].filter((key) => key.startsWith('cf-ai-active:')).length, 1)
})

test('uncertain Cloudflare request claims remain blocking across the UTC day boundary', async () => {
  const records = new Map()
  let seq = 1
  const payload = {
    db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
    async create({ data }) {
      if (records.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
      const record = { id: `lock-${seq++}`, ...data }
      records.set(data.lockKey, record)
      return record
    },
    async find({ collection, where }) {
      if (collection !== 'media-reconciliation-locks') return { docs: [] }
      const docs = [...records.values()].filter((item) => (
        where?.lockKey?.equals
          ? item.lockKey === where.lockKey.equals
          : item.ownerId === where?.ownerId?.equals
      ))
      return { docs }
    },
    async delete({ id }) {
      for (const [key, record] of records) {
        if (record.id === id) return records.delete(key)
      }
      return false
    },
    async update({ id, data }) {
      const record = [...records.values()].find((item) => item.id === id)
      Object.assign(record, data)
      return record
    },
  }
  const logicalHash = cloudflareImageRequestHash({ jobId: 'job-midnight', prompt: 'same exact image' })
  const first = await claimCloudflareImageRequest(payload, {
    jobId: 'job-midnight',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    logicalHash,
    requestHash: cloudflareImageRequestHash({ logicalHash, generation: 'before-midnight' }),
    now: Date.parse('2026-12-26T23:59:59.000Z'),
    indexVerified: true,
  })
  await updateCloudflareImageRequest(
    payload,
    first,
    'provider_submission_pending',
    {},
    Date.parse('2026-12-26T23:59:59.500Z'),
  )
  const retry = await claimCloudflareImageRequest(payload, {
    jobId: 'job-midnight',
    entityType: 'primary-thumbnail-batch',
    entityId: 'all',
    logicalHash,
    requestHash: cloudflareImageRequestHash({ logicalHash, generation: 'after-midnight' }),
    now: Date.parse('2026-12-27T00:06:00.000Z'),
    indexVerified: true,
  })

  assert.equal(first.duplicate, false)
  assert.equal(retry.duplicate, true)
  assert.equal([...records.keys()].filter((key) => key.startsWith('cf-ai-request:')).length, 1)
  assert.equal([...records.keys()].filter((key) => key.startsWith('cf-ai-active:')).length, 1)
})

test('generate-scene-images generates 9:16 images via FLUX.2 Klein 4B, skips existing/lip-sync scenes, and attaches PublicMedia', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-cf-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const postId = '507f1f77bcf86cd799439041'
    const jobId = '507f1f77bcf86cd799439042'
    const existingMediaId = '507f1f77bcf86cd799439043'
    const locks = new Map()
    const mediaDocs = new Map()
    let mediaSeq = 1
    let lockSeq = 1
    const jobs = new Map([[jobId, {
      id: jobId,
      _id: jobId,
      post: postId,
      title: 'Aries 2027 Hybrid',
      videoFormat: 'short',
      videoMode: 'hybrid-face-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      scenes: [
        { order: 0, heading: 'Intro', narration: 'Namaste.', sceneMode: 'avatar-lipsync', status: 'pending' },
        { order: 1, heading: 'Career', narration: 'मेष राशि करियर में उन्नति।', sceneMode: 'face-free', visualMedia: existingMediaId, status: 'pending' },
        { order: 2, heading: 'Finance', narration: 'आर्थिक स्थिति मजबूत होगी।', visualPrompt: 'Golden cosmic coins and Aries constellation', sceneMode: 'face-free', status: 'pending' },
      ],
    }]])

    const payload = {
      db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        if (collection === 'public-media') return mediaDocs.get(id) || null
        return null
      },
      async find({ collection, where }) {
        if (collection !== 'media-reconciliation-locks') return { docs: [] }
        const records = [...locks.values()].filter((item) => (
          where?.lockKey?.equals
            ? item.lockKey === where.lockKey.equals
            : item.ownerId === where?.ownerId?.equals
        ))
        return { docs: records }
      },
      async create({ collection, data, file }) {
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `lock-${lockSeq++}`, ...data }
          locks.set(data.lockKey, doc)
          return doc
        }
        if (collection === 'public-media') {
          const id = `507f1f77bcf86cd79943905${mediaSeq++}`
          const doc = { id, ...data, filename: file.name, mimeType: file.mimetype, url: `https://media.aheadterra.com/${file.name}` }
          mediaDocs.set(id, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
      async delete({ collection, id }) {
        if (collection === 'media-reconciliation-locks') {
          for (const [k, v] of locks.entries()) {
            if (v.id === id) return locks.delete(k)
          }
        }
        return false
      },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          const next = { ...jobs.get(id), ...data }
          jobs.set(id, next)
          return next
        }
        return data
      },
    }

    const cfCalls = []
    const env = {
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      R2_ACCOUNT_ID: 'cf-acct-123',
      CLOUDFLARE_AI_API_TOKEN: 'cf-tok-test',
      CLOUDFLARE_DAILY_NEURON_LIMIT: '9000',
    }
    const cfFetch = async (input, init) => {
      const request = input instanceof Request ? input : null
      const url = request?.url || String(input)
      if (url.startsWith('https://media.aheadterra.com/')) {
        return new Response(null, { status: 200 })
      }
      const body = request
        ? await request.clone().formData()
        : init?.body
      cfCalls.push({ url, body })
      return new Response(TINY_PNG, { status: 200, headers: { 'Content-Type': 'image/png' } })
    }

    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate-scene-images', postId, jobId }),
    }), {
      getPayload: async () => payload,
      env,
      services: {
        fetchImpl: cfFetch,
        headR2Object: async (key) => ({ key, contentLength: TINY_PNG.length }),
      },
    })

    const body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body))
    assert.equal(body.generatedCount, 1)
    assert.equal(body.skippedCount, 2)
    assert.equal(cfCalls.length, 1)
    assert.match(cfCalls[0].url, /@cf\/black-forest-labs\/flux-2-klein-4b/)
    assert.equal(Number(cfCalls[0].body.get('width')), 576)
    assert.equal(Number(cfCalls[0].body.get('height')), 1024)
    assert.match(String(cfCalls[0].body.get('prompt')), /Golden cosmic coins and Aries constellation/)
    assert.equal(body.job.scenes[0].visualMediaId, '')
    assert.equal(body.job.scenes[1].visualMediaId, existingMediaId)
    assert.ok(body.job.scenes[2].visualMediaId)
    assert.match(buildSceneVisualPrompt({ heading: 'Aries', videoFormat: 'long' }), /16:9/)
  } finally {
    global.fetch = originalFetch
  }
})

test('cleanupExpiredCloudflareImageSlots deletes only expired cf-ai-img-slot locks and preserves active/unrelated locks', async () => {
  const { cleanupExpiredCloudflareImageSlots } = await import('../lib/cloudflareSceneImages.js')
  const now = Date.parse('2026-12-23T12:00:00.000Z')
  const records = [
    { lockKey: 'cf-ai-img-slot:2026-12-22:0', expiresAt: new Date(now - 60_000) },
    { lockKey: 'cf-ai-request:2026-12-22:abc', expiresAt: new Date(now - 60_000) },
    { lockKey: 'cf-ai-img-slot:2026-12-23:0', expiresAt: new Date(now + 60_000) },
    { lockKey: 'ai-voice-audition-slot:2026-12-22:0', expiresAt: new Date(now - 60_000) },
    { lockKey: 'ai-video-sync-labs-submission', expiresAt: new Date(now - 60_000) },
  ]
  const payload = {
    db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
    db: {
      collections: {
        'media-reconciliation-locks': {
          async deleteMany(filter) {
            const re = new RegExp(filter.lockKey.$regex)
            const cutoff = filter.expiresAt.$lte.getTime()
            let deletedCount = 0
            for (let i = records.length - 1; i >= 0; i -= 1) {
              if (re.test(records[i].lockKey) && records[i].expiresAt.getTime() <= cutoff) {
                records.splice(i, 1)
                deletedCount += 1
              }
            }
            return { deletedCount }
          },
        },
      },
    },
  }
  const deleted = await cleanupExpiredCloudflareImageSlots(payload, now)
  assert.equal(deleted, 1)
  assert.deepEqual(records.map((r) => r.lockKey), [
    'cf-ai-request:2026-12-22:abc',
    'cf-ai-img-slot:2026-12-23:0',
    'ai-voice-audition-slot:2026-12-22:0',
    'ai-video-sync-labs-submission',
  ])
})

test('Cloudflare Neuron slot remains after provider success even if R2 upload fails', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-cf-fail', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const locks = new Map()
    let deleteCount = 0
    let lockSeq = 1
    const postId = '507f1f77bcf86cd799439081'
    const jobId = '507f1f77bcf86cd799439082'
    const jobs = new Map([[jobId, {
      id: jobId,
      _id: jobId,
      post: postId,
      title: 'Upload Fail Job',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      scenes: [{ order: 0, heading: 'S1', narration: 'Test.', status: 'pending' }],
    }]])

    const payload = {
      db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        return null
      },
      async find({ collection, where }) {
        if (collection !== 'media-reconciliation-locks') return { docs: [] }
        const record = [...locks.values()].find((item) => item.lockKey === where?.lockKey?.equals)
        return { docs: record ? [record] : [] }
      },
      async create({ collection, data }) {
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `lock-${lockSeq++}`, ...data }
          locks.set(data.lockKey, doc)
          return doc
        }
        if (collection === 'public-media') {
          throw new Error('Simulated R2 upload failure')
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
      async delete({ collection, id }) {
        if (collection === 'media-reconciliation-locks') {
          for (const [k, v] of locks.entries()) {
            if (v.id === id) {
              deleteCount += 1
              return locks.delete(k)
            }
          }
        }
        return false
      },
      async update({ collection, id, data }) {
        if (collection === 'media-reconciliation-locks') {
          const record = [...locks.values()].find((item) => item.id === id)
          Object.assign(record, data)
          return record
        }
        const job = jobs.get(id)
        Object.assign(job, data)
        return job
      },
    }

    const slot = await reserveCloudflareImageSlot(payload, 'short', { CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' })
    await slot.release()
    await slot.release()
    assert.equal(deleteCount, 1, 'Double release must only delete once')

    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate-scene-images', postId, jobId }),
    }), {
      getPayload: async () => payload,
      env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', R2_ACCOUNT_ID: 'acct', CLOUDFLARE_AI_API_TOKEN: 'tok', CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' },
      services: { fetchImpl: async () => new Response(TINY_PNG, { status: 200, headers: { 'content-type': 'image/png' } }) },
    })
    assert.equal(res.status, 503)
    assert.equal([...locks.keys()].filter((k) => k.startsWith('cf-ai-img-slot:')).length, 1)
  } finally {
    global.fetch = originalFetch
  }
})

test('uncertain scene-image failures retain quota without persistent request locks or automatic retry', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-uncertain', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200 })

    for (const [label, failure] of [
      ['timeout', Object.assign(new Error('request timed out'), { name: 'AbortError' })],
      ['connection drop', Object.assign(new Error('socket reset'), { code: 'ECONNRESET' })],
    ]) {
      const locks = new Map()
      let providerCalls = 0
      let lockSeq = 1
      const job = {
        id: '507f1f77bcf86cd799439083',
        post: '507f1f77bcf86cd799439084',
        title: `${label} job`,
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        status: 'script-ready',
        scenes: [{ order: 0, heading: 'Career', narration: 'Promotion and support.', status: 'pending' }],
      }
      const payload = {
        db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
        async findByID({ collection, id }) {
          return collection === 'ai-video-jobs' && id === job.id ? job : null
        },
        async find({ collection, where }) {
          if (collection !== 'media-reconciliation-locks') return { docs: [] }
          const record = [...locks.values()].find((item) => item.lockKey === where?.lockKey?.equals)
          return { docs: record ? [record] : [] }
        },
        async create({ collection, data }) {
          if (collection !== 'media-reconciliation-locks') throw new Error(`Unexpected create: ${collection}`)
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `lock-${lockSeq++}`, ...data }
          locks.set(data.lockKey, doc)
          return doc
        },
        async delete({ id }) {
          for (const [key, value] of locks.entries()) {
            if (value.id === id) return locks.delete(key)
          }
          return false
        },
        async update({ data }) {
          Object.assign(job, data)
          return job
        },
      }
      const request = () => new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate-scene-images', jobId: job.id }),
      })
      const options = {
        getPayload: async () => payload,
        env: {
          CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
          R2_ACCOUNT_ID: 'acct',
          CLOUDFLARE_AI_API_TOKEN: 'tok',
          CLOUDFLARE_DAILY_NEURON_LIMIT: '9000',
        },
        services: {
          fetchImpl: async () => {
            providerCalls += 1
            assert.equal([...locks.keys()].some((key) => key.startsWith('cf-ai-request:')), false, label)
            throw failure
          },
        },
      }
      const response = await handleAiVideoRequest(request(), options)
      assert.equal(response.status, 503, label)
      assert.equal(providerCalls, 1, label)
      assert.equal([...locks.keys()].filter((key) => key.startsWith('cf-ai-img-slot:')).length, 1, label)
      assert.equal([...locks.keys()].some((key) => key.startsWith('cf-ai-request:')), false, label)
      assert.equal([...locks.keys()].some((key) => key.startsWith('cf-ai-active:')), false, label)
      assert.equal([...locks.keys()].some((key) => key.startsWith('ai-video-visuals:')), false, label)
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('definite pre-submission scene-image failure releases its reservation', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-pre-submit', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200 })
    const job = {
      id: '507f1f77bcf86cd799439085',
      post: '507f1f77bcf86cd799439086',
      title: 'Pre-submit failure',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      scenes: [{ order: 0, heading: 'Money', narration: 'Financial planning.', status: 'pending' }],
    }
    const locks = new Map()
    let lockSeq = 1
    const payload = {
      db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' && id === job.id ? job : null
      },
      async find({ collection, where }) {
        if (collection !== 'media-reconciliation-locks') return { docs: [] }
        const record = [...locks.values()].find((item) => item.lockKey === where?.lockKey?.equals)
        return { docs: record ? [record] : [] }
      },
      async create({ collection, data }) {
        if (collection !== 'media-reconciliation-locks') throw new Error(`Unexpected create: ${collection}`)
        if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
        const doc = { id: `lock-${lockSeq++}`, ...data }
        locks.set(data.lockKey, doc)
        return doc
      },
      async delete({ id }) {
        for (const [key, value] of locks.entries()) {
          if (value.id === id) return locks.delete(key)
        }
        return false
      },
      async update({ data }) {
        Object.assign(job, data)
        return job
      },
    }
    const response = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate-scene-images', jobId: job.id }),
    }), {
      getPayload: async () => payload,
      env: {
        CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
        CLOUDFLARE_DAILY_NEURON_LIMIT: '9000',
      },
      services: {
        generateCloudflareSceneImage: async () => {
          throw Object.assign(new Error('Credentials are not configured.'), {
            code: 'cloudflare_ai_not_configured',
            status: 503,
          })
        },
      },
    })
    assert.equal(response.status, 503)
    assert.equal([...locks.keys()].filter((key) => key.startsWith('cf-ai-img-slot:')).length, 0)
  } finally {
    global.fetch = originalFetch
  }
})
