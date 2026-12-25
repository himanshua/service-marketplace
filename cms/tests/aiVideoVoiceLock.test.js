import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { buildConfig, getPayload } from 'payload'
import { VideoAssets } from '../collections/VideoAssets.ts'
import { Posts } from '../collections/Posts.ts'
import { AiVlogSettings } from '../collections/AiVlogSettings.ts'
import { AiVideoJobs } from '../collections/AiVideoJobs.ts'
import { AiVoiceAuditionReceipts } from '../collections/AiVoiceAuditionReceipts.ts'
import { MediaReconciliationLocks } from '../collections/MediaReconciliationLocks.ts'
import {
  buildApproximateSubtitleCues,
  synthesizeJobSceneAudio,
} from '../lib/aiVideo.js'
import { handleAiVideoRequest } from '../lib/aiVideoHttp.js'
import { handleAiVoicesRequest } from '../lib/aiVoicesHttp.js'
import { createVoiceAuditionApproval, voiceAuditionRequestHash, voiceAuditionScriptHash } from '../lib/aiVoiceAudition.js'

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

test('create defaults Hindi and English jobs to Free Flash-Lite despite saved Paid preferences, while preserving Hinglish preferences', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const payload = createVideoMockPayload({
      preferredVoices: {
        hindi: { provider: 'gemini', model: 'gemini-3.8-flash-tts', voiceId: 'Achernar', languageKind: 'hindi' },
        english: { provider: 'gemini', model: 'gemini-2.5-flash-tts', voiceId: 'Charon', languageKind: 'english' },
        hinglish: { provider: 'sarvam', model: 'bulbul:v4-flash', voiceId: 'simran_enhi_customer', languageKind: 'hinglish' },
      },
    })

    for (const [languageKind, expectedVoiceId, expectedProvider] of [
      ['hindi', 'Achernar', 'gemini-3.8-flash-lite-tts'],
      ['english', 'Achernar', 'gemini-3.8-flash-lite-tts'],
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
      assert.equal(expectedProvider === 'sarvam'
        ? body.job.voiceConfig.provider
        : body.job.voiceConfig.model, expectedProvider)
      if (expectedProvider !== 'sarvam') assert.equal(body.job.voiceConfig.provider, 'gemini')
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

    // Missing Hindi preference is ignored for the Free Flash-Lite default.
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
    assert.equal(missingRes.status, 201)
    const defaulted = await missingRes.json()
    assert.equal(defaulted.job.voiceConfig.model, 'gemini-3.8-flash-lite-tts')
    assert.equal(defaulted.job.voiceConfig.voiceId, 'Achernar')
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
    const receipts = new Map()
    const locks = new Map()
    let seq = 1
    const payload = {
      receipts,
      locks,
      db: {
        collections: {
          'media-reconciliation-locks': {
            createIndexes: async () => {},
            findOneAndUpdate: async () => ({ acknowledged: true }),
            findOne: () => ({
              lean: async () => ({
                lockKey: 'ai-video-sync-labs-submission',
                ownerId: 'mock-owner',
                expiresAt: new Date(Date.now() + 60000),
              }),
            }),
          },
          'ai-voice-audition-receipts': { createIndexes: async () => {} },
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
      async create({ collection, data }) {
        if (collection === 'ai-voice-audition-receipts') {
          if (receipts.has(data.approvalId)) {
            throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 })
          }
          const doc = { id: `rcpt-${seq++}`, ...data }
          receipts.set(data.approvalId, doc)
          return doc
        }
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) {
            throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 })
          }
          const doc = { id: `lock-${seq++}`, ...data }
          locks.set(data.lockKey, doc)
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
      const approvalRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({ action: 'request-scene-tts-approval', jobId, sceneIndex }),
      }), { getPayload: async () => payload, env: { PAYLOAD_SECRET: 'test-secret' } })
      assert.equal(approvalRes.status, 200)
      const sceneTtsApprovalToken = (await approvalRes.json()).approval.token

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
          sceneTtsApprovalToken,
        }),
      }), { getPayload: async () => payload, env: { SYNC_API_KEY: 'test-key', PAYLOAD_SECRET: 'test-secret' }, services })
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
        AiVoiceAuditionReceipts,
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
    const approvalRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'request-scene-tts-approval', jobId: String(createdJob.id), sceneIndex: 0 }),
    }), { getPayload: async () => payload, env: { PAYLOAD_SECRET: 'test-secret' } })
    assert.equal(approvalRes.status, 200)
    const sceneTtsApprovalToken = (await approvalRes.json()).approval.token

    const renderedVoices = []
    const renderRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'sync-labs-submit',
        jobId: String(createdJob.id),
        sceneIndex: 0,
        quotaConfirmationToken: 'real-quota-tok',
        sceneTtsApprovalToken,
      }),
    }), {
      getPayload: async () => payload,
      env: { SYNC_API_KEY: 'test-key', PAYLOAD_SECRET: 'test-secret' },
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

test('Phase 3 scene TTS safeguards: cost estimation, spend ceiling, call limit, approval replay, retry audio caching, MuseTalk/Anime render-scene, and sync-labs-test', async () => {
  const originalFetch = global.fetch
  const dir = await mkdtemp(path.join(tmpdir(), 'aheadterra-p3-'))
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-p3', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const avatarId = '507f1f77bcf86cd799439081'
    const sarvamJobId = '507f1f77bcf86cd799439082'
    const geminiJobId = '507f1f77bcf86cd799439083'
    const legacyJobId = '507f1f77bcf86cd799439084'

    const jobs = new Map([
      [sarvamJobId, {
        id: sarvamJobId,
        post: TEST_POST_ID,
        title: 'Sarvam Anime Job',
        videoFormat: 'short',
        videoMode: 'intro-outro-anime',
        durationSeconds: 60,
        languageKind: 'hinglish',
        voiceConfig: {
          provider: 'sarvam',
          model: 'bulbul:v4-flash',
          voiceId: 'simran_enhi_customer',
          displayName: 'Simran',
          languageCode: 'hi-IN',
          languageKind: 'hinglish',
          gender: 'female',
          timingMode: 'approximate',
          lockedAt: '2026-12-23T00:00:00.000Z',
        },
        avatar: avatarId,
        avatarKind: 'personal-avatar',
        avatarLabel: 'My Personal Avatar',
        scenes: [
          { order: 0, heading: 'Scene 1', narration: 'Namaste dosto, yeh pehla scene hai.', estimatedDuration: 15, status: 'pending' },
          { order: 1, heading: 'Scene 2', narration: 'Yeh doosra scene hai.', estimatedDuration: 15, status: 'pending' },
        ],
        status: 'script-ready',
      }],
      [geminiJobId, {
        id: geminiJobId,
        post: TEST_POST_ID,
        title: 'Gemini Sync Test Job',
        videoFormat: 'short',
        videoMode: 'full-face-lipsync',
        durationSeconds: 60,
        languageKind: 'english',
        voiceConfig: {
          provider: 'gemini',
          model: 'gemini-2.5-flash-tts',
          voiceId: 'Charon',
          displayName: 'Charon',
          languageCode: 'en-US',
          languageKind: 'english',
          gender: 'male',
          timingMode: 'approximate',
          lockedAt: '2026-12-23T00:00:00.000Z',
        },
        avatar: avatarId,
        avatarKind: 'personal-avatar',
        avatarLabel: 'My Personal Avatar',
        scenes: [
          { order: 0, heading: 'English Scene', narration: 'Hello world, welcome to AheadTerra AI Video Studio.', estimatedDuration: 45, status: 'pending' },
        ],
        status: 'script-ready',
      }],
      [legacyJobId, {
        id: legacyJobId,
        post: TEST_POST_ID,
        title: 'Legacy Edge Anime Job',
        videoFormat: 'short',
        videoMode: 'intro-outro-anime',
        durationSeconds: 60,
        languageKind: '',
        voiceConfig: null,
        avatar: avatarId,
        avatarKind: 'personal-avatar',
        avatarLabel: 'My Personal Avatar',
        scenes: [
          { order: 0, heading: 'Legacy', narration: 'यह पुराना हिंदी दृश्य है।', estimatedDuration: 15, status: 'pending' },
        ],
        status: 'script-ready',
      }],
    ])

    const receipts = new Map()
    const locks = new Map()
    let seq = 1
    const payload = {
      receipts,
      locks,
      db: {
        collections: {
          'ai-voice-audition-receipts': { createIndexes: async () => {} },
          'media-reconciliation-locks': {
            createIndexes: async () => {},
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
      async find() { return { docs: [...jobs.values()] } },
      async create({ collection, data }) {
        if (collection === 'ai-voice-audition-receipts') {
          if (receipts.has(data.approvalId)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `rcpt-${seq++}`, ...data }
          receipts.set(data.approvalId, doc)
          return doc
        }
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `lock-${seq++}`, ...data }
          locks.set(data.lockKey, doc)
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
          const updated = { ...jobs.get(id), ...data }
          jobs.set(id, updated)
          return updated
        }
        return data
      },
    }

    const r2Objects = new Map()
    let ttsSynthCalls = 0
    let legacyEdgeCalls = 0
    let animeFailOnce = true
    const baseEnv = {
      PAYLOAD_SECRET: 'test-secret',
      SYNC_API_KEY: 'test-key',
      AI_VIDEO_SCENE_TTS_MAX_CALLS: '2',
      AI_VIDEO_SCENE_TTS_MAX_COST_INR: '50',
      AI_VIDEO_SCENE_TTS_MAX_COST_USD: '0.25',
    }
    const baseServices = {
      downloadAvatarMedia: async (_avatar, outPath) => { await writeFile(outPath, Buffer.from('jpg')) },
      uploadVideoArtifact: async (filePath, contentType) => {
        const key = `aheadterra/video/public/p3/${seq++}-${path.basename(filePath)}`
        r2Objects.set(key, Buffer.from('artifact'))
        return { key, url: `https://media.aheadterra.com/${key}`, contentType }
      },
      downloadR2Object: async (key, outPath) => {
        await writeFile(outPath, r2Objects.get(key) || Buffer.from('cached'))
        return { key, path: outPath }
      },
      synthesizeJobSceneAudio: async (_text, outputPath, opts) => {
        ttsSynthCalls += 1
        await writeFile(outputPath, Buffer.from(`audio-${opts.voiceConfig.provider}`))
        return { audioPath: outputPath, cues: [{ part: 'Hello', start: 0, end: 1000 }], timingMode: 'approximate' }
      },
      synthesizeHindiAudio: async (_text, outputPath) => {
        legacyEdgeCalls += 1
        await writeFile(outputPath, Buffer.from('edge-audio'))
        return { audioPath: outputPath, cues: [{ part: 'नमस्ते', start: 0, end: 1000 }] }
      },
      renderAnimeScene: async ({ outputPath }) => {
        if (animeFailOnce) {
          animeFailOnce = false
          throw Object.assign(new Error('Simulated anime render failure'), { code: 'render_failed' })
        }
        await writeFile(outputPath, Buffer.from('mp4'))
        return { path: outputPath, bytes: 3 }
      },
      probeMediaDuration: async (p) => (p.includes('sync-test-14.5s') ? 14.5 : 45),
      trimAudio: async (_in, outPath) => {
        await writeFile(outPath, Buffer.from('trimmed'))
        return { path: outPath, duration: 14.5 }
      },
      submitSyncLabsGeneration: async () => ({ id: 'gen-p3-trim', status: 'PENDING', outputUrl: '' }),
    }

    // 1. Per-scene & per-job cost estimation + approval issuance
    const estRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'request-scene-tts-approval', jobId: sarvamJobId, sceneIndex: 0 }),
    }), { getPayload: async () => payload, env: baseEnv })
    assert.equal(estRes.status, 200)
    const estBody = await estRes.json()
    assert.equal(estBody.sceneEstimate.estimatedChargeInr, 2)
    assert.equal(estBody.jobEstimate.sceneCount, 2)
    assert.equal(estBody.jobEstimate.totalEstimatedInr, 4)
    const sarvamToken = estBody.approval.token

    // 2. Spend ceiling rejects before consuming approval token or calling provider
    const ceilingRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'render-scene', jobId: sarvamJobId, sceneIndex: 0, sceneTtsApprovalToken: sarvamToken }),
    }), { getPayload: async () => payload, env: { ...baseEnv, AI_VIDEO_SCENE_TTS_MAX_COST_INR: '1' }, services: baseServices })
    assert.equal(ceilingRes.status, 400)
    assert.equal((await ceilingRes.json()).reason, 'scene_tts_spend_ceiling_exceeded')
    assert.equal(ttsSynthCalls, 0)

    // 3. First render-scene consumes token, synthesizes Sarvam audio, caches keys, then fails at Anime render
    const failRenderRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'render-scene', jobId: sarvamJobId, sceneIndex: 0, sceneTtsApprovalToken: sarvamToken }),
    }), { getPayload: async () => payload, env: baseEnv, services: baseServices })
    assert.equal(failRenderRes.status, 502)
    assert.equal(ttsSynthCalls, 1)

    // 4. Retry render-scene WITHOUT a new token reuses cached R2 audio (zero duplicate TTS calls!)
    const retryRenderRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'render-scene', jobId: sarvamJobId, sceneIndex: 0 }),
    }), { getPayload: async () => payload, env: baseEnv, services: baseServices })
    assert.equal(retryRenderRes.status, 200)
    assert.equal(ttsSynthCalls, 1)

    // 5. Approval-token replay on Scene 2 fails with 403/409 (sarvamToken already consumed)
    const replayRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'render-scene', jobId: sarvamJobId, sceneIndex: 1, sceneTtsApprovalToken: sarvamToken }),
    }), { getPayload: async () => payload, env: baseEnv, services: baseServices })
    assert.ok([403, 409].includes(replayRes.status))
    assert.equal(ttsSynthCalls, 1)

    // 6. sync-labs-test-submit with Gemini locked voice + 14.5s trim consumes 2nd window slot
    const gmEstRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'request-scene-tts-approval', jobId: geminiJobId, sceneIndex: 0 }),
    }), { getPayload: async () => payload, env: baseEnv })
    const gmToken = (await gmEstRes.json()).approval.token
    jobs.get(geminiJobId).syncLabsQuotaConfirmedAt = new Date().toISOString()
    jobs.get(geminiJobId).syncLabsQuotaConfirmedById = 'admin-p3'
    jobs.get(geminiJobId).syncLabsQuotaConfirmationToken = 'gm-quota-tok'
    const syncTestRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'sync-labs-test-submit',
        jobId: geminiJobId,
        sceneIndex: 0,
        quotaConfirmationToken: 'gm-quota-tok',
        sceneTtsApprovalToken: gmToken,
      }),
    }), { getPayload: async () => payload, env: baseEnv, services: baseServices })
    assert.equal(syncTestRes.status, 202, JSON.stringify(await syncTestRes.clone().json()))
    assert.equal(ttsSynthCalls, 2)

    // 7. Call-limit ceiling (max 2) blocks 3rd uncached scene TTS call with 429
    const s2EstRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'request-scene-tts-approval', jobId: sarvamJobId, sceneIndex: 1 }),
    }), { getPayload: async () => payload, env: baseEnv })
    const s2Token = (await s2EstRes.json()).approval.token
    const limitRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'render-scene', jobId: sarvamJobId, sceneIndex: 1, sceneTtsApprovalToken: s2Token }),
    }), { getPayload: async () => payload, env: baseEnv, services: baseServices })
    assert.equal(limitRes.status, 429)
    assert.equal((await limitRes.json()).reason, 'scene_tts_rate_limit_exceeded')
    assert.equal(ttsSynthCalls, 2)

    // 8. Legacy Edge TTS job requires no sceneTtsApprovalToken and calls synthesizeHindiAudio
    const legacyRenderRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'render-scene', jobId: legacyJobId, sceneIndex: 0 }),
    }), { getPayload: async () => payload, env: baseEnv, services: baseServices })
    assert.equal(legacyRenderRes.status, 200)
    assert.equal(legacyEdgeCalls, 1)
    assert.equal(ttsSynthCalls, 2)
  } finally {
    global.fetch = originalFetch
    await rm(dir, { recursive: true, force: true })
  }
})

test('render-scene rejects expired approval token before provider execution and leaves no quota reservation behind', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-exp', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const avatarId = '507f1f77bcf86cd799439091'
    const jobId = '507f1f77bcf86cd799439092'
    const narration = 'Namaste dosto, yeh expired token test hai.'
    const jobs = new Map([
      [jobId, {
        id: jobId,
        post: TEST_POST_ID,
        title: 'Expired Token Job',
        videoFormat: 'short',
        videoMode: 'intro-outro-anime',
        durationSeconds: 60,
        languageKind: 'hinglish',
        voiceConfig: {
          provider: 'sarvam',
          model: 'bulbul:v4-flash',
          voiceId: 'simran_enhi_customer',
          displayName: 'Simran',
          languageCode: 'hi-IN',
          languageKind: 'hinglish',
          gender: 'female',
          timingMode: 'approximate',
          lockedAt: '2026-12-23T00:00:00.000Z',
        },
        avatar: avatarId,
        avatarKind: 'personal-avatar',
        avatarLabel: 'My Personal Avatar',
        scenes: [
          { order: 0, heading: 'Scene 1', narration, estimatedDuration: 15, status: 'pending' },
        ],
        status: 'script-ready',
      }],
    ])

    const receipts = new Map()
    const locks = new Map()
    let seq = 1
    const payload = {
      receipts,
      locks,
      db: {
        collections: {
          'ai-voice-audition-receipts': { createIndexes: async () => {} },
          'media-reconciliation-locks': { createIndexes: async () => {} },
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
      async create({ collection, data }) {
        if (collection === 'ai-voice-audition-receipts') {
          const doc = { id: `rcpt-${seq++}`, ...data }
          receipts.set(data.approvalId, doc)
          return doc
        }
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('E11000'), { code: 11000 })
          const doc = { id: `lock-${seq++}`, ...data }
          locks.set(data.lockKey, doc)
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
          const updated = { ...jobs.get(id), ...data }
          jobs.set(id, updated)
          return updated
        }
        return data
      },
    }

    const env = { PAYLOAD_SECRET: 'test-secret', AI_VIDEO_SCENE_TTS_MAX_CALLS: '2' }
    const expiredApproval = createVoiceAuditionApproval({
      userId: 'admin-exp',
      provider: 'sarvam',
      model: 'bulbul:v4-flash',
      voiceId: 'simran_enhi_customer',
      languageCode: 'hi-IN',
      languageKind: 'hinglish',
      gender: 'female',
      scriptHash: voiceAuditionScriptHash(narration),
      estimatedCostUsd: 0,
      estimatedCostInr: 2,
    }, env, Date.now() - 10 * 60 * 1000)

    let providerCalls = 0
    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'render-scene',
        jobId,
        sceneIndex: 0,
        sceneTtsApprovalToken: expiredApproval.token,
      }),
    }), {
      getPayload: async () => payload,
      env,
      services: {
        synthesizeJobSceneAudio: async () => {
          providerCalls += 1
          throw new Error('Provider must not be called for expired approval token')
        },
      },
    })

    assert.equal(res.status, 403)
    assert.equal((await res.json()).reason, 'approval_mismatch_or_expired')
    assert.equal(providerCalls, 0)
    assert.equal(locks.size, 0)
    assert.equal(receipts.size, 0)
  } finally {
    global.fetch = originalFetch
  }
})

test('request-scene-tts-approval preserves a locked Gemini job model despite GEMINI_TTS_MODEL', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-gem', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const narration = 'अ'.repeat(607)
    const jobId = '507f1f77bcf86cd799439088'
    const jobs = new Map([[jobId, {
      id: jobId,
      post: TEST_POST_ID,
      ownerId: 'admin-gem',
      mode: 'face_free',
      voiceConfig: {
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Achernar',
        languageCode: 'hi-IN',
        languageKind: 'hindi',
        gender: 'female',
      },
      scenes: [{ sceneIndex: 0, narration, estimatedDuration: 60 }],
    }]])

    const payload = {
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs') return jobs.get(id) || null
        return null
      },
    }

    const env = {
      PAYLOAD_SECRET: 'test-secret',
      GEMINI_TTS_MODEL: 'gemini-3.8-flash-tts',
      AI_VIDEO_SCENE_TTS_MAX_USD: '0.05',
    }
    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'request-scene-tts-approval',
        jobId,
        sceneIndex: 0,
        accountTier: 'paid',
      }),
    }), { getPayload: async () => payload, env })

    assert.equal(res.status, 200)
    const data = await res.json()
    assert.equal(data.ok, true)
    assert.equal(data.sceneEstimate.model, 'gemini-2.5-flash-tts')
    assert.equal(data.sceneEstimate.estimatedChargeUsd, 0.015076)
    assert.ok(data.sceneEstimate.estimatedChargeUsd < 0.05)
    assert.equal(data.approval.requestHash, voiceAuditionRequestHash({
      userId: 'admin-gem',
      provider: 'gemini',
      model: 'gemini-2.5-flash-tts',
      voiceId: 'Achernar',
      languageCode: 'hi-IN',
      languageKind: 'hindi',
      gender: 'female',
      scriptHash: voiceAuditionScriptHash(narration),
      estimatedCostUsd: 0.015076,
      estimatedCostInr: 0,
    }))
  } finally {
    global.fetch = originalFetch
  }
})

test('render-scene normalizes _id when findOneAndUpdate returns a lean Mongo document without virtual .id', async () => {
  const originalFetch = global.fetch
  const tmpDir = await mkdtemp(path.join(tmpdir(), 'lean-render-scene-'))
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-lean', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const jobId = '507f1f77bcf86cd799439077'
    const storedJob = {
      _id: jobId,
      id: jobId,
      post: TEST_POST_ID,
      ownerId: 'admin-lean',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      burnSubtitles: false,
      status: 'script-ready',
      scenes: [{
        sceneIndex: 0,
        narration: 'मेष राशि 2027 का राशिफल।',
        visualPrompt: 'Mars planet in space',
        visualMedia: '507f1f77bcf86cd799439066',
        visualApproved: true,
        scriptApproved: true,
        audioApproved: true,
        estimatedDuration: 10,
        status: 'pending',
      }],
    }
    const updateIds = []
    const payload = {
      db: {
        collections: {
          'ai-video-jobs': {
            async findOneAndUpdate(filter, update) {
              assert.equal(String(filter._id), jobId)
              const setData = update?.$set || {}
              storedJob.status = setData.status || storedJob.status
              storedJob.scenes[0].status = setData['scenes.0.status'] || storedJob.scenes[0].status
              // Return a lean Mongo document WITHOUT virtual `.id`
              return {
                _id: jobId,
                post: storedJob.post,
                ownerId: storedJob.ownerId,
                videoFormat: storedJob.videoFormat,
                videoMode: storedJob.videoMode,
                burnSubtitles: storedJob.burnSubtitles,
                status: storedJob.status,
                scenes: storedJob.scenes.map((s) => ({
                  ...s,
                  visualMedia: {
                    _bsontype: 'ObjectId',
                    toHexString: () => String(s.visualMedia),
                    toString: () => String(s.visualMedia),
                  },
                })),
              }
            },
          },
        },
      },
      async findByID({ collection, id }) {
        if (collection === 'posts' && String(id) === TEST_POST_ID) {
          return { id: TEST_POST_ID, title: 'Test Post', slug: 'test-post' }
        }
        if (collection === 'ai-video-jobs' && String(id) === jobId) return { ...storedJob }
        if (collection === 'public-media') {
          return {
            id: '507f1f77bcf86cd799439066',
            filename: 'avatar.png',
            mimeType: 'image/png',
            r2Key: 'avatar.png',
            url: 'https://media.aheadterra.com/avatar.png',
          }
        }
        return null
      },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          assert.ok(id, 'payload.update must receive a non-empty id')
          if (Array.isArray(data?.scenes)) {
            for (const sc of data.scenes) {
              if (sc && 'visualMedia' in sc) {
                assert.equal(typeof sc.visualMedia, 'string', 'visualMedia must be normalized to string ID before payload.update')
              }
            }
          }
          updateIds.push(String(id))
          Object.assign(storedJob, data)
          return { ...storedJob, id: String(id) }
        }
        return data
      },
    }

    const res = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'render-scene',
        jobId,
        sceneIndex: 0,
      }),
    }), {
      getPayload: async () => payload,
      env: { PAYLOAD_SECRET: 'test-secret' },
      services: {
        downloadAvatarMedia: async (_mediaObj, destPath) => {
          const png = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#112233' } }).png().toBuffer()
          await writeFile(destPath, png)
        },
        downloadR2Object: async (_key, destPath) => {
          const png = await sharp({ create: { width: 64, height: 64, channels: 3, background: '#112233' } }).png().toBuffer()
          await writeFile(destPath, png)
        },
        synthesizeHindiAudio: async (_text, outPath) => {
          await writeFile(outPath, Buffer.from('RIFFwav'))
          return { audioPath: outPath, cues: [{ part: 'मेष', start: 0, end: 1000 }], timingMode: 'approximate' }
        },
        probeMediaDuration: async () => 10,
        renderFaceFreeScene: async ({ outputPath }) => {
          await writeFile(outputPath, Buffer.from('mp4'))
          return { path: outputPath, bytes: 3 }
        },
        uploadVideoArtifact: async (filePath, contentType) => ({
          key: `aheadterra/video/public/test/${path.basename(filePath)}`,
          url: `https://media.aheadterra.com/aheadterra/video/public/test/${path.basename(filePath)}`,
          contentType,
        }),
      },
    })

    const body = await res.json()
    assert.equal(res.status, 200, JSON.stringify(body))
    assert.equal(body.ok, true)
    assert.equal(body.job.id, jobId)
    assert.equal(body.job.status, 'preview-ready')
    assert.equal(body.job.scenes[0].status, 'rendered')
    assert.ok(updateIds.length >= 2)
    assert.ok(updateIds.every((id) => id === jobId))
  } finally {
    global.fetch = originalFetch
    await rm(tmpDir, { recursive: true, force: true })
  }
})

test('generate-scene-audio preserves locked Gemini model (no FFmpeg/render), enforces flags/cap/approval, and caches', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-tts-only', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const jobId = '507f1f77bcf86cd799439055'
    const storedJob = {
      _id: jobId,
      id: jobId,
      post: TEST_POST_ID,
      ownerId: 'admin-tts-only',
      videoFormat: 'short',
      videoMode: 'face-free-scenes',
      status: 'script-ready',
      voiceConfig: {
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Achernar',
        languageCode: 'hi-IN',
        languageKind: 'hindi',
        gender: 'female',
      },
      scenes: [{
        sceneIndex: 0,
        narration: 'मेष राशि 2027 का राशिफल।',
        visualMedia: '507f1f77bcf86cd799439066',
        estimatedDuration: 27,
        status: 'pending',
      }],
    }
    const receipts = new Map()
    const locks = new Map()
    let synthCalls = 0
    let renderCalls = 0

    const payload = {
      db: {
        collections: {
          'ai-video-jobs': {
            async findOneAndUpdate(filter, update) {
              assert.equal(String(filter._id), jobId)
              const setData = update?.$set || {}
              storedJob.scenes[0].status = setData['scenes.0.status'] || storedJob.scenes[0].status
              return {
                _id: jobId,
                post: storedJob.post,
                ownerId: storedJob.ownerId,
                videoFormat: storedJob.videoFormat,
                videoMode: storedJob.videoMode,
                status: storedJob.status,
                voiceConfig: storedJob.voiceConfig,
                scenes: storedJob.scenes.map((s) => ({
                  ...s,
                  visualMedia: { _bsontype: 'ObjectId', toHexString: () => String(s.visualMedia), toString: () => String(s.visualMedia) },
                })),
              }
            },
          },
        },
      },
      async findByID({ collection, id }) {
        if (collection === 'ai-video-jobs' && String(id) === jobId) return { ...storedJob }
        return null
      },
      async find({ collection, where }) {
        if (collection === 'ai-voice-audition-receipts') {
          const id = where?.approvalId?.equals
          return { docs: receipts.has(id) ? [receipts.get(id)] : [] }
        }
        if (collection === 'media-reconciliation-locks') {
          const key = where?.lockKey?.equals
          return { docs: locks.has(key) ? [locks.get(key)] : [] }
        }
        return { docs: [] }
      },
      async create({ collection, data }) {
        if (collection === 'ai-voice-audition-receipts') {
          if (receipts.has(data.approvalId)) throw Object.assign(new Error('dup'), { code: 11000 })
          const doc = { id: `r-${receipts.size + 1}`, ...data }
          receipts.set(data.approvalId, doc)
          return doc
        }
        if (collection === 'media-reconciliation-locks') {
          if (locks.has(data.lockKey)) throw Object.assign(new Error('dup'), { code: 11000 })
          const doc = { id: data.lockKey, ...data }
          locks.set(data.lockKey, doc)
          return doc
        }
        return data
      },
      async update({ collection, id, data }) {
        if (collection === 'ai-video-jobs') {
          assert.equal(String(id), jobId)
          if (Array.isArray(data?.scenes)) {
            for (const sc of data.scenes) {
              assert.equal(typeof sc.visualMedia, 'string')
            }
          }
          Object.assign(storedJob, data)
          return { ...storedJob }
        }
        return data
      },
      async delete({ collection, id }) {
        if (collection === 'media-reconciliation-locks') locks.delete(id)
      },
    }

    const baseEnv = {
      PAYLOAD_SECRET: 'test-secret',
      GEMINI_TTS_MODEL: 'gemini-3.8-flash-tts',
      AI_VIDEO_SCENE_TTS_MAX_USD: '0.05',
      AI_VIDEO_SCENE_TTS_MAX_CALLS: '4',
    }
    const services = {
      synthesizeJobSceneAudio: async (_text, outPath, opts) => {
        synthCalls += 1
        assert.equal(opts.voiceConfig.model, 'gemini-2.5-flash-tts')
        assert.equal(opts.voiceConfig.voiceId, 'Achernar')
        await writeFile(outPath, Buffer.from('RIFFwav'))
        return { audioPath: outPath, cues: [{ part: 'मेष', start: 0, end: 1000 }], timingMode: 'approximate', mimeType: 'audio/wav' }
      },
      uploadVideoArtifact: async (filePath, contentType) => ({
        key: `aheadterra/video/public/test/${path.basename(filePath)}`,
        url: `https://media.aheadterra.com/aheadterra/video/public/test/${path.basename(filePath)}`,
        contentType,
      }),
      renderFaceFreeScene: async () => {
        renderCalls += 1
        throw new Error('renderFaceFreeScene must NOT be called by generate-scene-audio')
      },
    }

    // 1. Fails closed when AI_VIDEO_SCENE_TTS_ENABLED is false
    const disabledRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'generate-scene-audio', jobId, sceneIndex: 0 }),
    }), { getPayload: async () => payload, env: baseEnv })
    assert.equal(disabledRes.status, 503)
    assert.equal((await disabledRes.json()).reason, 'provider_calls_disabled')
    assert.equal(synthCalls, 0)

    // 2. Request approval and execute generate-scene-audio with flags enabled
    const enabledEnv = { ...baseEnv, AI_VOICE_PROVIDER_CALLS_ENABLED: 'true', AI_VIDEO_SCENE_TTS_ENABLED: 'true' }
    const appRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'request-scene-tts-approval', jobId, sceneIndex: 0, accountTier: 'paid' }),
    }), { getPayload: async () => payload, env: enabledEnv })
    assert.equal(appRes.status, 200)
    const token = (await appRes.json()).approval.token

    const audioRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'generate-scene-audio', jobId, sceneIndex: 0, sceneTtsApprovalToken: token }),
    }), { getPayload: async () => payload, env: enabledEnv, services })
    const audioBody = await audioRes.json()
    assert.equal(audioRes.status, 200, JSON.stringify(audioBody))
    assert.equal(audioBody.ok, true)
    assert.equal(audioBody.cached, false)
    assert.match(audioBody.audioKey, /^aheadterra\/video\/public\/test\/audio\.wav$/)
    assert.match(audioBody.subtitleKey, /^aheadterra\/video\/public\/test\/subtitles\.srt$/)
    assert.equal(audioBody.job.scenes[0].status, 'pending')
    assert.equal(audioBody.job.scenes[0].visualMediaId, '507f1f77bcf86cd799439066')
    assert.equal(synthCalls, 1)
    assert.equal(renderCalls, 0)

    // 3. Repeat call hits cache without calling provider
    const cachedRes = await handleAiVideoRequest(new Request('https://cms.test/api/cms-auth/ai-blog-video', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'generate-scene-audio', jobId, sceneIndex: 0 }),
    }), { getPayload: async () => payload, env: enabledEnv, services })
    assert.equal(cachedRes.status, 200)
    assert.equal((await cachedRes.json()).cached, true)
    assert.equal(synthCalls, 1)
  } finally {
    global.fetch = originalFetch
  }
})
