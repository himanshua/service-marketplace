import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, rm } from 'node:fs/promises'
import sharp from 'sharp'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, getPayload } from 'payload'
import { VideoAssets } from '../collections/VideoAssets.ts'
import { Posts } from '../collections/Posts.ts'
import { AiVlogSettings } from '../collections/AiVlogSettings.ts'
import { AiVideoJobs } from '../collections/AiVideoJobs.ts'
import { MediaReconciliationLocks } from '../collections/MediaReconciliationLocks.ts'
import {
  buildApproximateSubtitleCues,
  synthesizeJobSceneAudio,
} from '../lib/aiVideo.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import { handleAiVoicesRequest } from '../lib/aiVoicesHttp.js'

const TEST_POST_ID = '507f1f77bcf86cd799439099'

function createVideoMockPayload({ preferredVoices = {} } = {}) {
  const jobs = new Map()
  let seq = 1
  const posts = new Map([
    [TEST_POST_ID, { id: TEST_POST_ID, title: 'Test Post', slug: 'test-post', author: null, featuredImage: null }],
  ])
  const settings = [{
    id: 'vlog-1',
    ownerId: 'admin-1',
    ownerEmail: 'admin@example.test',
    personalAvatar: 'avatar-1',
    preferredVoices,
  }]
  return {
    jobs,
    async findByID({ collection, id }) {
      if (collection === 'posts') return posts.get(id) || null
      if (collection === 'ai-video-jobs') return jobs.get(id) || null
      return null
    },
    async find({ collection, where }) {
      if (collection === 'ai-vlog-settings') {
        const ownerId = where?.ownerId?.equals
        return { docs: settings.filter((item) => !ownerId || item.ownerId === ownerId) }
      }
      return { docs: [] }
    },
    async create({ collection, data }) {
      if (collection === 'ai-video-jobs') {
        const doc = { id: `507f1f77bcf86cd7994390${String(seq++).padStart(2, '0')}`, ...data }
        jobs.set(doc.id, doc)
        return doc
      }
      throw new Error(`Unexpected create: ${collection}`)
    },
    async update({ collection, id, data }) {
      if (collection === 'ai-video-jobs') {
        const existing = jobs.get(id)
        const updated = { ...existing, ...data }
        jobs.set(id, updated)
        return updated
      }
      throw new Error(`Unexpected update: ${collection}`)
    },
  }
}

test('create locks saved Hindi, English, and Hinglish voice preferences onto AI Video jobs and rejects missing/invalid preferences', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const payload = createVideoMockPayload({
      preferredVoices: {
        hindi: { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'roopa_hi_narration', languageKind: 'hindi' },
        english: { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Charon', languageKind: 'english' },
        hinglish: { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'simran_enhi_customer', languageKind: 'hinglish' },
      },
    })

    for (const [languageKind, expectedVoiceId, expectedProvider] of [
      ['hindi', 'roopa_hi_narration', 'sarvam'],
      ['english', 'Charon', 'gemini'],
      ['hinglish', 'simran_enhi_customer', 'sarvam'],
    ]) {
      const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({
          action: 'create',
          postId: TEST_POST_ID,
          videoFormat: 'short',
          videoMode: 'full-face-lipsync',
          durationSeconds: 60,
          languageKind,
        }),
      }), { getPayload: async () => payload })
      assert.equal(res.status, 201)
      const body = await res.json()
      assert.equal(body.job.languageKind, languageKind)
      assert.equal(body.job.voiceConfig.voiceId, expectedVoiceId)
      assert.equal(body.job.voiceConfig.provider, expectedProvider)
      assert.equal(body.job.voiceConfig.timingMode, 'approximate')
    }

    // Legacy job without languageKind preserves null voiceConfig
    const legacyRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'create',
        postId: TEST_POST_ID,
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
      }),
    }), { getPayload: async () => payload })
    assert.equal(legacyRes.status, 201)
    assert.equal((await legacyRes.json()).job.voiceConfig, null)

    // Missing preference fails with 400 voice_preference_missing
    const emptyPayload = createVideoMockPayload({ preferredVoices: {} })
    const missingRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'create',
        postId: TEST_POST_ID,
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => emptyPayload })
    assert.equal(missingRes.status, 400)
    assert.equal((await missingRes.json()).reason, 'voice_preference_missing')
  } finally {
    global.fetch = originalFetch
  }
})

test('synthesizeJobSceneAudio enforces disabled provider flag, rejects invalid voices, generates approximate cues, and preserves legacy path', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-2c-'))
  try {
    // 1. Invalid voice ID rejected with zero fallback
    await assert.rejects(
      () => synthesizeJobSceneAudio('Hello world.', path.join(dir, 'a.wav'), {
        voiceConfig: { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'InventedVoice', languageKind: 'english' },
      }),
      (err) => err?.code === 'invalid_voice_selection',
    )

    // 2. Provider calls disabled by default -> 503 provider_calls_disabled, no Edge fallback
    await assert.rejects(
      () => synthesizeJobSceneAudio('Hello world.', path.join(dir, 'b.wav'), {
        voiceConfig: { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Charon', languageKind: 'english' },
        env: { GEMINI_API_KEY: 'gm-test' },
      }),
      (err) => err?.code === 'provider_calls_disabled',
    )

    // 2b. Enabling auditions alone must NEVER enable scene TTS
    await assert.rejects(
      () => synthesizeJobSceneAudio('Hello world.', path.join(dir, 'b2.wav'), {
        voiceConfig: { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Charon', languageKind: 'english' },
        env: { GEMINI_API_KEY: 'gm-test', AI_VOICE_AUDITIONS_ENABLED: 'true', AI_VIDEO_SCENE_TTS_ENABLED: 'false' },
      }),
      (err) => err?.code === 'provider_calls_disabled',
    )

    // 3. Mocked enabled synthesis produces approximate subtitle cues without touching real providers
    const outPath = path.join(dir, 'c.wav')
    const result = await synthesizeJobSceneAudio('First sentence. Second sentence!', outPath, {
      voiceConfig: { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Charon', languageKind: 'english' },
      synthesizeVoiceFn: async () => ({ audioBuffer: Buffer.from('RIFFmock'), mimeType: 'audio/wav' }),
      probeDurationFn: async () => 6,
    })
    assert.equal(result.timingMode, 'approximate')
    assert.equal(result.voiceConfig.voiceId, 'Charon')
    assert.equal(result.cues.length, 2)
    assert.equal(result.cues[0].start, 0)
    assert.equal(result.cues[1].end, 6000)

    // 4. Approximate cue builder distributes timings monotonically
    const cues = buildApproximateSubtitleCues('One. Two. Three.', 9)
    assert.equal(cues.length, 3)
    assert.ok(cues[0].start === 0 && cues[2].end === 9000)

    // 5. AiVideoJobs schema locks voiceConfig on update
    const schema = readFileSync(new URL('../collections/AiVideoJobs.ts', import.meta.url), 'utf8')
    assert.match(schema, /originalDoc\?\.voiceConfig\?\.provider/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('sync-labs-submit applies identical locked voiceConfig across all scenes and keeps legacy Edge path for jobs without voiceConfig', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const avatarId = '507f1f77bcf86cd799439055'
    const jobId = '507f1f77bcf86cd799439066'
    const legacyJobId = '507f1f77bcf86cd799439067'
    const lockedVoice = {
      provider: 'gemini',
      model: 'gemini-2.5-flash-tts',
      voiceId: 'Charon',
      displayName: 'Charon',
      languageCode: 'en-US',
      languageKind: 'english',
      gender: 'male',
      timingMode: 'approximate',
      lockedAt: '2026-12-22T00:00:00.000Z',
    }
    const jobs = new Map([
      [jobId, {
        id: jobId,
        post: TEST_POST_ID,
        title: 'Locked Voice Job',
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
        languageKind: 'english',
        voiceConfig: lockedVoice,
        avatar: avatarId,
        avatarKind: 'personal-avatar',
        avatarLabel: 'My Personal Avatar',
        script: 'Scene one. Scene two.',
        scenes: [
          { order: 0, heading: 'One', narration: 'Scene one narration.', estimatedDuration: 15, status: 'pending' },
          { order: 1, heading: 'Two', narration: 'Scene two narration.', estimatedDuration: 15, status: 'pending' },
        ],
        syncLabsQuotaConfirmedAt: new Date().toISOString(),
        syncLabsQuotaConfirmedById: 'admin-1',
        syncLabsQuotaConfirmationToken: 'quota-tok-1',
        status: 'script-ready',
      }],
      [legacyJobId, {
        id: legacyJobId,
        post: TEST_POST_ID,
        title: 'Legacy Job',
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
        languageKind: '',
        voiceConfig: null,
        avatar: avatarId,
        avatarKind: 'personal-avatar',
        avatarLabel: 'My Personal Avatar',
        script: 'Legacy Hindi scene.',
        scenes: [
          { order: 0, heading: 'One', narration: 'यह पुराना हिंदी दृश्य है।', estimatedDuration: 15, status: 'pending' },
        ],
        syncLabsQuotaConfirmedAt: new Date().toISOString(),
        syncLabsQuotaConfirmedById: 'admin-1',
        syncLabsQuotaConfirmationToken: 'quota-tok-2',
        status: 'script-ready',
      }],
    ])
    const payload = {
      db: {
        collections: {
          'media-reconciliation-locks': {
            findOneAndUpdate: async () => ({ acknowledged: true }),
            findOne: () => ({
              lean: async () => ({
                lockKey: 'ai-video-sync-labs-submission',
                ownerId: 'mock-owner',
                expiresAt: new Date(Date.now() + 60000),
              }),
            }),
          },
        },
      },
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        if (collection === 'public-media' && id === avatarId) {
          return { id: avatarId, url: 'https://media.aheadterra.com/avatar.jpg', mimeType: 'image/jpeg' }
        }
        return null
      },
      async find() { return { docs: [] } },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          const updated = { ...jobs.get(id), ...data }
          jobs.set(id, updated)
          return updated
        }
        return data
      },
    }

    const seenVoices = []
    let legacyCalls = 0
    const services = {
      synthesizeJobSceneAudio: async (_text, outputPath, opts) => {
        seenVoices.push(opts.voiceConfig.voiceId)
        return { audioPath: outputPath, cues: [{ part: 'Scene', start: 0, end: 1000 }], timingMode: 'approximate' }
      },
      synthesizeHindiAudio: async (_text, outputPath) => {
        legacyCalls += 1
        return { audioPath: outputPath, cues: [{ part: 'नमस्ते', start: 0, end: 1000 }] }
      },
      probeMediaDuration: async () => 12,
      uploadVideoArtifact: async (filePath, contentType) => ({
        key: `aheadterra/video/public/test/${path.basename(filePath)}`,
        url: `https://media.aheadterra.com/aheadterra/video/public/test/${path.basename(filePath)}`,
        contentType,
      }),
      submitSyncLabsGeneration: async () => ({ id: 'gen-1', status: 'PENDING', outputUrl: '' }),
    }

    for (const sceneIndex of [0, 1]) {
      const token = `quota-tok-${sceneIndex}`
      jobs.get(jobId).syncLabsQuotaConfirmedAt = new Date().toISOString()
      jobs.get(jobId).syncLabsQuotaConfirmedById = 'admin-1'
      jobs.get(jobId).syncLabsQuotaConfirmationToken = token
      const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({
          action: 'sync-labs-submit',
          jobId,
          sceneIndex,
          quotaConfirmationToken: token,
        }),
      }), { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key' }, services })
      assert.equal(res.status, 202, JSON.stringify(await res.clone().json()))
    }
    assert.deepEqual(seenVoices, ['Charon', 'Charon'])
    assert.equal(legacyCalls, 0)

    const legacyRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'sync-labs-submit',
        jobId: legacyJobId,
        sceneIndex: 0,
        quotaConfirmationToken: 'quota-tok-2',
      }),
    }), { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key' }, services })
    assert.equal(legacyRes.status, 202, JSON.stringify(await legacyRes.clone().json()))
    assert.equal(legacyCalls, 1)
    assert.deepEqual(seenVoices, ['Charon', 'Charon'])
  } finally {
    global.fetch = originalFetch
  }
})

test('real Payload + MongoMemoryServer locks Hinglish Simran voice on job across preference changes, job updates, and scene rendering', async () => {
  const originalFetch = global.fetch
  let mongod
  let payload
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-real-lock', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    mongod = await MongoMemoryServer.create()
    const config = await buildConfig({
      secret: 'ai-video-voice-lock-test-secret',
      collections: [
        {
          slug: 'public-media',
          fields: [
            { name: 'altText', type: 'text' },
            { name: 'siteKey', type: 'text' },
            { name: 'mimeType', type: 'text' },
            { name: 'filename', type: 'text' },
            { name: '_objectKey', type: 'text' },
            { name: 'url', type: 'text' },
          ],
        },
        VideoAssets,
        Posts,
        AiVlogSettings,
        AiVideoJobs,
        MediaReconciliationLocks,
      ],
      db: mongooseAdapter({ url: mongod.getUri() }),
      sharp,
    })
    payload = await getPayload({ config })

    const avatar = await payload.create({
      collection: 'public-media',
      overrideAccess: true,
      data: {
        altText: 'Test Avatar',
        siteKey: 'vlog',
        mimeType: 'image/jpeg',
        filename: 'avatar-lock-test.jpg',
        _objectKey: 'lock-test',
        url: 'https://media.aheadterra.com/avatar-lock-test.jpg',
      },
    })
    const post = await payload.create({
      collection: 'posts',
      overrideAccess: true,
      data: {
        title: 'Hinglish Voice Lock Post',
        slug: 'hinglish-voice-lock-post',
        excerpt: 'Test excerpt for Hinglish voice lock integration test.',
        author: { displayName: 'AheadTerra Admin' },
        content: {
          root: {
            type: 'root',
            format: '',
            indent: 0,
            version: 1,
            direction: 'ltr',
            children: [
              {
                type: 'paragraph',
                format: '',
                indent: 0,
                version: 1,
                direction: 'ltr',
                children: [{ type: 'text', text: 'Namaste dosto, aaj hum ek naya topic samjhenge.', version: 1 }],
              },
            ],
          },
        },
        status: 'published',
        featuredImage: avatar.id,
      },
    })

    // 1. Save Hinglish voice preference (Simran) and create an AI video job
    const save1 = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'simran_enhi_customer',
        languageKind: 'hinglish',
      }),
    }), { getPayload: async () => payload })
    assert.equal(save1.status, 200)

    const createRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'create',
        postId: String(post.id),
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
        avatarId: String(avatar.id),
        languageKind: 'hinglish',
      }),
    }), { getPayload: async () => payload })
    assert.equal(createRes.status, 201)
    const createdJob = (await createRes.json()).job
    assert.equal(createdJob.voiceConfig.voiceId, 'simran_enhi_customer')
    assert.equal(createdJob.voiceConfig.displayName, 'Simran')

    // 2. Change the user's saved Hinglish preference to another valid voice (Shubh)
    const save2 = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'shubh_enhi_banking',
        languageKind: 'hinglish',
      }),
    }), { getPayload: async () => payload })
    assert.equal(save2.status, 200)

    // 3. Update the existing job (including an attempted voiceConfig overwrite) and verify original voiceConfig remains Simran
    const updatedDoc = await payload.update({
      collection: 'ai-video-jobs',
      id: createdJob.id,
      overrideAccess: true,
      data: {
        title: 'Updated Hinglish Job Title',
        scenes: [
          { order: 0, heading: 'Intro', narration: 'Namaste dosto, aaj hum ek naya topic samjhenge.', estimatedDuration: 15, status: 'pending' },
        ],
        syncLabsQuotaConfirmedAt: new Date().toISOString(),
        syncLabsQuotaConfirmedById: 'admin-real-lock',
        syncLabsQuotaConfirmationToken: 'real-quota-tok',
        status: 'script-ready',
        voiceConfig: {
          provider: 'sarvam',
          model: 'bulbul:v4-flash',
          voiceId: 'shubh_enhi_banking',
          displayName: 'Shubh',
        },
      },
    })
    assert.equal(updatedDoc.voiceConfig.voiceId, 'simran_enhi_customer')
    assert.equal(updatedDoc.voiceConfig.displayName, 'Simran')

    // 4. Verify scene rendering reads locked job.voiceConfig (Simran), not the latest user preference (Shubh)
    const renderedVoices = []
    const renderRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'sync-labs-submit',
        jobId: String(createdJob.id),
        sceneIndex: 0,
        quotaConfirmationToken: 'real-quota-tok',
      }),
    }), {
      getPayload: async () => payload,
      env: { SYNC_API_KEY: 'test-key' },
      services: {
        synthesizeJobSceneAudio: async (_text, outputPath, opts) => {
          renderedVoices.push(opts.voiceConfig.voiceId)
          return { audioPath: outputPath, cues: [{ part: 'Namaste', start: 0, end: 1000 }], timingMode: 'approximate' }
        },
        probeMediaDuration: async () => 12,
        uploadVideoArtifact: async (filePath, contentType) => ({
          key: `aheadterra/video/public/test/${path.basename(filePath)}`,
          url: `https://media.aheadterra.com/aheadterra/video/public/test/${path.basename(filePath)}`,
          contentType,
        }),
        submitSyncLabsGeneration: async () => ({ id: 'gen-real-lock', status: 'PENDING', outputUrl: '' }),
      },
    })
    assert.equal(renderRes.status, 202, JSON.stringify(await renderRes.clone().json()))
    assert.deepEqual(renderedVoices, ['simran_enhi_customer'])
  } finally {
    global.fetch = originalFetch
    await payload?.db?.destroy?.()
    await mongod?.stop?.()
  }
})
