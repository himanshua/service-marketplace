import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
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
    async create({ collection, data }) {
      if (collection === 'media-reconciliation-locks') {
        return { id: 'lock-1', ...data }
      }
      if (collection === 'public-media') {
        const id = MEDIA_3_ID
        const doc = { id, _id: id, ...data }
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
  }

  // 1. Blocked before image approval
  const blockedRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'render-scene', jobId: NEW_JOB_ID, sceneIndex: 0 }),
  }), { getPayload: async () => payload, services })
  assert.equal(blockedRes.status, 409)
  assert.equal((await blockedRes.json()).reason, 'scene_visual_approval_required')

  // 2. Approve scene image
  const approveRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
    method: 'POST',
    headers: { Authorization: 'Bearer tok', 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'update-face-free-options', jobId: NEW_JOB_ID, sceneIndex: 0, visualApproved: true }),
  }), { getPayload: async () => payload, services })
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
  }), { getPayload: async () => payload, services })
  assert.equal(genReplaceRes.status, 200)
  const genReplaceBody = await genReplaceRes.json()
  assert.equal(genReplaceBody.generatedCount, 1)
  assert.equal(genReplaceBody.job.scenes[0].visualApproved, false)
  } finally {
    global.fetch = originalFetch
  }
})
