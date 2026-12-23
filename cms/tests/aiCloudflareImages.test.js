import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildSceneVisualPrompt,
  cloudflareDailyNeuronLimit,
  cloudflareImageDimensions,
  estimateFluxKlein4bNeurons,
  generateCloudflareSceneImage,
  isCloudflareSceneImagesEnabled,
  reserveCloudflareImageSlot,
} from '../lib/cloudflareSceneImages.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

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
  assert.ok(estimateFluxKlein4bNeurons('short') > 0)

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

test('reserveCloudflareImageSlot enforces hard daily Free-tier Neuron cap and releases on failure', async () => {
  const locks = new Map()
  let seq = 1
  const payload = {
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

  // 576x1024 = 4 tiles * 26.05 = ~105 Neurons/image -> limit 220 allows 2 slots
  const env = { CLOUDFLARE_DAILY_NEURON_LIMIT: '220' }
  const s1 = await reserveCloudflareImageSlot(payload, 'short', env)
  const s2 = await reserveCloudflareImageSlot(payload, 'short', env)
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
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        if (collection === 'public-media') return mediaDocs.get(id) || null
        return null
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
    const cfFetch = async (url, init) => {
      cfCalls.push({ url, body: JSON.parse(init.body) })
      return new Response(TINY_PNG, { status: 200, headers: { 'Content-Type': 'image/png' } })
    }

    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate-scene-images', postId, jobId }),
    }), { getPayload: async () => payload, env, services: { fetchImpl: cfFetch } })

    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.generatedCount, 1)
    assert.equal(body.skippedCount, 2)
    assert.equal(cfCalls.length, 1)
    assert.match(cfCalls[0].url, /@cf\/black-forest-labs\/flux-2-klein-4b/)
    assert.equal(cfCalls[0].body.width, 576)
    assert.equal(cfCalls[0].body.height, 1024)
    assert.match(cfCalls[0].body.prompt, /Golden cosmic coins and Aries constellation/)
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
    { lockKey: 'cf-ai-img-slot:2026-12-23:0', expiresAt: new Date(now + 60_000) },
    { lockKey: 'ai-voice-audition-slot:2026-12-22:0', expiresAt: new Date(now - 60_000) },
    { lockKey: 'ai-video-sync-labs-submission', expiresAt: new Date(now - 60_000) },
  ]
  const payload = {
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
    'cf-ai-img-slot:2026-12-23:0',
    'ai-voice-audition-slot:2026-12-22:0',
    'ai-video-sync-labs-submission',
  ])
})

test('Cloudflare Neuron slot is released on PublicMedia/R2 upload failure and double release is a safe no-op', async () => {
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
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        return null
      },
      async find() { return { docs: [] } },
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
    assert.equal([...locks.keys()].filter((k) => k.startsWith('cf-ai-img-slot:')).length, 0)
  } finally {
    global.fetch = originalFetch
  }
})
