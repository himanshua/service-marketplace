import test from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { buildPrimaryThumbnailConcepts, composePrimaryThumbnail } from '../lib/primaryThumbnail.js'
import { handleAiVideoRequest, visualMediaForTimelineScene } from '../lib/aiVideoHttp.js'
import { getFfmpegPath, probeMediaDuration, renderVisualTimelineVideo, uploadAndVerifyYouTubeThumbnail } from '../lib/aiVideo.js'
import { buildSceneVisualPrompt } from '../lib/cloudflareSceneImages.js'
import { buildPixabaySearchQuery, findReusableCachedVisual } from '../lib/pixabayMedia.js'

const verifiedLockIndexModel = () => ({
  collection: {
    indexes: async () => [{ name: 'lockKey_1', key: { lockKey: 1 }, unique: true }],
  },
})

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(getFfmpegPath(), args, { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => { stderr += chunk.toString() })
    child.on('error', reject)
    child.on('close', (code) => code === 0 ? resolve(stderr) : reject(new Error(stderr || `ffmpeg ${code}`)))
  })
}

test('primary thumbnail concepts are distinct and composite editable typography at 16:9', async () => {
  const concepts = buildPrimaryThumbnailConcepts({
    title: 'Taurus 2027: Money, Career and Success',
    description: 'Financial progress through collaboration and practical effort.',
    script: 'Taurus financial planning, professional promotion, expert support and measured opportunity.',
  })
  assert.equal(concepts.length, 3)
  assert.equal(new Set(concepts.map((item) => item.candidateId)).size, 3)
  assert.equal(new Set(concepts.map((item) => item.designVariant)).size, 3)
  assert.ok(concepts.every((item) => /no text, no letters/i.test(item.visualPrompt)))

  const background = await sharp({
    create: { width: 1600, height: 900, channels: 3, background: '#17324d' },
  }).jpeg().toBuffer()
  const composited = await composePrimaryThumbnail({
    backgroundBuffer: background,
    headline: 'TAURUS 2027 — MONEY & CAREER',
  })
  const metadata = await sharp(composited.buffer).metadata()
  assert.equal(composited.mimeType, 'image/jpeg')
  assert.equal(metadata.width, 1280)
  assert.equal(metadata.height, 720)
  assert.match(composited.filename, /^primary-thumbnail-.+\.jpg$/)
})

test('supporting visual timeline assigns one image to all scenes and two images equally by duration', () => {
  const scenes = [
    { estimatedDuration: 20 },
    { estimatedDuration: 20 },
    { estimatedDuration: 20 },
    { estimatedDuration: 20 },
  ]
  assert.equal(visualMediaForTimelineScene({
    scenes,
    visualTimeline: [{ order: 0, visualMedia: 'image-1', durationSeconds: 80 }],
  }, 0), 'image-1')
  assert.equal(visualMediaForTimelineScene({
    scenes,
    visualTimeline: [{ order: 0, visualMedia: 'image-1', durationSeconds: 80 }],
  }, 3), 'image-1')
  const split = {
    scenes,
    visualTimeline: [
      { order: 0, visualMedia: 'image-1', durationSeconds: 40 },
      { order: 1, visualMedia: 'image-2', durationSeconds: 40 },
    ],
  }
  assert.equal(visualMediaForTimelineScene(split, 1), 'image-1')
  assert.equal(visualMediaForTimelineScene(split, 2), 'image-2')
  assert.equal(visualMediaForTimelineScene({ scenes, visualTimeline: [] }, 0), null)
})

test('scene prompts prioritize narration and reject cross-zodiac cached media', async () => {
  const input = {
    heading: 'Career growth and support',
    narration: 'वित्तीय लाभ, promotion, professional collaboration and expert guidance.',
    existingPrompt: 'Taurus constellation with Saturn in deep blue space',
  }
  const prompt = buildSceneVisualPrompt(input)
  const search = buildPixabaySearchQuery(input)
  assert.match(prompt, /professional collaboration/)
  assert.match(prompt, /use astrology or celestial imagery only when explicitly required/i)
  assert.match(search, /Career growth and support/i)
  const payload = {
    find: async () => ({
      docs: [{
        id: 'aries-image',
        siteKey: 'blog-ai-scene',
        mimeType: 'image/jpeg',
        altText: 'Aries ram constellation in space',
        caption: 'Aries cosmic constellation',
      }],
    }),
  }
  const reused = await findReusableCachedVisual({
    payload,
    query: 'Taurus career financial support',
    videoFormat: 'short',
    usedMediaIds: new Set(),
  })
  assert.equal(reused, null)
})

test('final MP4 visual timeline places two selected images in equal first and second halves', { timeout: 30_000 }, async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'aheadterra-visual-timeline-'))
  try {
    const redPath = path.join(directory, 'red.png')
    const bluePath = path.join(directory, 'blue.png')
    const audioSourcePath = path.join(directory, 'audio-source.mp4')
    const outputPath = path.join(directory, 'final.mp4')
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=red:s=320x180:d=1', '-frames:v', '1', redPath])
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=blue:s=320x180:d=1', '-frames:v', '1', bluePath])
    await runFfmpeg(['-y', '-f', 'lavfi', '-i', 'color=c=black:s=320x180:d=4', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', audioSourcePath])
    await renderVisualTimelineVideo({
      visualPaths: [redPath, bluePath],
      audioSourcePath,
      outputPath,
      spec: { width: 320, height: 180, videoFormat: 'long' },
    })
    const duration = await probeMediaDuration(outputPath)
    assert.ok(Math.abs(duration - 4) < 0.3)
    const sample = async (time, filename) => {
      const file = path.join(directory, filename)
      await runFfmpeg(['-y', '-ss', String(time), '-i', outputPath, '-frames:v', '1', file])
      return sharp(file).raw().toBuffer({ resolveWithObject: true })
    }
    const first = await sample(0.5, 'first.png')
    const second = await sample(3, 'second.png')
    assert.ok(first.data[0] > first.data[2], 'first half should be red')
    assert.ok(second.data[2] > second.data[0], 'second half should be blue')
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})

test('primary thumbnail candidates use mocked provider and approve exactly one asset', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200 })
  const background = await sharp({
    create: { width: 1280, height: 720, channels: 3, background: '#123456' },
  }).jpeg().toBuffer()
  const job = {
    id: '507f1f77bcf86cd799439090',
    title: 'Taurus 2027',
    description: 'Money, career and practical opportunity.',
    script: 'Detailed Taurus 2027 financial narration.',
    status: 'script-ready',
    videoFormat: 'long',
    scenes: [{ order: 0, heading: 'Career', narration: 'Promotion and support.', status: 'pending' }],
  }
  let seq = 0
  let providerCalls = 0
  let releasedReservations = 0
  const payload = {
    db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
    async find({ collection, where }) {
      if (collection === 'ai-video-jobs') return { docs: [job] }
      if (collection === 'media-reconciliation-locks') return { docs: [] }
      return { docs: [] }
    },
    async findByID({ collection, id }) {
      return collection === 'ai-video-jobs' && id === job.id ? job : { id, url: 'https://media.aheadterra.com/aheadterra/media/public/background.jpg', filename: 'background.jpg', mimeType: 'image/jpeg' }
    },
    async create({ collection, data, file }) {
      if (collection === 'media-reconciliation-locks') return { id: `lock-${seq++}`, ...data }
      if (collection === 'public-media') {
        return {
          id: `media-${seq++}`,
          ...data,
          filename: file.name,
          mimeType: file.mimetype,
          url: `https://media.aheadterra.com/aheadterra/media/public/${file.name}`,
        }
      }
      return { id: `record-${seq++}`, ...data }
    },
    async update({ collection, id, data }) {
      Object.assign(job, data)
      return { ...job }
    },
    async delete() {},
  }
  try {
    const services = {
      reserveCloudflareImageSlot: async () => ({ release: async () => { releasedReservations += 1 } }),
      generateCloudflareSceneImage: async ({ prompt, width, height }) => {
        providerCalls += 1
        assert.equal(width, 1280)
        assert.equal(height, 720)
        assert.match(prompt, /no text, no letters/)
        return { buffer: background, mimeType: 'image/jpeg', filename: `background-${seq++}.jpg` }
      },
      headR2Object: async () => ({ contentLength: background.length }),
      fetchImpl: async () => new Response(null, { status: 200 }),
      downloadUrl: async (_url, outputPath) => { await writeFile(outputPath, background) },
    }
    const unconfirmed = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'generate-primary-thumbnails', jobId: job.id }),
    }), { getPayload: async () => payload, env: {}, services })
    assert.equal(unconfirmed.status, 409)
    const unconfirmedBody = await unconfirmed.json()
    assert.equal(unconfirmedBody.reason, 'primary_thumbnail_cost_confirmation_required')
    assert.equal(unconfirmedBody.estimatedNeurons, 312.6)

    const generated = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'generate-primary-thumbnails', jobId: job.id, confirmedEstimatedNeurons: true }),
    }), { getPayload: async () => payload, env: {}, services })
    assert.equal(generated.status, 200)
    const generatedBody = await generated.json()
    assert.equal(generatedBody.job.primaryThumbnailCandidates.length, 3)
    assert.equal(providerCalls, 3, 'one manual batch click makes exactly three provider calls')
    assert.ok(generatedBody.job.primaryThumbnailCandidates.every((candidate) => candidate.compositeMediaId))
    assert.equal(releasedReservations, 0, 'successful provider usage reservations remain persisted')

    const edited = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'update-primary-thumbnail',
        jobId: job.id,
        candidateIndex: 0,
        headline: 'TAURUS 2027 — MONEY & CAREER',
      }),
    }), { getPayload: async () => payload, env: {}, services })
    assert.equal(edited.status, 200)
    const editedBody = await edited.json()
    assert.equal(editedBody.job.primaryThumbnailCandidates[0].headline, 'TAURUS 2027 — MONEY & CAREER')
    assert.equal(editedBody.job.primaryThumbnailApproved, false)

    const regenerated = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'regenerate-primary-thumbnail',
        jobId: job.id,
        candidateIndex: 1,
        confirmedEstimatedNeurons: true,
      }),
    }), { getPayload: async () => payload, env: {}, services })
    assert.equal(regenerated.status, 200)
    assert.equal((await regenerated.json()).job.primaryThumbnailCandidates.length, 3)
    assert.equal(releasedReservations, 0)

    const approved = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'approve-primary-thumbnail', jobId: job.id, candidateIndex: 1 }),
    }), { getPayload: async () => payload, env: {}, services })
    const approvedBody = await approved.json()
    assert.equal(approvedBody.job.primaryThumbnailApproved, true)
    assert.equal(approvedBody.job.primaryThumbnailId, job.primaryThumbnailCandidates[1].compositeMedia)
  } finally {
    global.fetch = originalFetch
  }
})

test('primary thumbnail reservations distinguish uncertain and definite failures', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-quota', email: 'admin@aheadterra.com', role: 'useradmin' },
    }), { status: 200 })

    for (const [label, failure, expectedRetryStatus, expectedProviderCalls] of [
      ['timeout', Object.assign(new Error('request timed out'), { name: 'AbortError', code: 'cloudflare_ai_timeout', status: 502 }), 409, 1],
      ['connection drop', Object.assign(new Error('socket reset'), { code: 'cloudflare_ai_network_error', status: 502 }), 409, 1],
      ['pre-submit rejection', Object.assign(new Error('invalid prompt'), { code: 'invalid_visual_prompt', status: 400 }), 400, 2],
    ]) {
      const job = {
        id: '507f1f77bcf86cd799439095',
        title: `${label} thumbnail`,
        script: 'A complete script with a specific subject.',
        status: 'script-ready',
        videoFormat: 'long',
        scenes: [],
      }
      const locks = new Map()
      let lockSeq = 1
      let providerCalls = 0
      const payload = {
        db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
        async find({ collection, where }) {
          if (collection === 'ai-video-jobs') return { docs: [job] }
          if (collection === 'media-reconciliation-locks') {
            const records = [...locks.values()].filter((item) => (
              where?.lockKey?.equals
                ? item.lockKey === where.lockKey.equals
                : item.ownerId === where?.ownerId?.equals
            ))
            return { docs: records }
          }
          return { docs: [] }
        },
        async findByID({ id }) {
          return id === job.id ? job : null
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
      const request = (cloudflareRequestId) => new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({
          action: 'generate-primary-thumbnails',
          jobId: job.id,
          confirmedEstimatedNeurons: true,
          cloudflareRequestId,
        }),
      })
      const options = {
        getPayload: async () => payload,
        env: { CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' },
        services: {
          generateCloudflareSceneImage: async () => {
            providerCalls += 1
            throw failure
          },
        },
      }
      const first = await handleAiVideoRequest(request(), options)
      assert.equal(first.status, failure.status, label)
      const retained = [...locks.keys()].filter((key) => key.startsWith('cf-ai-img-slot:')).length
      assert.equal(retained, failure.code === 'invalid_visual_prompt' ? 0 : 1, `${label}: reservation persistence`)

      const retry = await handleAiVideoRequest(request(), options)
      assert.equal(retry.status, expectedRetryStatus, label)
      if (expectedRetryStatus === 409) {
        assert.equal((await retry.json()).reason, 'cloudflare_request_duplicate', label)
      }
      assert.equal(providerCalls, expectedProviderCalls, `${label}: duplicate provider call protection`)
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('primary thumbnail releases pre-submission claims and quota but retains both after uncertain submission', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-pre-submit', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200 })

  const job = {
    id: '507f1f77bcf86cd799439097',
    title: 'Pre-submission retry',
    script: 'A complete script with a specific subject.',
    status: 'script-ready',
    videoFormat: 'long',
    scenes: [],
  }
  const locks = new Map()
  const reservations = new Set()
  let lockSeq = 1
  let reservationSeq = 1
  let failSubmissionTransition = true
  let providerCalls = 0
  const payload = {
    db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
    async find({ collection, where }) {
      if (collection === 'ai-video-jobs') return { docs: [job] }
      if (collection === 'media-reconciliation-locks') {
        return {
          docs: [...locks.values()].filter((item) => (
            where?.lockKey?.equals
              ? item.lockKey === where.lockKey.equals
              : item.ownerId === where?.ownerId?.equals
          )),
        }
      }
      return { docs: [] }
    },
    async findByID({ id }) {
      return id === job.id ? job : null
    },
    async create({ collection, data }) {
      if (collection !== 'media-reconciliation-locks') throw new Error(`Unexpected create: ${collection}`)
      if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
      const record = { id: `lock-${lockSeq++}`, ...data }
      locks.set(data.lockKey, record)
      return record
    },
    async update({ collection, id, data }) {
      if (collection === 'media-reconciliation-locks') {
        const record = [...locks.values()].find((item) => item.id === id)
        if (failSubmissionTransition && data.payloadJson) {
          const nextState = JSON.parse(data.payloadJson).state
          if (nextState === 'provider_submission_pending') {
            failSubmissionTransition = false
            throw Object.assign(new Error('claim state update failed'), {
              code: 'payload_update_failed',
              status: 503,
            })
          }
        }
        Object.assign(record, data)
        return record
      }
      Object.assign(job, data)
      return job
    },
    async delete({ id }) {
      for (const [key, record] of locks) {
        if (record.id === id) return locks.delete(key)
      }
      return false
    },
  }
  const request = (cloudflareRequestId) => new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
    body: JSON.stringify({
      action: 'generate-primary-thumbnails',
      jobId: job.id,
      confirmedEstimatedNeurons: true,
      cloudflareRequestId,
    }),
  })
  const options = {
    getPayload: async () => payload,
    env: { CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' },
    services: {
      reserveCloudflareImageSlot: async () => {
        const reservationId = reservationSeq++
        reservations.add(reservationId)
        let released = false
        return {
          release: async () => {
            if (released) return
            released = true
            reservations.delete(reservationId)
          },
        }
      },
      generateCloudflareSceneImage: async () => {
        providerCalls += 1
        throw Object.assign(new Error('request timed out'), {
          name: 'AbortError',
          code: 'cloudflare_ai_timeout',
          status: 502,
        })
      },
    },
  }

  try {
    const preSubmissionFailure = await handleAiVideoRequest(request('pre-submit'), options)
    assert.equal(preSubmissionFailure.status, 503)
    assert.equal(providerCalls, 0)
    assert.equal(reservations.size, 0, 'pre-submission failure releases all three quota slots')
    assert.equal([...locks.keys()].filter((key) => key.startsWith('cf-ai-request:')).length, 0)
    assert.equal([...locks.keys()].filter((key) => key.startsWith('cf-ai-active:')).length, 0)

    const uncertainFailure = await handleAiVideoRequest(request('manual-retry'), options)
    assert.equal(uncertainFailure.status, 502)
    assert.equal(providerCalls, 1)
    assert.equal(reservations.size, 1, 'uncertain provider outcome retains the submitted candidate slot')
    assert.equal([...locks.keys()].filter((key) => key.startsWith('cf-ai-request:')).length, 1)

    const duplicate = await handleAiVideoRequest(request('another-manual-click'), options)
    assert.equal(duplicate.status, 409)
    assert.equal(providerCalls, 1, 'uncertain request blocks another provider submission')
    assert.equal(reservations.size, 1, 'duplicate click does not reserve additional quota')
  } finally {
    for (const id of reservations) reservations.delete(id)
    global.fetch = originalFetch
  }
})

test('concurrent duplicate primary requests persistently block a second provider call', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-concurrent', email: 'admin@aheadterra.com', role: 'useradmin' },
    }), { status: 200 })
    const job = {
      id: '507f1f77bcf86cd799439096',
      title: 'Concurrent thumbnail',
      script: 'A deterministic complete video script.',
      status: 'script-ready',
      videoFormat: 'long',
      scenes: [],
    }
    const locks = new Map()
    let lockSeq = 1
    let providerCalls = 0
    let releaseProvider
    const providerGate = new Promise((resolve) => { releaseProvider = resolve })
    const payload = {
          db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
      async find({ collection, where }) {
        if (collection === 'ai-video-jobs') return { docs: [job] }
        if (collection === 'media-reconciliation-locks') {
          const records = [...locks.values()].filter((item) => (
            where?.lockKey?.equals
              ? item.lockKey === where.lockKey.equals
              : item.ownerId === where?.ownerId?.equals
          ))
          return { docs: records }
        }
        return { docs: [] }
      },
      async findByID({ id }) {
        return id === job.id ? job : null
      },
      async create({ collection, data }) {
        if (collection !== 'media-reconciliation-locks') throw new Error(`Unexpected create: ${collection}`)
        if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
        const record = { id: `lock-${lockSeq++}`, ...data }
        locks.set(data.lockKey, record)
        return record
      },
      async delete({ id }) {
        for (const [key, record] of locks.entries()) {
          if (record.id === id) return locks.delete(key)
        }
        return false
      },
      async update({ data }) {
        Object.assign(job, data)
        return job
      },
    }
    const request = (cloudflareRequestId) => new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'generate-primary-thumbnails',
        jobId: job.id,
        confirmedEstimatedNeurons: true,
      }),
    })
    const options = {
      getPayload: async () => payload,
      env: { CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' },
      services: {
        generateCloudflareSceneImage: async () => {
          providerCalls += 1
          await providerGate
          throw Object.assign(new Error('connection dropped'), {
            code: 'cloudflare_ai_network_error',
            status: 502,
          })
        },
      },
    }
    const first = handleAiVideoRequest(request('click-a'), options)
    await new Promise((resolve) => setTimeout(resolve, 10))
    const duplicate = await handleAiVideoRequest(request('click-b'), options)
    assert.equal(duplicate.status, 409)
    assert.equal((await duplicate.json()).reason, 'cloudflare_request_duplicate')
    releaseProvider()
    const firstResponse = await first
    const firstBody = await firstResponse.json()
    if (providerCalls !== 1) throw new Error(`providerCalls=${providerCalls} body=${JSON.stringify(firstBody)}`)
    assert.equal(firstResponse.status, 502, JSON.stringify(firstBody))
    assert.equal(providerCalls, 1, `${firstBody.reason}: ${firstBody.message}`)
    assert.equal([...locks.keys()].filter((key) => key.startsWith('cf-ai-request:')).length, 1)
  } finally {
    global.fetch = originalFetch
  }
})

test('primary thumbnail resumes PublicMedia persistence from the durable provider result', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-recover', email: 'admin@aheadterra.com', role: 'useradmin' },
    }), { status: 200 })
    const background = await sharp({
      create: { width: 1280, height: 720, channels: 3, background: '#17324d' },
    }).jpeg().toBuffer()
    const job = {
      id: '507f1f77bcf86cd79943909d',
      title: 'Recovery thumbnail',
      script: 'A deterministic script for durable recovery.',
      status: 'script-ready',
      videoFormat: 'long',
      scenes: [],
    }
    const locks = new Map()
    let lockSeq = 1
    let mediaSeq = 1
    let providerCalls = 0
    let failPublicMedia = true
    let failJobUpdate = false
    const payload = {
      db: { collections: { 'media-reconciliation-locks': verifiedLockIndexModel() } },
      async find({ collection, where }) {
        if (collection === 'ai-video-jobs') return { docs: [job] }
        if (collection === 'media-reconciliation-locks') {
          const records = [...locks.values()].filter((item) => (
            where?.lockKey?.equals
              ? item.lockKey === where.lockKey.equals
              : item.ownerId === where?.ownerId?.equals
          ))
          return { docs: records }
        }
        return { docs: [] }
      },
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' && id === job.id ? job : null
      },
      async create({ collection, data, file }) {
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const record = { id: `lock-${lockSeq++}`, ...data }
          locks.set(data.lockKey, record)
          return record
        }
        if (collection === 'public-media') {
          if (failPublicMedia) throw new Error('simulated R2 persistence failure')
          return {
            id: `media-${mediaSeq++}`,
            ...data,
            filename: file.name,
            mimeType: file.mimetype,
            url: `https://media.aheadterra.com/aheadterra/media/public/${file.name}`,
          }
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
      async update({ collection, id, data }) {
        if (collection === 'media-reconciliation-locks') {
          const record = [...locks.values()].find((item) => item.id === id)
          if (!record) throw new Error(`Recovery lock not found: ${id}`)
          Object.assign(record, data)
          return record
        }
        Object.assign(job, data)
        if (failJobUpdate) {
          failJobUpdate = false
          throw new Error('simulated crash after job persistence')
        }
        return job
      },
      async delete({ id }) {
        for (const [key, record] of locks.entries()) {
          if (record.id === id) return locks.delete(key)
        }
        return false
      },
    }
    const options = {
      getPayload: async () => payload,
      env: { CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' },
      services: {
        reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
        generateCloudflareSceneImage: async () => {
          providerCalls += 1
          return {
            buffer: background,
            mimeType: 'image/jpeg',
            filename: `recovery-${providerCalls}.jpg`,
            width: 1280,
            height: 720,
            estimatedNeurons: 104.2,
          }
        },
        headR2Object: async () => ({ contentLength: background.length }),
        fetchImpl: async () => new Response(null, { status: 200 }),
      },
    }
    const request = (cloudflareRequestId) => new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'generate-primary-thumbnails',
        jobId: job.id,
        confirmedEstimatedNeurons: true,
        cloudflareRequestId,
      }),
    })
    assert.equal((await handleAiVideoRequest(request('attempt-1'), options)).status, 400)
    failPublicMedia = false
    failJobUpdate = true
    assert.equal((await handleAiVideoRequest(request('attempt-2'), options)).status, 400)
    const recovered = await handleAiVideoRequest(request('attempt-3'), options)
    const recoveredBody = await recovered.json()
    assert.equal(recovered.status, 200, JSON.stringify(recoveredBody))
    assert.equal(providerCalls, 3, 'retry reuses candidate 0 bytes and only generates genuinely new candidates 1 and 2')
    assert.equal(recoveredBody.job.primaryThumbnailCandidates.length, 3)
    assert.ok([...locks.values()].some((record) => (
      JSON.parse(record.payloadJson || '{}').state === 'completed'
    )))
  } finally {
    global.fetch = originalFetch
  }
})

test('supporting visual API permits zero through three valid image relationships', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200 })
  const job = {
    id: '507f1f77bcf86cd799439091',
    status: 'script-ready',
    videoMode: 'face-free-scenes',
    durationSeconds: 80,
    primaryThumbnailCandidates: [{
      candidateId: 'job-owned-candidate-3',
      headline: 'Supporting candidate',
      backgroundMedia: {
        id: '507f1f77bcf86cd799439094',
        mimeType: 'image/jpeg',
        filename: 'supporting-candidate.jpg',
        altText: 'Supporting candidate',
      },
    }],
    scenes: [
      {
        order: 0,
        heading: 'Career',
        narration: 'Scene 1',
        estimatedDuration: 20,
        status: 'pending',
        visualMedia: { id: '507f1f77bcf86cd799439092', mimeType: 'image/jpeg', filename: 'career.jpg', altText: 'Career' },
      },
      {
        order: 1,
        heading: 'Money',
        narration: 'Scene 2',
        estimatedDuration: 20,
        status: 'pending',
        visualMedia: { id: '507f1f77bcf86cd799439093', mimeType: 'image/jpeg', filename: 'money.jpg', altText: 'Money' },
      },
    ],
  }
  const mediaIds = new Set([
    '507f1f77bcf86cd799439092',
    '507f1f77bcf86cd799439093',
    '507f1f77bcf86cd799439094',
  ])
  const payload = {
    async findByID({ collection, id }) {
      if (collection === 'ai-video-jobs') return job
      if (collection === 'public-media' && mediaIds.has(id)) return { id, mimeType: 'image/jpeg', url: `https://media.aheadterra.com/aheadterra/media/public/${id}.jpg` }
      return null
    },
    async update({ data }) {
      Object.assign(job, data)
      return job
    },
  }
  try {
    const request = (visualMediaIds) => new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'update-visual-timeline', jobId: job.id, visualMediaIds }),
    })
    const fourthMediaId = '507f1f77bcf86cd799439095'
    const tooMany = await handleAiVideoRequest(request([...mediaIds, fourthMediaId]), { getPayload: async () => payload, env: {} })
    assert.equal(tooMany.status, 400)
    assert.equal((await tooMany.json()).reason, 'supporting_visual_limit')

    const unrelated = await handleAiVideoRequest(request([fourthMediaId]), { getPayload: async () => payload, env: {} })
    assert.equal(unrelated.status, 409)
    assert.equal((await unrelated.json()).reason, 'visual_media_not_owned_by_job')

    const split = await handleAiVideoRequest(request([
      '507f1f77bcf86cd799439092',
      '507f1f77bcf86cd799439093',
      '507f1f77bcf86cd799439094',
    ]), { getPayload: async () => payload, env: {} })
    assert.equal(split.status, 200)
    assert.deepEqual(job.visualTimeline.map((item) => item.durationSeconds), [80 / 3, 80 / 3, 80 / 3])
    assert.deepEqual(job.visualTimeline.map((item) => item.order), [0, 1, 2])
    assert.equal(job.visualTimelineApproved, false)

    const changedPreview = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'approve-visual-timeline',
        jobId: job.id,
        confirmed: true,
        visualTimeline: job.visualTimeline.slice().reverse().map((item, index) => ({ ...item, order: index })),
      }),
    }), { getPayload: async () => payload, env: {} })
    assert.equal(changedPreview.status, 409)
    assert.equal((await changedPreview.json()).reason, 'visual_timeline_changed')

    const approvalRequest = new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'approve-visual-timeline',
        jobId: job.id,
        confirmed: true,
        visualTimeline: job.visualTimeline,
      }),
    })
    const approved = await handleAiVideoRequest(approvalRequest, { getPayload: async () => payload, env: {} })
    assert.equal(approved.status, 200)
    assert.equal(job.visualTimelineApproved, true)
    assert.equal(job.visualTimelineWorkflowVersion, 2)
    assert.ok(job.visualTimelineApprovalSignature)

    const none = await handleAiVideoRequest(request([]), { getPayload: async () => payload, env: {} })
    assert.equal(none.status, 200)
    assert.deepEqual(job.visualTimeline, [])
    assert.equal(job.visualTimelineApproved, false)
    assert.equal(job.visualTimelineApprovalSignature, '')

    job.status = 'preview-ready'
    const finalize = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'finalize',
        jobId: job.id,
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 80,
      }),
    }), { getPayload: async () => payload, env: {} })
    const finalizeBody = await finalize.json()
    assert.equal(finalize.status, 409, JSON.stringify(finalizeBody))
    assert.equal(finalizeBody.reason, 'visual_timeline_approval_required')
  } finally {
    global.fetch = originalFetch
  }
})

test('direct preview approval cannot bypass the exact visual-timeline gate', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-direct-approve', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200 })
  try {
    const cases = [
      {
        label: 'valid exact version 2 approval',
        job: {
          visualTimelineWorkflowVersion: 2,
          visualTimeline: [],
          visualTimelineApproved: true,
          visualTimelineApprovalSignature: 'v1:none',
          visualTimelineApprovedAt: '2026-12-26T12:00:00.000Z',
        },
        expectedAllowed: true,
      },
      {
        label: 'legacy job with stale approval artifacts',
        job: {
          visualTimelineWorkflowVersion: 1,
          visualTimeline: [],
          visualTimelineApproved: true,
          visualTimelineApprovalSignature: 'v1:none',
          visualTimelineApprovedAt: '2026-12-24T12:00:00.000Z',
        },
        expectedAllowed: false,
      },
      {
        label: 'recovered legacy job without timeline workflow version',
        job: {
          visualTimelineWorkflowVersion: undefined,
          visualTimeline: [],
          visualTimelineApproved: false,
          visualTimelineApprovalSignature: '',
          visualTimelineApprovedAt: null,
        },
        expectedAllowed: false,
      },
      {
        label: 'version 2 stale signature',
        job: {
          visualTimelineWorkflowVersion: 2,
          visualTimeline: [],
          visualTimelineApproved: true,
          visualTimelineApprovalSignature: 'v1:stale',
          visualTimelineApprovedAt: '2026-12-26T12:00:00.000Z',
        },
        expectedAllowed: false,
      },
    ]
    const jobIds = [
      '507f1f77bcf86cd7994390f0',
      '507f1f77bcf86cd7994390f1',
      '507f1f77bcf86cd7994390f2',
      '507f1f77bcf86cd7994390f3',
    ]
    for (const [index, item] of cases.entries()) {
      const id = jobIds[index]
      const job = {
        id,
        title: 'Direct approve gate',
        status: 'preview-ready',
        outputUrl: `https://media.aheadterra.com/aheadterra/video/public/direct-${index}/video.mp4`,
        outputKey: `aheadterra/video/public/direct-${index}/video.mp4`,
        approved: false,
        scenes: [],
        ...item.job,
      }
      const payload = {
        async findByID({ collection, id: requested }) {
          return collection === 'ai-video-jobs' && requested === id ? structuredClone(job) : null
        },
        async update({ data }) {
          Object.assign(job, data)
          return structuredClone(job)
        },
      }
      const response = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({ action: 'approve', jobId: id }),
      }), { getPayload: async () => payload, env: {} })
      const body = await response.json()
      if (item.expectedAllowed) {
        assert.equal(response.status, 200, `${item.label}: ${JSON.stringify(body)}`)
        assert.equal(body.job.approved, true)
      } else {
        assert.equal(response.status, 409, `${item.label}: ${JSON.stringify(body)}`)
        assert.equal(body.reason, 'visual_timeline_approval_required')
        assert.equal(job.approved, false)
      }
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('legacy finalization compatibility requires reliable provenance and explicit approval for selected visuals', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-legacy', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200 })
  try {
    const cases = [
      {
        label: 'legacy without supporting visuals',
        job: {
          visualTimelineWorkflowVersion: undefined,
          createdAt: '2026-12-24T12:00:00.000Z',
          visualTimeline: [],
        },
        expected: 'visual_timeline_approval_required',
      },
      {
        label: 'legacy with supporting visuals',
        job: {
          visualTimelineWorkflowVersion: 1,
          createdAt: '2026-12-24T12:00:00.000Z',
          visualTimeline: [{ order: 0, visualMedia: '507f1f77bcf86cd799439097', durationSeconds: 60 }],
        },
        expected: 'visual_timeline_approval_required',
      },
      {
        label: 'legacy with no supporting visuals still requires explicit approval',
        job: {
          visualTimelineWorkflowVersion: 1,
          createdAt: '2026-12-24T12:00:00.000Z',
          visualTimeline: [],
          scenes: [{
            order: 0,
            heading: 'Legacy scene',
            narration: 'Legacy narration',
            estimatedDuration: 60,
            status: 'pending',
          }],
        },
        expected: 'visual_timeline_approval_required',
      },
      {
        label: 'new job without approval',
        job: {
          visualTimelineWorkflowVersion: 2,
          createdAt: '2026-12-24T12:00:00.000Z',
          visualTimeline: [],
        },
        expected: 'visual_timeline_approval_required',
      },
      {
        label: 'missing creation provenance',
        job: {
          visualTimelineWorkflowVersion: undefined,
          createdAt: undefined,
          visualTimeline: [],
        },
        expected: 'visual_timeline_approval_required',
      },
      {
        label: 'corrupt legacy approval state',
        job: {
          visualTimelineWorkflowVersion: 1,
          createdAt: '2026-12-24T12:00:00.000Z',
          visualTimeline: [],
          visualTimelineApproved: true,
          visualTimelineApprovalSignature: 'corrupt',
        },
        expected: 'visual_timeline_approval_required',
      },
    ]
    const jobIds = [
      '507f1f77bcf86cd799439098',
      '507f1f77bcf86cd799439099',
      '507f1f77bcf86cd79943909a',
      '507f1f77bcf86cd79943909b',
      '507f1f77bcf86cd79943909c',
      '507f1f77bcf86cd79943909e',
    ]
    for (const [index, item] of cases.entries()) {
      const id = jobIds[index]
      const job = {
        id,
        status: 'preview-ready',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        scenes: [],
        ...item.job,
      }
      const payload = {
        async findByID({ collection, id: requested }) {
          return collection === 'ai-video-jobs' && requested === id ? job : null
        },
        async update({ data }) {
          Object.assign(job, data)
          return job
        },
      }
      const response = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({
          action: 'finalize',
          jobId: id,
          videoFormat: 'short',
          videoMode: 'face-free-scenes',
          durationSeconds: 60,
        }),
      }), { getPayload: async () => payload, env: {} })
      const body = await response.json()
      assert.equal(body.reason, item.expected, `${item.label}: ${JSON.stringify(body)}`)
      assert.equal(response.status, 409, item.label)
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('YouTube thumbnail upload waits for processingDetails succeeded, calls thumbnails.set, verifies returned image pixels, and never calls thumbnails.list', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'aheadterra-youtube-thumbnail-'))
  const thumbnailPath = path.join(directory, 'thumbnail.jpg')
  const approvedBuffer = await sharp({
    create: { width: 108, height: 192, channels: 3, background: { r: 24, g: 64, b: 140 } },
  }).jpeg({ quality: 92 }).toBuffer()
  const mismatchedBuffer = await sharp({
    create: { width: 108, height: 192, channels: 3, background: { r: 230, g: 180, b: 20 } },
  }).jpeg({ quality: 92 }).toBuffer()
  await writeFile(thumbnailPath, approvedBuffer)
  const noSleep = async () => {}
  try {
    // 1. Processing delay + successful verification (never calls thumbnails.list or guesses oar2.jpg)
    {
      const calls = []
      let procCalls = 0
      const verified = await uploadAndVerifyYouTubeThumbnail({
        videoId: 'L0-lHr_q6zI',
        thumbnailPath,
        accessToken: 'secret-token',
        maxAttempts: 5,
        pollIntervalMs: 1,
        sleepImpl: noSleep,
        fetchImpl: async (url, init = {}) => {
          const u = String(url)
          calls.push(u)
          assert.doesNotMatch(u, /\/thumbnails\?/, 'Must never call thumbnails.list')
          assert.doesNotMatch(u, /oar2\.jpg/, 'Must never construct/guess oar2.jpg')
          if (u.includes('part=processingDetails')) {
            assert.equal(init.headers.Authorization, 'Bearer secret-token')
            procCalls += 1
            const status = procCalls < 3 ? 'processing' : 'succeeded'
            return new Response(JSON.stringify({ items: [{ processingDetails: { processingStatus: status } }] }), { status: 200 })
          }
          if (u.includes('/upload/youtube/v3/thumbnails/set')) {
            assert.equal(init.headers.Authorization, 'Bearer secret-token')
            assert.equal(procCalls, 3, 'thumbnails.set must only be called after processingStatus === succeeded')
            return new Response(JSON.stringify({
              items: [{ maxres: { url: 'https://i.ytimg.com/vi/L0-lHr_q6zI/custom-returned.jpg' } }],
            }), { status: 200 })
          }
          if (u === 'https://i.ytimg.com/vi/L0-lHr_q6zI/custom-returned.jpg') {
            return new Response(approvedBuffer, { status: 200, headers: { 'content-type': 'image/jpeg' } })
          }
          throw new Error(`Unexpected URL: ${u}`)
        },
      })
      assert.equal(verified.videoId, 'L0-lHr_q6zI')
      assert.equal(verified.processingStatus, 'succeeded')
      assert.equal(verified.processingAttempts, 3)
      assert.equal(verified.verifyAttempts, 1)
      assert.equal(verified.verified, true)
      assert.equal(verified.returnedUrl, 'https://i.ytimg.com/vi/L0-lHr_q6zI/custom-returned.jpg')
      assert.equal(verified.matchMode, 'direct')
      assert.ok(verified.mad <= 5, `Expected low MAD for matching image, got ${verified.mad}`)
      assert.equal(calls.length, 5)
    }

    // 1b. Pillarboxed 16:9 returned for approved 9:16 (simulating YouTube dark sidebars around center strip)
    {
      const centerStrip = await sharp(approvedBuffer).resize(108, 192, { fit: 'fill' }).toBuffer()
      const pillarboxed16x9 = await sharp({
        create: { width: 342, height: 192, channels: 3, background: { r: 20, g: 16, b: 17 } },
      })
        .composite([{ input: centerStrip, left: 117, top: 0 }])
        .jpeg({ quality: 92 })
        .toBuffer()
      const verifiedPillarbox = await uploadAndVerifyYouTubeThumbnail({
        videoId: 'L0-lHr_q6zI',
        thumbnailPath,
        accessToken: 'secret-token',
        maxAttempts: 2,
        sleepImpl: noSleep,
        fetchImpl: async (url) => {
          const u = String(url)
          if (u.includes('part=processingDetails')) {
            return new Response(JSON.stringify({ items: [{ processingDetails: { processingStatus: 'succeeded' } }] }), { status: 200 })
          }
          if (u.includes('/upload/youtube/v3/thumbnails/set')) {
            return new Response(JSON.stringify({
              items: [{ maxres: { url: 'https://i.ytimg.com/vi/L0-lHr_q6zI/maxresdefault.jpg' } }],
            }), { status: 200 })
          }
          if (u === 'https://i.ytimg.com/vi/L0-lHr_q6zI/maxresdefault.jpg') {
            return new Response(pillarboxed16x9, { status: 200, headers: { 'content-type': 'image/jpeg' } })
          }
          throw new Error(`Unexpected URL: ${u}`)
        },
      })
      assert.equal(verifiedPillarbox.verified, true)
      assert.equal(verifiedPillarbox.matchMode, 'pillarbox-center')
      assert.ok(verifiedPillarbox.mad < 5, `Expected low MAD for pillarboxed center strip, got ${verifiedPillarbox.mad}`)
    }

    // 1c. Unrelated 16:9 auto-generated frame for approved 9:16 is still rejected
    {
      const unrelated16x9 = await sharp({
        create: { width: 342, height: 192, channels: 3, background: { r: 220, g: 160, b: 25 } },
      }).jpeg({ quality: 92 }).toBuffer()
      await assert.rejects(
        () => uploadAndVerifyYouTubeThumbnail({
          videoId: 'L0-lHr_q6zI',
          thumbnailPath,
          accessToken: 'secret-token',
          maxAttempts: 2,
          maxVerifyAttempts: 1,
          sleepImpl: noSleep,
          fetchImpl: async (url) => {
            const u = String(url)
            if (u.includes('part=processingDetails')) {
              return new Response(JSON.stringify({ items: [{ processingDetails: { processingStatus: 'succeeded' } }] }), { status: 200 })
            }
            if (u.includes('/upload/youtube/v3/thumbnails/set')) {
              return new Response(JSON.stringify({
                items: [{ maxres: { url: 'https://i.ytimg.com/vi/L0-lHr_q6zI/maxresdefault.jpg' } }],
              }), { status: 200 })
            }
            if (u === 'https://i.ytimg.com/vi/L0-lHr_q6zI/maxresdefault.jpg') {
              return new Response(unrelated16x9, { status: 200, headers: { 'content-type': 'image/jpeg' } })
            }
            throw new Error(`Unexpected URL: ${u}`)
          },
        }),
        (err) => err?.code === 'youtube_thumbnail_mismatch' && err.mad > 18,
      )
    }

    // 2. Processing timeout & processing failed never call thumbnails.set
    {
      let setCalled = false
      let procCalls = 0
      await assert.rejects(
        () => uploadAndVerifyYouTubeThumbnail({
          videoId: 'L0-lHr_q6zI',
          thumbnailPath,
          accessToken: 'secret-token',
          maxAttempts: 3,
          pollIntervalMs: 1,
          timeoutMs: 5000,
          sleepImpl: noSleep,
          fetchImpl: async (url) => {
            const u = String(url)
            if (u.includes('/thumbnails/set')) {
              setCalled = true
              return new Response('{}', { status: 200 })
            }
            procCalls += 1
            return new Response(JSON.stringify({ items: [{ processingDetails: { processingStatus: 'processing' } }] }), { status: 200 })
          },
        }),
        (err) => err?.code === 'youtube_processing_timeout' && /did not reach "succeeded" within 3 attempts/.test(err.message),
      )
      assert.equal(procCalls, 3)
      assert.equal(setCalled, false)

      await assert.rejects(
        () => uploadAndVerifyYouTubeThumbnail({
          videoId: 'L0-lHr_q6zI',
          thumbnailPath,
          accessToken: 'secret-token',
          maxAttempts: 3,
          pollIntervalMs: 1,
          sleepImpl: noSleep,
          fetchImpl: async (url) => {
            if (String(url).includes('/thumbnails/set')) setCalled = true
            return new Response(JSON.stringify({ items: [{ processingDetails: { processingStatus: 'failed' } }] }), { status: 200 })
          },
        }),
        (err) => err?.code === 'youtube_processing_failed' && /failed/.test(err.message),
      )
      assert.equal(setCalled, false)
    }

    // 3. Thumbnail upload HTTP failure surfaces clearly
    await assert.rejects(
      () => uploadAndVerifyYouTubeThumbnail({
        videoId: 'L0-lHr_q6zI',
        thumbnailPath,
        accessToken: 'secret-token',
        maxAttempts: 2,
        sleepImpl: noSleep,
        fetchImpl: async (url) => (
          String(url).includes('part=processingDetails')
            ? new Response(JSON.stringify({ items: [{ processingDetails: { processingStatus: 'succeeded' } }] }), { status: 200 })
            : new Response('{}', { status: 500 })
        ),
      }),
      /thumbnail upload returned HTTP 500/,
    )

    // 4. Thumbnail pixel mismatch fails even when snippet.thumbnails metadata is present
    {
      let snippetCalls = 0
      await assert.rejects(
        () => uploadAndVerifyYouTubeThumbnail({
          videoId: 'L0-lHr_q6zI',
          thumbnailPath,
          accessToken: 'secret-token',
          maxAttempts: 2,
          maxVerifyAttempts: 2,
          pollIntervalMs: 1,
          sleepImpl: noSleep,
          fetchImpl: async (url) => {
            const u = String(url)
            if (u.includes('part=processingDetails')) {
              return new Response(JSON.stringify({ items: [{ processingDetails: { processingStatus: 'succeeded' } }] }), { status: 200 })
            }
            if (u.includes('/thumbnails/set')) {
              return new Response('{}', { status: 200 })
            }
            if (u.includes('part=snippet')) {
              snippetCalls += 1
              return new Response(JSON.stringify({
                items: [{ snippet: { thumbnails: { high: { url: 'https://i.ytimg.com/vi/L0-lHr_q6zI/wrong-default.jpg' } } } }],
              }), { status: 200 })
            }
            if (u === 'https://i.ytimg.com/vi/L0-lHr_q6zI/wrong-default.jpg') {
              return new Response(mismatchedBuffer, { status: 200, headers: { 'content-type': 'image/jpeg' } })
            }
            throw new Error(`Unexpected URL: ${u}`)
          },
        }),
        (err) => err?.code === 'youtube_thumbnail_mismatch' && err.mad > 18 && err.returnedUrl.includes('wrong-default.jpg'),
      )
      assert.equal(snippetCalls, 2)
    }
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
})
