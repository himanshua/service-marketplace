import test from 'node:test'
import assert from 'node:assert/strict'
import {
  aiVoiceCatalog,
  findAiVoice,
  publicAiVoiceCatalog,
} from '../lib/aiVoiceCatalog.js'
import {
  estimateGeminiTtsCost,
  estimateSarvamTtsCost,
  estimateVoiceAuditionCost,
} from '../lib/aiVoiceCost.js'
import {
  cleanupExpiredVoiceAuditions,
  consumeVoiceAuditionApproval,
  createVoiceAuditionApproval,
  privateAuditionR2,
  verifyVoiceAuditionApproval,
  voiceAuditionCacheKey,
  voiceAuditionR2Key,
  voiceAuditionScriptHash,
  voiceAuditionStorageContract,
} from '../lib/aiVoiceAudition.js'
import { handleAiVoicesAudioRequest, handleAiVoicesRequest, handleAiVoicesStorageHealthRequest } from '../lib/aiVoicesHttp.js'
import { synthesizeVoiceAudition } from '../lib/aiVoiceProviders.js'
import { readFileSync } from 'node:fs'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { buildConfig, getPayload } from 'payload'
import { mongooseAdapter } from '@payloadcms/db-mongodb'
import sharp from 'sharp'
import { AiVoiceAuditionReceipts } from '../collections/AiVoiceAuditionReceipts.ts'
import { AiVoiceAuditions } from '../collections/AiVoiceAuditions.ts'
import { AiVlogSettings } from '../collections/AiVlogSettings.ts'
import { PublicMedia } from '../collections/PublicMedia.ts'

test('voice catalogs separate Hindi, English and Hinglish with official voice metadata', () => {
  const catalog = aiVoiceCatalog()
  const gemini = catalog.providers.find((provider) => provider.id === 'gemini')
  const sarvam = catalog.providers.find((provider) => provider.id === 'sarvam')
  assert.equal(gemini.voices.length, 300)
  assert.equal(gemini.voices.filter((voice) => voice.languageKind === 'hindi').length, 150)
  assert.equal(gemini.voices.filter((voice) => voice.languageKind === 'english').length, 150)
  assert.ok(findAiVoice('gemini', 'gemini-3.8-flash-lite-tts', 'Achernar', 'hindi'))
  assert.ok(findAiVoice('gemini', 'gemini-3.8-flash-tts', 'Achernar', 'hindi'))
  assert.ok(gemini.voices.every((voice) => ['male', 'female'].includes(voice.gender)))
  assert.ok(gemini.voices.every((voice) => voice.verification === 'official-catalog'))
  assert.ok(!gemini.voices.some((voice) => /Madhur|Swara/i.test(voice.voiceId)))
  assert.ok(findAiVoice('gemini', 'gemini-2.5-flash-tts', 'Charon', 'hindi'))
  assert.ok(findAiVoice('gemini', 'gemini-2.5-flash-tts', 'Kore', 'english'))
  assert.equal(findAiVoice('gemini', 'gemini-2.5-flash-tts', 'Missing', 'hindi'), null)

  assert.ok(findAiVoice('sarvam', 'bulbul:v4-flash', 'anand_hi_documentary', 'hindi'))
  assert.ok(findAiVoice('sarvam', 'bulbul:v4-flash', 'roopa_hi_narration', 'hindi'))
  assert.ok(findAiVoice('sarvam', 'bulbul:v4-flash', 'sunny_en_social', 'english'))
  assert.ok(findAiVoice('sarvam', 'bulbul:v4-flash', 'simran_enhi_customer', 'hinglish'))
  assert.ok(sarvam.voices.some((voice) => voice.languageKind === 'hinglish'))
  assert.ok(sarvam.voices.every((voice) => voice.verification === 'official-catalog'))
})

test('voice capability catalog reports key presence as booleans without values', () => {
  const missing = publicAiVoiceCatalog({})
  assert.equal(missing.providers.find((provider) => provider.id === 'gemini').configured, false)
  assert.equal(missing.providers.find((provider) => provider.id === 'sarvam').configured, false)
  const configured = publicAiVoiceCatalog({
    GEMINI_API_KEY: 'secret-gemini-value',
    SARVAM_API_KEY: ' secret-sarvam-value ',
  })
  assert.equal(configured.providers.find((provider) => provider.id === 'gemini').configured, true)
  assert.equal(configured.providers.find((provider) => provider.id === 'sarvam').configured, true)
  const serialized = JSON.stringify(configured)
  assert.doesNotMatch(serialized, /secret-gemini-value|secret-sarvam-value/)
})

test('voice audition estimates are deterministic and fail on invalid quantities', () => {
  const gemini = estimateGeminiTtsCost({
    model: 'gemini-3.8-flash-tts',
    characterCount: 500,
    audioSeconds: 30,
    accountTier: 'paid',
  })
  assert.equal(gemini.provider, 'gemini')
  assert.equal(gemini.estimatedTextTokens, 125)
  assert.equal(gemini.estimatedAudioTokens, 750)
  assert.equal(gemini.referencePaidUsd, 0.006813)
  assert.equal(gemini.requiresPaidApproval, true)

  const sarvam = estimateSarvamTtsCost({ characterCount: 500 })
  assert.equal(sarvam.billableUnits, 1)
  assert.equal(sarvam.estimatedChargeInr, 2)
  assert.equal(sarvam.requiresPaidApproval, true)
  assert.deepEqual(
    estimateVoiceAuditionCost({ provider: 'sarvam', characterCount: 1000 }),
    estimateSarvamTtsCost({ characterCount: 1000 }),
  )
  assert.throws(() => estimateSarvamTtsCost({ characterCount: 0 }), /positive/)
  assert.throws(() => estimateGeminiTtsCost({ characterCount: 1, audioSeconds: -1 }), /positive/)
})

test('voice audition cache and approval contracts bind exact provider inputs', () => {
  const scriptHash = voiceAuditionScriptHash('  नमस्ते मेष राशि  ')
  const base = {
    provider: 'sarvam',
    model: 'bulbul:v4-flash',
    voiceId: 'anand_hi_documentary',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'male',
    scriptHash,
    style: 'documentary',
    pace: 0.9,
    pitch: 0,
    temperature: 0.6,
    outputFormat: 'mp3',
  }
  const key = voiceAuditionCacheKey(base)
  assert.equal(key, voiceAuditionCacheKey({ ...base, script: 'ignored by contract' }))
  assert.notEqual(key, voiceAuditionCacheKey({ ...base, voiceId: 'shubh_hi_customer' }))
  assert.match(voiceAuditionR2Key(base), /^aheadterra\/video\/private\/voice-auditions\/sarvam\//)
  assert.doesNotMatch(voiceAuditionR2Key(base), /नमस्ते|script/)

  const env = { PAYLOAD_SECRET: 'phase-one-test-secret' }
  const expected = {
    userId: 'admin-1',
    provider: base.provider,
    model: base.model,
    voiceId: base.voiceId,
    languageCode: base.languageCode,
    languageKind: base.languageKind,
    gender: base.gender,
    scriptHash,
    estimatedCostUsd: 0,
    estimatedCostInr: 2,
  }
  const approval = createVoiceAuditionApproval(expected, env, 1_000_000)
  assert.equal(verifyVoiceAuditionApproval(approval.token, expected, env, 1_000_001), true)
  assert.equal(verifyVoiceAuditionApproval(approval.token, { ...expected, voiceId: 'changed' }, env, 1_000_001), false)
  assert.equal(verifyVoiceAuditionApproval(approval.token, expected, env, 1_000_000 + 5 * 60 * 1000 + 1), false)
})

test('phase-one storage contract permits no provider calls or audio creation', () => {
  const storage = voiceAuditionStorageContract()
  assert.equal(storage.private, true)
  assert.equal(storage.providerCalls, false)
  assert.equal(storage.createAudio, false)
  assert.equal(storage.retrieval, 'authenticated-cms-only')
  assert.equal(storage.approval.oneTime, true)
  assert.equal(storage.approval.replayProtection, 'future-consumption-receipt-required')
})

test('voice capability endpoint is useradmin-only and returns no provider-call path', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response('{}', { status: 401 })
    const unauthorized = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'capabilities' }),
    }), { env: {} })
    assert.equal(unauthorized.status, 403)

    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    const response = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer test-token' },
      body: JSON.stringify({ action: 'capabilities' }),
    }), {
      env: {
        GEMINI_API_KEY: 'never-return-this-gemini-value',
        SARVAM_API_KEY: 'never-return-this-sarvam-value',
      },
    })
    assert.equal(response.status, 200)
    const body = await response.json()
    assert.deepEqual(body.capabilities, {
      geminiTtsConfigured: true,
      sarvamTtsConfigured: true,
      providerCallsEnabled: false,
      auditionsEnabled: false,
      sceneTtsEnabled: false,
      audioGenerationEnabled: false,
      edgeFallbackEnabled: false,
      privateBucketConfigured: false,
    })
    assert.equal(body.storageContract.providerCalls, false)
    assert.equal(body.storageContract.createAudio, false)
    const serialized = JSON.stringify(body)
    assert.doesNotMatch(serialized, /never-return-this/)
    assert.ok(body.catalog.providers.every((provider) => provider.id !== 'edge'))
  } finally {
    global.fetch = originalFetch
  }
})

function createMockPayload() {
  const receipts = new Map()
  const locks = new Map()
  const auditions = new Map()
  const vlogSettings = new Map()
  let seq = 1
  const matches = (doc, where) => {
    if (!where) return true
    if (Array.isArray(where.and)) return where.and.every((clause) => matches(doc, clause))
    const [[field, cond]] = Object.entries(where)
    if (cond && 'equals' in cond) return String(doc[field]) === String(cond.equals)
    if (cond && 'greater_than' in cond) return String(doc[field]) > String(cond.greater_than)
    if (cond && 'less_than_equal' in cond) return String(doc[field]) <= String(cond.less_than_equal)
    if (cond && 'like' in cond) return String(doc[field] || '').includes(String(cond.like))
    return true
  }
  return {
    receipts,
    locks,
    auditions,
    vlogSettings,
    db: {
      collections: {
        'ai-voice-audition-receipts': { createIndexes: async () => {} },
        'media-reconciliation-locks': { createIndexes: async () => {} },
      },
    },
    async create({ collection, data }) {
      if (collection === 'ai-voice-audition-receipts') {
        if (receipts.has(data.approvalId)) {
          throw Object.assign(new Error('E11000 duplicate key error collection: ai-voice-audition-receipts index: approvalId_1'), { code: 11000 })
        }
        const doc = { id: `rcpt-${seq++}`, ...data }
        receipts.set(data.approvalId, doc)
        return doc
      }
      if (collection === 'media-reconciliation-locks') {
        if (locks.has(data.lockKey)) {
          throw Object.assign(new Error('E11000 duplicate key error collection: media-reconciliation-locks index: lockKey_1'), { code: 11000 })
        }
        const doc = { id: `lock-${seq++}`, ...data }
        locks.set(data.lockKey, doc)
        return doc
      }
      if (collection === 'ai-voice-auditions') {
        const doc = { id: `aud-${seq++}`, ...data }
        auditions.set(doc.id, doc)
        return doc
      }
      if (collection === 'ai-vlog-settings') {
        const doc = { id: `vlog-${seq++}`, ...data }
        vlogSettings.set(doc.id, doc)
        return doc
      }
      throw new Error(`Unexpected collection: ${collection}`)
    },
    async update({ collection, id, data }) {
      if (collection === 'ai-vlog-settings') {
        const existing = vlogSettings.get(id)
        if (!existing) throw new Error(`Missing vlog setting: ${id}`)
        const updated = { ...existing, ...data }
        vlogSettings.set(id, updated)
        return updated
      }
      throw new Error(`Unexpected update collection: ${collection}`)
    },
    async find({ collection, where, limit = 100 }) {
      const store = collection === 'ai-voice-auditions'
        ? auditions
        : collection === 'ai-vlog-settings'
          ? vlogSettings
          : collection === 'media-reconciliation-locks'
            ? locks
            : receipts
      const docs = [...store.values()].filter((doc) => matches(doc, where)).slice(0, limit)
      return { docs }
    },
    async findByID({ collection, id }) {
      const store = collection === 'ai-voice-auditions' ? auditions : receipts
      return store.get(id) || null
    },
    async delete({ collection, id }) {
      if (collection === 'ai-voice-auditions') return auditions.delete(id)
      if (collection === 'ai-voice-audition-receipts') {
        for (const [k, v] of receipts.entries()) {
          if (v.id === id) return receipts.delete(k)
        }
      }
      if (collection === 'media-reconciliation-locks') {
        for (const [k, v] of locks.entries()) {
          if (v.id === id) return locks.delete(k)
        }
      }
      return false
    },
  }
}

function createMockPrivateStorage(bucket = 'aheadterra-private-test') {
  const objects = new Map()
  return {
    bucket,
    objects,
    client: {
      async send(command) {
        const name = command?.constructor?.name
        if (name === 'PutObjectCommand') {
          objects.set(`${command.input.Bucket}:${command.input.Key}`, Buffer.from(command.input.Body))
          return {}
        }
        if (name === 'GetObjectCommand') {
          const data = objects.get(`${command.input.Bucket}:${command.input.Key}`)
          if (!data) throw Object.assign(new Error('NoSuchKey'), { status: 404 })
          return { Body: { transformToByteArray: async () => data } }
        }
        if (name === 'DeleteObjectCommand') {
          objects.delete(`${command.input.Bucket}:${command.input.Key}`)
          return {}
        }
        throw new Error(`Unexpected S3 command: ${name}`)
      },
    },
  }
}

test('AiVoiceAuditionReceipts schema enforces unique approvalId index and Gemini Pro cost scales', () => {
  const receiptSchema = readFileSync(new URL('../collections/AiVoiceAuditionReceipts.ts', import.meta.url), 'utf8')
  assert.match(receiptSchema, /name:\s*'approvalId'.*unique:\s*true.*index:\s*true/)
  const pro = estimateGeminiTtsCost({
    model: 'gemini-2.5-pro-tts',
    characterCount: 500,
    audioSeconds: 30,
    accountTier: 'paid',
  })
  assert.equal(pro.model, 'gemini-2.5-pro-tts')
  assert.equal(pro.referencePaidUsd, 0.015125)
  assert.ok(pro.freeTierNote)
})

test('privateAuditionR2 refuses missing or public R2_BUCKET', () => {
  assert.throws(() => privateAuditionR2({}), /R2_PRIVATE_BUCKET/)
  assert.throws(() => privateAuditionR2({
    R2_BUCKET: 'aheadterra-media',
    R2_PRIVATE_BUCKET: 'aheadterra-media',
  }), /distinct/)
})

test('audition endpoint is disabled by default and never consumes tokens or calls providers', async () => {
  const originalFetch = global.fetch
  let providerCalls = 0
  try {
    global.fetch = async (url) => {
      if (String(url).includes('/api/auth/me') || String(url).includes('onrender.com')) {
        return new Response(JSON.stringify({
          user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      providerCalls += 1
      return new Response('{}', { status: 500 })
    }
    const payload = createMockPayload()
    const storage = createMockPrivateStorage()
    const response = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'audition',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'anand_hi_documentary',
        languageKind: 'hindi',
        script: 'नमस्ते मेष राशि',
      }),
    }), {
      getPayload: async () => payload,
      env: { PAYLOAD_SECRET: 'test-secret', SARVAM_API_KEY: 'sk-test' },
      storage,
    })
    assert.equal(response.status, 503)
    const body = await response.json()
    assert.equal(body.reason, 'provider_calls_disabled')
    assert.equal(providerCalls, 0)
    assert.equal(payload.receipts.size, 0)
  } finally {
    global.fetch = originalFetch
  }
})

test('concurrent audition requests with same approvalToken allow exactly one consumption, cache hits skip provider, and audio is owner-only', async () => {
  const originalFetch = global.fetch
  let sarvamCalls = 0
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const payload = createMockPayload()
    const storage = createMockPrivateStorage()
    const env = {
      PAYLOAD_SECRET: 'test-secret',
      SARVAM_API_KEY: 'sk-test',
      AI_VOICE_AUDITIONS_ENABLED: 'true',
      R2_PRIVATE_BUCKET: 'aheadterra-private-test',
      R2_BUCKET: 'aheadterra-media',
    }
    const now = 1_700_000_000_000
    const reqBody = {
      provider: 'sarvam',
      model: 'bulbul:v4-flash',
      voiceId: 'anand_hi_documentary',
      languageKind: 'hindi',
      script: 'नमस्ते मेष राशि',
    }

    const approvalRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'request-approval', ...reqBody }),
    }), { getPayload: async () => payload, env, storage, now })
    assert.equal(approvalRes.status, 200)
    const approvalData = await approvalRes.json()
    assert.equal(approvalData.cached, false)
    assert.equal(approvalData.estimate.estimatedChargeInr, 2)

    const fakeWav = Buffer.from('RIFFtest-wav-bytes').toString('base64')
    const mockProviderFetch = async () => {
      sarvamCalls += 1
      await new Promise((r) => setTimeout(r, 15))
      return new Response(JSON.stringify({ audios: [fakeWav] }), { status: 200 })
    }

    const makeAuditionReq = () => handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'audition', ...reqBody, approvalToken: approvalData.approval.token }),
    }), { getPayload: async () => payload, env, fetchImpl: mockProviderFetch, storage, now })

    const [resA, resB] = await Promise.all([makeAuditionReq(), makeAuditionReq()])
    const statuses = [resA.status, resB.status].sort((a, b) => a - b)
    assert.deepEqual(statuses, [200, 409])
    assert.equal(sarvamCalls, 1)
    assert.equal(payload.receipts.size, 1)

    const winner = resA.status === 200 ? await resA.json() : await resB.json()
    assert.equal(winner.cached, false)
    assert.match(winner.audition.audioUrl, /^\/api\/cms-auth\/ai-voices\/audio\/aud-/)
    assert.doesNotMatch(JSON.stringify(winner), /media\.aheadterra\.com|r2\.cloudflarestorage/)

    // Cache hit skips provider & approval token
    const cachedRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'audition', ...reqBody }),
    }), { getPayload: async () => payload, env, fetchImpl: mockProviderFetch, storage, now })
    assert.equal(cachedRes.status, 200)
    assert.equal((await cachedRes.json()).cached, true)
    assert.equal(sarvamCalls, 1)

    // Owner streams audio; another admin is denied
    const audioRes = await handleAiVoicesAudioRequest(
      new Request(`https://cms.test${winner.audition.audioUrl}`, { headers: { Authorization: 'Bearer tok' } }),
      { params: { id: winner.audition.id } },
      { getPayload: async () => payload, env, storage, now },
    )
    assert.equal(audioRes.status, 200)
    assert.equal(audioRes.headers.get('Cache-Control'), 'private, no-store')
    assert.equal(Buffer.from(await audioRes.arrayBuffer()).toString(), 'RIFFtest-wav-bytes')

    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-2', email: 'admin2@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    const otherOwnerAudio = await handleAiVoicesAudioRequest(
      new Request(`https://cms.test${winner.audition.audioUrl}`, { headers: { Authorization: 'Bearer tok2' } }),
      { params: { id: winner.audition.id } },
      { getPayload: async () => payload, env, storage, now },
    )
    assert.equal(otherOwnerAudio.status, 404)
  } finally {
    global.fetch = originalFetch
  }
})

test('provider failure returns error with zero fallback and cleanup-expired deletes only caller expired records', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const payload = createMockPayload()
    const storage = createMockPrivateStorage()
    const env = {
      PAYLOAD_SECRET: 'test-secret',
      GEMINI_API_KEY: 'gm-test',
      AI_VOICE_AUDITIONS_ENABLED: 'true',
      R2_PRIVATE_BUCKET: 'aheadterra-private-test',
    }
    const now = 1_700_000_000_000
    const approvalRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'request-approval',
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Kore',
        languageKind: 'english',
        script: 'Hello Aries',
      }),
    }), { getPayload: async () => payload, env, storage, now })
    const approval = (await approvalRes.json()).approval

    const failedRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'audition',
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Kore',
        languageKind: 'english',
        script: 'Hello Aries',
        approvalToken: approval.token,
      }),
    }), {
      getPayload: async () => payload,
      env,
      storage,
      now,
      fetchImpl: async () => new Response(JSON.stringify({ error: { message: 'quota exceeded' } }), { status: 500 }),
    })
    assert.equal(failedRes.status, 502)
    assert.equal((await failedRes.json()).reason, 'gemini_tts_failed')
    assert.equal(payload.auditions.size, 0)

    // Seed expired/active auditions for admin-1 and expired audition for admin-2
    storage.objects.set('aheadterra-private-test:k1', Buffer.from('a'))
    storage.objects.set('aheadterra-private-test:k2', Buffer.from('b'))
    storage.objects.set('aheadterra-private-test:k3', Buffer.from('c'))
    await payload.create({
      collection: 'ai-voice-auditions',
      data: { ownerId: 'admin-1', bucket: 'aheadterra-private-test', audioKey: 'k1', expiresAt: new Date(now - 1000).toISOString() },
    })
    await payload.create({
      collection: 'ai-voice-auditions',
      data: { ownerId: 'admin-1', bucket: 'aheadterra-private-test', audioKey: 'k2', expiresAt: new Date(now + 60_000).toISOString() },
    })
    await payload.create({
      collection: 'ai-voice-auditions',
      data: { ownerId: 'admin-2', bucket: 'aheadterra-private-test', audioKey: 'k3', expiresAt: new Date(now - 1000).toISOString() },
    })

    const cleanupRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'cleanup-expired' }),
    }), { getPayload: async () => payload, env, storage, now })
    assert.equal(cleanupRes.status, 200)
    assert.equal((await cleanupRes.json()).deletedAuditions, 1)
    assert.equal(storage.objects.has('aheadterra-private-test:k1'), false)
    assert.equal(storage.objects.has('aheadterra-private-test:k2'), true)
    assert.equal(storage.objects.has('aheadterra-private-test:k3'), true)
  } finally {
    global.fetch = originalFetch
  }
})

test('unauthenticated audio/cleanup return 403, expired audio returns 410, and expired/mismatched tokens fail before provider call', async () => {
  const originalFetch = global.fetch
  let providerCalls = 0
  try {
    const payload = createMockPayload()
    const storage = createMockPrivateStorage()
    const env = {
      PAYLOAD_SECRET: 'test-secret',
      SARVAM_API_KEY: 'sk-test',
      AI_VOICE_AUDITIONS_ENABLED: 'true',
      R2_PRIVATE_BUCKET: 'aheadterra-private-test',
    }
    const now = 1_700_000_000_000

    global.fetch = async () => new Response('{}', { status: 401 })
    const unauthAudio = await handleAiVoicesAudioRequest(
      new Request('https://cms.test/api/cms-auth/ai-voices/audio/aud-1'),
      { params: { id: 'aud-1' } },
      { getPayload: async () => payload, env, storage, now },
    )
    assert.equal(unauthAudio.status, 403)

    const unauthCleanup = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'cleanup-expired' }),
    }), { getPayload: async () => payload, env, storage, now })
    assert.equal(unauthCleanup.status, 403)

    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const expiredDoc = await payload.create({
      collection: 'ai-voice-auditions',
      data: {
        ownerId: 'admin-1',
        bucket: 'aheadterra-private-test',
        audioKey: 'expired-key',
        status: 'ready',
        expiresAt: new Date(now - 1000).toISOString(),
      },
    })
    const expiredAudio = await handleAiVoicesAudioRequest(
      new Request(`https://cms.test/api/cms-auth/ai-voices/audio/${expiredDoc.id}`, {
        headers: { Authorization: 'Bearer tok' },
      }),
      { params: { id: expiredDoc.id } },
      { getPayload: async () => payload, env, storage, now },
    )
    assert.equal(expiredAudio.status, 410)

    const expiredApproval = createVoiceAuditionApproval({
      userId: 'admin-1',
      provider: 'sarvam',
      model: 'bulbul:v4-flash',
      voiceId: 'anand_hi_documentary',
      languageCode: 'hi-IN',
      languageKind: 'hindi',
      gender: 'male',
      scriptHash: voiceAuditionScriptHash('नमस्ते'),
      estimatedCostUsd: 0,
      estimatedCostInr: 2,
    }, env, now - 10 * 60 * 1000)

    const mockProviderFetch = async () => {
      providerCalls += 1
      return new Response('{}', { status: 500 })
    }
    const expiredTokenRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'audition',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'anand_hi_documentary',
        languageKind: 'hindi',
        script: 'नमस्ते',
        approvalToken: expiredApproval.token,
      }),
    }), { getPayload: async () => payload, env, fetchImpl: mockProviderFetch, storage, now })
    assert.equal(expiredTokenRes.status, 403)
    assert.equal(providerCalls, 0)

    const mismatchedApproval = createVoiceAuditionApproval({
      userId: 'admin-1',
      provider: 'sarvam',
      model: 'bulbul:v4-flash',
      voiceId: 'shubh_hi_customer',
      languageCode: 'hi-IN',
      languageKind: 'hindi',
      gender: 'male',
      scriptHash: voiceAuditionScriptHash('नमस्ते'),
      estimatedCostUsd: 0,
      estimatedCostInr: 2,
    }, env, now)
    const mismatchedRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'audition',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'anand_hi_documentary',
        languageKind: 'hindi',
        script: 'नमस्ते',
        approvalToken: mismatchedApproval.token,
      }),
    }), { getPayload: async () => payload, env, fetchImpl: mockProviderFetch, storage, now })
    assert.equal(mismatchedRes.status, 403)
    assert.equal(providerCalls, 0)
  } finally {
    global.fetch = originalFetch
  }
})

test('Gemini PCM16 converts to WAV and Sarvam failure/timeout fail closed with zero fallback', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const payload = createMockPayload()
    const storage = createMockPrivateStorage()
    const env = {
      PAYLOAD_SECRET: 'test-secret',
      GEMINI_API_KEY: 'gm-test',
      SARVAM_API_KEY: 'sk-test',
      AI_VOICE_AUDITIONS_ENABLED: 'true',
      R2_PRIVATE_BUCKET: 'aheadterra-private-test',
    }
    const now = 1_700_000_000_000

    const gmApprovalRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'request-approval',
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Kore',
        languageKind: 'english',
        script: 'Hello Gemini',
      }),
    }), { getPayload: async () => payload, env, storage, now })
    const gmApproval = (await gmApprovalRes.json()).approval

    const pcmBytes = Buffer.from([1, 2, 3, 4, 5, 6, 7, 8])
    const gmAuditionRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'audition',
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Kore',
        languageKind: 'english',
        script: 'Hello Gemini',
        approvalToken: gmApproval.token,
      }),
    }), {
      getPayload: async () => payload,
      env,
      storage,
      now,
      fetchImpl: async () => new Response(JSON.stringify({
        candidates: [{
          content: {
            parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: pcmBytes.toString('base64') } }],
          },
        }],
      }), { status: 200 }),
    })
    assert.equal(gmAuditionRes.status, 200)
    const gmData = await gmAuditionRes.json()
    assert.equal(gmData.audition.audioMimeType, 'audio/wav')
    const audioRes = await handleAiVoicesAudioRequest(
      new Request(`https://cms.test${gmData.audition.audioUrl}`, { headers: { Authorization: 'Bearer tok' } }),
      { params: { id: gmData.audition.id } },
      { getPayload: async () => payload, env, storage, now },
    )
    const wavBuf = Buffer.from(await audioRes.arrayBuffer())
    assert.equal(wavBuf.subarray(0, 4).toString(), 'RIFF')
    assert.equal(wavBuf.subarray(8, 12).toString(), 'WAVE')
    assert.deepEqual(wavBuf.subarray(44), pcmBytes)

    // Sarvam 500 failure and AbortError timeout -> 502 with zero fallback
    for (const mode of ['http-500', 'timeout']) {
      const svApprovalRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({
          action: 'request-approval',
          provider: 'sarvam',
          model: 'bulbul:v4-flash',
          voiceId: 'anand_hi_documentary',
          languageKind: 'hindi',
          script: `नमस्ते ${mode}`,
        }),
      }), { getPayload: async () => payload, env, storage, now })
      const svApproval = (await svApprovalRes.json()).approval

      const svRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({
          action: 'audition',
          provider: 'sarvam',
          model: 'bulbul:v4-flash',
          voiceId: 'anand_hi_documentary',
          languageKind: 'hindi',
          script: `नमस्ते ${mode}`,
          approvalToken: svApproval.token,
        }),
      }), {
        getPayload: async () => payload,
        env,
        storage,
        now,
        fetchImpl: async () => {
          if (mode === 'timeout') throw Object.assign(new Error('Aborted'), { name: 'AbortError' })
          return new Response(JSON.stringify({ message: 'sarvam down' }), { status: 500 })
        },
      })
      assert.equal(svRes.status, 502)
      const svErr = await svRes.json()
      assert.equal(svErr.reason, mode === 'timeout' ? 'sarvam_tts_timeout' : 'sarvam_tts_failed')
    }
  } finally {
    global.fetch = originalFetch
  }
})

let sharedMongoState = null

async function getSharedMongoPayload() {
  if (!sharedMongoState) {
    sharedMongoState = (async () => {
      const mongod = await MongoMemoryServer.create()
      const config = await buildConfig({
        secret: 'mongo-test-secret',
        collections: [PublicMedia, AiVlogSettings, AiVoiceAuditionReceipts, AiVoiceAuditions],
        db: mongooseAdapter({ url: mongod.getUri() }),
        sharp,
      })
      const payload = await getPayload({ config })
      return { mongod, payload }
    })()
  }
  return sharedMongoState
}

test.after(async () => {
  if (!sharedMongoState) return
  const { mongod, payload } = await sharedMongoState
  await payload?.db?.destroy?.()
  await mongod.stop()
})

test('real MongoDB enforces unique approvalId index under concurrent consumption and beforeChange prevents ownerId spoofing', async () => {
  const { payload } = await getSharedMongoPayload()
  const receiptModel = payload.db.collections['ai-voice-audition-receipts']
  await receiptModel.createIndexes()
  const indexes = await receiptModel.collection.indexes()
  assert.ok(indexes.some((idx) => idx.unique === true && idx.key?.approvalId === 1))

  // beforeChange ownerId enforcement: client cannot spoof ownerId when req.user is present
  const createdAudition = await payload.create({
    collection: 'ai-voice-auditions',
    overrideAccess: true,
    req: { user: { id: 'real-admin-1', role: 'useradmin' } },
    data: {
      ownerId: 'spoofed-owner',
      contentHash: 'hash-1',
      provider: 'sarvam',
      model: 'bulbul:v4-flash',
      voiceId: 'anand_hi_documentary',
      languageCode: 'hi-IN',
      languageKind: 'hindi',
      gender: 'male',
      scriptHash: 'script-hash-1',
      characterCount: 10,
      estimatedCostUsd: 0,
      estimatedCostInr: 2,
      approvalId: 'appr-test-1',
      bucket: 'aheadterra-private-test',
      audioKey: 'k-1',
      audioMimeType: 'audio/wav',
      audioSizeBytes: 44,
      status: 'ready',
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
    },
  })
  assert.equal(createdAudition.ownerId, 'real-admin-1')

  const env = { PAYLOAD_SECRET: 'mongo-test-secret' }
  const now = Date.now()
  const expected = {
    userId: 'real-admin-1',
    provider: 'sarvam',
    model: 'bulbul:v4-flash',
    voiceId: 'anand_hi_documentary',
    languageCode: 'hi-IN',
    languageKind: 'hindi',
    gender: 'male',
    scriptHash: voiceAuditionScriptHash('नमस्ते'),
    estimatedCostUsd: 0,
    estimatedCostInr: 2,
  }
  const approval = createVoiceAuditionApproval(expected, env, now)
  const outcomes = await Promise.allSettled([
    consumeVoiceAuditionApproval({ payload, token: approval.token, expected, env, now }),
    consumeVoiceAuditionApproval({ payload, token: approval.token, expected, env, now }),
    consumeVoiceAuditionApproval({ payload, token: approval.token, expected, env, now }),
  ])
  const fulfilled = outcomes.filter((item) => item.status === 'fulfilled')
  const rejected = outcomes.filter((item) => item.status === 'rejected')
  assert.equal(fulfilled.length, 1)
  assert.equal(rejected.length, 2)
  assert.ok(rejected.every((item) => item.reason?.code === 'approval_already_consumed'))
  assert.equal(await receiptModel.countDocuments({}), 1)
})

test('storage-health enforces useradmin auth, runs exactly one HeadBucketCommand, and sanitizes all responses', async () => {
  const originalFetch = global.fetch
  try {
    // 1. Unauthenticated -> 403, zero R2 commands
    let r2Commands = 0
    const spyStorage = {
      bucket: 'aheadterra-private-secret-name',
      client: {
        async send(command) {
          r2Commands += 1
          assert.equal(command?.constructor?.name, 'HeadBucketCommand')
          return {}
        },
      },
    }
    global.fetch = async () => new Response('{}', { status: 401 })
    const unauth = await handleAiVoicesStorageHealthRequest(
      new Request('https://cms.test/api/cms-auth/ai-voices/storage-health', { method: 'POST' }),
      { env: {}, storage: spyStorage },
    )
    assert.equal(unauth.status, 403)
    assert.equal(unauth.headers.get('Cache-Control'), 'no-store')
    assert.equal(r2Commands, 0)

    // 2. Non-useradmin -> 403, zero R2 commands
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'expert-1', email: 'e@example.test', role: 'userexpert' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    const nonAdmin = await handleAiVoicesStorageHealthRequest(
      new Request('https://cms.test/api/cms-auth/ai-voices/storage-health', {
        method: 'POST',
        headers: { Authorization: 'Bearer expert-tok' },
      }),
      { env: {}, storage: spyStorage },
    )
    assert.equal(nonAdmin.status, 403)
    assert.equal(r2Commands, 0)

    // 3. Authenticated useradmin via CMS session cookie -> 200 connected, 1 HeadBucketCommand
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'a@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    const okRes = await handleAiVoicesStorageHealthRequest(
      new Request('https://cms.test/api/cms-auth/ai-voices/storage-health', {
        method: 'POST',
        headers: { Cookie: 'aheadterra_cms_session=admin-cookie-tok' },
      }),
      { env: {}, storage: spyStorage },
    )
    assert.equal(okRes.status, 200)
    assert.equal(okRes.headers.get('Cache-Control'), 'no-store')
    assert.deepEqual(await okRes.json(), { ok: true, status: 'connected' })
    assert.equal(r2Commands, 1)

    // 4. Missing R2_PRIVATE_BUCKET -> 503 failed
    const missingRes = await handleAiVoicesStorageHealthRequest(
      new Request('https://cms.test/api/cms-auth/ai-voices/storage-health', {
        method: 'POST',
        headers: { Authorization: 'Bearer admin-tok' },
      }),
      { env: { R2_BUCKET: 'aheadterra-media' } },
    )
    assert.equal(missingRes.status, 503)
    assert.deepEqual(await missingRes.json(), {
      ok: false,
      status: 'failed',
      reason: 'private_audition_bucket_not_configured',
    })

    // 5. Bucket collision -> 503 failed
    const collisionRes = await handleAiVoicesStorageHealthRequest(
      new Request('https://cms.test/api/cms-auth/ai-voices/storage-health', {
        method: 'POST',
        headers: { Authorization: 'Bearer admin-tok' },
      }),
      { env: { R2_BUCKET: 'aheadterra-media', R2_PRIVATE_BUCKET: 'aheadterra-media' } },
    )
    assert.equal(collisionRes.status, 503)
    assert.deepEqual(await collisionRes.json(), {
      ok: false,
      status: 'failed',
      reason: 'private_audition_bucket_not_distinct',
    })

    // 6. HeadBucket 403 / 404 / network error -> sanitized 502 without leaking bucket/endpoint/secrets
    const failureCases = [
      {
        err: Object.assign(new Error('AccessDenied for aheadterra-private-secret-name at https://secret.r2.endpoint'), {
          name: 'AccessDenied',
          $metadata: { httpStatusCode: 403 },
        }),
        reason: 'private_bucket_access_denied_or_not_found',
      },
      {
        err: Object.assign(new Error('NotFound aheadterra-private-secret-name'), {
          name: 'NotFound',
          $metadata: { httpStatusCode: 404 },
        }),
        reason: 'private_bucket_not_found',
      },
      {
        err: new Error('ECONNREFUSED https://secret.r2.endpoint'),
        reason: 'private_bucket_unreachable',
      },
    ]
    for (const item of failureCases) {
      const failRes = await handleAiVoicesStorageHealthRequest(
        new Request('https://cms.test/api/cms-auth/ai-voices/storage-health', {
          method: 'POST',
          headers: { Authorization: 'Bearer admin-tok' },
        }),
        {
          env: {},
          storage: {
            bucket: 'aheadterra-private-secret-name',
            client: { async send() { throw item.err } },
          },
        },
      )
      assert.equal(failRes.status, 502)
      assert.equal(failRes.headers.get('Cache-Control'), 'no-store')
      const body = await failRes.json()
      assert.deepEqual(body, { ok: false, status: 'failed', reason: item.reason })
      assert.doesNotMatch(JSON.stringify(body), /aheadterra-private-secret-name|secret\.r2\.endpoint/)
    }
  } finally {
    global.fetch = originalFetch
  }
})

test('save-preference and get-preferences store Hindi, English and Hinglish voices separately without altering personalAvatar', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const payload = createMockPayload()
    await payload.create({
      collection: 'ai-vlog-settings',
      data: {
        ownerId: 'admin-1',
        ownerEmail: 'admin@example.test',
        personalAvatar: 'avatar-123',
      },
    })

    const saveHindi = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'roopa_hi_narration',
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => payload, now: 1_700_000_000_000 })
    assert.equal(saveHindi.status, 200)

    const saveEnglish = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Charon',
        languageKind: 'english',
      }),
    }), { getPayload: async () => payload, now: 1_700_000_001_000 })
    assert.equal(saveEnglish.status, 200)

    const saveHinglish = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'simran_enhi_customer',
        languageKind: 'hinglish',
      }),
    }), { getPayload: async () => payload, now: 1_700_000_002_000 })
    assert.equal(saveHinglish.status, 200)

    // Invalid / undocumented Hinglish Gemini voice must be rejected
    const invalidRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Charon',
        languageKind: 'hinglish',
      }),
    }), { getPayload: async () => payload })
    assert.equal(invalidRes.status, 400)

    const getRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'get-preferences' }),
    }), { getPayload: async () => payload })
    assert.equal(getRes.status, 200)
    const prefs = (await getRes.json()).preferredVoices
    assert.equal(prefs.hindi.voiceId, 'roopa_hi_narration')
    assert.equal(prefs.hindi.gender, 'female')
    assert.equal(prefs.english.voiceId, 'Charon')
    assert.equal(prefs.english.gender, 'male')
    assert.equal(prefs.hinglish.voiceId, 'simran_enhi_customer')
    assert.equal(prefs.hinglish.gender, 'female')

    // personalAvatar must remain intact
    const stored = [...payload.vlogSettings.values()][0]
    assert.equal(stored.personalAvatar, 'avatar-123')
  } finally {
    global.fetch = originalFetch
  }
})

test('real Payload + MongoMemoryServer save-preference handles null group slots across create, update, and get-preferences', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-real-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const { payload } = await getSharedMongoPayload()

    // Initial get-preferences before any record exists returns null slots
    const initialGet = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'get-preferences' }),
    }), { getPayload: async () => payload })
    assert.equal(initialGet.status, 200)
    assert.deepEqual((await initialGet.json()).preferredVoices, { hindi: null, english: null, hinglish: null })

    // First save-preference (create) with English and Hinglish unsaved (omitted from group, null in response)
    const createRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'roopa_hi_narration',
        languageKind: 'hindi',
      }),
    }), { getPayload: async () => payload, now: 1_700_000_000_000 })
    assert.equal(createRes.status, 200)
    const createBody = await createRes.json()
    assert.equal(createBody.preferredVoices.hindi.voiceId, 'roopa_hi_narration')
    assert.equal(createBody.preferredVoices.english, null)
    assert.equal(createBody.preferredVoices.hinglish, null)

    // Subsequent save-preference (update) for English and Hinglish preserves Hindi
    const updateEn = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'gemini',
        model: 'gemini-2.5-flash-tts',
        voiceId: 'Charon',
        languageKind: 'english',
      }),
    }), { getPayload: async () => payload, now: 1_700_000_001_000 })
    assert.equal(updateEn.status, 200)

    const updateHinglish = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'save-preference',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'simran_enhi_customer',
        languageKind: 'hinglish',
      }),
    }), { getPayload: async () => payload, now: 1_700_000_002_000 })
    assert.equal(updateHinglish.status, 200)

    const finalGet = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'get-preferences' }),
    }), { getPayload: async () => payload })
    assert.equal(finalGet.status, 200)
    const finalPrefs = (await finalGet.json()).preferredVoices
    assert.equal(finalPrefs.hindi.voiceId, 'roopa_hi_narration')
    assert.equal(finalPrefs.english.voiceId, 'Charon')
    assert.equal(finalPrefs.hinglish.voiceId, 'simran_enhi_customer')
  } finally {
    global.fetch = originalFetch
  }
})

test('audition enforces atomic 2-call window limit under concurrency, hard spend ceiling before token consumption, and strict flag isolation', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const payload = createMockPayload()
    const storage = createMockPrivateStorage()
    const now = 1_700_000_000_000
    const env = {
      PAYLOAD_SECRET: 'test-secret',
      SARVAM_API_KEY: 'sk-test',
      AI_VOICE_AUDITIONS_ENABLED: 'true',
      AI_VIDEO_SCENE_TTS_ENABLED: 'false',
      AI_VOICE_AUDITION_MAX_CALLS: '2',
      AI_VOICE_AUDITION_MAX_COST_INR: '10',
      AI_VOICE_AUDITION_MAX_COST_USD: '0.05',
      R2_PRIVATE_BUCKET: 'aheadterra-private-test',
    }

    // 1. Strict isolation: AI_VIDEO_SCENE_TTS_ENABLED=true alone must NOT enable auditions
    const isolatedRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({
        action: 'audition',
        provider: 'sarvam',
        model: 'bulbul:v4-flash',
        voiceId: 'roopa_hi_narration',
        languageKind: 'hindi',
        script: 'नमस्ते परीक्षण।',
        approvalToken: 'unused',
      }),
    }), {
      getPayload: async () => payload,
      storage,
      env: { ...env, AI_VOICE_AUDITIONS_ENABLED: 'false', AI_VIDEO_SCENE_TTS_ENABLED: 'true' },
      fetchImpl: async (url) => {
        throw new Error(`Unexpected provider call: ${url}`)
      },
      now,
    })
    assert.equal(isolatedRes.status, 503)
    assert.equal((await isolatedRes.json()).reason, 'provider_calls_disabled')

    let providerCalls = 0
    const fetchImpl = async () => {
      providerCalls += 1
      return new Response(JSON.stringify({ audios: [Buffer.from('ID3mock').toString('base64')] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    // 2. Hard spend ceiling rejects before consuming approval token or calling provider
    const voiceInput = {
      provider: 'sarvam',
      model: 'bulbul:v4-flash',
      voiceId: 'roopa_hi_narration',
      languageKind: 'hindi',
      script: 'नमस्ते, यह एक छोटा हिंदी परीक्षण है।',
    }
    const ceilingApprovalRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'request-approval', ...voiceInput }),
    }), { getPayload: async () => payload, storage, env, fetchImpl, now })
    const ceilingApproval = (await ceilingApprovalRes.json()).approval

    const overCeilingRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'audition', ...voiceInput, approvalToken: ceilingApproval.token }),
    }), {
      getPayload: async () => payload,
      storage,
      env: { ...env, AI_VOICE_AUDITION_MAX_COST_INR: '1' },
      fetchImpl,
      now,
    })
    assert.equal(overCeilingRes.status, 400)
    assert.equal((await overCeilingRes.json()).reason, 'audition_spend_ceiling_exceeded')
    assert.equal(providerCalls, 0)

    // Same token still works once within ceiling, proving it was not consumed on ceiling rejection
    const underCeilingRes = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'audition', ...voiceInput, approvalToken: ceilingApproval.token }),
    }), { getPayload: async () => payload, storage, env, fetchImpl, now })
    assert.equal(underCeilingRes.status, 200)
    assert.equal(providerCalls, 1)

    // 3. Atomic 2-call limit under concurrent requests (only 1 slot remains; 3 concurrent requests -> 1 succeeds, 2 hit 429)
    const extraVoices = ['anand_hi_documentary', 'shubh_hi_customer', 'aayan_hi_conversational']
    const tokens = await Promise.all(extraVoices.map(async (voiceId) => {
      const r = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({
          action: 'request-approval',
          provider: 'sarvam',
          model: 'bulbul:v4-flash',
          voiceId,
          languageKind: 'hindi',
          script: voiceInput.script,
        }),
      }), { getPayload: async () => payload, storage, env, fetchImpl, now })
      return (await r.json()).approval.token
    }))

    const concurrent = await Promise.all(extraVoices.map((voiceId, idx) => handleAiVoicesRequest(
      new Request('https://cms.test/api/cms-auth/ai-voices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
        body: JSON.stringify({
          action: 'audition',
          provider: 'sarvam',
          model: 'bulbul:v4-flash',
          voiceId,
          languageKind: 'hindi',
          script: voiceInput.script,
          approvalToken: tokens[idx],
        }),
      }),
      { getPayload: async () => payload, storage, env, fetchImpl, now },
    )))
    const statuses = concurrent.map((r) => r.status).sort((a, b) => a - b)
    assert.deepEqual(statuses, [200, 429, 429])
    assert.equal(providerCalls, 2)
  } finally {
    global.fetch = originalFetch
  }
})

test('cleanupExpiredVoiceAuditions deletes expired ai-voice-audition-slot locks while preserving active slots and unrelated media-reconciliation-locks', async () => {
  const originalFetch = global.fetch
  try {
    global.fetch = async () => new Response(JSON.stringify({
      user: { id: 'admin-1', email: 'admin@example.test', role: 'useradmin' },
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })

    const payload = createMockPayload()
    const storage = createMockPrivateStorage()
    const now = 1_700_000_000_000
    const env = {
      PAYLOAD_SECRET: 'test-secret',
      R2_PRIVATE_BUCKET: 'aheadterra-private-test',
    }

    // 1. Expired audition slot owned by admin-1 -> must be deleted
    await payload.create({
      collection: 'media-reconciliation-locks',
      data: {
        lockKey: 'ai-voice-audition-slot:100:0',
        ownerId: 'admin-1',
        expiresAt: new Date(now - 5000).toISOString(),
      },
    })
    // 1b. Expired scene TTS slot owned by admin-1 -> must be deleted
    await payload.create({
      collection: 'media-reconciliation-locks',
      data: {
        lockKey: 'ai-video-scene-tts-slot:100:0',
        ownerId: 'admin-1',
        expiresAt: new Date(now - 5000).toISOString(),
      },
    })
    // 2. Active audition & scene TTS slots owned by admin-1 -> must be preserved
    await payload.create({
      collection: 'media-reconciliation-locks',
      data: {
        lockKey: 'ai-voice-audition-slot:200:0',
        ownerId: 'admin-1',
        expiresAt: new Date(now + 60_000).toISOString(),
      },
    })
    await payload.create({
      collection: 'media-reconciliation-locks',
      data: {
        lockKey: 'ai-video-scene-tts-slot:200:0',
        ownerId: 'admin-1',
        expiresAt: new Date(now + 60_000).toISOString(),
      },
    })
    // 3. Expired unrelated Sync Labs lock -> must be preserved
    await payload.create({
      collection: 'media-reconciliation-locks',
      data: {
        lockKey: 'ai-video-sync-labs-submission',
        ownerId: 'admin-1',
        expiresAt: new Date(now - 5000).toISOString(),
      },
    })
    // 4. Expired lock with substring match but NOT prefix -> must be preserved
    await payload.create({
      collection: 'media-reconciliation-locks',
      data: {
        lockKey: 'other-ai-voice-audition-slot:100:0',
        ownerId: 'admin-1',
        expiresAt: new Date(now - 5000).toISOString(),
      },
    })

    const res = await handleAiVoicesRequest(new Request('https://cms.test/api/cms-auth/ai-voices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok' },
      body: JSON.stringify({ action: 'cleanup-expired' }),
    }), { getPayload: async () => payload, storage, env, now })

    assert.equal(res.status, 200)
    const body = await res.json()
    assert.equal(body.deletedWindowSlots, 1)
    assert.equal(body.deletedSceneTtsSlots, 1)
    assert.equal(payload.locks.has('ai-voice-audition-slot:100:0'), false)
    assert.equal(payload.locks.has('ai-video-scene-tts-slot:100:0'), false)
    assert.equal(payload.locks.has('ai-voice-audition-slot:200:0'), true)
    assert.equal(payload.locks.has('ai-video-scene-tts-slot:200:0'), true)
    assert.equal(payload.locks.has('ai-video-sync-labs-submission'), true)
    assert.equal(payload.locks.has('other-ai-voice-audition-slot:100:0'), true)
  } finally {
    global.fetch = originalFetch
  }
})

test('gemini-3.8-flash-tts catalog, cost estimate (<$0.05 for 60s Hindi scene), and v1beta/interactions WAV synthesis', async () => {
  const catalog = aiVoiceCatalog()
  const gemini = catalog.providers.find((provider) => provider.id === 'gemini')
  assert.equal(gemini.models[0].id, 'gemini-3.8-flash-lite-tts')
  const model38 = gemini.models.find((m) => m.id === 'gemini-3.8-flash-tts')
  assert.ok(model38)
  assert.equal(model38.status, 'ga')

  const est = estimateGeminiTtsCost({
    model: 'gemini-3.8-flash-tts',
    characterCount: 607,
    audioSeconds: 60,
    accountTier: 'paid',
  })
  assert.equal(est.estimatedTextTokens, 152)
  assert.equal(est.estimatedAudioTokens, 1500)
  assert.equal(est.estimatedChargeUsd, 0.013576)
  assert.ok(est.estimatedChargeUsd < 0.05)

  const fakeWav = Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ', 'binary')
  let capturedUrl = ''
  let capturedHeaders = null
  let capturedBody = null
  const mockFetch = async (url, init) => {
    capturedUrl = String(url)
    capturedHeaders = init?.headers || {}
    capturedBody = JSON.parse(String(init?.body || '{}'))
    return new Response(JSON.stringify({
      outputs: [{
        type: 'audio',
        mime_type: 'audio/wav',
        data: fakeWav.toString('base64'),
      }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }

  const out = await synthesizeVoiceAudition({
    provider: 'gemini',
    model: 'gemini-3.8-flash-tts',
    voiceId: 'Achernar',
    languageCode: 'hi-IN',
    script: 'मेष राशि 2027 का राशिफल।',
    allowProviderCall: true,
    env: { GEMINI_API_KEY: 'test-gemini-key' },
    fetchImpl: mockFetch,
  })

  assert.equal(capturedUrl, 'https://generativelanguage.googleapis.com/v1beta/interactions')
  assert.equal(capturedHeaders['x-goog-api-key'], 'test-gemini-key')
  assert.equal(capturedBody.model, 'gemini-3.8-flash-tts')
  assert.equal(capturedBody.response_format?.mime_type, 'audio/wav')
  assert.equal(capturedBody.generation_config?.speech_config?.[0]?.voice, 'Achernar')
  assert.equal(out.mimeType, 'audio/wav')
  assert.equal(out.audioBuffer.subarray(0, 4).toString('ascii'), 'RIFF')
})

test('gemini-3.8-flash-tts parser supports nested outputs[].content[], steps[], inline_data, and rejects text-only or invalid audio', async () => {
  const fakeWav = Buffer.from('RIFF\x24\x00\x00\x00WAVEfmt ', 'binary').toString('base64')

  // 1. Nested outputs[].content[] with inline_data
  const nestedRes = await synthesizeVoiceAudition({
    provider: 'gemini',
    model: 'gemini-3.8-flash-tts',
    voiceId: 'Achernar',
    languageCode: 'hi-IN',
    script: 'मेष राशि',
    allowProviderCall: true,
    env: { GEMINI_API_KEY: 'test-key' },
    fetchImpl: async () => new Response(JSON.stringify({
      outputs: [{
        type: 'model_output',
        content: [{ type: 'audio', inline_data: { data: fakeWav, mime_type: 'audio/wav' } }],
      }],
    }), { status: 200 }),
  })
  assert.equal(nestedRes.mimeType, 'audio/wav')
  assert.equal(nestedRes.audioBuffer.subarray(0, 4).toString('ascii'), 'RIFF')

  // 2. Restructured steps[].content[] with direct data + mime_type
  const stepsRes = await synthesizeVoiceAudition({
    provider: 'gemini',
    model: 'gemini-3.8-flash-tts',
    voiceId: 'Achernar',
    languageCode: 'hi-IN',
    script: 'मेष राशि',
    allowProviderCall: true,
    env: { GEMINI_API_KEY: 'test-key' },
    fetchImpl: async () => new Response(JSON.stringify({
      steps: [{
        type: 'model_output',
        content: [{ type: 'audio', data: fakeWav, mime_type: 'audio/wav' }],
      }],
    }), { status: 200 }),
  })
  assert.equal(stepsRes.mimeType, 'audio/wav')

  // 3. Text-only response must fail with gemini_tts_invalid_response
  await assert.rejects(
    () => synthesizeVoiceAudition({
      provider: 'gemini',
      model: 'gemini-3.8-flash-tts',
      voiceId: 'Achernar',
      languageCode: 'hi-IN',
      script: 'मेष राशि',
      allowProviderCall: true,
      env: { GEMINI_API_KEY: 'test-key' },
      fetchImpl: async () => new Response(JSON.stringify({
        outputs: [{ type: 'text', content: [{ type: 'text', text: 'Only text, no audio' }] }],
      }), { status: 200 }),
    }),
    (err) => err?.code === 'gemini_tts_invalid_response',
  )

  // 4. Malformed JSON / missing audio must fail with gemini_tts_invalid_response
  await assert.rejects(
    () => synthesizeVoiceAudition({
      provider: 'gemini',
      model: 'gemini-3.8-flash-tts',
      voiceId: 'Achernar',
      languageCode: 'hi-IN',
      script: 'मेष राशि',
      allowProviderCall: true,
      env: { GEMINI_API_KEY: 'test-key' },
      fetchImpl: async () => new Response('not-json', { status: 200 }),
    }),
    (err) => err?.code === 'gemini_tts_invalid_response',
  )

  // 5. Invalid WAV bytes (non-RIFF) must fail with gemini_tts_invalid_audio
  await assert.rejects(
    () => synthesizeVoiceAudition({
      provider: 'gemini',
      model: 'gemini-3.8-flash-tts',
      voiceId: 'Achernar',
      languageCode: 'hi-IN',
      script: 'मेष राशि',
      allowProviderCall: true,
      env: { GEMINI_API_KEY: 'test-key' },
      fetchImpl: async () => new Response(JSON.stringify({
        outputs: [{ type: 'audio', data: Buffer.from('not-a-wav-file').toString('base64'), mime_type: 'audio/wav' }],
      }), { status: 200 }),
    }),
    (err) => err?.code === 'gemini_tts_invalid_audio',
  )
})


test('Gemini TTS routes Flash-Lite to Free and explicit other models to Paid without fallback', async () => {
  const { synthesizeVoiceAudition } = await import('../lib/aiVoiceProviders.js')
  const { publicAiVoiceCatalog } = await import('../lib/aiVoiceCatalog.js')

  const freeMissingCatalog = publicAiVoiceCatalog({ GEMINI_API_KEY: 'paid-key' })
  assert.equal(freeMissingCatalog.providers.find((p) => p.id === 'gemini')?.configured, true)

  await assert.rejects(
    () => synthesizeVoiceAudition({
      provider: 'gemini',
      model: 'gemini-3.8-flash-lite-tts',
      voiceId: 'Achernar',
      languageCode: 'hi-IN',
      script: 'मेष राशि 2027',
      env: { AI_VOICE_PROVIDER_CALLS_ENABLED: 'true', AI_VOICE_AUDITIONS_ENABLED: 'true', GEMINI_API_KEY: 'paid-key' },
      fetchImpl: async () => {
        throw new Error('fetch should not be called when GEMINI_FREE_TTS_API_KEY is missing')
      },
    }),
    (err) => err?.code === 'gemini_tts_not_configured' && err?.status === 503,
  )

  let usedHeaderKey = ''
  const pcm = Buffer.alloc(4800)
  const wavRes = await synthesizeVoiceAudition({
    provider: 'gemini',
    model: 'gemini-3.8-flash-lite-tts',
    voiceId: 'Achernar',
    languageCode: 'hi-IN',
    script: 'मेष राशि 2027',
    env: { AI_VOICE_PROVIDER_CALLS_ENABLED: 'true', AI_VOICE_AUDITIONS_ENABLED: 'true', GEMINI_FREE_TTS_API_KEY: 'free-key', GEMINI_API_KEY: 'paid-key' },
    fetchImpl: async (_url, init) => {
      usedHeaderKey = init?.headers?.['x-goog-api-key'] || ''
      return new Response(JSON.stringify({
        outputs: [{ content: [{ type: 'audio', mime_type: 'audio/L16;rate=24000', data: pcm.toString('base64') }] }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    },
  })
  assert.equal(usedHeaderKey, 'free-key')
  assert.equal(wavRes.mimeType, 'audio/wav')

  let explicitPaidKey = ''
  await synthesizeVoiceAudition({
    provider: 'gemini',
    model: 'gemini-3.8-flash-tts',
    voiceId: 'Achernar',
    languageCode: 'hi-IN',
    script: 'मेष राशि 2027',
    allowProviderCall: true,
    env: { GEMINI_FREE_TTS_API_KEY: 'free-key', GEMINI_API_KEY: 'paid-key' },
    fetchImpl: async (_url, init) => {
      explicitPaidKey = init?.headers?.['x-goog-api-key'] || ''
      return new Response(JSON.stringify({
        outputs: [{ content: [{ type: 'audio', mime_type: 'audio/L16;rate=24000', data: pcm.toString('base64') }] }],
      }), { status: 200 })
    },
  })
  assert.equal(explicitPaidKey, 'paid-key')
})

test('Gemini Free TTS returns clear quota/access errors without trying the Paid key', async () => {
  const { synthesizeVoiceAudition } = await import('../lib/aiVoiceProviders.js')
  const cases = [
    [{ error: { status: 'RESOURCE_EXHAUSTED', message: 'quota exhausted' } }, 429, 'gemini_free_quota_exhausted'],
    [{ error: { status: 'PERMISSION_DENIED', message: 'access denied' } }, 403, 'gemini_free_access_denied'],
  ]
  for (const [payload, status, code] of cases) {
    let attempts = 0
    await assert.rejects(
      () => synthesizeVoiceAudition({
        provider: 'gemini',
        model: 'gemini-3.8-flash-lite-tts',
        voiceId: 'Achernar',
        languageCode: 'hi-IN',
        script: 'मेष राशि 2027',
        allowProviderCall: true,
        env: { GEMINI_FREE_TTS_API_KEY: 'free-key', GEMINI_API_KEY: 'paid-key' },
        fetchImpl: async (_url, init) => {
          attempts += 1
          assert.equal(init.headers['x-goog-api-key'], 'free-key')
          return new Response(JSON.stringify(payload), { status })
        },
      }),
      (error) => error?.code === code,
    )
    assert.equal(attempts, 1)
  }
})
