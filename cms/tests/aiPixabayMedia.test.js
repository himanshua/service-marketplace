import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildPixabaySearchQuery,
  downloadPixabayVideo,
  findReusableCachedVisual,
  isPixabayStockEnabled,
  isTrustedPixabayCdnUrl,
  searchPixabayVideos,
} from '../lib/pixabayMedia.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'

const VALID_MP4 = Buffer.from([0x00, 0x00, 0x00, 0x18, ...Buffer.from('ftypisom'), 0x00, 0x00, 0x02, 0x00])
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

test('Pixabay stock integration is disabled by default and validates CDN host/redirect/MP4', async () => {
  assert.equal(isPixabayStockEnabled({}), false)
  assert.equal(isPixabayStockEnabled({ PIXABAY_STOCK_ENABLED: 'false' }), false)
  assert.equal(isTrustedPixabayCdnUrl('https://cdn.pixabay.com/video/2025/01/01/1234.mp4'), true)
  assert.equal(isTrustedPixabayCdnUrl('https://player.vimeo.com/external/1.mp4'), false)
  assert.equal(isTrustedPixabayCdnUrl('http://cdn.pixabay.com/video/1.mp4'), false)
  assert.equal(isTrustedPixabayCdnUrl('https://127.0.0.1/video.mp4'), false)
  assert.match(buildPixabaySearchQuery({
    heading: 'Fallback Test Hit2 Scene',
    narration: 'First scene.',
    existingPrompt: 'nebula',
  }), /nebula/)

  await assert.rejects(
    () => searchPixabayVideos({ query: 'cosmos', env: {} }),
    (err) => err?.code === 'pixabay_disabled' && err?.status === 503,
  )

  await assert.rejects(
    () => downloadPixabayVideo({ videoUrl: 'https://evil.test/video.mp4', fetchImpl: async () => new Response() }),
    (err) => err?.code === 'untrusted_media_url',
  )

  await assert.rejects(
    () => downloadPixabayVideo({
      videoUrl: 'https://cdn.pixabay.com/video/1.mp4',
      fetchImpl: async () => new Response(null, { status: 302, headers: { location: 'https://evil.test/leak.mp4' } }),
    }),
    (err) => err?.code === 'untrusted_media_url',
  )

  await assert.rejects(
    () => downloadPixabayVideo({
      videoUrl: 'https://cdn.pixabay.com/video/1.mp4',
      fetchImpl: async () => new Response(Buffer.from('not-an-mp4'), { status: 200 }),
    }),
    /Corrupted or mismatched MP4/,
  )

  await assert.rejects(
    () => downloadPixabayVideo({
      videoUrl: 'https://cdn.pixabay.com/video/1.mp4',
      maxBytes: 4,
      fetchImpl: async () => new Response(VALID_MP4, { status: 200, headers: { 'content-length': '100' } }),
    }),
    (err) => err?.code === 'pixabay_file_too_large',
  )
})

test('Pixabay search caches queries for 24h and findReusableCachedVisual enforces orientation, duration, relevance, and dedupe', async () => {
  const cache = new Map()
  let searchCalls = 0
  const env = { PIXABAY_STOCK_ENABLED: 'true', PIXABAY_API_KEY: 'px-test' }
  const fetchImpl = async () => {
    searchCalls += 1
    return new Response(JSON.stringify({
      hits: [{
        id: 777,
        duration: 12,
        tags: 'cosmos stars galaxy',
        pageURL: 'https://pixabay.com/videos/id-777/',
        user: 'AstroCreator',
        videos: {
          medium: { url: 'https://cdn.pixabay.com/video/777.mp4', width: 720, height: 1280, size: 1000000 },
        },
      }],
    }), { status: 200 })
  }

  const first = await searchPixabayVideos({ query: 'Cosmos Stars', videoFormat: 'short', env, fetchImpl, cacheStore: cache, now: 1000 })
  const second = await searchPixabayVideos({ query: 'cosmos stars', videoFormat: 'short', env, fetchImpl, cacheStore: cache, now: 2000 })
  assert.equal(searchCalls, 1)
  assert.equal(first.length, 1)
  assert.equal(second[0].externalId, 'pixabay:video:777')

  const mockPayload = {
    async find() {
      return {
        docs: [
          { id: 'm-used', siteKey: 'blog-ai-scene', mimeType: 'video/mp4', altText: 'Cosmos', sourceWidth: 720, sourceHeight: 1280, sourceDurationSeconds: 10 },
          { id: 'm-landscape', siteKey: 'blog-ai-scene', mimeType: 'video/mp4', altText: 'Cosmos', sourceWidth: 1280, sourceHeight: 720, sourceDurationSeconds: 10 },
          { id: 'm-short', siteKey: 'blog-ai-scene', mimeType: 'video/mp4', altText: 'Cosmos', sourceWidth: 720, sourceHeight: 1280, sourceDurationSeconds: 2 },
          { id: 'm-good', siteKey: 'blog-ai-scene', mimeType: 'video/mp4', altText: 'Cosmos stars', sourceWidth: 720, sourceHeight: 1280, sourceDurationSeconds: 12 },
        ],
      }
    },
  }
  const match = await findReusableCachedVisual({
    payload: mockPayload,
    query: 'cosmos stars',
    videoFormat: 'short',
    minDurationSeconds: 4,
    usedMediaIds: new Set(['m-used']),
  })
  assert.equal(match?.id, 'm-good')
  const crossTopic = await findReusableCachedVisual({
    payload: {
      async find() {
        return {
          docs: [{
            id: 'm-aries',
            siteKey: 'blog-ai-scene',
            mimeType: 'image/jpeg',
            altText: 'Aries ram career planning',
            caption: 'Aries professional career',
          }],
        }
      },
    },
    query: 'Taurus 2027 career support Aries ram',
    videoFormat: 'short',
    usedMediaIds: new Set(),
  })
  assert.equal(crossTopic, null)
  assert.match(buildPixabaySearchQuery({ existingPrompt: 'Vertical 9:16 Aries ram golden nebula no text' }), /Aries ram golden nebula/i)
})

test('generate-scene-images uses Pixabay first, enforces job/asset locks, and falls back to Cloudflare FLUX.2 Klein 4B on empty/rate-limit', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-px-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const postId = '507f1f77bcf86cd799439061'
    const jobId = '507f1f77bcf86cd799439062'
    const locks = new Map()
    const mediaDocs = new Map()
    let mediaSeq = 1
    let lockSeq = 1
    const jobs = new Map([[jobId, {
      id: jobId,
      _id: jobId,
      post: postId,
      title: 'Aries 2027 Pixabay + FLUX',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      scenes: [
        { order: 0, heading: 'Cosmos', narration: 'नए अवसर।', visualPrompt: 'cosmos galaxy nebula', estimatedDuration: 10, status: 'pending' },
        { order: 1, heading: 'Aries', narration: 'मेष राशि।', visualPrompt: 'aries golden ram', estimatedDuration: 10, status: 'pending' },
      ],
    }]])

    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        if (collection === 'public-media') return mediaDocs.get(id) || null
        return null
      },
      async find({ collection, where }) {
        if (collection === 'public-media') {
          const ext = where?.sourceExternalId?.equals
          const docs = [...mediaDocs.values()].filter((d) => (!ext || d.sourceExternalId === ext))
          return { docs }
        }
        if (collection === 'media-reconciliation-locks') {
          const lockKey = where?.lockKey?.equals
          return {
            docs: [...locks.values()].filter((item) => !lockKey || item.lockKey === lockKey),
          }
        }
        return { docs: [] }
      },
      async create({ collection, data, file }) {
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `lock-${lockSeq++}`, ...data }
          locks.set(data.lockKey, doc)
          return doc
        }
        if (collection === 'public-media') {
          const id = `507f1f77bcf86cd79943907${mediaSeq++}`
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

    const env = {
      PIXABAY_STOCK_ENABLED: 'true',
      PIXABAY_API_KEY: 'px-test',
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
      R2_ACCOUNT_ID: 'cf-acct',
      CLOUDFLARE_AI_API_TOKEN: 'cf-tok',
      CLOUDFLARE_DAILY_NEURON_LIMIT: '9000',
    }
    const fetchImpl = async (input) => {
      const u = input instanceof Request ? input.url : String(input)
      if (u.startsWith('https://pixabay.com/api/videos/')) {
        if (!new URL(u).searchParams.get('q')?.toLowerCase().includes('cosmos')) {
          return new Response(JSON.stringify({ hits: [] }), { status: 200 })
        }
        return new Response(JSON.stringify({
          hits: [{
            id: 901,
            duration: 15,
            tags: 'cosmos galaxy nebula',
            pageURL: 'https://pixabay.com/videos/id-901/',
            user: 'SpaceArtist',
            videos: { medium: { url: 'https://cdn.pixabay.com/video/901.mp4', width: 720, height: 1280, size: 500000 } },
          }],
        }), { status: 200 })
      }
      if (u === 'https://cdn.pixabay.com/video/901.mp4') {
        return new Response(VALID_MP4, { status: 200, headers: { 'content-length': String(VALID_MP4.length) } })
      }
      if (u.includes('@cf/black-forest-labs/flux-2-klein-4b')) {
        return new Response(TINY_PNG, { status: 200, headers: { 'content-type': 'image/png' } })
      }
      if (u.startsWith('https://media.aheadterra.com/')) {
        return new Response(null, { status: 200 })
      }
      throw new Error(`Unexpected URL: ${u}`)
    }
    const services = {
      cloudflareIndexVerified: true,
      fetchImpl,
      headR2Object: async (key) => ({ key, contentLength: TINY_PNG.length }),
    }

    // Concurrent lock prevents duplicate job execution
    locks.set(`ai-video-visuals:${jobId}`, { id: 'lock-busy', lockKey: `ai-video-visuals:${jobId}` })
    const busyRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate-scene-images', postId, jobId }),
    }), { getPayload: async () => payload, env, services })
    assert.equal(busyRes.status, 409)
    locks.delete(`ai-video-visuals:${jobId}`)

    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate-scene-images', postId, jobId }),
    }), { getPayload: async () => payload, env, services })
    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.generatedCount, 2, JSON.stringify(body))
    assert.deepEqual(body.sourceCounts, { cache: 0, nasa: 0, wikimedia: 0, pixabay: 1, cloudflare: 1, fallback: 0 })
    assert.equal(mediaDocs.get(body.job.scenes[0].visualMediaId).sourceExternalId, 'pixabay:video:901')
    assert.equal(mediaDocs.get(body.job.scenes[1].visualMediaId).sourceProvider, 'cloudflare-ai')
  } finally {
    global.fetch = originalFetch
  }
})

test('shared MongoDB 24h Pixabay cache deduplicates concurrent cache misses and stale job locks reclaim atomically', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-px-2', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const lockDocs = new Map()
    let seq = 1
    const sharedPayload = {
      db: {
        collections: {
          'media-reconciliation-locks': {
            async findOneAndUpdate(filter, update, opts) {
              const existing = lockDocs.get(filter.lockKey)
              if (!existing) {
                if (opts?.upsert) {
                  const doc = { id: `lock-${seq++}`, ...update.$set }
                  lockDocs.set(filter.lockKey, doc)
                  return doc
                }
                return null
              }
              if (filter.expiresAt?.$lte && Date.parse(existing.expiresAt) > filter.expiresAt.$lte.getTime()) {
                return null
              }
              const updated = { ...existing, ...update.$set, expiresAt: update.$set.expiresAt instanceof Date ? update.$set.expiresAt.toISOString() : update.$set.expiresAt }
              lockDocs.set(filter.lockKey, updated)
              return updated
            },
            async deleteOne(filter) {
              const existing = lockDocs.get(filter.lockKey)
              if (existing && (!filter.ownerId || existing.ownerId === filter.ownerId)) {
                lockDocs.delete(filter.lockKey)
                return { deletedCount: 1 }
              }
              return { deletedCount: 0 }
            },
          },
        },
      },
      async find({ collection, where }) {
        if (collection === 'media-reconciliation-locks' && where?.lockKey?.equals) {
          const doc = lockDocs.get(where.lockKey.equals)
          return { docs: doc ? [doc] : [] }
        }
        return { docs: [] }
      },
      async create({ collection, data }) {
        if (collection === 'media-reconciliation-locks') {
          if (lockDocs.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `lock-${seq++}`, ...data }
          lockDocs.set(data.lockKey, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
    }

    let apiCalls = 0
    const fetchImpl = async () => {
      apiCalls += 1
      await new Promise((r) => setTimeout(r, 30))
      return new Response(JSON.stringify({
        hits: [{
          id: 555,
          duration: 10,
          tags: 'temple lamp',
          pageURL: 'https://pixabay.com/videos/id-555/',
          user: 'Creator',
          videos: { medium: { url: 'https://cdn.pixabay.com/video/555.mp4', width: 720, height: 1280, size: 100000 } },
        }],
      }), { status: 200 })
    }
    const env = { PIXABAY_STOCK_ENABLED: 'true', PIXABAY_API_KEY: 'px-test' }
    const [r1, r2] = await Promise.all([
      searchPixabayVideos({ query: 'temple lamp', videoFormat: 'short', payload: sharedPayload, env, fetchImpl, missWaitMs: 25 }),
      searchPixabayVideos({ query: 'temple lamp', videoFormat: 'short', payload: sharedPayload, env, fetchImpl, missWaitMs: 25 }),
    ])
    assert.equal(apiCalls, 1, 'Concurrent cache misses must share one Pixabay API call')
    assert.equal(r1[0].externalId, 'pixabay:video:555')
    assert.equal(r2[0].externalId, 'pixabay:video:555')

    // Stale job lock reclamation test
    const postId = '507f1f77bcf86cd799439091'
    const jobId = '507f1f77bcf86cd799439092'
    lockDocs.set(`ai-video-visuals:${jobId}`, {
      id: 'stale-lock-1',
      lockKey: `ai-video-visuals:${jobId}`,
      ownerId: 'crashed-worker',
      expiresAt: new Date(Date.now() - 60_000).toISOString(),
    })
    const jobs = new Map([[jobId, {
      id: jobId,
      _id: jobId,
      post: postId,
      title: 'Stale Lock Recovery',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      durationSeconds: 60,
      status: 'script-ready',
      scenes: [{ order: 0, heading: 'S1', narration: 'Done.', visualMedia: '507f1f77bcf86cd799439099', status: 'pending' }],
    }]])
    sharedPayload.findByID = async ({ collection, id }) => (collection === 'ai-video-jobs' ? jobs.get(id) : null)

    const reclaimRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate-scene-images', postId, jobId }),
    }), { getPayload: async () => sharedPayload, env })
    assert.equal(reclaimRes.status, 200)
    assert.equal(lockDocs.has(`ai-video-visuals:${jobId}`), false, 'Reclaimed lock must be cleanly released')
  } finally {
    global.fetch = originalFetch
  }
})

test('bounded Pixabay cache-miss polling handles slow API (>500ms) and recovers safely when lock owner fails', async () => {
  const lockDocs = new Map()
  let seq = 1
  const payload = {
    db: {
      collections: {
        'media-reconciliation-locks': {
          async findOneAndUpdate(filter, update, opts) {
            const existing = lockDocs.get(filter.lockKey)
            if (!existing) {
              if (opts?.upsert) {
                const doc = { id: `lock-${seq++}`, ...update.$set }
                lockDocs.set(filter.lockKey, doc)
                return doc
              }
              return null
            }
            if (filter.expiresAt?.$lte && Date.parse(existing.expiresAt) > filter.expiresAt.$lte.getTime()) {
              return null
            }
            const updated = { ...existing, ...update.$set, expiresAt: update.$set.expiresAt instanceof Date ? update.$set.expiresAt.toISOString() : update.$set.expiresAt }
            lockDocs.set(filter.lockKey, updated)
            return updated
          },
          async deleteOne(filter) {
            const existing = lockDocs.get(filter.lockKey)
            if (existing && (!filter.ownerId || existing.ownerId === filter.ownerId)) {
              lockDocs.delete(filter.lockKey)
              return { deletedCount: 1 }
            }
            return { deletedCount: 0 }
          },
        },
      },
    },
    async find({ collection, where }) {
      if (collection === 'media-reconciliation-locks' && where?.lockKey?.equals) {
        const doc = lockDocs.get(where.lockKey.equals)
        return { docs: doc ? [doc] : [] }
      }
      return { docs: [] }
    },
    async create({ collection, data }) {
      if (collection === 'media-reconciliation-locks') {
        if (lockDocs.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
        const doc = { id: `lock-${seq++}`, ...data }
        lockDocs.set(data.lockKey, doc)
        return doc
      }
      throw new Error(`Unexpected create: ${collection}`)
    },
  }
  const env = { PIXABAY_STOCK_ENABLED: 'true', PIXABAY_API_KEY: 'px-test' }

  // 1. Slow API (>500ms) still deduplicated within bounded lock TTL
  let slowCalls = 0
  const slowFetch = async () => {
    slowCalls += 1
    await new Promise((r) => setTimeout(r, 550))
    return new Response(JSON.stringify({
      hits: [{
        id: 601,
        duration: 8,
        tags: 'ocean waves',
        pageURL: 'https://pixabay.com/videos/id-601/',
        user: 'WaveMaker',
        videos: { medium: { url: 'https://cdn.pixabay.com/video/601.mp4', width: 720, height: 1280, size: 100000 } },
      }],
    }), { status: 200 })
  }
  const [s1, s2] = await Promise.all([
    searchPixabayVideos({ query: 'ocean waves', videoFormat: 'short', payload, env, fetchImpl: slowFetch, missWaitMs: 30, missLockTtlMs: 2000 }),
    searchPixabayVideos({ query: 'ocean waves', videoFormat: 'short', payload, env, fetchImpl: slowFetch, missWaitMs: 30, missLockTtlMs: 2000 }),
  ])
  assert.equal(slowCalls, 1)
  assert.equal(s1[0].externalId, 'pixabay:video:601')
  assert.equal(s2[0].externalId, 'pixabay:video:601')

  // 2. First lock owner fails -> releases lock -> second caller recovers and succeeds
  let attempt = 0
  const failThenRecoverFetch = async () => {
    attempt += 1
    if (attempt === 1) {
      await new Promise((r) => setTimeout(r, 40))
      return new Response('server error', { status: 500 })
    }
    return new Response(JSON.stringify({
      hits: [{
        id: 602,
        duration: 9,
        tags: 'forest mist',
        pageURL: 'https://pixabay.com/videos/id-602/',
        user: 'ForestCreator',
        videos: { medium: { url: 'https://cdn.pixabay.com/video/602.mp4', width: 720, height: 1280, size: 100000 } },
      }],
    }), { status: 200 })
  }
  const firstPromise = searchPixabayVideos({ query: 'forest mist', videoFormat: 'short', payload, env, fetchImpl: failThenRecoverFetch, missWaitMs: 20, missLockTtlMs: 2000 })
  const secondPromise = searchPixabayVideos({ query: 'forest mist', videoFormat: 'short', payload, env, fetchImpl: failThenRecoverFetch, missWaitMs: 20, missLockTtlMs: 2000 })
  await assert.rejects(() => firstPromise, (err) => err?.code === 'pixabay_failed')
  const recovered = await secondPromise
  assert.equal(recovered[0].externalId, 'pixabay:video:602')
  assert.equal(attempt, 2)
})
