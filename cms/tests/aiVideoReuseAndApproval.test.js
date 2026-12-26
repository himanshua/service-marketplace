import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { buildApproximateSubtitleCues, validateAudioFile, verifyAudioVisualSync } from '../lib/aiVideo.js'
import { cloudflareImageReadiness } from '../lib/cloudflareSceneImages.js'
import { pcm16ToWav } from '../lib/aiVoiceProviders.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import { voiceAuditionCacheKey, voiceAuditionScriptHash } from '../lib/aiVoiceAudition.js'

function buildTestCacheKey(voiceConfig, narration) {
  return voiceAuditionCacheKey({
    provider: voiceConfig.provider,
    model: voiceConfig.model,
    voiceId: voiceConfig.voiceId,
    languageCode: voiceConfig.languageCode,
    languageKind: voiceConfig.languageKind,
    gender: voiceConfig.gender,
    scriptHash: voiceAuditionScriptHash(String(narration || '').trim()),
    style: '',
    pace: 1,
    pitch: 0,
    temperature: 1,
  })
}

const TEST_POST_ID = '507f1f77bcf86cd799439011'
const OLD_JOB_ID = '507f1f77bcf86cd799439021'
const NEW_JOB_ID = '507f1f77bcf86cd799439022'
const MEDIA_1_ID = '507f1f77bcf86cd799439031'
const MEDIA_2_ID = '507f1f77bcf86cd799439032'
const MEDIA_3_ID = '507f1f77bcf86cd799439033'

function createMockPayload(jobsMap, mediaMap) {
  return {
    async findByID({ collection, id }) {
      if (collection === 'posts' && id === TEST_POST_ID) {
        return {
          id: TEST_POST_ID,
          _id: TEST_POST_ID,
          siteKey: 'aheadterra',
          title: 'मेष राशि 2027',
          slug: '2027-aries-horoscope',
          status: 'published',
          publishedAt: '2026-01-01T00:00:00.000Z',
        }
      }
      if (collection === 'public-media') return mediaMap.get(String(id)) || null
      if (collection === 'ai-video-jobs') return jobsMap.get(String(id)) || null
      return null
    },
    async find({ collection, where }) {
      if (collection === 'ai-video-jobs') {
        const postEq = where?.post?.equals
        const docs = [...jobsMap.values()].filter((doc) => !postEq || String(doc.post) === String(postEq))
        return { docs }
      }
      if (collection === 'public-media') {
        return { docs: [...mediaMap.values()] }
      }
      return { docs: [] }
    },
    async update({ collection, id, data }) {
      if (collection === 'ai-video-jobs') {
        const existing = jobsMap.get(String(id))
        const updated = { ...existing, ...data }
        jobsMap.set(String(id), updated)
        return updated
      }
      return data
    },
    async create({ collection, data, file }) {
      if (collection === 'media-reconciliation-locks') {
        return { id: 'lock-1', ...data }
      }
      if (collection === 'public-media') {
        const id = MEDIA_3_ID
        const doc = {
          id,
          _id: id,
          ...data,
          ...(file ? { filename: file.name, mimeType: file.mimetype, filesize: file.size } : {}),
        }
        mediaMap.set(id, doc)
        return doc
      }
      throw new Error(`Unexpected create: ${collection}`)
    },
    async delete() {
      return { ok: true }
    },
  }
}

function buildVoiceConfig() {
  return {
    provider: 'gemini',
    model: 'gemini-3.8-flash-tts',
    voiceId: 'Achernar',
    displayName: 'Achernar',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'female',
    timingMode: 'approximate',
  }
}

test('cross-job audio reuse matches exact ttsCacheKey, verifies R2 objects, and renders without TTS flags', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
  const voiceConfig = buildVoiceConfig()
  const narration = 'मेष राशि 2027 में गुरु गोचर का प्रभाव।'
  const cacheKey = buildTestCacheKey(voiceConfig, narration)

  const jobsMap = new Map([
    [OLD_JOB_ID, {
      id: OLD_JOB_ID,
      _id: OLD_JOB_ID,
      post: TEST_POST_ID,
      ownerId: 'admin-1',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'approved',
      approved: true,
      outputKey: 'aheadterra/video/public/old/video.mp4',
      approvedOutputKey: 'aheadterra/video/public/old/video.mp4',
      voiceConfig,
      scenes: [{
        order: 0,
        heading: 'Scene 1',
        narration,
        estimatedDuration: 20,
        visualMedia: MEDIA_1_ID,
        visualApproved: true,
        status: 'rendered',
        audioKey: 'aheadterra/video/public/old-audio/audio.wav',
        subtitleKey: 'aheadterra/video/public/old-sub/subtitles.srt',
        ttsCacheKey: cacheKey,
        ttsTimingMode: 'approximate',
      }],
    }],
    [NEW_JOB_ID, {
      id: NEW_JOB_ID,
      _id: NEW_JOB_ID,
      post: TEST_POST_ID,
      ownerId: 'admin-1',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      voiceConfig,
      scenes: [{
        order: 0,
        heading: 'Scene 1',
        narration,
        estimatedDuration: 20,
        visualMedia: MEDIA_2_ID,
        visualApproved: true,
        scriptApproved: true,
        audioApproved: true,
        status: 'pending',
      }],
    }],
  ])

  const mediaMap = new Map([
    [MEDIA_1_ID, { id: MEDIA_1_ID, filename: 'mars-1.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/mars-1.jpg' }],
    [MEDIA_2_ID, { id: MEDIA_2_ID, filename: 'mars-2.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/mars-2.jpg' }],
  ])

  const payload = createMockPayload(jobsMap, mediaMap)
  const env = {
    PAYLOAD_SECRET: 'test-secret',
    AI_VOICE_PROVIDER_CALLS_ENABLED: 'false',
    AI_VIDEO_SCENE_TTS_ENABLED: 'false',
    GEMINI_TTS_MODEL: 'gemini-3.8-flash-tts',
  }

  const headCalls = []
  let ttsCalls = 0
  const services = {
    authenticateAdmin: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
    headR2Object: async (key) => {
      headCalls.push(key)
      return { contentLength: 1024, contentType: key.endsWith('.wav') ? 'audio/wav' : 'application/x-subrip' }
    },
    downloadR2Object: async (_key, outPath) => {
      await fs.writeFile(outPath, Buffer.from('stub-r2-content'))
    },
    downloadAvatarMedia: async (_asset, outPath) => {
      await fs.writeFile(outPath, Buffer.from('stub-image'))
    },
    synthesizeJobSceneAudio: async () => {
      ttsCalls += 1
      throw new Error('Gemini TTS must not be called when cross-job cache matches')
    },
    renderFaceFreeScene: async (opts) => {
      await fs.writeFile(opts.outputPath, Buffer.from('rendered-mp4'))
      return { bytes: 1200 }
    },
    uploadVideoArtifact: async () => ({
      key: 'aheadterra/video/public/new/scene-0.mp4',
      url: 'https://media.aheadterra.com/aheadterra/video/public/new/scene-0.mp4',
    }),
  }

  const approvalRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'request-scene-tts-approval', jobId: NEW_JOB_ID, sceneIndex: 0 }),
  }), { getPayload: async () => payload, env, services })

  assert.equal(approvalRes.status, 200)
  const approvalBody = await approvalRes.json()
  assert.equal(approvalBody.cached, true)

  const renderRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'render-scene', jobId: NEW_JOB_ID, sceneIndex: 0 }),
  }), { getPayload: async () => payload, env, services })

  assert.equal(renderRes.status, 200)
  const renderBody = await renderRes.json()
  assert.equal(renderBody.job.scenes[0].status, 'rendered')
  assert.equal(renderBody.job.scenes[0].audioKey, 'aheadterra/video/public/old-audio/audio.wav')
  assert.equal(renderBody.job.scenes[0].subtitleKey, 'aheadterra/video/public/old-sub/subtitles.srt')
  assert.equal(ttsCalls, 0)
  assert.ok(headCalls.includes('aheadterra/video/public/old-audio/audio.wav'))
  assert.ok(headCalls.includes('aheadterra/video/public/old-sub/subtitles.srt'))
  assert.equal(jobsMap.get(OLD_JOB_ID).approved, true)
  assert.equal(jobsMap.get(OLD_JOB_ID).outputKey, 'aheadterra/video/public/old/video.mp4')
  } finally {
    global.fetch = originalFetch
  }
})

test('cross-job audio reuse fails closed on narration mismatch or missing R2 object when TTS flags are OFF', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
  const voiceConfig = buildVoiceConfig()
  const oldCacheKey = buildTestCacheKey(voiceConfig, 'Original Hindi narration.')

  const jobsMap = new Map([
    [OLD_JOB_ID, {
      id: OLD_JOB_ID,
      _id: OLD_JOB_ID,
      post: TEST_POST_ID,
      ownerId: 'admin-1',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'approved',
      voiceConfig,
      scenes: [{
        order: 0,
        heading: 'Scene 1',
        narration: 'Original Hindi narration.',
        estimatedDuration: 20,
        visualMedia: MEDIA_1_ID,
        visualApproved: true,
        status: 'rendered',
        audioKey: 'aheadterra/video/public/old-audio/audio.wav',
        subtitleKey: 'aheadterra/video/public/old-sub/subtitles.srt',
        ttsCacheKey: oldCacheKey,
      }],
    }],
    [NEW_JOB_ID, {
      id: NEW_JOB_ID,
      _id: NEW_JOB_ID,
      post: TEST_POST_ID,
      ownerId: 'admin-1',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      voiceConfig,
      scenes: [{
        order: 0,
        heading: 'Scene 1',
        narration: 'Changed Hindi narration.',
        estimatedDuration: 20,
        visualMedia: MEDIA_2_ID,
        visualApproved: true,
        scriptApproved: true,
        audioApproved: true,
        status: 'pending',
      }],
    }],
  ])

  const mediaMap = new Map([
    [MEDIA_1_ID, { id: MEDIA_1_ID, filename: 'mars-1.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/mars-1.jpg' }],
    [MEDIA_2_ID, { id: MEDIA_2_ID, filename: 'mars-2.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/mars-2.jpg' }],
  ])

  const payload = createMockPayload(jobsMap, mediaMap)
  const env = {
    PAYLOAD_SECRET: 'test-secret',
    AI_VOICE_PROVIDER_CALLS_ENABLED: 'false',
    AI_VIDEO_SCENE_TTS_ENABLED: 'false',
    GEMINI_TTS_MODEL: 'gemini-3.8-flash-tts',
  }
  const services = {
    authenticateAdmin: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
    headR2Object: async () => ({ contentLength: 1024 }),
  }

  // 1. Mismatch narration -> cached: false and render-scene blocked by provider_calls_disabled
  const mismatchApproval = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'request-scene-tts-approval', jobId: NEW_JOB_ID, sceneIndex: 0 }),
  }), { getPayload: async () => payload, env, services })
  assert.equal((await mismatchApproval.json()).cached, false)

  const mismatchRender = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'render-scene', jobId: NEW_JOB_ID, sceneIndex: 0 }),
  }), { getPayload: async () => payload, env, services })
  assert.equal(mismatchRender.status, 503)
  assert.equal((await mismatchRender.json()).reason, 'provider_calls_disabled')

  // 2. Exact narration match, but R2 head fails -> cached: false and render-scene blocked
  jobsMap.get(NEW_JOB_ID).scenes[0].narration = 'Original Hindi narration.'
  const missingR2Services = {
    ...services,
    headR2Object: async () => { throw new Error('NotFound') },
  }
  const missingR2Approval = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'request-scene-tts-approval', jobId: NEW_JOB_ID, sceneIndex: 0 }),
  }), { getPayload: async () => payload, env, services: missingR2Services })
  assert.equal((await missingR2Approval.json()).cached, false)

  const missingR2Render = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'render-scene', jobId: NEW_JOB_ID, sceneIndex: 0 }),
  }), { getPayload: async () => payload, env, services: missingR2Services })
  assert.equal(missingR2Render.status, 503)
  assert.equal((await missingR2Render.json()).reason, 'provider_calls_disabled')
  } finally {
    global.fetch = originalFetch
  }
})

test('image approval gates face-free render-scene and resets when scene visual changes', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
  const jobsMap = new Map([
    [NEW_JOB_ID, {
      id: NEW_JOB_ID,
      _id: NEW_JOB_ID,
      post: TEST_POST_ID,
      ownerId: 'admin-1',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      scenes: [{
        order: 0,
        heading: 'Scene 1',
        narration: 'मेष राशि 2027।',
        estimatedDuration: 20,
        visualMedia: MEDIA_1_ID,
        visualApproved: false,
        scriptApproved: true,
        audioApproved: true,
        status: 'pending',
      }],
    }],
  ])

  const mediaMap = new Map([
    [MEDIA_1_ID, { id: MEDIA_1_ID, filename: 'mars-1.jpg', mimeType: 'image/jpeg', siteKey: 'blog-ai-scene', url: 'https://media.aheadterra.com/mars-1.jpg' }],
    [MEDIA_2_ID, { id: MEDIA_2_ID, filename: 'jupiter-2.jpg', mimeType: 'image/jpeg', siteKey: 'blog-ai-scene', url: 'https://media.aheadterra.com/jupiter-2.jpg' }],
  ])

  const payload = createMockPayload(jobsMap, mediaMap)
  const services = {
    authenticateAdmin: async () => ({ id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' }),
    cloudflareIndexVerified: true,
    reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
    generateCloudflareSceneImage: async () => ({
      buffer: Buffer.from('mock-image'),
      mimeType: 'image/jpeg',
      filename: 'replacement.jpg',
      width: 576,
      height: 1024,
      estimatedNeurons: 104.2,
    }),
  }

  // 1. Blocked before image approval
  const blockedRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'render-scene', jobId: NEW_JOB_ID, sceneIndex: 0 }),
  }), {
    getPayload: async () => payload,
    env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
    services,
  })
  assert.equal(blockedRes.status, 409)
  assert.equal((await blockedRes.json()).reason, 'scene_visual_approval_required')

  // 2. Approve scene image
  const approveRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'update-face-free-options', jobId: NEW_JOB_ID, sceneIndex: 0, visualApproved: true }),
  }), {
    getPayload: async () => payload,
    env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
    services,
  })
  assert.equal(approveRes.status, 200)
  assert.equal((await approveRes.json()).job.scenes[0].visualApproved, true)

  // 3. Replace visual via dropdown -> resets visualApproved to false
  const swapRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'update-face-free-options', jobId: NEW_JOB_ID, sceneIndex: 0, visualMediaId: MEDIA_2_ID }),
  }), { getPayload: async () => payload, services })
  assert.equal(swapRes.status, 200)
  const swapBody = await swapRes.json()
  assert.equal(swapBody.job.scenes[0].visualMediaId, MEDIA_2_ID)
  assert.equal(swapBody.job.scenes[0].visualApproved, false)

  // 4. Approve again, then replace via generate-scene-images (sceneIndex + replaceExisting) -> resets visualApproved
  await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'update-face-free-options', jobId: NEW_JOB_ID, sceneIndex: 0, visualApproved: true }),
  }), { getPayload: async () => payload, services })
  assert.equal(jobsMap.get(NEW_JOB_ID).scenes[0].visualApproved, true)

  const genReplaceRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'generate-scene-images', jobId: NEW_JOB_ID, sceneIndex: 0, replaceExisting: true }),
  }), {
    getPayload: async () => payload,
    env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
    services,
  })
  const genReplaceBody = await genReplaceRes.json()
  assert.equal(genReplaceRes.status, 200, JSON.stringify(genReplaceBody))
  assert.equal(genReplaceBody.generatedCount, 1)
  assert.equal(genReplaceBody.job.scenes[0].visualApproved, false)
  } finally {
    global.fetch = originalFetch
  }
})

test('Phase 2B: validateAudioFile decodes valid WAV and rejects corrupted bytes', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'aheadterra-audio-val-'))
  try {
    const wavPath = path.join(dir, 'valid.wav')
    // 1 second of 24kHz mono 16-bit PCM silence (48,000 bytes)
    const wav = pcm16ToWav(Buffer.alloc(48000), 24000, 1)
    await fs.writeFile(wavPath, wav)
    const valid = await validateAudioFile(wavPath)
    assert.equal(valid.valid, true)
    assert.equal(valid.sampleRate, 24000)
    assert.equal(valid.channels, 1)
    assert.ok(valid.durationSeconds >= 0.9 && valid.durationSeconds <= 1.1)

    const badPath = path.join(dir, 'corrupt.wav')
    await fs.writeFile(badPath, Buffer.from('not-an-audio-file'))
    await assert.rejects(() => validateAudioFile(badPath), (err) => err?.code === 'invalid_audio_file')
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('Phase 2B: verifyAudioVisualSync detects premature visuals and overlapping/out-of-bounds subtitles', () => {
  const cues = buildApproximateSubtitleCues('पहला वाक्य। दूसरा वाक्य।', 20)
  const ok = verifyAudioVisualSync({ audioDurationSec: 20, visualDurationSec: 20, cues })
  assert.equal(ok.ok, true)
  assert.deepEqual(ok.issues, [])

  const shortVisual = verifyAudioVisualSync({ audioDurationSec: 20, visualDurationSec: 15, cues })
  assert.equal(shortVisual.ok, false)
  assert.ok(shortVisual.issues.includes('visual_ends_before_audio'))

  const overlap = verifyAudioVisualSync({
    audioDurationSec: 20,
    visualDurationSec: 20,
    cues: [{ start: 0, end: 5000, part: 'A' }, { start: 4500, end: 9000, part: 'B' }],
  })
  assert.equal(overlap.ok, false)
  assert.ok(overlap.issues.includes('subtitle_overlap'))
})

test('render-scene never generates a missing image automatically', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-manual-images', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const job = {
      id: NEW_JOB_ID,
      _id: NEW_JOB_ID,
      post: TEST_POST_ID,
      ownerId: 'admin-manual-images',
      title: 'Manual image generation',
      videoFormat: 'long',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      durationSeconds: 60,
      scenes: [{
        order: 0,
        heading: 'Career',
        narration: 'Professional planning and growth.',
        estimatedDuration: 20,
        visualApproved: true,
        scriptApproved: true,
        audioApproved: true,
        status: 'pending',
      }],
    }
    let providerCalls = 0
    const payload = {
      async findByID({ collection, id }) {
        return collection === 'ai-video-jobs' && id === NEW_JOB_ID ? job : null
      },
      async update({ data }) {
        Object.assign(job, data)
        return job
      },
    }
    const response = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'render-scene', jobId: NEW_JOB_ID, sceneIndex: 0 }),
    }), {
      getPayload: async () => payload,
      env: { CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true' },
      services: {
        generateCloudflareSceneImage: async () => {
          providerCalls += 1
          throw new Error('The image provider must not be called by render-scene.')
        },
      },
    })
    const body = await response.json()
    assert.equal(response.status, 502)
    assert.equal(body.reason, 'scene_visual_required')
    assert.equal(providerCalls, 0)
  } finally {
    global.fetch = originalFetch
  }
})

test('Phase 2B: script/audio/image approvals gate render-scene and editing narration invalidates approvals', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const jobsMap = new Map([
      [NEW_JOB_ID, {
        id: NEW_JOB_ID,
        _id: NEW_JOB_ID,
        post: TEST_POST_ID,
        ownerId: 'admin-1',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        status: 'script-ready',
        scenes: [{
          order: 0,
          heading: 'Scene 1',
          narration: 'मेष राशि 2027 का राशिफल।',
          estimatedDuration: 15,
          visualMedia: MEDIA_1_ID,
          visualApproved: true,
          scriptApproved: false,
          audioApproved: false,
          audioKey: 'aheadterra/video/public/s1/audio.wav',
          subtitleKey: 'aheadterra/video/public/s1/subtitles.srt',
          status: 'pending',
        }],
      }],
    ])
    const mediaMap = new Map([
      [MEDIA_1_ID, { id: MEDIA_1_ID, filename: 'mars.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/mars.jpg' }],
    ])
    const payload = createMockPayload(jobsMap, mediaMap)
    payload.auth = async () => ({ user: { id: 'admin-1', role: 'useradmin', email: 'admin@aheadterra.com' } })
    const services = {}

    // 1. Script not approved -> 409 scene_script_approval_required
    const noScript = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'render-scene', jobId: NEW_JOB_ID, sceneIndex: 0 }),
    }), { getPayload: async () => payload, services })
    assert.equal(noScript.status, 409)
    assert.equal((await noScript.json()).reason, 'scene_script_approval_required')

    // 2. Approve script -> now audio not approved -> 409 scene_audio_approval_required
    await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update-face-free-options', jobId: NEW_JOB_ID, sceneIndex: 0, scriptApproved: true }),
    }), { getPayload: async () => payload, services })

    const noAudio = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'render-scene', jobId: NEW_JOB_ID, sceneIndex: 0 }),
    }), { getPayload: async () => payload, services })
    assert.equal(noAudio.status, 409)
    assert.equal((await noAudio.json()).reason, 'scene_audio_approval_required')

    // 3. Approve audio -> then edit narration -> invalidates both scriptApproved and audioApproved and clears audioKey
    const appAudio = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update-face-free-options', jobId: NEW_JOB_ID, sceneIndex: 0, audioApproved: true }),
    }), { getPayload: async () => payload, services })
    assert.equal(appAudio.status, 200)
    assert.equal((await appAudio.json()).job.scenes[0].audioApproved, true)

    const editScript = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update-face-free-options', jobId: NEW_JOB_ID, sceneIndex: 0, narration: 'संशोधित मेष राशि 2027 कथन।' }),
    }), { getPayload: async () => payload, services })
    assert.equal(editScript.status, 200)
    const editedScene = (await editScript.json()).job.scenes[0]
    assert.equal(editedScene.scriptApproved, false)
    assert.equal(editedScene.audioApproved, false)
    assert.equal(editedScene.audioKey, '')
  } finally {
    global.fetch = originalFetch
  }
})

test('TTS provider/model/voice selection validates catalog, persists Sarvam/Gemini, invalidates cache, and protects approved jobs', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const jobsMap = new Map([
      [OLD_JOB_ID, {
        id: OLD_JOB_ID,
        _id: OLD_JOB_ID,
        post: TEST_POST_ID,
        ownerId: 'admin-1',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        status: 'approved',
        approved: true,
        outputKey: 'aheadterra/video/public/old/video.mp4',
        approvedOutputKey: 'aheadterra/video/public/old/video.mp4',
        voiceConfig: buildVoiceConfig(),
        scenes: [],
      }],
    ])
    let seq = 1
    const mediaMap = new Map()
    const payload = {
      ...createMockPayload(jobsMap, mediaMap),
      async create({ collection, data }) {
        if (collection === 'ai-video-jobs') {
          const id = `507f1f77bcf86cd79943910${seq++}`
          const doc = { id, _id: id, ...data }
          jobsMap.set(id, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
    }
    const env = {
      PAYLOAD_SECRET: 'test-secret',
      GEMINI_API_KEY: 'gem-key',
      SARVAM_API_KEY: 'sarvam-key',
      AI_VOICE_PROVIDER_CALLS_ENABLED: 'false',
      AI_VIDEO_SCENE_TTS_ENABLED: 'false',
    }

    // 1. Create Gemini Achernar hi-IN job
    const createGemini = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        postId: TEST_POST_ID,
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        voiceProvider: 'gemini',
        voiceModel: 'gemini-3.8-flash-tts',
        voiceId: 'Achernar',
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => payload, env })
    assert.equal(createGemini.status, 201)
    const gemJob = (await createGemini.json()).job
    assert.equal(gemJob.voiceConfig.provider, 'gemini')
    assert.equal(gemJob.voiceConfig.model, 'gemini-3.8-flash-tts')
    assert.equal(gemJob.voiceConfig.voiceId, 'Achernar')

    const implicitJobRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        postId: TEST_POST_ID,
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => payload, env })
    assert.equal(implicitJobRes.status, 201)
    const implicitJob = (await implicitJobRes.json()).job
    assert.equal(implicitJob.voiceConfig.model, 'gemini-3.8-flash-lite-tts')
    assert.equal(implicitJob.voiceConfig.voiceId, 'Achernar')

    // Seed cached audio on gemJob.scenes[0]
    jobsMap.get(gemJob.id).scenes = [{
      order: 0,
      heading: 'S1',
      narration: 'मेष राशि 2027।',
      estimatedDuration: 15,
      scriptApproved: true,
      audioApproved: true,
      audioKey: 'aheadterra/video/public/gem/audio.wav',
      subtitleKey: 'aheadterra/video/public/gem/subtitles.srt',
      ttsCacheKey: 'old-gem-key',
      audioDurationSec: 15,
      status: 'pending',
    }]

    // 2. Reject invalid combination (gemini + sarvam voice)
    const badCombo = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update-job-voice',
        jobId: gemJob.id,
        voiceProvider: 'gemini',
        voiceModel: 'gemini-3.8-flash-tts',
        voiceId: 'roopa_hi_narration',
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => payload, env })
    assert.equal(badCombo.status, 400)
    assert.equal((await badCombo.json()).reason, 'invalid_voice_selection')

    // 3. Reject unconfigured Sarvam provider
    const noSarvamEnv = { ...env, SARVAM_API_KEY: '' }
    const unconfRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update-job-voice',
        jobId: gemJob.id,
        voiceProvider: 'sarvam',
        voiceModel: 'bulbul:v4-flash',
        voiceId: 'roopa_hi_narration',
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => payload, env: noSarvamEnv })
    assert.equal(unconfRes.status, 503)
    assert.equal((await unconfRes.json()).reason, 'sarvam_tts_not_configured')

    // 4. Switch to configured Sarvam -> persists & invalidates cached audio/approval
    const sarvamRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update-job-voice',
        jobId: gemJob.id,
        voiceProvider: 'sarvam',
        voiceModel: 'bulbul:v4-flash',
        voiceId: 'roopa_hi_narration',
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => payload, env })
    assert.equal(sarvamRes.status, 200)
    const updatedJob = (await sarvamRes.json()).job
    assert.equal(updatedJob.voiceConfig.provider, 'sarvam')
    assert.equal(updatedJob.voiceConfig.model, 'bulbul:v4-flash')
    assert.equal(updatedJob.voiceConfig.voiceId, 'roopa_hi_narration')
    assert.equal(updatedJob.scenes[0].audioApproved, false)
    assert.equal(updatedJob.scenes[0].audioKey, '')
    assert.equal(updatedJob.scenes[0].subtitleKey, '')
    assert.equal(updatedJob.scenes[0].audioDurationSec, 0)

    // 5. Existing approved job cannot be modified
    const approvedProtected = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update-job-voice',
        jobId: OLD_JOB_ID,
        voiceProvider: 'sarvam',
        voiceModel: 'bulbul:v4-flash',
        voiceId: 'roopa_hi_narration',
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => payload, env })
    assert.equal(approvedProtected.status, 400)
    assert.equal((await approvedProtected.json()).reason, 'approved_output_immutable')
    assert.equal(jobsMap.get(OLD_JOB_ID).voiceConfig.provider, 'gemini')
  } finally {
    global.fetch = originalFetch
  }
})

test('Phase A: Cloudflare readiness, clientRequestId deduplication, and original Aries job/asset preservation', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const readiness = cloudflareImageReadiness({
      CLOUDFLARE_SCENE_IMAGES_ENABLED: 'false',
      CLOUDFLARE_ACCOUNT_ID: 'acct-1',
      CLOUDFLARE_API_TOKEN: 'secret-token-value',
    })
    assert.equal(readiness.enabled, false)
    assert.equal(readiness.accountConfigured, true)
    assert.equal(readiness.tokenConfigured, true)
    assert.equal(JSON.stringify(readiness).includes('secret-token-value'), false)

    const ARIES_JOB_ID = '6b2c289dc2158a650cc4a18b'
    const ARIES_ASSET_ID = '6b2cfa57bbf55c300a2dea41'
    const jobsMap = new Map([
      [ARIES_JOB_ID, {
        id: ARIES_JOB_ID,
        _id: ARIES_JOB_ID,
        post: TEST_POST_ID,
        ownerId: 'admin-1',
        status: 'approved',
        approved: true,
        outputKey: 'aheadterra/video/public/6b6ce3e7-ba01-4d07-ad95-8eece5cb148a/video.mp4',
        approvedOutputKey: 'aheadterra/video/public/6b6ce3e7-ba01-4d07-ad95-8eece5cb148a/video.mp4',
        videoAsset: ARIES_ASSET_ID,
        scenes: [],
      }],
    ])
    let seq = 1
    const payload = {
      ...createMockPayload(jobsMap, new Map()),
      async find({ collection, where }) {
        if (collection === 'ai-video-jobs') {
          const andConds = where?.and || []
          const reqCond = andConds.find((c) => c?.clientRequestId?.equals)
          if (reqCond) {
            const docs = [...jobsMap.values()].filter((d) => d.clientRequestId === reqCond.clientRequestId.equals)
            return { docs }
          }
          return { docs: [...jobsMap.values()] }
        }
        return { docs: [] }
      },
      async create({ collection, data }) {
        if (collection === 'ai-video-jobs') {
          const id = `507f1f77bcf86cd79943920${seq++}`
          const doc = { id, _id: id, ...data }
          jobsMap.set(id, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
    }

    const first = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        postId: TEST_POST_ID,
        clientRequestId: 'dedupe-req-1',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload })
    assert.equal(first.status, 201)
    const firstBody = await first.json()

    const duplicate = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        postId: TEST_POST_ID,
        clientRequestId: 'dedupe-req-1',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload })
    assert.equal(duplicate.status, 200)
    const dupBody = await duplicate.json()
    assert.equal(dupBody.deduplicated, true)
    assert.equal(dupBody.job.id, firstBody.job.id)
    assert.equal(jobsMap.get(ARIES_JOB_ID).approved, true)
    assert.equal(jobsMap.get(ARIES_JOB_ID).videoAsset, ARIES_ASSET_ID)

    const standaloneRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        topic: 'Aries 2027 Standalone Brief',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload })
    const standaloneBody = await standaloneRes.json()
    assert.equal(standaloneRes.status, 201, JSON.stringify(standaloneBody))
    assert.equal(standaloneBody.ok, true)
    assert.equal(standaloneBody.job.title, 'Aries 2027 Standalone Brief — Short video')

    const missingRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload })
    assert.equal(missingRes.status, 400)
    const missingBody = await missingRes.json()
    assert.equal(missingBody.ok, false)
    assert.equal(missingBody.reason, 'missing_topic_or_post')
  } finally {
    global.fetch = originalFetch
  }
})


test('create-replacement-job creates an unapproved script-ready job reusing existing scene assets while preserving approved_output_immutable on original', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const APPROVED_JOB_ID = '507f1f77bcf86cd799439099'
    const jobsMap = new Map([
      [APPROVED_JOB_ID, {
        id: APPROVED_JOB_ID,
        title: 'Aries 2027 — Short video',
        post: '507f1f77bcf86cd799439011',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        script: 'Aries forecast script',
        scriptApproved: true,
        approved: true,
        outputKey: 'aheadterra/video/public/approved.mp4',
        outputUrl: 'https://media.aheadterra.com/approved.mp4',
        scenes: [
          {
            // Missing/undefined order matches the real production failure shape
            heading: 'Scene 1',
            narration: 'Mars energizes Aries.',
            estimatedDuration: 20,
            visualPrompt: 'Mars planet in night sky',
            sceneMode: 'face-free',
            visualMedia: MEDIA_1_ID,
            visualCandidates: [
              { candidateId: 'cand-1', visualMedia: MEDIA_1_ID, visualPrompt: 'Mars 1' },
              { candidateId: 'cand-2', visualMedia: MEDIA_2_ID, visualPrompt: 'Mars 2' },
              { candidateId: 'cand-3', visualMedia: MEDIA_3_ID, visualPrompt: 'Mars 3' },
            ],
            selectedVisualCandidates: [
              { candidateId: 'cand-1', visualMedia: MEDIA_1_ID },
              { candidateId: 'cand-2', visualMedia: MEDIA_2_ID },
              { candidateId: 'cand-3', visualMedia: MEDIA_3_ID },
            ],
            visualApproved: true,
            scriptApproved: true,
            audioApproved: true,
            audioKey: 'aheadterra/video/public/s1/audio.wav',
            subtitleKey: 'aheadterra/video/public/s1/subtitles.srt',
            ttsCacheKey: 'tts-cache-scene-1',
            audioDurationSec: 18.5,
            status: 'rendered',
          },
          {
            order: -1,
            heading: 'Scene 2',
            narration: 'Aries moves forward.',
            estimatedDuration: 20,
            visualPrompt: 'Sunrise over mountains',
            sceneMode: 'face-free',
            visualMedia: MEDIA_2_ID,
            visualApproved: true,
            status: 'rendered',
          },
        ],
      }],
    ])
    const mediaMap = new Map([
      [MEDIA_1_ID, { id: MEDIA_1_ID, filename: 'mars1.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/mars1.jpg' }],
      [MEDIA_2_ID, { id: MEDIA_2_ID, filename: 'mars2.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/mars2.jpg' }],
      [MEDIA_3_ID, { id: MEDIA_3_ID, filename: 'mars3.jpg', mimeType: 'image/jpeg', url: 'https://media.aheadterra.com/mars3.jpg' }],
    ])
    let seq = 1
    let createdData = null
    const payload = {
      ...createMockPayload(jobsMap, mediaMap),
      async create({ collection, data }) {
        if (collection === 'ai-video-jobs') {
          if (Array.isArray(data.scenes)) {
            for (let i = 0; i < data.scenes.length; i += 1) {
              const s = data.scenes[i]
              if (typeof s.order !== 'number' || !Number.isFinite(s.order) || s.order < 0) {
                throw new Error(`The following field is invalid: Scenes ${i + 1} > Order`)
              }
            }
          }
          createdData = data
          const id = `507f1f77bcf86cd79943930${seq++}`
          const doc = { id, _id: id, ...data }
          jobsMap.set(id, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
    }

    const createRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create-replacement-job', jobId: APPROVED_JOB_ID }),
    }), { getPayload: async () => payload })
    assert.equal(createRes.status, 201, `Unexpected status ${createRes.status}: ${await createRes.clone().text()}`)
    const createBody = await createRes.json()
    assert.equal(createBody.ok, true)
    assert.notEqual(createBody.job.id, APPROVED_JOB_ID)
    assert.equal(createBody.job.approved, false)
    assert.equal(createBody.job.status, 'script-ready')
    assert.equal(createdData.approved, false)
    assert.equal(createdData.approvedAt, null)
    assert.equal(createdData.approvedById, '')
    assert.equal(createdData.outputKey, '')
    assert.equal(createdData.outputUrl, '')
    assert.equal(createBody.job.outputUrl, '')
    assert.equal(createdData.scenes[0].order, 1)
    assert.equal(createdData.scenes[1].order, 2)
    assert.equal(createdData.scenes[0].estimatedDuration, 20)
    assert.equal(createdData.scenes[0].audioKey, 'aheadterra/video/public/s1/audio.wav')
    assert.equal(createdData.scenes[0].subtitleKey, 'aheadterra/video/public/s1/subtitles.srt')
    assert.equal(createdData.scenes[0].ttsCacheKey, 'tts-cache-scene-1')
    assert.equal(createdData.scenes[0].audioDurationSec, 18.5)
    assert.equal(createdData.scenes[0].visualApproved, true)
    assert.equal(createdData.scenes[0].scriptApproved, true)
    assert.equal(createdData.scenes[0].audioApproved, true)
    assert.equal(createdData.scenes[0].visualCandidates.length, 3)
    assert.deepEqual(
      createdData.scenes[0].selectedVisualCandidates.map((c) => c.candidateId),
      ['cand-1', 'cand-2', 'cand-3'],
    )
    assert.equal(createBody.job.scenes[0].visualMediaId, MEDIA_1_ID)
    assert.equal(createBody.job.scenes[0].status, 'pending')
    assert.equal(jobsMap.get(APPROVED_JOB_ID).approved, true)
    assert.equal(jobsMap.get(APPROVED_JOB_ID).outputKey, 'aheadterra/video/public/approved.mp4')

    // Original approved job remains immutable
    const origGenRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate-scene-images', jobId: APPROVED_JOB_ID, sceneIndex: 0, replaceExisting: true, bypassCache: true }),
    }), { getPayload: async () => payload })
    assert.equal(origGenRes.status, 400)
    assert.equal((await origGenRes.json()).reason, 'approved_output_immutable')
  } finally {
    global.fetch = originalFetch
  }
})

test('generate-scene-images generateCandidates normalizes populated depth-1 relationships and preserves approved 3-image sequence', async () => {
  const originalFetch = global.fetch
  global.fetch = async () => new Response(JSON.stringify({
    user: { id: 'admin-1', email: 'admin@aheadterra.com', role: 'useradmin' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  try {
    const JOB_ID = '507f1f77bcf86cd799439111'
    const populatedMedia1 = { id: MEDIA_1_ID, filename: 'old1.png', mimeType: 'image/png', url: 'https://media.aheadterra.com/old1.png' }
    const populatedMedia2 = { id: MEDIA_2_ID, filename: 'old2.png', mimeType: 'image/png', url: 'https://media.aheadterra.com/old2.png' }
    const populatedMedia3 = { id: MEDIA_3_ID, filename: 'old3.png', mimeType: 'image/png', url: 'https://media.aheadterra.com/old3.png' }
    const jobsMap = new Map([
      [JOB_ID, {
        id: JOB_ID,
        title: 'Aries 2027 (Replacement)',
        post: '507f1f77bcf86cd799439011',
        videoFormat: 'short',
        videoMode: 'face-free-scenes',
        durationSeconds: 60,
        status: 'script-ready',
        approved: false,
        visualTimelineApproved: true,
        visualTimelineApprovalSignature: 'sig-existing',
        scenes: [{
          order: 1,
          heading: 'Scene 1',
          narration: 'Mars energizes Aries.',
          sceneMode: 'face-free',
          visualMedia: populatedMedia1,
          visualCandidates: [
            { candidateId: 'old-c1', visualMedia: populatedMedia1, visualPrompt: 'old 1' },
            { candidateId: 'old-c2', visualMedia: populatedMedia2, visualPrompt: 'old 2' },
            { candidateId: 'old-c3', visualMedia: populatedMedia3, visualPrompt: 'old 3' },
          ],
          selectedVisualCandidates: [
            { candidateId: 'old-c1', visualMedia: populatedMedia1 },
            { candidateId: 'old-c2', visualMedia: populatedMedia2 },
            { candidateId: 'old-c3', visualMedia: populatedMedia3 },
          ],
          visualApproved: true,
          status: 'pending',
        }],
      }],
    ])
    const mediaMap = new Map([
      [MEDIA_1_ID, populatedMedia1],
      [MEDIA_2_ID, populatedMedia2],
      [MEDIA_3_ID, populatedMedia3],
    ])
    let mediaSeq = 1
    let lastUpdateData = null
    const payload = {
      ...createMockPayload(jobsMap, mediaMap),
      async create({ collection, data }) {
        if (collection === 'public-media') {
          const id = `507f1f77bcf86cd79943940${mediaSeq++}`
          const doc = { id, _id: id, ...data, url: `https://media.aheadterra.com/fresh-${mediaSeq}.png` }
          mediaMap.set(id, doc)
          return doc
        }
        throw new Error(`Unexpected create: ${collection}`)
      },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          // Simulate Payload rejecting populated relationship objects
          for (const scene of data.scenes || []) {
            if (scene.visualMedia && typeof scene.visualMedia === 'object') {
              throw new Error('The following field is invalid: Scenes 1 > Visual Media')
            }
            for (const cand of scene.selectedVisualCandidates || []) {
              if (cand.visualMedia && typeof cand.visualMedia === 'object') {
                throw new Error('The following field is invalid: Scenes 1 > Selected Visual Candidates > Visual Media')
              }
            }
          }
          lastUpdateData = data
          const updated = { ...jobsMap.get(id), ...data }
          jobsMap.set(id, updated)
          return updated
        }
        throw new Error(`Unexpected update: ${collection}`)
      },
    }

    let genCount = 0
    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'generate-scene-images',
        jobId: JOB_ID,
        sceneIndex: 0,
        replaceExisting: true,
        bypassCache: true,
        generateCandidates: true,
      }),
    }), {
      getPayload: async () => payload,
      env: {
        CLOUDFLARE_SCENE_IMAGES_ENABLED: 'true',
        CLOUDFLARE_ACCOUNT_ID: 'acct-test',
        CLOUDFLARE_API_TOKEN: 'tok-test',
        R2_BUCKET: 'aheadterra-media',
        R2_PUBLIC_BASE_URL: 'https://media.aheadterra.com',
      },
      services: {
        reserveCloudflareImageSlot: async () => ({ release: async () => {} }),
        generateCloudflareSceneImage: async () => ({
          buffer: Buffer.from('fake-png-bytes'),
          mimeType: 'image/png',
          filename: `fresh-${++genCount}.png`,
          width: 1080,
          height: 1920,
          model: '@cf/black-forest-labs/flux-2-klein-4b',
          estimatedNeurons: 100,
        }),
        uploadPublicMediaR2Object: async ({ filename }) => ({
          bucket: 'aheadterra-media',
          objectKey: `aheadterra/media/public/${filename}`,
          publicUrl: `https://media.aheadterra.com/${filename}`,
          r2UploadStatus: 'ok',
        }),
        headR2Object: async () => ({ exists: true, status: 200 }),
      },
    })

    assert.equal(res.status, 200, `Unexpected status ${res.status}: ${await res.clone().text()}`)
    const body = await res.json()
    assert.equal(body.ok, true)
    assert.equal(body.candidateCount, 3)
    assert.equal(genCount, 3)
    // Existing approved sequence & timeline approval remain completely unchanged
    const updatedScene = lastUpdateData.scenes[0]
    assert.equal(updatedScene.visualMedia, MEDIA_1_ID)
    assert.equal(updatedScene.visualApproved, true)
    assert.deepEqual(
      updatedScene.selectedVisualCandidates.map((c) => c.candidateId),
      ['old-c1', 'old-c2', 'old-c3'],
    )
    assert.equal(updatedScene.visualCandidates.length, 3)
    assert.equal(
      updatedScene.visualCandidates.some((c) => ['old-c1', 'old-c2', 'old-c3'].includes(c.candidateId)),
      false,
    )
    assert.equal(jobsMap.get(JOB_ID).visualTimelineApproved, true)
  } finally {
    global.fetch = originalFetch
  }
})
