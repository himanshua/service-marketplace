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
  createVoiceAuditionApproval,
  verifyVoiceAuditionApproval,
  voiceAuditionCacheKey,
  voiceAuditionR2Key,
  voiceAuditionScriptHash,
  voiceAuditionStorageContract,
} from '../lib/aiVoiceAudition.js'
import { handleAiVoicesRequest } from '../lib/aiVoicesHttp.js'

test('voice catalogs separate Hindi, English and Hinglish with official voice metadata', () => {
  const catalog = aiVoiceCatalog()
  const gemini = catalog.providers.find((provider) => provider.id === 'gemini')
  const sarvam = catalog.providers.find((provider) => provider.id === 'sarvam')
  assert.equal(gemini.voices.length, 180)
  assert.equal(gemini.voices.filter((voice) => voice.languageKind === 'hindi').length, 90)
  assert.equal(gemini.voices.filter((voice) => voice.languageKind === 'english').length, 90)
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
    characterCount: 500,
    audioSeconds: 30,
    accountTier: 'paid',
  })
  assert.equal(gemini.provider, 'gemini')
  assert.equal(gemini.estimatedTextTokens, 125)
  assert.equal(gemini.estimatedAudioTokens, 750)
  assert.equal(gemini.referencePaidUsd, 0.007563)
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
      audioGenerationEnabled: false,
      edgeFallbackEnabled: false,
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
