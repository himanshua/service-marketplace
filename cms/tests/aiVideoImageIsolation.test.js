import test from 'node:test'
import assert from 'node:assert/strict'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import { generateCloudflareSceneImage } from '../lib/cloudflareSceneImages.js'

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

function createPayload(job, seedMedia = [], findCalls = {}) {
  const media = new Map(seedMedia.map((item) => [String(item.id), item]))
  const locks = new Map()
  let mediaSequence = 1
  let lockSequence = 1
  const lockModel = {
    collection: {
      indexes: async () => [{ name: 'lockKey_1', key: { lockKey: 1 }, unique: true }],
    },
  }
  const hydrateJob = () => ({
    ...job,
    primaryThumbnailCandidates: (job.primaryThumbnailCandidates || []).map((candidate) => ({
      ...candidate,
      backgroundMedia: media.get(String(candidate.backgroundMedia?.id || candidate.backgroundMedia))
        || candidate.backgroundMedia,
      compositeMedia: media.get(String(candidate.compositeMedia?.id || candidate.compositeMedia))
        || candidate.compositeMedia,
    })),
    scenes: (job.scenes || []).map((scene) => ({
      ...scene,
      visualMedia: media.get(String(scene.visualMedia?.id || scene.visualMedia))
        || scene.visualMedia,
      visualCandidates: (scene.visualCandidates || []).map((candidate) => ({
        ...candidate,
        visualMedia: media.get(String(candidate.visualMedia?.id || candidate.visualMedia))
          || candidate.visualMedia,
      })),
      selectedVisualCandidates: (scene.selectedVisualCandidates || []).map((candidate) => ({
        ...candidate,
        visualMedia: media.get(String(candidate.visualMedia?.id || candidate.visualMedia))
          || candidate.visualMedia,
      })),
    })),
  })

  return {
    media,
    locks,
    payload: {
      db: { collections: { 'media-reconciliation-locks': lockModel } },
      async find({ collection, where }) {
        if (collection === 'public-media') findCalls.cache = (findCalls.cache || 0) + 1
        if (collection !== 'media-reconciliation-locks') return { docs: [] }
        return {
          docs: [...locks.values()].filter((item) => (
            (!where?.lockKey?.equals || item.lockKey === where.lockKey.equals)
            && (!where?.ownerId?.equals || item.ownerId === where.ownerId.equals)
          )),
        }
      },
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs' && String(id) === String(job.id)) return hydrateJob()
        if (collection === 'public-media') return media.get(String(id)) || null
        return null
      },
      async create({ collection, data, file }) {
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const item = { id: `lock-${lockSequence++}`, ...data }
          locks.set(data.lockKey, item)
          return item
        }
        if (collection === 'public-media') {
          const id = `507f1f77bcf86cd799439${String(mediaSequence++).padStart(3, '0')}`
          const item = {
            id,
            ...data,
            filename: file?.name || data.filename || `${id}.png`,
            mimeType: file?.mimetype || data.mimeType || 'image/png',
            url: `https://media.aheadterra.com/${file?.name || data.filename || `${id}.png`}`,
          }
          media.set(id, item)
          return item
        }
        throw new Error(`Unexpected collection create: ${collection}`)
      },
      async update({ collection, id, data }) {
        if (collection === 'media-reconciliation-locks') {
          const item = [...locks.values()].find((record) => record.id === id)
          if (!item) throw new Error(`Missing lock ${id}`)
          Object.assign(item, data)
          return item
        }
        if (collection === 'ai-video-jobs' && String(id) === String(job.id)) {
          Object.assign(job, data)
          return hydrateJob()
        }
        if (collection === 'public-media') {
          const item = media.get(String(id))
          Object.assign(item, data)
          return item
        }
        throw new Error(`Unexpected collection update: ${collection}`)
      },
      async delete({ collection, id }) {
        if (collection === 'media-reconciliation-locks') {
          for (const [key, record] of locks) {
            if (record.id === id) return locks.delete(key)
          }
        }
        return false
      },
    },
  }
}

function makeRequest(body) {
  return new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function mediaId(sequence) {
  return `507f1f77bcf86cd799439${String(sequence).padStart(3, '0')}`
}

test('FLUX request is boundary-bearing multipart and provider diagnostics redact credentials', async () => {
  let capturedRequest
  await assert.rejects(
    () => generateCloudflareSceneImage({
      prompt: 'Taurus career opportunities',
      videoFormat: 'long',
      width: 1280,
      height: 720,
      env: {
        CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
        CLOUDFLARE_ACCOUNT_ID: 'test-account',
        CLOUDFLARE_AI_API_TOKEN: 'test-bearer-secret',
      },
      fetchImpl: async (request) => {
        capturedRequest = request
        return new Response(JSON.stringify({
          success: false,
          errors: [{
            code: 1001,
            message: 'The following field is invalid: Payload Json; Authorization: Bearer test-bearer-secret; api_token=provider-secret',
          }],
        }), { status: 400, headers: { 'Content-Type': 'application/json' } })
      },
    }),
    (error) => {
      assert.equal(error.cloudflareStatus, 400)
      assert.match(error.message, /Payload Json/)
      assert.doesNotMatch(error.message, /test-bearer-secret|provider-secret/)
      assert.match(error.message, /\[redacted\]/)
      return true
    },
  )

  assert.ok(capturedRequest instanceof Request)
  assert.match(capturedRequest.headers.get('content-type'), /^multipart\/form-data; boundary=/)
  const form = await capturedRequest.clone().formData()
  assert.equal(form.get('prompt'), 'Taurus career opportunities')
  assert.equal(form.get('width'), '1280')
  assert.equal(form.get('height'), '720')
  assert.equal(form.get('steps'), null)
})

test('one manual click creates three isolated Taurus 16:9 candidates selectable in the full timeline', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-taurus', email: 'admin@example.test', role: 'useradmin' },
  }), { status: 200 })

  const ariesBackground = {
    id: mediaId(90),
    mimeType: 'image/jpeg',
    altText: 'Aries ram in a red cosmic sky',
    url: 'https://media.aheadterra.com/aries-old.jpg',
  }
  const ariesComposite = {
    id: mediaId(91),
    mimeType: 'image/jpeg',
    altText: 'Aries 2026',
    url: 'https://media.aheadterra.com/aries-old-composite.jpg',
  }
  const job = {
    id: '507f1f77bcf86cd799439001',
    title: 'Taurus 2027',
    description: 'Taurus career, money and practical opportunities.',
    script: 'Taurus receives career support and steady financial progress.',
    status: 'script-ready',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 90,
    primaryThumbnailCandidates: [{
      candidateId: 'stale-aries-candidate',
      headline: 'Aries 2026',
      visualPrompt: 'Aries ram and red cosmic sky',
      designVariant: 'stale',
      backgroundMedia: ariesBackground.id,
      compositeMedia: ariesComposite.id,
    }],
    primaryThumbnail: ariesComposite.id,
    primaryThumbnailApproved: true,
    scenes: [],
  }
  const { payload, media } = createPayload(job, [ariesBackground, ariesComposite])
  const prompts = []
  let providerCalls = 0

  try {
    const response = await handleAiVideoRequest(makeRequest({
      action: 'generate-primary-thumbnails',
      jobId: job.id,
      confirmedEstimatedNeurons: true,
      cloudflareRequestId: 'taurus-manual-click',
    }), {
      getPayload: async () => payload,
      env: { CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' },
      services: {
        cloudflareIndexVerified: true,
        reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
        generateCloudflareSceneImage: async ({ prompt, width, height }) => {
          providerCalls += 1
          prompts.push(prompt)
          assert.equal(width, 1280)
          assert.equal(height, 720)
          assert.match(prompt, /Taurus 2027/i)
          assert.doesNotMatch(prompt, /Aries/i)
          return { buffer: TINY_PNG, mimeType: 'image/png', filename: `candidate-${providerCalls}.png` }
        },
        headR2Object: async () => ({ contentLength: TINY_PNG.length }),
      },
    })

    const body = await response.json()
    assert.equal(response.status, 200, JSON.stringify(body))
    assert.equal(providerCalls, 3)
    assert.equal(new Set(prompts).size, 3)
    assert.equal(body.job.primaryThumbnailCandidates.length, 3)
    assert.equal(new Set(body.job.primaryThumbnailCandidates.map((item) => item.candidateId)).size, 3)
    assert.deepEqual(
      body.job.primaryThumbnailCandidates.map((item) => item.designVariant),
      ['editorial', 'outcome', 'documentary'],
    )
    assert.ok(body.job.primaryThumbnailCandidates.every((item) => (
      media.get(item.backgroundMediaId)?.altText.toLowerCase().includes('taurus 2027')
      && !media.get(item.backgroundMediaId)?.altText.toLowerCase().includes('aries')
    )), JSON.stringify(body.job.primaryThumbnailCandidates.map((item) => ({
      backgroundMediaId: item.backgroundMediaId,
      media: media.get(item.backgroundMediaId),
    }))))

    const candidateIds = body.job.primaryThumbnailCandidates.map((item) => item.backgroundMediaId)
    const timelineResponse = await handleAiVideoRequest(makeRequest({
      action: 'update-visual-timeline',
      jobId: job.id,
      visualMediaIds: candidateIds,
    }), { getPayload: async () => payload, env: {} })
    const timelineBody = await timelineResponse.json()
    assert.equal(timelineResponse.status, 200, JSON.stringify(timelineBody))
    assert.equal(timelineBody.job.visualTimeline.length, 3)
    assert.deepEqual(timelineBody.job.visualTimeline.map((item) => item.order), [0, 1, 2])
    assert.ok(timelineBody.job.visualTimeline.every((item) => Math.abs(item.durationSeconds - 30) < 0.001))
  } finally {
    global.fetch = originalFetch
  }
})

test('uncertain fresh-scene failure retains its quota slot and preserves approved media without retry', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-taurus-scene', email: 'admin@example.test', role: 'useradmin' },
  }), { status: 200 })
  const oldAries = {
    id: mediaId(92),
    mimeType: 'image/jpeg',
    altText: 'Aries ram constellation',
    url: 'https://media.aheadterra.com/aries-scene.jpg',
    sourceProvider: 'nasa',
  }
  const job = {
    id: '507f1f77bcf86cd799439002',
    title: 'Taurus 2027',
    status: 'script-ready',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 90,
    scenes: [{
      order: 0,
      heading: 'Scene 1',
      narration: 'Taurus receives practical career support.',
      visualPrompt: 'Aries ram in space',
      visualMedia: oldAries,
      visualApproved: true,
      status: 'pending',
    }],
  }
  const sourceCalls = { nasa: 0, wikimedia: 0, pixabay: 0, cache: 0 }
  const { payload } = createPayload(job, [oldAries], sourceCalls)
  let providerCalls = 0
  let reservationCalls = 0
  let reservationReleases = 0

  try {
    const response = await handleAiVideoRequest(makeRequest({
      action: 'generate-scene-images',
      jobId: job.id,
      sceneIndex: 0,
      replaceExisting: true,
      bypassCache: true,
      generateCandidates: true,
    }), {
      getPayload: async () => payload,
      env: {
        CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
        CLOUDFLARE_DAILY_NEURON_LIMIT: '9000',
        NASA_MEDIA_ENABLED: 'true',
        WIKIMEDIA_MEDIA_ENABLED: 'true',
        PIXABAY_STOCK_ENABLED: 'true',
      },
      services: {
        cloudflareIndexVerified: true,
        reserveCloudflareImageSlot: async (_payload, format, _env, _now, width, height) => {
          reservationCalls += 1
          assert.equal(format, 'long')
          assert.equal(width, 1280)
          assert.equal(height, 720)
          return { release: async () => { reservationReleases += 1 } }
        },
        generateCloudflareSceneImage: async ({ prompt }) => {
          providerCalls += 1
          assert.match(prompt, /Taurus 2027/i)
          assert.doesNotMatch(prompt, /Aries/i)
          throw Object.assign(
            new Error('Cloudflare Workers AI request timed out after submission'),
            { code: 'cloudflare_ai_failed', status: 502, cloudflareStatus: 504 },
          )
        },
        searchNasaMedia: async () => { sourceCalls.nasa += 1; return [] },
        searchWikimediaMedia: async () => { sourceCalls.wikimedia += 1; return [] },
        searchPixabayVideos: async () => { sourceCalls.pixabay += 1; return [] },
      },
    })

    const body = await response.json()
    assert.equal(response.status, 502)
    assert.equal(providerCalls, 1)
    assert.equal(reservationCalls, 3)
    assert.equal(reservationReleases, 2, 'Unsubmitted reservations are released without retrying the failed submission')
    assert.deepEqual(sourceCalls, { nasa: 0, wikimedia: 0, pixabay: 0, cache: 0 })
    assert.equal(body.job.scenes[0].visualMediaId, oldAries.id)
    assert.equal(body.job.scenes[0].visualMediaUrl, oldAries.url)
    assert.equal(body.job.scenes[0].visualApproved, true)
    assert.match(body.job.scenes[0].visualPrompt, /Aries/i)
    assert.equal(body.sceneErrors[0].reason, 'cloudflare_ai_failed')
    assert.match(body.sceneErrors[0].message, /timed out/)
  } finally {
    global.fetch = originalFetch
  }
})

test('fresh scene replacement stores three isolated 16:9 candidates for manual selection and approval', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-taurus-scene-success', email: 'admin@example.test', role: 'useradmin' },
  }), { status: 200 })
  const oldAries = {
    id: mediaId(93),
    mimeType: 'image/jpeg',
    altText: 'Aries ram constellation',
    url: 'https://media.aheadterra.com/aries-scene-old.jpg',
  }
  const secondSceneMedia = {
    id: mediaId(94),
    mimeType: 'image/jpeg',
    altText: 'Unrelated scene visual',
    url: 'https://media.aheadterra.com/unrelated-scene.jpg',
  }
  const job = {
    id: '507f1f77bcf86cd799439003',
    title: 'Taurus 2027',
    status: 'script-ready',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 90,
    scenes: [{
      order: 0,
      heading: 'Scene 1',
      narration: 'Taurus receives practical career support.',
      visualPrompt: 'Aries ram in space',
      visualMedia: oldAries,
      visualApproved: true,
      status: 'pending',
    }, {
      order: 1,
      heading: 'Scene 2',
      narration: 'A separate scene remains unchanged.',
      visualMedia: secondSceneMedia,
      visualApproved: true,
      status: 'pending',
    }],
  }
  const { payload, media } = createPayload(job, [oldAries, secondSceneMedia])
  const providerPrompts = []
  let reservationCalls = 0
  let reservationReleases = 0

  try {
    const response = await handleAiVideoRequest(makeRequest({
      action: 'generate-scene-images',
      jobId: job.id,
      sceneIndex: 0,
      replaceExisting: true,
      bypassCache: true,
      generateCandidates: true,
    }), {
      getPayload: async () => payload,
      env: {
        CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
        CLOUDFLARE_DAILY_NEURON_LIMIT: '9000',
      },
      services: {
        cloudflareIndexVerified: true,
        reserveCloudflareImageSlot: async (_payload, format, _env, _now, width, height) => {
          reservationCalls += 1
          assert.equal(format, 'long')
          assert.equal(width, 1280)
          assert.equal(height, 720)
          return { release: async () => { reservationReleases += 1 } }
        },
        generateCloudflareSceneImage: async ({ prompt, videoFormat, width, height }) => {
          providerPrompts.push(prompt)
          assert.equal(videoFormat, 'long')
          assert.equal(width, 1280)
          assert.equal(height, 720)
          assert.match(prompt, /Taurus 2027/i)
          assert.doesNotMatch(prompt, /Aries/i)
          return {
            buffer: Buffer.concat([TINY_PNG, Buffer.from([providerPrompts.length])]),
            mimeType: 'image/png',
            filename: `taurus-fresh-${providerPrompts.length}.png`,
            width,
            height,
            estimatedNeurons: 105,
          }
        },
        headR2Object: async () => ({ contentLength: TINY_PNG.length }),
      },
    })

    const body = await response.json()
    assert.equal(response.status, 200, JSON.stringify(body))
    assert.equal(body.generatedCount, 1)
    assert.equal(body.candidateCount, 3)
    assert.equal(body.sourceCounts.cloudflare, 3)
    assert.equal(body.totalNeuronsEstimated, 315)
    assert.equal(providerPrompts.length, 3)
    assert.equal(new Set(providerPrompts).size, 3, 'Composition prompts are distinct')
    assert.equal(reservationCalls, 3)
    assert.equal(reservationReleases, 0, 'Successful provider reservations remain accounted')

    const candidates = body.job.scenes[0].visualCandidates
    assert.equal(candidates.length, 3)
    assert.equal(new Set(candidates.map((candidate) => candidate.visualMediaId)).size, 3)
    for (const candidate of candidates) {
      const newVisual = media.get(candidate.visualMediaId)
      assert.match(newVisual.altText, /Taurus 2027/i)
      assert.doesNotMatch(newVisual.altText, /Aries/i)
      assert.equal(newVisual.sourceWidth, 1280)
      assert.equal(newVisual.sourceHeight, 720)
      assert.equal(candidate.visualMediaUrl, newVisual.url)
    }
    assert.equal(body.job.scenes[0].visualMediaId, oldAries.id, 'Fresh candidates do not silently select one')
    assert.equal(body.job.scenes[0].visualApproved, true, 'An existing approval is preserved until selection')
    assert.equal(body.job.scenes[1].visualMediaId, secondSceneMedia.id)
    assert.equal(body.job.scenes[1].visualCandidates.length, 0, 'Candidates are attached only to the requested scene')

    const foreignSceneSelection = await handleAiVideoRequest(makeRequest({
      action: 'update-face-free-options',
      jobId: job.id,
      sceneIndex: 1,
      visualCandidateId: candidates[0].candidateId,
    }), { getPayload: async () => payload, env: {} })
    assert.equal(foreignSceneSelection.status, 409, 'A candidate cannot be selected for another scene')

    const selectionResponse = await handleAiVideoRequest(makeRequest({
      action: 'update-face-free-options',
      jobId: job.id,
      sceneIndex: 0,
      visualCandidateId: candidates[1].candidateId,
    }), { getPayload: async () => payload, env: {} })
    const selectionBody = await selectionResponse.json()
    assert.equal(selectionResponse.status, 200, JSON.stringify(selectionBody))
    assert.equal(selectionBody.job.scenes[0].visualMediaId, candidates[1].visualMediaId)
    assert.equal(selectionBody.job.scenes[0].visualApproved, false, 'Changing the selected image clears approval')

    const approvalResponse = await handleAiVideoRequest(makeRequest({
      action: 'update-face-free-options',
      jobId: job.id,
      sceneIndex: 0,
      visualApproved: true,
    }), { getPayload: async () => payload, env: {} })
    const approvalBody = await approvalResponse.json()
    assert.equal(approvalResponse.status, 200, JSON.stringify(approvalBody))
    assert.equal(approvalBody.job.scenes[0].visualApproved, true, 'Approval remains a separate explicit action')
  } finally {
    global.fetch = originalFetch
  }
})

test('scene candidate selection and approval cannot be combined in one request', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-candidate-approval', email: 'admin@example.test', role: 'useradmin' },
  }), { status: 200 })
  const candidateMedia = {
    id: mediaId(95),
    mimeType: 'image/png',
    altText: 'Scene candidate',
    url: 'https://media.aheadterra.com/scene-candidate.png',
  }
  const job = {
    id: '507f1f77bcf86cd799439005',
    title: 'Taurus 2027',
    status: 'script-ready',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 90,
    scenes: [{
      order: 0,
      heading: 'Scene 1',
      narration: 'Taurus receives practical career support.',
      visualCandidates: [{
        candidateId: 'candidate-taurus-1',
        visualMedia: candidateMedia.id,
        visualPrompt: 'Composition 1: a wide setting.',
      }],
      visualApproved: false,
      status: 'pending',
    }],
  }
  const { payload } = createPayload(job, [candidateMedia])

  try {
    const response = await handleAiVideoRequest(makeRequest({
      action: 'update-face-free-options',
      jobId: job.id,
      sceneIndex: 0,
      visualCandidateId: 'candidate-taurus-1',
      visualApproved: true,
    }), { getPayload: async () => payload, env: {} })
    const body = await response.json()

    assert.equal(response.status, 400)
    assert.equal(body.reason, 'scene_candidate_selection_and_approval_must_be_separate')
    assert.equal(job.scenes[0].visualMedia, undefined, 'Rejected requests must not select the candidate')
    assert.equal(job.scenes[0].visualApproved, false, 'Rejected requests must not approve the candidate')
  } finally {
    global.fetch = originalFetch
  }
})

test('scene selection persists all three owned candidate IDs and image URLs in candidate order', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-scene-sequence', email: 'admin@example.test', role: 'useradmin' },
  }), { status: 200 })
  const candidateMedia = [101, 102, 103].map((suffix, index) => ({
    id: mediaId(suffix),
    mimeType: 'image/png',
    altText: `Scene candidate ${index + 1}`,
    url: `https://media.aheadterra.com/scene-sequence-${index + 1}.png`,
  }))
  const candidates = candidateMedia.map((visualMedia, index) => ({
    candidateId: `scene-sequence-${index + 1}`,
    visualMedia: visualMedia.id,
    visualPrompt: `Candidate ${index + 1}`,
  }))
  const job = {
    id: '507f1f77bcf86cd7994390a1',
    title: 'Scene sequence selection',
    status: 'script-ready',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 90,
    visualTimeline: [],
    visualTimelineWorkflowVersion: 2,
    visualTimelineApproved: true,
    visualTimelineApprovalSignature: 'v1:none',
    scenes: [{
      order: 0,
      heading: 'Scene 1',
      narration: 'Three images are selected in order.',
      visualMedia: candidateMedia[0].id,
      visualCandidates: candidates,
      selectedVisualCandidates: [],
      visualApproved: true,
      status: 'rendered',
      videoKey: 'old-scene-render.mp4',
      renderedAt: '2026-12-26T12:00:00.000Z',
    }],
  }
  const { payload } = createPayload(job, candidateMedia)

  try {
    const response = await handleAiVideoRequest(makeRequest({
      action: 'update-face-free-options',
      jobId: job.id,
      sceneIndex: 0,
      visualCandidateIds: ['scene-sequence-3', 'scene-sequence-1', 'scene-sequence-2'],
    }), { getPayload: async () => payload, env: {} })
    const body = await response.json()

    assert.equal(response.status, 200, JSON.stringify(body))
    assert.deepEqual(
      job.scenes[0].visualCandidates.map((candidate) => candidate.visualMedia),
      candidateMedia.map((media) => media.id),
      'Payload receives relationship IDs rather than populated media documents',
    )
    assert.deepEqual(
      job.scenes[0].visualCandidates.map((candidate) => candidate.candidateId),
      ['scene-sequence-1', 'scene-sequence-2', 'scene-sequence-3'],
      'Saving the selected sequence preserves all candidates in source order',
    )
    assert.deepEqual(
      body.job.scenes[0].selectedVisualCandidates.map((candidate) => candidate.candidateId),
      ['scene-sequence-1', 'scene-sequence-2', 'scene-sequence-3'],
    )
    assert.deepEqual(
      body.job.scenes[0].selectedVisualCandidates.map((candidate) => candidate.visualMediaId),
      candidateMedia.map((media) => media.id),
    )
    assert.deepEqual(
      body.job.scenes[0].selectedVisualCandidates.map((candidate) => candidate.visualMediaUrl),
      candidateMedia.map((media) => media.url),
    )
    assert.equal(body.job.scenes[0].visualMediaId, candidateMedia[0].id)
    assert.equal(body.job.scenes[0].visualApproved, false)
    assert.equal(body.job.scenes[0].status, 'pending', 'Changing the selected sequence invalidates the old scene render')
    assert.equal(body.job.scenes[0].videoKey, '')
    assert.equal(body.job.visualTimelineApproved, false)

    const combinedApproval = await handleAiVideoRequest(makeRequest({
      action: 'update-face-free-options',
      jobId: job.id,
      sceneIndex: 0,
      visualCandidateIds: ['scene-sequence-1', 'scene-sequence-2', 'scene-sequence-3'],
      visualApproved: true,
    }), { getPayload: async () => payload, env: {} })
    assert.equal(combinedApproval.status, 400, 'Sequence selection and approval remain separate requests')
    assert.equal(job.scenes[0].selectedVisualCandidates.length, 3)

    const singleSelection = await handleAiVideoRequest(makeRequest({
      action: 'update-face-free-options',
      jobId: job.id,
      sceneIndex: 0,
      visualCandidateId: 'scene-sequence-2',
    }), { getPayload: async () => payload, env: {} })
    const singleBody = await singleSelection.json()
    assert.equal(singleSelection.status, 200, JSON.stringify(singleBody))
    assert.deepEqual(singleBody.job.scenes[0].selectedVisualCandidates, [])
    assert.equal(singleBody.job.scenes[0].visualMediaId, candidateMedia[1].id)
  } finally {
    global.fetch = originalFetch
  }
})

test('scene image guard blocks same-job overlap, permits other jobs, and leaves legacy Mongo locks untouched', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-scene-guard', email: 'admin@example.test', role: 'useradmin' },
  }), { status: 200 })

  const makeJob = (id, title) => ({
    id,
    title,
    status: 'script-ready',
    videoFormat: 'long',
    videoMode: 'face-free-scenes',
    durationSeconds: 60,
    scenes: [{
      order: 0,
      heading: 'Scene 1',
      narration: `${title} and its opportunities.`,
      status: 'pending',
    }],
  })
  const firstJob = makeJob('507f1f77bcf86cd799439004', 'Taurus')
  const secondJob = makeJob('507f1f77bcf86cd799439005', 'Gemini')
  const first = createPayload(firstJob)
  const second = createPayload(secondJob)
  const legacyLock = {
    id: 'legacy-scene-lock',
    lockKey: `ai-video-visuals:${firstJob.id}`,
    ownerId: 'stale-worker',
    expiresAt: new Date(Date.now() - 60_000).toISOString(),
  }
  first.locks.set(legacyLock.lockKey, legacyLock)
  let providerCalls = 0
  let releaseProvider
  let resolveBothStarted
  const providerGate = new Promise((resolve) => { releaseProvider = resolve })
  const bothStarted = new Promise((resolve) => { resolveBothStarted = resolve })
  const services = {
    reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
    generateCloudflareSceneImage: async ({ prompt }) => {
      providerCalls += 1
      assert.match(prompt, /Taurus|Gemini/)
      if (providerCalls === 2) resolveBothStarted()
      await providerGate
      return { buffer: TINY_PNG, mimeType: 'image/png', filename: `scene-${providerCalls}.png` }
    },
    headR2Object: async () => ({ contentLength: TINY_PNG.length }),
  }
  const optionsFor = (payload) => ({
    getPayload: async () => payload,
    env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true', CLOUDFLARE_DAILY_NEURON_LIMIT: '9000' },
    services,
  })
  const requestFor = (job) => makeRequest({ action: 'generate-scene-images', jobId: job.id })

  let startupTimer
  try {
    const firstRequest = handleAiVideoRequest(requestFor(firstJob), optionsFor(first.payload))
    const secondJobRequest = handleAiVideoRequest(requestFor(secondJob), optionsFor(second.payload))
    await Promise.race([
      bothStarted,
      new Promise((_, reject) => {
        startupTimer = setTimeout(() => reject(new Error('Different jobs did not reach provider concurrently')), 5_000)
      }),
    ])
    clearTimeout(startupTimer)

    const duplicate = await handleAiVideoRequest(requestFor(firstJob), optionsFor(first.payload))
    assert.equal(duplicate.status, 409)
    assert.equal(providerCalls, 2)

    releaseProvider()
    const [firstResponse, secondResponse] = await Promise.all([firstRequest, secondJobRequest])
    assert.equal(firstResponse.status, 200)
    assert.equal(secondResponse.status, 200)
    assert.equal(providerCalls, 2)
    assert.deepEqual(first.locks.get(legacyLock.lockKey), legacyLock)
    assert.equal(second.locks.size, 0)
  } finally {
    clearTimeout(startupTimer)
    releaseProvider()
    global.fetch = originalFetch
  }
})
